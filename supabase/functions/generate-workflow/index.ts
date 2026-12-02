import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

// Provider config — keys and models are env-overridable; both default models have free tiers.
const GEMINI_KEY = Deno.env.get('GEMINI_API_KEY') ?? '';
const GROQ_KEY = Deno.env.get('GROQ_API_KEY') ?? '';
const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite';
const GROQ_MODEL = Deno.env.get('GROQ_MODEL') ?? 'gpt-oss-120b';
const DEFAULT_DAILY_LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') ?? '20');

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

interface GeneratedWorkflow {
  taskName: string;
  description: string;
  integrations: { name: string; action: string }[];
  steps: { title: string; detail: string }[];
  permissions: string[];
}

interface ProviderResult {
  ok: boolean;
  workflow?: GeneratedWorkflow;
  provider: string;
  model: string;
  error?: string;
  promptTokens?: number;
  completionTokens?: number;
  durationMs: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isGeneratedWorkflow(value: unknown): value is GeneratedWorkflow {
  if (!isRecord(value)) return false;
  const { taskName, description, integrations, steps, permissions } = value;
  if (typeof taskName !== 'string' || !taskName.trim()) return false;
  if (typeof description !== 'string' || !description.trim()) return false;
  if (!Array.isArray(integrations) || !integrations.every(
    (i) => isRecord(i) && typeof i.name === 'string' && typeof i.action === 'string',
  )) return false;
  if (!Array.isArray(steps) || !steps.every(
    (s) => isRecord(s) && typeof s.title === 'string' && typeof s.detail === 'string',
  )) return false;
  if (!Array.isArray(permissions) || !permissions.every((p) => typeof p === 'string')) return false;
  return true;
}

function systemPrompt(): string {
  return [
    'You are AutoPilot AI, a workflow-generation engine for an automation platform.',
    'A user describes an automation task in natural language. Analyse the instructions and produce a structured workflow.',
    'Respond with ONLY a JSON object, no prose, no markdown fences, matching this TypeScript type:',
    `interface GeneratedWorkflow {`,
    `  taskName: string;`,
    `  description: string;`,
    `  integrations: { name: string; action: string }[];`,
    `  steps: { title: string; detail: string }[];`,
    `  permissions: string[];`,
    `}`,
    'Rules:',
    '- taskName: concise, max 6 words.',
    '- description: one sentence describing what the automation accomplishes.',
    '- integrations: every external tool the workflow touches; use empty array if none.',
    '- steps: 3 to 6 ordered execution steps; step 1 is almost always the trigger.',
    '- permissions: minimal permission scopes required, e.g. "read:calendar".',
    'The user may refine an existing workflow; if an existing workflow JSON is provided, apply their change to it.',
  ].join('\n');
}

function userContent(prompt: string, existing: GeneratedWorkflow | null): string {
  if (existing) {
    return `Existing workflow JSON:\n${JSON.stringify(existing)}\n\nUser instruction: ${prompt}`;
  }
  return `User instruction: ${prompt}`;
}

function parseWorkflowText(text: string): GeneratedWorkflow {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, ''));
  } catch {
    throw new Error('The AI response was not valid JSON.');
  }
  if (!isGeneratedWorkflow(parsed)) {
    throw new Error('The AI response was missing required workflow fields.');
  }
  return parsed;
}

function shouldRetry(status: number): boolean {
  // Retry transient failures within the same provider; 4xx client errors are not retried.
  return status >= 500 || status === 408 || status === 429;
}

