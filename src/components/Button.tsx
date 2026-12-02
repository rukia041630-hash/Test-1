import { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

const styles: Record<Variant, string> = {
  primary:
    'bg-brand-gradient text-white font-semibold shadow-glow-sm hover:shadow-glow hover:brightness-110 active:scale-[0.98]',
  secondary:
    'bg-white/5 text-slate-100 border border-white/10 hover:bg-white/10 hover:border-white/20 active:scale-[0.98]',
  ghost: 'text-slate-300 hover:text-white hover:bg-white/5 active:scale-[0.98]',
};

export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
