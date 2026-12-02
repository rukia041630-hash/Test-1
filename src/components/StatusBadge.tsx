import { BadgeCheck, PauseCircle, CircleDashed } from 'lucide-react';
import { WorkflowStatus } from '../data/demo';

export function StatusBadge({ status }: { status: WorkflowStatus }) {
  const map = {
    active: { icon: BadgeCheck, label: 'Active', cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
    paused: { icon: PauseCircle, label: 'Paused', cls: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
    draft: { icon: CircleDashed, label: 'Draft', cls: 'text-slate-400 bg-white/5 border-white/10' },
  } as const;

  const { icon: Icon, label, cls } = map[status];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function RunStatusBadge({ status }: { status: 'success' | 'running' | 'failed' }) {
  const map = {
    success: { label: 'Success', cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
    running: { label: 'Running', cls: 'text-sky-400 bg-sky-400/10 border-sky-400/20' },
    failed: { label: 'Failed', cls: 'text-rose-400 bg-rose-400/10 border-rose-400/20' },
  } as const;

  const { label, cls } = map[status];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === 'running' ? 'animate-pulse' : ''}`} />
      {label}
    </span>
  );
}