async function callGemini(
  prompt: string,
  existing: GeneratedWorkflow | null,
): Promise<ProviderResult> {
  const provider = 'gemini';
  if (!GEMINI_KEY) {
    return { ok: false, provider, model: GEMINI_MODEL, error: 'not_configured', durationMs: 0 };
  }

  let lastError = 'Unknown Gemini error.';
  // One retry on transient failures (rate limit / server error / network).
  for (let attempt = 0; attempt < 2; attempt++) {
    const startedAt = Date.now();
    try {
      const res = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'x-goog-api-key': GEMINI_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt() }] },
          contents: [{ role: 'user', parts: [{ text: userContent(prompt, existing) }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
        }),
      });

      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        lastError = `Gemini request failed (${res.status}). ${detail.slice(0, 160)}`;
        if (res.status === 429) lastError = 'Gemini rate limit reached.';
        if (shouldRetry(res.status) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        return {
          ok: false, provider, model: GEMINI_MODEL, error: lastError,
          durationMs: Date.now() - startedAt,
        };
      }

      const data = await res.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        lastError = 'Gemini returned an empty response.';
        return {
          ok: false, provider, model: GEMINI_MODEL, error: lastError,
          promptTokens: data?.usageMetadata?.promptTokenCount,
          completionTokens: data?.usageMetadata?.candidatesTokenCount,
          durationMs: Date.now() - startedAt,
        };
      }

      return {
        ok: true, provider, model: GEMINI_MODEL,
        workflow: parseWorkflowText(text),
        promptTokens: data?.usageMetadata?.promptTokenCount,
        completionTokens: data?.usageMetadata?.candidatesTokenCount,
        durationMs: Date.now() - startedAt,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Gemini network error.';
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
    }
  }
  return { ok: false, provider, model: GEMINI_MODEL, error: lastError, durationMs: 0 };
}

