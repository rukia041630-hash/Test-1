import { Card } from '../components/Card';
import { Link } from '../components/Link';
import { RunStatusBadge, StatusBadge } from '../components/StatusBadge';
import { demoExecutions, demoUser, demoWorkflows } from '../data/demo';
import { Activity, Coins, Plus, UserRound, Workflow as WorkflowIcon, ArrowRight, Clock3, TrendingUp } from 'lucide-react';

const stats = [
  { icon: WorkflowIcon, label: 'My Workflows', value: String(demoWorkflows.length), sub: '2 active, 1 paused, 1 draft' },
  { icon: Activity, label: 'Runs this week', value: '341', sub: '+18% vs last week' },
  { icon: Coins, label: 'AI Credits', value: String(demoUser.credits), sub: `Renews ${demoUser.renewDate}` },
  { icon: TrendingUp, label: 'Success rate', value: '98.6%', sub: 'Across all workflows' },
];

export function Dashboard() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {demoUser.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-400">Here is what your automations have been doing.</p>
        </div>
        <Link to="/builder">
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all hover:shadow-glow hover:brightness-110 active:scale-[0.98] sm:w-auto">
            <Plus className="h-4 w-4" />
            Create Automation
          </button>
        </Link>
      </div>

      {/* Profile strip */}
      <Card className="mt-6 flex items-center gap-4 p-4 sm:p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-sm font-bold text-white">
          {demoUser.initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-medium text-white">
            <UserRound className="h-4 w-4 text-slate-500 sm:hidden" />
            {demoUser.name}
          </p>
          <p className="truncate text-xs text-slate-500">{demoUser.email}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-white">{demoUser.credits} / {demoUser.creditsTotal}</p>
          <p className="text-xs text-slate-500">credits · {demoUser.plan} plan</p>
        </div>
      </Card>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} hover className="p-4 sm:p-5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-500/25 bg-brand-500/10">
              <s.icon className="h-4 w-4 text-brand-300" />
            </span>
            <p className="mt-3 font-display text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs font-medium text-slate-300">{s.label}</p>
            <p className="mt-1 text-xs text-slate-500">{s.sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        {/* Workflows */}
        <div className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">My Workflows</h2>
            <Link to="/builder" className="text-xs font-medium text-brand-300 hover:text-brand-400">
              New workflow
            </Link>
          </div>

          <div className="space-y-3">
            {demoWorkflows.map((wf) => (
              <Card key={wf.id} hover className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-medium text-white">{wf.name}</h3>
                      <StatusBadge status={wf.status} />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">{wf.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5" />
                        {wf.updatedAt}
                      </span>
                      <span>{wf.runs} runs</span>
                      <span>{wf.successRate}% success</span>
                    </div>
                  </div>
                  <Link to="/builder" className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-white/5 hover:text-white" aria-label={`Open ${wf.name}`}>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Executions */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Recent Executions</h2>
          </div>

          <Card className="divide-y divide-white/5">
            {demoExecutions.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{ex.workflowName}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {ex.time} · {ex.duration} · {ex.creditsUsed} credit{ex.creditsUsed !== 1 ? 's' : ''}
                  </p>
                </div>
                <RunStatusBadge status={ex.status} />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
