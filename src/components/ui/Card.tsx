import type { ReactNode, HTMLAttributes } from 'react';
import { cn } from '../../lib/helpers';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: boolean;
}

export function Card({
  children,
  className,
  padding = true,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200 shadow-sm',
        padding ? 'p-5' : '',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}


interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export function CardHeader({
  children,
  className,
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 pb-4 border-b border-slate-100',
        className
      )}
    >
      {children}
    </div>
  );
}