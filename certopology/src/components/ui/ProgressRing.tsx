import React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
}

export function ProgressRing({
  percent,
  size = 64,
  strokeWidth = 5,
  label,
  sublabel,
  className,
  trackClassName,
  indicatorClassName,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={sublabel ? `${sublabel}: ${clamped}%` : `${clamped}% complete`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={cn(
            'stroke-zinc-200 dark:stroke-zinc-800',
            trackClassName
          )}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={cn(
            'stroke-blue-600 dark:stroke-blue-500 transition-[stroke-dashoffset] duration-500 ease-out',
            indicatorClassName
          )}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xs font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel ? (
          <span className="mt-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400 leading-none">
            {sublabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}
