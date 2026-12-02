import { Link } from '@tanstack/react-router';
import { Calendar, GripVertical, User as UserIcon } from 'lucide-react';
import type { Task, TaskStatus } from '@taskboard/shared';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '@taskboard/shared';
import { Avatar } from '@/components/ui/avatar';
import { PriorityBadge } from '@/components/ui/badge';
import { cn, formatShortDate, isTaskOverdue } from '@/lib/utils';

export interface TaskCardProps {
  task: Task;
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  isUpdating?: boolean;
  draggable?: boolean;
}

export function TaskCard({
  task,
  onStatusChange,
  isUpdating = false,
  draggable = true,
}: TaskCardProps) {
  const overdue = isTaskOverdue(task.dueDate, task.status);

  return (
    <article
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={cn(
        'group rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-colors hover:border-slate-300',
        isUpdating && 'opacity-70',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <PriorityBadge priority={task.priority} />
        <div className="flex items-center gap-1 text-slate-300">
          {draggable ? (
            <GripVertical
              className="h-4 w-4 cursor-grab opacity-0 transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
          ) : null}
        </div>
      </div>

      <Link
        to="/tasks/$taskId"
        params={{ taskId: task.id }}
        className="mt-2.5 block text-sm font-semibold text-slate-900 hover:text-indigo-600"
      >
        {task.title}
      </Link>

      {task.description ? (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {task.description}
        </p>
      ) : null}

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          {task.assignee ? (
            <>
              <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="xs" />
              <span className="truncate text-xs font-medium text-slate-600">
                {task.assignee.name}
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <UserIcon className="h-3.5 w-3.5" />
              Unassigned
            </span>
          )}
        </div>

        {task.dueDate ? (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium',
              overdue ? 'bg-rose-50 text-rose-700' : 'text-slate-500',
            )}
          >
            <Calendar className="h-3 w-3" />
            {formatShortDate(task.dueDate)}
          </span>
        ) : null}
      </div>

      <div className="mt-3">
        <label htmlFor={`status-${task.id}`} className="sr-only">
          Change status for {task.title}
        </label>
        <select
          id={`status-${task.id}`}
          aria-label={`Status for ${task.title}`}
          value={task.status}
          disabled={isUpdating}
          onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
          className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none"
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {TASK_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
