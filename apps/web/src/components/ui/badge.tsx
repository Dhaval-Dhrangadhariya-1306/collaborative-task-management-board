import type { TaskPriority, TaskStatus } from '@taskboard/shared';
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from '@taskboard/shared';
import { cn } from '@/lib/utils';

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-sky-50 text-sky-700 border-sky-200',
  HIGH: 'bg-amber-50 text-amber-700 border-amber-200',
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  OPEN: 'bg-slate-100 text-slate-700 border-slate-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  BLOCKED: 'bg-rose-50 text-rose-700 border-rose-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const STATUS_DOT_STYLES: Record<TaskStatus, string> = {
  OPEN: 'bg-slate-400',
  IN_PROGRESS: 'bg-indigo-500',
  BLOCKED: 'bg-rose-500',
  COMPLETED: 'bg-emerald-500',
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        PRIORITY_STYLES[priority],
        className,
      )}
    >
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium',
        STATUS_STYLES[status],
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT_STYLES[status])} />
      {TASK_STATUS_LABELS[status]}
    </span>
  );
}
