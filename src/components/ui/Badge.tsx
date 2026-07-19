import React from 'react';
import { cn } from '../../lib/helpers';

interface BadgeProps {
  className?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md';
}

export function Badge({ className, children, size = 'md' }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 font-medium rounded-full',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
      className
    )}>
      {children}
    </span>
  );
}

interface DotBadgeProps {
  bg: string;
  text: string;
  dot: string;
  label: string;
  size?: 'sm' | 'md';
}

export function DotBadge({ bg, text, dot, label, size = 'md' }: DotBadgeProps) {
  return (
    <Badge className={cn(bg, text)} size={size}>
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dot)} />
      {label}
    </Badge>
  );
}
