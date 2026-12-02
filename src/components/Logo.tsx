import { Link } from './Link';
import { Zap } from 'lucide-react';

export function Logo({ to = '/', size = 'md' }: { to?: string; size?: 'md' | 'lg' }) {
  const icon = size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const text = size === 'lg' ? 'text-2xl' : 'text-lg';
  const box = size === 'lg' ? 'h-10 w-10' : 'h-9 w-9';

  return (
    <Link to={to} className="flex items-center gap-2.5 group">
      <span
        className={`${icon} ${box} rounded-xl bg-brand-gradient flex items-center justify-center shadow-glow-sm transition-transform group-hover:scale-105`}
      >
        <Zap className="h-5 w-5 text-white" strokeWidth={2.5} />
      </span>
      <span className={`font-display font-700 ${text} font-bold text-white tracking-tight`}>
        AutoPilot<span className="text-gradient"> AI</span>
      </span>
    </Link>
  );
}
