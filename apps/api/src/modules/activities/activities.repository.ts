import { asc, desc, eq } from 'drizzle-orm';
import type { ActivityAction, TaskActivity } from '@taskboard/shared';
import { db } from '../../db/index.js';
import { taskActivities, tasks, users } from '../../db/schema.js';

export async function findActivitiesByTaskId(taskId: string): Promise<TaskActivity[]> {
  const rows = await db
    .select({
      id: taskActivities.id,
      taskId: taskActivities.taskId,
      taskTitle: tasks.title,
      actorId: taskActivities.actorId,
      actorName: users.name,
      action: taskActivities.action,
      oldValue: taskActivities.oldValue,
      newValue: taskActivities.newValue,
      createdAt: taskActivities.createdAt,
    })
    .from(taskActivities)
    .leftJoin(users, eq(taskActivities.actorId, users.id))
    .leftJoin(tasks, eq(taskActivities.taskId, tasks.id))
    .where(eq(taskActivities.taskId, taskId))
    .orderBy(asc(taskActivities.createdAt));

  return rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    taskTitle: row.taskTitle ?? null,
    actorId: row.actorId,
    actorName: row.actorName ?? 'System',
    action: row.action as ActivityAction,
    oldValue: row.oldValue,
    newValue: row.newValue,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function findRecentActivities(limit = 30): Promise<TaskActivity[]> {
  const rows = await db
    .select({
      id: taskActivities.id,
      taskId: taskActivities.taskId,
      taskTitle: tasks.title,
      actorId: taskActivities.actorId,
      actorName: users.name,
      action: taskActivities.action,
      oldValue: taskActivities.oldValue,
      newValue: taskActivities.newValue,
      createdAt: taskActivities.createdAt,
    })
    .from(taskActivities)
    .leftJoin(users, eq(taskActivities.actorId, users.id))
    .leftJoin(tasks, eq(taskActivities.taskId, tasks.id))
    .orderBy(desc(taskActivities.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    taskTitle: row.taskTitle ?? null,
    actorId: row.actorId,
    actorName: row.actorName ?? 'System',
    action: row.action as ActivityAction,
    oldValue: row.oldValue,
    newValue: row.newValue,
    createdAt: row.createdAt.toISOString(),
  }));
}
