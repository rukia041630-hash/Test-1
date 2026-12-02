import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface WorkflowIntegration {
  name: string;
  action: string;
}

export interface WorkflowStepDef {
  title: string;
  detail: string;
}

export interface GeneratedWorkflow {
  id: string;
  task_name: string;
  description: string;
  integrations: WorkflowIntegration[];
  steps: WorkflowStepDef[];
  permissions: string[];
  source_prompt: string;
  created_at: string;
}

const CLIENT_ID_STORAGE_KEY = 'autopilot_client_id';

// Anonymous per-browser identifier. The edge function uses it for usage
// tracking and per-user daily limits until real authentication exists.
export function getClientId(): string {
  let id = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, id);
  }
  return id;
}

async function callEdgeFunction(body: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(`${supabaseUrl}/functions/v1/generate-workflow`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${supabaseAnonKey}`,
      apikey: supabaseAnonKey,
    },
    body: JSON.stringify({ ...body, clientId: getClientId() }),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed (${response.status}). Please try again.`;
    throw new Error(message);
  }

  return payload;
}

export async function generateWorkflow(
  prompt: string,
  existing: GeneratedWorkflow | null,
): Promise<{ workflow: GeneratedWorkflow; provider: string }> {
  const payload = await callEdgeFunction({ action: 'generate', prompt, existing });

  const workflow = (payload as { workflow?: unknown })?.workflow;
  if (
    !workflow ||
    typeof (workflow as GeneratedWorkflow).task_name !== 'string' ||
    !Array.isArray((workflow as GeneratedWorkflow).steps) ||
    !Array.isArray((workflow as GeneratedWorkflow).integrations) ||
    !Array.isArray((workflow as GeneratedWorkflow).permissions)
  ) {
    throw new Error('Received an unexpected response from the AI service.');
  }

  return {
    workflow: workflow as GeneratedWorkflow,
    provider: String((payload as { provider?: unknown })?.provider ?? 'gemini'),
  };
}

export async function saveWorkflow(workflow: GeneratedWorkflow, steps: WorkflowStepDef[]): Promise<void> {
  await callEdgeFunction({
    action: 'save',
    workflow: {
      id: workflow.id,
      task_name: workflow.task_name,
      description: workflow.description,
      integrations: workflow.integrations,
      steps,
      permissions: workflow.permissions,
    },
  });
}
