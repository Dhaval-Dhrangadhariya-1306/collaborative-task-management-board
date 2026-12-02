import { createCollection } from '@tanstack/react-db';
import { queryCollectionOptions } from '@tanstack/query-db-collection';
import type { Task, UserWithStats } from '@taskboard/shared';
import { fetchTasks, fetchUsers } from './api';
import { queryClient } from './queryClient';

export const QUERY_KEYS = {
  users: ['users'] as const,
  tasksAll: ['tasks'] as const,
  tasksCollection: ['tasks', 'collection'] as const,
  tasksList: (params: Record<string, unknown>) => ['tasks', 'list', params] as const,
  taskDetail: (id: string) => ['tasks', 'detail', id] as const,
  taskActivities: (id: string) => ['tasks', 'activities', id] as const,
  recentActivities: (limit: number) => ['activities', 'recent', limit] as const,
  dashboardStats: ['dashboard', 'stats'] as const,
};

/**
 * TanStack DB reactive collection for team members.
 * Synchronized directly from TanStack Query's cache (single source of truth).
 */
export const usersCollection = createCollection(
  queryCollectionOptions<UserWithStats>({
    id: 'users',
    queryKey: QUERY_KEYS.users,
    queryFn: async () => fetchUsers(),
    queryClient,
    getKey: (item) => item.id,
  }),
);

/**
 * TanStack DB reactive collection for tasks.
 * Materialized from TanStack Query so client-side live queries (e.g. reactive grouping,
 * assignee lookups, and cross-view consistency) never maintain a competing server cache.
 */
export const tasksCollection = createCollection(
  queryCollectionOptions<Task>({
    id: 'tasks',
    queryKey: QUERY_KEYS.tasksCollection,
    queryFn: async () => {
      const response = await fetchTasks({ page: 1, limit: 100 });
      return response.items;
    },
    queryClient,
    getKey: (item) => item.id,
  }),
);

/**
 * Invalidates all server-derived queries affected by task mutations.
 * Because TanStack DB collections are backed by `queryCollectionOptions`,
 * invalidating these Query keys automatically reconciles both TanStack Query
 * and TanStack DB collections without duplicate network fetches.
 */
export async function invalidateTaskRelatedQueries(
  taskId?: string,
  options?: { deleted?: boolean },
): Promise<void> {
  const invalidations: Promise<void>[] = [
    queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.tasksAll,
      predicate: (query) => {
        if (!taskId || !options?.deleted) return true;
        const key = query.queryKey;
        const isDeletedDetail =
          key[0] === 'tasks' && (key[1] === 'detail' || key[1] === 'activities') && key[2] === taskId;
        return !isDeletedDetail;
      },
    }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users }),
    queryClient.invalidateQueries({ queryKey: ['activities'] }),
  ];

  if (taskId && !options?.deleted) {
    invalidations.push(
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.taskDetail(taskId) }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.taskActivities(taskId) }),
    );
  }

  await Promise.all(invalidations);
}
