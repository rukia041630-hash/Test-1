import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { demoUser } from '../data/demo';
import { generateWorkflow, saveWorkflow, type GeneratedWorkflow } from '../lib/supabase';
import {
  Send, Sparkles, Save, ChevronDown, ChevronUp, Bot, User, RotateCcw, Coins,
  Plug2, ShieldCheck, AlertCircle, CheckCircle2, Loader2,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

let idCounter = 0;
const nextId = () => `gen-${++idCounter}`;

const EXAMPLE_PROMPT =
  'When I get a new Stripe payment, add the customer to my Mailchimp list and notify #wins in Slack';

export function Builder() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-0',
      role: 'assistant',
      text: 'Hi! Describe the automation you want to build — the more detail, the better. I will turn it into a structured workflow you can edit, then save.',
    },
  ]);
  const [input, setInput] = useState('');
  const [workflow, setWorkflow] = useState<GeneratedWorkflow | null>(null);
  const [provider, setProvider] = useState<string>('');
  const [steps, setSteps] = useState<{ title: string; detail: string }[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  const applyWorkflow = (wf: GeneratedWorkflow, prov: string) => {
    setWorkflow(wf);
    setProvider(prov);
    setSteps(wf.steps.map((s) => ({ title: s.title, detail: s.detail })));
    setSaved(false);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || thinking) return;

    setInput('');
    setError(null);
    setMessages((m) => [...m, { id: nextId(), role: 'user', text }]);
    setThinking(true);

    try {
      const { workflow: wf, provider: prov } = await generateWorkflow(text, workflow);
      applyWorkflow(wf, prov);
      setMessages((m) => [
        ...m,
        {
          id: nextId(),
          role: 'assistant',
          text: `I analysed your instruction and drafted "${wf.task_name}". ${wf.description} You can edit any step, then save the workflow.`,
        },
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong generating your workflow.';
      setError(message);
      setMessages((m) => [
        ...m,
        {
          id: nextId(),
          role: 'assistant',
          text: 'I ran into a problem generating that workflow. The error details are shown below the chat.',
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const updateStep = (index: number, field: 'title' | 'detail', value: string) => {
    setSteps((s) => s.map((st, i) => (i === index ? { ...st, [field]: value } : st)));
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((s) => {
      const copy = [...s];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const save = async () => {
    if (!workflow) return;
    setSaved(true);
    try {
      await saveWorkflow(workflow, steps);
    } catch {
      setSaved(false);
      setError('Could not save the workflow. Please retry.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">Workflow Builder</h1>
          <p className="mt-1 text-sm text-slate-400">Chat your automation into existence, step by step.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            <Coins className="h-3.5 w-3.5 text-brand-300" />
            {demoUser.credits} credits
          </span>
          <Button onClick={save} disabled={!workflow || saved} className="flex-1 sm:flex-none">
            {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? 'Saved' : 'Save'}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Chat panel */}
        <Card className="flex h-[32rem] flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/8 px-4 py-3">
            <Sparkles className="h-4 w-4 text-brand-300" />
            <span className="text-sm font-medium text-white">Chat with AutoPilot</span>
          </div>

          <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    m.role === 'assistant' ? 'bg-brand-gradient' : 'bg-white/10'
                  }`}
                >
                  {m.role === 'assistant' ? <Bot className="h-4 w-4 text-white" /> : <User className="h-4 w-4 text-slate-300" />}
                </span>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'assistant'
                      ? 'rounded-tl-sm bg-white/5 text-slate-200'
                      : 'rounded-tr-sm border border-brand-500/30 bg-brand-500/20 text-white'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {thinking && (
              <div className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-gradient">
                  <Bot className="h-4 w-4 text-white" />
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-white/5 px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-2 w-2 animate-bounce rounded-full bg-brand-300"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {error && (
            <div className="mx-3 mb-2 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p className="text-xs leading-relaxed text-rose-200">{error}</p>
            </div>
          )}

          <div className="border-t border-white/8 p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={1}
                placeholder="Describe your automation…"
                className="max-h-32 flex-1 resize-none rounded-xl border border-white/10 bg-surface-900 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none"
              />
              <button
                onClick={() => void send()}
                disabled={!input.trim() || thinking}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow-sm transition-all hover:brightness-110 disabled:opacity-40"
                aria-label="Send message"
              >
                {thinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </Card>

        {/* Workflow panel */}
        <Card className="flex h-[32rem] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
            <span className="text-sm font-medium text-white">Workflow</span>
            {workflow && <span className="text-xs text-slate-500">{steps.length} steps</span>}
          </div>

          {!workflow ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-500/25 bg-brand-500/10">
                <Sparkles className="h-5 w-5 text-brand-300" />
              </span>
              <p className="max-w-xs text-sm text-slate-400">
                Your AI-generated workflow will appear here. Send a message to get started.
              </p>
              <Button variant="ghost" className="mt-2" onClick={() => setInput(EXAMPLE_PROMPT)}>
                <RotateCcw className="h-4 w-4" />
                Try an example prompt
              </Button>
            </div>
          ) : (
            <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">{workflow.task_name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{workflow.description}</p>
                {provider && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-slate-400">
                    Generated with {provider === 'groq' ? 'Groq (fallback)' : 'Gemini'}
                  </p>
                )}
              </div>

              {workflow.integrations.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Plug2 className="h-3.5 w-3.5" />
                    Required integrations
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {workflow.integrations.map((intg, i) => (
                      <span
                        key={`${intg.name}-${i}`}
                        className="rounded-full border border-accent-500/30 bg-accent-500/10 px-3 py-1 text-xs text-accent-300"
                      >
                        {intg.name} · {intg.action}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {workflow.permissions.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Required permissions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {workflow.permissions.map((perm, i) => (
                      <span
                        key={`${perm}-${i}`}
                        className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 font-mono text-xs text-amber-200"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {steps.map((step, i) => (
                  <div key={`${i}-${step.title}`}>
                    <div className="rounded-xl border border-white/10 bg-surface-900 transition-colors hover:border-brand-500/40">
                      <div className="flex items-center gap-2 px-3 py-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-500/15 font-mono text-xs text-brand-300">
                          {i + 1}
                        </span>
                        {editingId === i ? (
                          <input
                            value={step.title}
                            onChange={(e) => updateStep(i, 'title', e.target.value)}
                            onBlur={() => setEditingId(null)}
                            autoFocus
                            className="min-w-0 flex-1 rounded-md border border-brand-500/40 bg-surface-800 px-2 py-1 text-sm font-medium text-white focus:outline-none"
                          />
                        ) : (
                          <button
                            onClick={() => setEditingId(i)}
                            className="min-w-0 flex-1 truncate text-left text-sm font-medium text-white"
                          >
                            {step.title}
                          </button>
                        )}
                        <div className="flex shrink-0 items-center">
                          <button
                            onClick={() => moveStep(i, -1)}
                            disabled={i === 0}
                            className="rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-white disabled:opacity-30"
                            aria-label="Move step up"
                          >
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => moveStep(i, 1)}
                            disabled={i === steps.length - 1}
                            className="rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-white disabled:opacity-30"
                            aria-label="Move step down"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <textarea
                        value={step.detail}
                        onChange={(e) => updateStep(i, 'detail', e.target.value)}
                        rows={2}
                        className="w-full resize-none bg-transparent px-3 pb-3 pl-11 text-xs leading-relaxed text-slate-400 focus:text-slate-200 focus:outline-none"
                      />
                    </div>
                    {i < steps.length - 1 && (
                      <div className="mx-auto h-3 w-px bg-gradient-to-b from-brand-500/50 to-accent-500/50" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
