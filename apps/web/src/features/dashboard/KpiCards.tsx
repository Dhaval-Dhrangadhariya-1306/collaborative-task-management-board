import { AlertTriangle, CheckCircle2, CircleDot, Clock, ListTodo } from 'lucide-react';
import type { DashboardStats } from '@taskboard/shared';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function KpiCards({
  stats,
  isLoading,
}: {
  stats?: DashboardStats;
  isLoading: boolean;
}) {
  const items = [
    {
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      icon: ListTodo,
      iconTone: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Open Tasks',
      value: stats?.openTasks ?? 0,
      icon: CircleDot,
      iconTone: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'In Progress',
      value: stats?.inProgressTasks ?? 0,
      icon: Clock,
      iconTone: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Completed',
      value: stats?.completedTasks ?? 0,
      icon: CheckCircle2,
      iconTone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Overdue',
      value: stats?.overdueTasks ?? 0,
      icon: AlertTriangle,
      iconTone: 'bg-rose-50 text-rose-700',
      highlight: (stats?.overdueTasks ?? 0) > 0,
    },
  ];

  return (
    <section aria-label="Dashboard statistics" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{item.label}</span>
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg',
                  item.iconTone,
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              {isLoading ? (
                <div className="h-8 w-14 animate-pulse rounded bg-slate-100" />
              ) : (
                <p
                  className={cn(
                    'text-2xl font-semibold tracking-tight',
                    item.highlight ? 'text-rose-600' : 'text-slate-900',
                  )}
                >
                  {item.value}
                </p>
              )}
            </div>
          </Card>
        );
      })}
    </section>
  );
}
