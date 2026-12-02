import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className = '', hover = false }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/8 bg-surface-850 bg-card-sheen ${
        hover ? 'transition-all duration-300 hover:border-brand-500/40 hover:shadow-glow-sm' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
