import { asc, eq, sql } from 'drizzle-orm';
import type { User, UserWithStats } from '@taskboard/shared';
import { db } from '../../db/index.js';
import { tasks, users } from '../../db/schema.js';

export async function findAllUsersWithStats(): Promise<UserWithStats[]> {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      avatarUrl: users.avatarUrl,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      assignedCount: sql<number>`count(${tasks.id}) filter (where ${tasks.deletedAt} is null)::int`,
      completedCount: sql<number>`count(${tasks.id}) filter (where ${tasks.deletedAt} is null and ${tasks.status} = 'COMPLETED')::int`,
      inProgressCount: sql<number>`count(${tasks.id}) filter (where ${tasks.deletedAt} is null and ${tasks.status} = 'IN_PROGRESS')::int`,
    })
    .from(users)
    .leftJoin(tasks, eq(tasks.assigneeId, users.id))
    .groupBy(users.id)
    .orderBy(asc(users.name));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    assignedCount: row.assignedCount ?? 0,
    completedCount: row.completedCount ?? 0,
    inProgressCount: row.inProgressCount ?? 0,
  }));
}

export async function findUserById(id: string): Promise<User | null> {
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  const user = rows[0];
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