async function callGroq(
  prompt: string,
  existing: GeneratedWorkflow | null,
): Promise<ProviderResult> {
  const provider = 'groq';
  if (!GROQ_KEY) {
    return { ok: false, provider, model: GROQ_MODEL, error: 'not_configured', durationMs: 0 };
  }

  let lastError = 'Unknown Groq error.';
  for (let attempt = 0; attempt < 2; attempt++) {
    const startedAt = Date.now();
    try {
      const res = await fetch(GROQ_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${GROQ_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          model: GROQ_MODEL,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt() },
            { role: 'user', content: userContent(prompt, existing) },
          ],
        }),
      });

      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        lastError = `Groq request failed (${res.status}). ${detail.slice(0, 160)}`;
        if (res.status === 429) lastError = 'Groq rate limit reached.';
        if (shouldRetry(res.status) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        return {
          ok: false, provider, model: GROQ_MODEL, error: lastError,
          durationMs: Date.now() - startedAt,
        };
      }

      const data = await res.json();
      const text: string | undefined = data?.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text.trim()) {
        lastError = 'Groq returned an empty response.';
        return {
          ok: false, provider, model: GROQ_MODEL, error: lastError,
          promptTokens: data?.usage?.prompt_tokens,
          completionTokens: data?.usage?.completion_tokens,
          durationMs: Date.now() - startedAt,
        };
      }

      return {
        ok: true, provider, model: GROQ_MODEL,
        workflow: parseWorkflowText(text),
        promptTokens: data?.usage?.prompt_tokens,
        completionTokens: data?.usage?.completion_tokens,
        durationMs: Date.now() - startedAt,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Groq network error.';
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
    }
  }
  return { ok: false, provider, model: GROQ_MODEL, error: lastError, durationMs: 0 };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function logUsage(
  service: ReturnType<typeof createClient>,
  clientId: string,
  result: ProviderResult,
): Promise<void> {
  await service.from('ai_usage_log').insert({
    client_id: clientId,
    provider: result.provider,
    model: result.model,
    status: result.ok ? 'success' : 'error',
    error_message: result.error ?? null,
    prompt_tokens: result.promptTokens ?? null,
    completion_tokens: result.completionTokens ?? null,
    duration_ms: result.durationMs,
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed.' }, 405);
    }

    const body = await req.json().catch(() => null);
    const action = typeof body?.action === 'string' ? body.action : 'generate';
    const clientId = typeof body?.clientId === 'string' ? body.clientId.slice(0, 64) : '';

    if (!clientId) {
      return json({ error: 'Missing client identifier.' }, 400);
    }

    // service_role client: needed for usage logging, quota checks, and saves on behalf of anonymous users.
    const service = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    if (action === 'save') {
      const wf = body?.workflow;
      if (!isRecord(wf) || typeof wf.id !== 'string' || !Array.isArray(wf.steps)) {
        return json({ error: 'Invalid workflow payload.' }, 400);
      }
      const { data: existingRow } = await service
        .from('ai_workflows')
        .select('id')
        .eq('id', wf.id)
        .eq('client_id', clientId)
        .maybeSingle();
      if (!existingRow) {
        return json({ error: 'Workflow not found for this client.' }, 404);
      }
      const { error: updateError } = await service
        .from('ai_workflows')
        .update({
          task_name: typeof wf.task_name === 'string' ? wf.task_name.slice(0, 200) : undefined,
          description: typeof wf.description === 'string' ? wf.description.slice(0, 2000) : undefined,
          integrations: wf.integrations ?? undefined,
          steps: wf.steps,
          permissions: wf.permissions ?? undefined,
          updated_at: new Date().toISOString(),
        })
        .eq('id', wf.id)
        .eq('client_id', clientId);
      if (updateError) {
        return json({ error: 'Could not save the workflow. Please retry.' }, 500);
      }
      return json({ saved: true });
    }

    // action === 'generate'
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    const existing = body?.existing;
    if (!prompt || prompt.length > 4000) {
      return json({ error: 'Provide a "prompt" string between 1 and 4000 characters.' }, 400);
    }
    if (existing !== null && existing !== undefined && !isGeneratedWorkflow(existing)) {
      return json({ error: '"existing" must be a previously generated workflow object.' }, 400);
    }

    // Per-user daily limit (configurable via ai_rate_limits.daily_limit, default 20/day).
    const { data: limitRow } = await service
      .from('ai_rate_limits')
      .select('daily_limit')
      .eq('client_id', clientId)
      .maybeSingle();
    const dailyLimit = limitRow?.daily_limit ?? DEFAULT_DAILY_LIMIT;

    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const { count } = await service
      .from('ai_usage_log')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .eq('status', 'success')
      .gte('created_at', dayStart.toISOString());

    if ((count ?? 0) >= dailyLimit) {
      return json(
        { error: `Daily generation limit reached (${dailyLimit} per day). The limit resets at midnight UTC.` },
        429,
      );
    }

    // Primary: Gemini. Fallback: Groq when Gemini fails or is rate limited.
    const results: ProviderResult[] = [];
    const geminiResult = await callGemini(prompt, existing ?? null);
    results.push(geminiResult);
    await logUsage(service, clientId, geminiResult);

    let winner: ProviderResult | null = geminiResult.ok ? geminiResult : null;
    if (!winner) {
      const groqResult = await callGroq(prompt, existing ?? null);
      results.push(groqResult);
      await logUsage(service, clientId, groqResult);
      winner = groqResult.ok ? groqResult : null;
    }

    if (!winner || !winner.workflow) {
      const report = results
        .map((r) => `${r.provider}: ${r.error === 'not_configured' ? 'not configured' : r.error ?? 'failed'}`)
        .join(' | ');
      const anyConfigured = GEMINI_KEY || GROQ_KEY;
      return json(
        {
          error: anyConfigured
            ? `Workflow generation failed. ${report}`
            : 'AI service is not configured yet. Add GEMINI_API_KEY (primary) and optionally GROQ_API_KEY (fallback) to the server secrets to enable generation.',
        },
        anyConfigured ? 502 : 503,
      );
    }

    const wf = winner.workflow;
    const { data: saved, error: saveError } = await service
      .from('ai_workflows')
      .insert({
        client_id: clientId,
        task_name: wf.taskName,
        description: wf.description,
        integrations: wf.integrations,
        steps: wf.steps,
        permissions: wf.permissions,
        source_prompt: prompt,
      })
      .select()
      .maybeSingle();

    if (saveError || !saved) {
      return json({ error: 'Generated the workflow but could not save it. Please retry.' }, 500);
    }

    return json({ workflow: saved, provider: winner.provider, model: winner.model });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return json({ error: message }, 500);
  }
});
