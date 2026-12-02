import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { TaskStatus } from '@taskboard/shared';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/states';
import { TaskBoard } from '@/features/tasks/TaskBoard';
import { TaskFilters, type TaskFilterState } from '@/features/tasks/TaskFilters';
import { useActiveMember } from '@/hooks/useActiveMember';
import { useDebounce } from '@/hooks/useDebounce';
import {
  useDashboardStatsQuery,
  useTasksQuery,
  useUpdateTaskMutation,
  useUsersLive,
} from '@/hooks/useTasks';
import { KpiCards } from './KpiCards';

const INITIAL_FILTERS: TaskFilterState = {
  search: '',
  status: '',
  priority: '',
  assigneeId: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export function DashboardPage() {
  const [filters, setFilters] = useState<TaskFilterState>(INITIAL_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { activeMemberId } = useActiveMember();

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrorObj,
    refetch: refetchStats,
  } = useDashboardStatsQuery();

  const { users } = useUsersLive();

  const {
    data: tasksResponse,
    isLoading: tasksLoading,
    isError: tasksError,
    error: tasksErrorObj,
    refetch: refetchTasks,
  } = useTasksQuery({
    search: debouncedSearch || undefined,
    status: filters.status || undefined,
    priority: filters.priority || undefined,
    assigneeId: filters.assigneeId || undefined,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    page: 1,
    limit: 100,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track team workload, priorities, and delivery status across your workspace.
          </p>
        </div>
        <Button asChild>
          <Link to="/tasks/new">
            <Plus className="h-4 w-4" />
            New Task
          </Link>
        </Button>
      </div>

      {statsError ? (
        <ErrorState
          title="Could not load dashboard metrics"
          message={statsErrorObj instanceof Error ? statsErrorObj.message : 'Failed to fetch stats'}
          onRetry={() => refetchStats()}
        />
      ) : (
        <KpiCards stats={stats} isLoading={statsLoading} />
      )}

      <TaskFilters
        filters={filters}
        users={users}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onClear={() => setFilters(INITIAL_FILTERS)}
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

      {tasksLoading ? (
        <LoadingSkeleton rows={4} />
      ) : tasksError ? (
        <ErrorState
          title="Could not load tasks"
          message={tasksErrorObj instanceof Error ? tasksErrorObj.message : 'Failed to fetch tasks'}
          onRetry={() => refetchTasks()}
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Try adjusting your search or filters, or create a new task to get started."
          action={
            <Button asChild size="sm">
              <Link to="/tasks/new">Create Task</Link>
            </Button>
          }
        />
      ) : (
        <TaskBoard
          tasks={tasks}
          onStatusChange={handleStatusChange}
          updatingTaskId={updateMutation.isPending ? updateMutation.variables?.id : null}
        />
      )}
    </div>
  );
}
