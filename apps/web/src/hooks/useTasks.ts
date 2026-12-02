import { useMutation, useQuery } from '@tanstack/react-query';
import { useLiveQuery } from '@tanstack/react-db';
import type { CreateTaskInput, TaskQueryInput, UpdateTaskInput } from '@taskboard/shared';
import {
  createTask,
  deleteTask,
  fetchDashboardStats,
  fetchRecentActivities,
  fetchTask,
  fetchTaskActivities,
  fetchTasks,
  updateTask,
} from '../lib/api';
import {
  invalidateTaskRelatedQueries,
  QUERY_KEYS,
  tasksCollection,
  usersCollection,
} from '../lib/collections';

export function useTasksQuery(params: TaskQueryInput) {
  return useQuery({
    queryKey: QUERY_KEYS.tasksList(params as Record<string, unknown>),
    queryFn: () => fetchTasks(params),
    placeholderData: (previous) => previous,
  });
}

export function useTaskQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.taskDetail(id),
    queryFn: () => fetchTask(id),
    enabled: Boolean(id),
  });
}

export function useTaskActivitiesQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.taskActivities(id),
    queryFn: () => fetchTaskActivities(id),
    enabled: Boolean(id),
  });
}

export function useRecentActivitiesQuery(limit = 30) {
  return useQuery({
    queryKey: QUERY_KEYS.recentActivities(limit),
    queryFn: () => fetchRecentActivities(limit),
  });
}

export function useDashboardStatsQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.dashboardStats,
    queryFn: () => fetchDashboardStats(),
  });
}

/**
 * Reactive TanStack DB live query over the Query-backed `usersCollection`.
 */
export function useUsersLive() {
  const result = useLiveQuery((q) =>
    q.from({ user: usersCollection }).orderBy(({ user }) => user.name, 'asc'),
  );
  return {
    users: result.data ?? [],
    isLoading: result.isLoading,
    isError: result.status === 'error',
  };
}

/**
 * Reactive TanStack DB live query over the Query-backed `tasksCollection`.
 */
export function useTasksLive() {
  const result = useLiveQuery((q) =>
    q.from({ task: tasksCollection }).orderBy(({ task }) => task.createdAt, 'desc'),
  );
  return {
    tasks: result.data ?? [],
    isLoading: result.isLoading,
    isError: result.status === 'error',
  };
}

export function useCreateTaskMutation() {
  return useMutation({
    mutationFn: (payload: CreateTaskInput) => createTask(payload),
    onSuccess: async (created) => {
      await invalidateTaskRelatedQueries(created.id);
    },
  });
}

export function useUpdateTaskMutation() {
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTaskInput }) =>
      updateTask(id, payload),
    onSuccess: async (updated) => {
      await invalidateTaskRelatedQueries(updated.id);
    },
  });
}

export function useDeleteTaskMutation() {
  return useMutation({
    mutationFn: ({ id, actorId }: { id: string; actorId?: string | null }) =>
      deleteTask(id, actorId),
    onSuccess: async (_data, variables) => {
      await invalidateTaskRelatedQueries(variables.id, { deleted: true });
    },
  });
}
