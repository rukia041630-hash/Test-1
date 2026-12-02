import { useState } from 'react';
import { Link } from './Link';
import { Logo } from './Logo';
import { useRouter } from '../router';
import { demoUser } from '../data/demo';
import { Menu, X } from 'lucide-react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/builder', label: 'Builder' },
  { to: '/pricing', label: 'Pricing' },
];

export function Navbar() {
  const { route } = useRouter();
  const [open, setOpen] = useState(false);

  const isActive = (to: string) => route === to;

  return (
    <header className="sticky top-0 z-50 glass border-b border-white/8">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded-lg px-4 py-2 text-sm transition-colors ${
                isActive(item.to) ? 'text-white bg-white/8' : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-white">
              {demoUser.initials}
            </span>
            <span className="text-xs text-slate-300">
              <span className="font-semibold text-white">{demoUser.credits}</span> credits
            </span>
          </div>

          <button
            className="rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-white/8 bg-surface-900 px-4 pb-4 pt-2 md:hidden animate-fade-in">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-4 py-3 text-sm ${
                isActive(item.to) ? 'bg-white/8 text-white' : 'text-slate-300'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-2 flex items-center gap-2.5 border-t border-white/8 px-4 pt-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-white">
              {demoUser.initials}
            </span>
            <div>
              <p className="text-sm font-medium text-white">{demoUser.name}</p>
              <p className="text-xs text-slate-400">{demoUser.credits} credits · {demoUser.plan} plan</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
