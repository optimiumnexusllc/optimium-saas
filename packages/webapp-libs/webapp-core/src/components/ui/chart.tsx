import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { cn } from '../../lib/utils';

// Re-export recharts components for convenience
export {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
};

// Shades of the brand colour: they follow the theme, and scripts/brand/apply.py when it changes the colour
export const chartColors = {
  primary: 'hsl(var(--primary))',
  primaryStrong: 'hsl(var(--primary) / 0.7)',
  primaryMedium: 'hsl(var(--primary) / 0.45)',
  primaryLight: 'hsl(var(--primary) / 0.25)',
  secondary: 'hsl(var(--secondary))',
  accent: 'hsl(var(--accent))',
  muted: 'hsl(var(--muted))',
  destructive: 'hsl(var(--destructive))',
};

// Custom tooltip content component with shadcn styling
type ChartTooltipPayloadItem = {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: Record<string, unknown>;
};

type ChartTooltipContentProps = {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string | number;
  formatter?: (value: number | undefined, name?: string) => string;
  labelFormatter?: (label: string) => string;
  title?: string;
  showTotal?: boolean;
};

const ChartTooltipContent = ({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
  title,
  showTotal,
}: ChartTooltipContentProps) => {
  if (!active || !payload?.length) return null;

  const total = showTotal ? payload.reduce((sum, entry) => sum + (entry.value || 0), 0) : null;

  return (
    <div className="min-w-[160px] overflow-hidden rounded-md border border-border bg-popover shadow-lg">
      {/* Header with gradient accent */}
      {(title || label) && (
        <div className="border-b border-border bg-muted/50 px-3 py-2">
          {title && (
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
          )}
          {label && (
            <p className="text-sm font-semibold text-foreground">
              {labelFormatter ? labelFormatter(String(label)) : label}
            </p>
          )}
        </div>
      )}

      {/* Data rows */}
      <div className="space-y-1 px-3 py-2">
        {payload.map((entry: ChartTooltipPayloadItem, index: number) => {
          const hasColor = entry.color && !entry.color.startsWith('url(');
          return (
            <div key={index} className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                {hasColor && (
                  <div
                    className="h-2 w-2 shrink-0 rounded-sm"
                    style={{ backgroundColor: entry.color }}
                  />
                )}
                <span className="text-xs text-muted-foreground">{entry.name}</span>
              </div>
              <span className="text-xs font-semibold tabular-nums text-foreground">
                {formatter ? formatter(entry.value, entry.name) : entry.value}
              </span>
            </div>
          );
        })}
      </div>

      {/* Total row */}
      {showTotal && total !== null && (
        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">Total</span>
          <span className="text-sm font-bold tabular-nums text-foreground">{total}</span>
        </div>
      )}
    </div>
  );
};

// Wrapper component that uses recharts Tooltip with our custom content
type ChartTooltipWrapperProps = {
  formatter?: (value: number | undefined, name?: string) => string;
  labelFormatter?: (label: string) => string;
  title?: string;
  showTotal?: boolean;
};

export const ChartTooltip = ({ formatter, labelFormatter, title, showTotal }: ChartTooltipWrapperProps) => (
  <Tooltip
    cursor={{ fill: 'hsl(var(--muted) / 0.2)' }}
    wrapperStyle={{ outline: 'none', zIndex: 50 }}
    content={({ active, payload, label }) => (
      <ChartTooltipContent
        active={active}
        payload={payload as ChartTooltipPayloadItem[]}
        label={label}
        formatter={formatter}
        labelFormatter={labelFormatter}
        title={title}
        showTotal={showTotal}
      />
    )}
  />
);

// Stat card component for dashboard
type StatCardProps = {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
};

export const StatCard = ({ title, value, description, icon, trend, className }: StatCardProps) => (
  <div
    className={cn(
      'group relative overflow-hidden rounded-xl border bg-card p-6 shadow-sm',
      className
    )}
  >
    <div className="relative">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <p className="text-3xl font-bold tracking-tight">{value}</p>
        {trend && (
          <span
            className={cn('flex items-center text-sm font-medium', {
              'text-emerald-600 dark:text-emerald-400': trend.isPositive,
              'text-rose-600 dark:text-rose-400': !trend.isPositive,
            })}
          >
            <span className="mr-0.5">{trend.isPositive ? '↑' : '↓'}</span>
            {Math.abs(trend.value)}%
          </span>
        )}
      </div>
      {description && <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>}
    </div>
  </div>
);

// Chart container with consistent styling
type ChartContainerProps = {
  children: React.ReactNode;
  title?: string;
  description?: string;
  className?: string;
  action?: React.ReactNode;
};

export const ChartContainer = ({ children, title, description, className, action }: ChartContainerProps) => (
  <div className={cn('rounded-xl border bg-card shadow-sm', className)}>
    {(title || description || action) && (
      <div className="flex items-start justify-between border-b px-6 py-4">
        <div>
          {title && <h3 className="text-base font-semibold leading-none tracking-tight">{title}</h3>}
          {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
    )}
    <div className="p-6">{children}</div>
  </div>
);

// Empty state for charts
type ChartEmptyStateProps = {
  message?: string;
  className?: string;
};

export const ChartEmptyState = ({ message = 'No data available', className }: ChartEmptyStateProps) => (
  <div className={cn('flex h-48 items-center justify-center text-sm text-muted-foreground', className)}>{message}</div>
);

// Chart legend item
type ChartLegendItemProps = {
  color: string;
  label: string;
  value?: string | number;
};

export const ChartLegendItem = ({ color, label, value }: ChartLegendItemProps) => (
  <div className="flex items-center gap-2">
    <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
    <span className="text-sm text-muted-foreground">{label}</span>
    {value !== undefined && <span className="ml-auto text-sm font-medium tabular-nums">{value}</span>}
  </div>
);

// Axis styling defaults
export const axisDefaults = {
  tick: { fill: 'hsl(var(--muted-foreground))', fontSize: 12 },
  axisLine: { stroke: 'hsl(var(--border))' },
  tickLine: { stroke: 'hsl(var(--border))' },
};

// Grid styling defaults
export const gridDefaults = {
  strokeDasharray: '4 4',
  stroke: 'hsl(var(--border))',
  strokeOpacity: 0.5,
};
