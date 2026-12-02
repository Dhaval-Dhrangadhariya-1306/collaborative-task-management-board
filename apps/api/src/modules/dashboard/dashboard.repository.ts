import { isNull, sql } from 'drizzle-orm';
import type { DashboardStats } from '@taskboard/shared';
import { db } from '../../db/index.js';
import { tasks } from '../../db/schema.js';

export async function getDashboardStats(): Promise<DashboardStats> {
  const [row] = await db
    .select({
      totalTasks: sql<number>`count(*)::int`,
      openTasks: sql<number>`count(*) filter (where ${tasks.status} = 'OPEN')::int`,
      inProgressTasks: sql<number>`count(*) filter (where ${tasks.status} = 'IN_PROGRESS')::int`,
      blockedTasks: sql<number>`count(*) filter (where ${tasks.status} = 'BLOCKED')::int`,
      completedTasks: sql<number>`count(*) filter (where ${tasks.status} = 'COMPLETED')::int`,
      overdueTasks: sql<number>`count(*) filter (where ${tasks.dueDate} is not null and ${tasks.dueDate} < now() and ${tasks.status} != 'COMPLETED')::int`,
    })
    .from(tasks)
    .where(isNull(tasks.deletedAt));

  return {
    totalTasks: row?.totalTasks ?? 0,
    openTasks: row?.openTasks ?? 0,
    inProgressTasks: row?.inProgressTasks ?? 0,
    blockedTasks: row?.blockedTasks ?? 0,
    completedTasks: row?.completedTasks ?? 0,
    overdueTasks: row?.overdueTasks ?? 0,
  };
}
