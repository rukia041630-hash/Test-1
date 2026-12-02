import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SectionHeading } from '../components/SectionHeading';
import { Link } from '../components/Link';
import { suggestedPrompts } from '../data/demo';
import { Bot, Workflow as WorkflowIcon, Zap, Clock, ShieldCheck, Plug2, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

const features = [
  {
    icon: Bot,
    title: 'Natural Language Automation',
    desc: 'Describe what you want in plain English. AutoPilot turns your words into a working workflow in seconds.',
  },
  {
    icon: WorkflowIcon,
    title: 'Visual Workflow Builder',
    desc: 'Every step is editable. Refine triggers, actions, and AI steps with a chat-guided builder.',
  },
  {
    icon: Plug2,
    title: '80+ Integrations',
    desc: 'Connect Slack, Gmail, Notion, CRMs, and more. Your tools, finally talking to each other.',
  },
  {
    icon: Clock,
    title: 'Runs 24/7',
    desc: 'Schedules, webhooks, or event triggers — your automations keep running while you sleep.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise-grade Security',
    desc: 'SOC 2 Type II, encryption at rest, and granular permissions on every credential.',
  },
  {
    icon: Zap,
    title: 'Credit-based Pricing',
    desc: 'Only pay for what you run. One credit per step execution — no seats, no surprises.',
  },
];

const stats = [
  { value: '12M+', label: 'Tasks automated' },
  { value: '99.9%', label: 'Uptime' },
  { value: '80+', label: 'Integrations' },
  { value: '4.9/5', label: 'Customer rating' },
];

export function Landing() {
  const [prompt, setPrompt] = useState('');

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-hero-glow">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:pb-28">
          <div className="mx-auto max-w-3xl text-center animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-medium text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              The AI automation platform
            </span>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-6xl">
              Automate Anything <span className="text-gradient">With AI</span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-400">
              Describe a task in plain language. AutoPilot builds, runs, and monitors the workflow for you — no
              code, no complexity.
            </p>

            <div className="mx-auto mt-10 max-w-xl">
              <div className="rounded-2xl border border-white/10 bg-surface-850/90 p-2 shadow-card backdrop-blur transition-colors focus-within:border-brand-500/50">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={2}
                  placeholder="Describe your task… e.g. 'Every morning, summarize my new emails and post them to Slack'"
                  className="w-full resize-none bg-transparent px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
                <div className="flex items-center justify-between px-2 pb-1">
                  <span className="hidden text-xs text-slate-500 sm:block">Free · No credit card required</span>
                  <Link to="/builder" className="contents">
                    <Button className="w-full sm:w-auto" disabled={!prompt.trim()} title={prompt.trim() ? '' : 'Describe a task first'}>
                      Generate workflow
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {suggestedPrompts.map((p) => (
                  <button
                    key={p}
                    onClick={() => setPrompt(p)}
                    className="max-w-full truncate rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-400 transition-colors hover:border-brand-500/40 hover:text-white"
                  >
                    {p.length > 48 ? p.slice(0, 48) + '…' : p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-white/8 bg-surface-900/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-display text-2xl font-bold text-white sm:text-3xl">{s.value}</p>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <SectionHeading
          eyebrow="Features"
          title={<>Everything you need to <span className="text-gradient">put work on autopilot</span></>}
          subtitle="From one-off tasks to always-on operations, AutoPilot handles the busywork end to end."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Card key={f.title} hover className="p-6 animate-fade-up" >
              <div style={{ animationDelay: `${i * 60}ms` }}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-500/25 bg-brand-500/10">
                  <f.icon className="h-5 w-5 text-brand-300" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-white/8 bg-surface-900/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
          <SectionHeading eyebrow="How it works" title="From sentence to system in three steps" />
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {[
              { n: '01', t: 'Describe the task', d: 'Type what you want automated, in any language, with any level of detail.' },
              { n: '02', t: 'Review the workflow', d: 'AutoPilot drafts the steps. Edit triggers, actions, and logic in the builder.' },
              { n: '03', t: 'Run and relax', d: 'Save it, run it on demand, or let it trigger itself. You get notified of every result.' },
            ].map((s) => (
              <div key={s.n} className="relative">
                <span className="font-mono text-sm text-brand-400">{s.n}</span>
                <h3 className="mt-3 font-display text-xl font-semibold text-white">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <Card className="relative overflow-hidden bg-hero-glow p-10 text-center sm:p-16">
          <h2 className="mx-auto max-w-lg font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Stop doing the same thing twice
          </h2>
          <p className="mx-auto mt-4 max-w-md text-slate-400">
            Join thousands of teams already running their busywork on AutoPilot.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/dashboard">
              <Button className="w-full sm:w-auto">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button variant="secondary" className="w-full sm:w-auto">
                View Pricing
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
            {['No credit card required', '200 free credits included', 'Cancel anytime'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                {t}
              </span>
            ))}
          </div>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
          <p>© 2026 AutoPilot AI. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/pricing" className="hover:text-white">Pricing</Link>
            <Link to="/dashboard" className="hover:text-white">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
