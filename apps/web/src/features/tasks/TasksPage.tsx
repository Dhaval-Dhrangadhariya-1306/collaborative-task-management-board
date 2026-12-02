import { Link, useNavigate } from '@tanstack/react-router';
import { Calendar, ChevronLeft, ChevronRight, Kanban, List, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TaskStatus } from '@taskboard/shared';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '@taskboard/shared';
import { Avatar } from '@/components/ui/avatar';
import { PriorityBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/states';
import { useActiveMember } from '@/hooks/useActiveMember';
import { useDebounce } from '@/hooks/useDebounce';
import { useTasksQuery, useUpdateTaskMutation, useUsersLive } from '@/hooks/useTasks';
import { cn, formatShortDate, isTaskOverdue } from '@/lib/utils';
import { TaskBoard } from './TaskBoard';
import { TaskFilters, type TaskFilterState } from './TaskFilters';

const DEFAULT_FILTERS: TaskFilterState = {
  search: '',
  status: '',
  priority: '',
  assigneeId: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export function TasksPage({
  mine = false,
  initialAssigneeId,
}: {
  mine?: boolean;
  initialAssigneeId?: string;
}) {
  const navigate = useNavigate();
  const { activeMember, activeMemberId } = useActiveMember();
  const { users } = useUsersLive();
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<TaskFilterState>({
    ...DEFAULT_FILTERS,
    assigneeId: initialAssigneeId ?? '',
  });

  useEffect(() => {
    if (mine && activeMemberId) {
      setFilters((prev) => ({ ...prev, assigneeId: activeMemberId }));
      setPage(1);
    } else if (initialAssigneeId) {
      setFilters((prev) => ({ ...prev, assigneeId: initialAssigneeId }));
      setPage(1);
    } else if (!mine && !initialAssigneeId) {
      setFilters((prev) => (prev.assigneeId ? { ...prev, assigneeId: '' } : prev));
      setPage(1);
    }
  }, [mine, activeMemberId, initialAssigneeId]);

  const debouncedSearch = useDebounce(filters.search, 300);

  const effectiveAssigneeId = mine
    ? activeMemberId ?? filters.assigneeId
    : filters.assigneeId;

  const limit = viewMode === 'list' ? 10 : 50;

  const {
    data: tasksResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useTasksQuery({
    search: debouncedSearch || undefined,
    status: filters.status || undefined,
    priority: filters.priority || undefined,
    assigneeId: effectiveAssigneeId || undefined,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    page,
    limit,
  });

  const updateMutation = useUpdateTaskMutation();

  function handleStatusChange(taskId: string, newStatus: TaskStatus) {
    updateMutation.mutate({
      id: taskId,
      payload: {
        status: newStatus,
        actorId: activeMemberId,
      },
    });
  }

  const tasks = tasksResponse?.items ?? [];
  const pagination = tasksResponse?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {mine ? 'My Tasks' : 'All Tasks'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {mine && activeMember
              ? `Tasks currently assigned to ${activeMember.name}.`
              : 'Search, filter, prioritize, and move work items across workflow stages.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('board');
                setPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'board'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>

          <Button asChild>
            <Link to="/tasks/new">
              <Plus className="h-4 w-4" />
              New Task
            </Link>
          </Button>
        </div>
      </div>

      <TaskFilters
        filters={{ ...filters, assigneeId: effectiveAssigneeId }}
        users={users}
        onChange={(patch) => {
          if (mine && patch.assigneeId !== undefined && patch.assigneeId !== activeMemberId) {
            navigate({
              to: '/tasks',
              search: patch.assigneeId ? { assigneeId: patch.assigneeId } : {},
            });
          }
          setFilters((prev) => ({ ...prev, ...patch }));
          setPage(1);
        }}
        onClear={() => {
          if (mine) {
            navigate({ to: '/tasks', search: {} });
          }
          setFilters(DEFAULT_FILTERS);
          setPage(1);
        }}
      />

      {updateMutation.isError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {updateMutation.error instanceof Error
            ? updateMutation.error.message
            : 'Failed to update task status.'}
        </div>
      ) : null}

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to load tasks'}
          onRetry={() => refetch()}
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="No tasks match the current filters. Create a task or clear filters to see everything."
          action={
            <Button asChild size="sm">
              <Link to="/tasks/new">Create Task</Link>
            </Button>
          }
        />
      ) : viewMode === 'board' ? (
        <TaskBoard
          tasks={tasks}
          onStatusChange={handleStatusChange}
          updatingTaskId={updateMutation.isPending ? updateMutation.variables?.id : null}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  return (
                    <tr key={task.id} className="hover:bg-slate-50/70">
                      <td className="max-w-md px-4 py-3.5">
                        <Link
                          to="/tasks/$taskId"
                          params={{ taskId: task.id }}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {task.title}
                        </Link>
                        {task.description ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {task.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          disabled={updateMutation.isPending && updateMutation.variables?.id === task.id}
                          onChange={(e) =>
                            handleStatusChange(task.id, e.target.value as TaskStatus)
                          }
                          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {TASK_STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        {task.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar name={task.assignee.name} size="xs" />
                            <span className="text-xs font-medium text-slate-700">
                              {task.assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-xs',
                            overdue ? 'font-medium text-rose-600' : 'text-slate-500',
                          )}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          {formatShortDate(task.dueDate)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500">
          <span>
            Showing page <strong className="text-slate-800">{pagination.page}</strong> of{' '}
            <strong className="text-slate-800">{pagination.totalPages}</strong> ({pagination.total}{' '}
            tasks)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
