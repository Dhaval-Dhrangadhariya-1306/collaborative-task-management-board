import { and, asc, desc, eq, ilike, isNull, or, sql, type SQL } from 'drizzle-orm';
import type {
  ActivityAction,
  PaginatedTasksResponse,
  Task,
  TaskPriority,
  TaskQueryParams,
  TaskStatus,
} from '@taskboard/shared';
import { db } from '../../db/index.js';
import { taskActivities, tasks, users } from '../../db/schema.js';

interface TaskWithUserRow {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  assigneeName: string | null;
  assigneeEmail: string | null;
  assigneeAvatarUrl: string | null;
}

export interface ActivityInsertInput {
  actorId: string | null;
  action: ActivityAction;
  oldValue: string | null;
  newValue: string | null;
}

function mapTaskRow(row: TaskWithUserRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assigneeId: row.assigneeId,
    assignee:
      row.assigneeId && row.assigneeName && row.assigneeEmail
        ? {
            id: row.assigneeId,
            name: row.assigneeName,
            email: row.assigneeEmail,
            avatarUrl: row.assigneeAvatarUrl,
          }
        : null,
    dueDate: row.dueDate ? row.dueDate.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function escapeIlikePattern(input: string): string {
  return input.replace(/[%_\\]/g, (char) => `\\${char}`);
}

const taskSelectFields = {
  id: tasks.id,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  assigneeId: tasks.assigneeId,
  dueDate: tasks.dueDate,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
  assigneeName: users.name,
  assigneeEmail: users.email,
  assigneeAvatarUrl: users.avatarUrl,
};

export async function findTasks(params: TaskQueryParams): Promise<PaginatedTasksResponse> {
  const conditions: SQL[] = [isNull(tasks.deletedAt)];

  if (params.search && params.search.trim().length > 0) {
    const pattern = `%${escapeIlikePattern(params.search.trim())}%`;
    const searchCond = or(ilike(tasks.title, pattern), ilike(tasks.description, pattern));
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  if (params.status) {
    conditions.push(eq(tasks.status, params.status));
  }

  if (params.priority) {
    conditions.push(eq(tasks.priority, params.priority));
  }

  if (params.assigneeId === 'unassigned') {
    conditions.push(isNull(tasks.assigneeId));
  } else if (params.assigneeId) {
    conditions.push(eq(tasks.assigneeId, params.assigneeId));
  }

  const whereClause = and(...conditions);

  const priorityRankSql = sql`case ${tasks.priority}
    when 'CRITICAL' then 4
    when 'HIGH' then 3
    when 'MEDIUM' then 2
    when 'LOW' then 1
    else 0 end`;

  const sortExpr =
    params.sortBy === 'priority'
      ? priorityRankSql
      : params.sortBy === 'dueDate'
        ? tasks.dueDate
        : params.sortBy === 'title'
          ? tasks.title
          : params.sortBy === 'updatedAt'
            ? tasks.updatedAt
            : tasks.createdAt;

  const orderByClause =
    params.sortBy === 'dueDate'
      ? params.sortOrder === 'asc'
        ? sql`${tasks.dueDate} asc nulls last`
        : sql`${tasks.dueDate} desc nulls last`
      : params.sortOrder === 'asc'
        ? asc(sortExpr)
        : desc(sortExpr);
  const offset = (params.page - 1) * params.limit;

  const [countResult, rows] = await Promise.all([
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(tasks)
      .where(whereClause),
    db
      .select(taskSelectFields)
      .from(tasks)
      .leftJoin(users, eq(tasks.assigneeId, users.id))
      .where(whereClause)
      .orderBy(orderByClause, desc(tasks.createdAt))
      .limit(params.limit)
      .offset(offset),
  ]);

  const total = countResult[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));

  return {
    items: rows.map(mapTaskRow),
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages,
    },
  };
}

export async function findTaskById(id: string): Promise<Task | null> {
  const rows = await db
    .select(taskSelectFields)
    .from(tasks)
    .leftJoin(users, eq(tasks.assigneeId, users.id))
    .where(and(eq(tasks.id, id), isNull(tasks.deletedAt)))
    .limit(1);

  const row = rows[0];
  return row ? mapTaskRow(row) : null;
}

export async function createTaskWithActivities(
  data: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string | null;
    dueDate: Date | null;
  },
  activities: ActivityInsertInput[],
): Promise<Task> {
  const createdId = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(tasks)
      .values({
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        assigneeId: data.assigneeId,
        dueDate: data.dueDate,
      })
      .returning({ id: tasks.id });

    if (!inserted) {
      throw new Error('Failed to insert task');
    }

    if (activities.length > 0) {
      const baseTime = Date.now();
      await tx.insert(taskActivities).values(
        activities.map((activity, index) => ({
          taskId: inserted.id,
          actorId: activity.actorId,
          action: activity.action,
          oldValue: activity.oldValue,
          newValue: activity.newValue,
          createdAt: new Date(baseTime + index),
        })),
      );
    }

    return inserted.id;
  });

  const task = await findTaskById(createdId);
  if (!task) {
    throw new Error('Created task could not be retrieved');
  }
  return task;
}

export async function updateTaskWithActivities(
  id: string,
  updates: Partial<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string | null;
    dueDate: Date | null;
  }>,
  activities: ActivityInsertInput[],
): Promise<Task | null> {
  const updatedId = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(tasks)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, id), isNull(tasks.deletedAt)))
      .returning({ id: tasks.id });

    if (!updated) {
      return null;
    }

    if (activities.length > 0) {
      const baseTime = Date.now();
      await tx.insert(taskActivities).values(
        activities.map((activity, index) => ({
          taskId: id,
          actorId: activity.actorId,
          action: activity.action,
          oldValue: activity.oldValue,
          newValue: activity.newValue,
          createdAt: new Date(baseTime + index),
        })),
      );
    }

    return updated.id;
  });

  if (!updatedId) return null;
  return findTaskById(updatedId);
}

export async function softDeleteTaskWithActivity(
  id: string,
  activity: ActivityInsertInput,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const now = new Date();
    const [deleted] = await tx
      .update(tasks)
      .set({
        deletedAt: now,
        updatedAt: now,
      })
      .where(and(eq(tasks.id, id), isNull(tasks.deletedAt)))
      .returning({ id: tasks.id });

    if (!deleted) {
      return false;
    }

    await tx.insert(taskActivities).values({
      taskId: id,
      actorId: activity.actorId,
      action: activity.action,
      oldValue: activity.oldValue,
      newValue: activity.newValue,
    });

    return true;
  });
}
