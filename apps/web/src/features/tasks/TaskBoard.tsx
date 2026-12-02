import { useState } from 'react';
import type { Task, TaskStatus } from '@taskboard/shared';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '@taskboard/shared';
import { cn } from '@/lib/utils';
import { TaskCard } from './TaskCard';

const COLUMN_ACCENTS: Record<TaskStatus, string> = {
  OPEN: 'bg-slate-400',
  IN_PROGRESS: 'bg-indigo-500',
  BLOCKED: 'bg-rose-500',
  COMPLETED: 'bg-emerald-500',
};

export function TaskBoard({
  tasks,
  onStatusChange,
  updatingTaskId,
}: {
  tasks: Task[];
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  updatingTaskId?: string | null;
}) {
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const grouped: Record<TaskStatus, Task[]> = {
    OPEN: [],
    IN_PROGRESS: [],
    BLOCKED: [],
    COMPLETED: [],
  };

  for (const task of tasks) {
    grouped[task.status].push(task);
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => {
        const columnTasks = grouped[status];
        const isDropTarget = dragOverStatus === status;

        return (
          <section
            key={status}
            aria-label={`${TASK_STATUS_LABELS[status]} column`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverStatus !== status) {
                setDragOverStatus(status);
              }
            }}
            onDragLeave={() => {
              if (dragOverStatus === status) {
                setDragOverStatus(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverStatus(null);
              const taskId = e.dataTransfer.getData('text/plain');
              if (!taskId) return;
              const draggedTask = tasks.find((t) => t.id === taskId);
              if (draggedTask && draggedTask.status !== status) {
                onStatusChange(taskId, status);
              }
            }}
            className={cn(
              'flex min-h-[320px] flex-col rounded-xl border border-slate-200/80 bg-slate-100/60 p-3 transition-colors',
              isDropTarget && 'border-indigo-400 bg-indigo-50/50',
            )}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={cn('h-2 w-2 rounded-full', COLUMN_ACCENTS[status])} />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  {TASK_STATUS_LABELS[status]}
                </h2>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                {columnTasks.length}
              </span>
            </header>

            <div className="flex flex-1 flex-col gap-3">
              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white/50 p-4 text-center text-xs text-slate-400">
                  No tasks in {TASK_STATUS_LABELS[status].toLowerCase()}
                </div>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onStatusChange={onStatusChange}
                    isUpdating={updatingTaskId === task.id}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
