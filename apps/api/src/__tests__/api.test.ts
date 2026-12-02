import { inArray } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { db, pool } from '../db/index.js';
import { tasks, users } from '../db/schema.js';

const app = createApp();
const createdTaskIds: string[] = [];
let seededUserIds: string[] = [];

describe('TaskBoard REST API integration tests', () => {
  beforeAll(async () => {
    const existingUsers = await db.select({ id: users.id }).from(users).limit(5);
    seededUserIds = existingUsers.map((u) => u.id);
    if (seededUserIds.length < 2) {
      throw new Error('Expected at least 2 seeded users in database before running API tests');
    }
  });

  afterAll(async () => {
    if (createdTaskIds.length > 0) {
      await db.delete(tasks).where(inArray(tasks.id, createdTaskIds));
    }
    await pool.end();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /api/users returns seeded team members with task counts', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
    expect(res.body.data[0]).toHaveProperty('assignedCount');
    expect(res.body.data[0]).toHaveProperty('completedCount');
  });

  it('POST /api/tasks creates a task and records CREATED + ASSIGNEE_CHANGED activities', async () => {
    const dueDate = new Date(Date.now() + 3 * 86_400_000).toISOString();
    const res = await request(app).post('/api/tasks').send({
      title: 'Integration test task alpha',
      description: 'Verify PostgreSQL persistence and activity audit logging',
      priority: 'HIGH',
      assigneeId: seededUserIds[0],
      dueDate,
      actorId: seededUserIds[0],
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Integration test task alpha');
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.priority).toBe('HIGH');
    expect(res.body.data.assigneeId).toBe(seededUserIds[0]);

    const taskId = res.body.data.id as string;
    createdTaskIds.push(taskId);

    const activitiesRes = await request(app).get(`/api/tasks/${taskId}/activities`);
    expect(activitiesRes.status).toBe(200);
    expect(activitiesRes.body.data.length).toBe(2);
    expect(activitiesRes.body.data[0].action).toBe('CREATED');
    expect(activitiesRes.body.data[1].action).toBe('ASSIGNEE_CHANGED');
  });

  it('POST /api/tasks rejects invalid payloads with structured VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/tasks').send({
      title: '   ',
      priority: 'SUPER_URGENT',
      assigneeId: 'not-a-uuid',
      dueDate: 'not-a-date',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(3);
  });

  it('GET /api/tasks/:id fetches a single task and returns 404 for unknown UUID', async () => {
    const taskId = createdTaskIds[0]!;
    const okRes = await request(app).get(`/api/tasks/${taskId}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.id).toBe(taskId);

    const missingRes = await request(app).get(
      '/api/tasks/99999999-9999-4999-8999-999999999999',
    );
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.success).toBe(false);
    expect(missingRes.body.error.code).toBe('NOT_FOUND');

    const badUuidRes = await request(app).get('/api/tasks/invalid-id');
    expect(badUuidRes.status).toBe(400);
    expect(badUuidRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PATCH /api/tasks/:id updates status, priority, assignee, and dueDate with transactional activity trail', async () => {
    const taskId = createdTaskIds[0]!;
    const newDueDate = new Date(Date.now() + 7 * 86_400_000).toISOString();

    const patchRes = await request(app).patch(`/api/tasks/${taskId}`).send({
      status: 'IN_PROGRESS',
      priority: 'CRITICAL',
      assigneeId: seededUserIds[1],
      dueDate: newDueDate,
      actorId: seededUserIds[0],
    });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('IN_PROGRESS');
    expect(patchRes.body.data.priority).toBe('CRITICAL');
    expect(patchRes.body.data.assigneeId).toBe(seededUserIds[1]);

    const activitiesRes = await request(app).get(`/api/tasks/${taskId}/activities`);
    const actions = activitiesRes.body.data.map((a: { action: string }) => a.action);
    expect(actions).toContain('STATUS_CHANGED');
    expect(actions).toContain('PRIORITY_CHANGED');
    expect(actions).toContain('ASSIGNEE_CHANGED');
    expect(actions).toContain('DUE_DATE_CHANGED');

    const statusEntry = activitiesRes.body.data.find(
      (a: { action: string }) => a.action === 'STATUS_CHANGED',
    );
    expect(statusEntry.oldValue).toBe('OPEN');
    expect(statusEntry.newValue).toBe('IN_PROGRESS');
  });

  it('GET /api/tasks supports server-side search, filtering, and pagination', async () => {
    const searchRes = await request(app).get('/api/tasks').query({
      search: 'Integration test task alpha',
      status: 'IN_PROGRESS',
      priority: 'CRITICAL',
      assigneeId: seededUserIds[1],
      page: 1,
      limit: 5,
    });

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.items.length).toBe(1);
    expect(searchRes.body.data.items[0].id).toBe(createdTaskIds[0]);
    expect(searchRes.body.data.pagination.total).toBe(1);
    expect(searchRes.body.data.pagination.page).toBe(1);

    const invalidPaginationRes = await request(app).get('/api/tasks').query({ page: 0 });
    expect(invalidPaginationRes.status).toBe(400);
    expect(invalidPaginationRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/dashboard/stats accurately reflects overdue, completed, and deleted tasks', async () => {
    const beforeRes = await request(app).get('/api/dashboard/stats');
    expect(beforeRes.status).toBe(200);
    const before = beforeRes.body.data;

    // Create an overdue OPEN task
    const pastDate = new Date(Date.now() - 2 * 86_400_000).toISOString();
    const createRes = await request(app).post('/api/tasks').send({
      title: 'Overdue dashboard test task',
      priority: 'MEDIUM',
      status: 'OPEN',
      dueDate: pastDate,
    });
    const overdueTaskId = createRes.body.data.id as string;
    createdTaskIds.push(overdueTaskId);

    const afterCreateRes = await request(app).get('/api/dashboard/stats');
    expect(afterCreateRes.body.data.totalTasks).toBe(before.totalTasks + 1);
    expect(afterCreateRes.body.data.openTasks).toBe(before.openTasks + 1);
    expect(afterCreateRes.body.data.overdueTasks).toBe(before.overdueTasks + 1);

    // Mark it COMPLETED -> overdue count must decrease
    await request(app).patch(`/api/tasks/${overdueTaskId}`).send({ status: 'COMPLETED' });
    const afterCompleteRes = await request(app).get('/api/dashboard/stats');
    expect(afterCompleteRes.body.data.completedTasks).toBe(before.completedTasks + 1);
    expect(afterCompleteRes.body.data.overdueTasks).toBe(before.overdueTasks);

    // Delete it -> total and completed counts return to baseline, and DELETED activity is recorded
    const deleteRes = await request(app).delete(`/api/tasks/${overdueTaskId}`);
    expect(deleteRes.status).toBe(200);

    const afterDeleteRes = await request(app).get('/api/dashboard/stats');
    expect(afterDeleteRes.body.data.totalTasks).toBe(before.totalTasks);
    expect(afterDeleteRes.body.data.completedTasks).toBe(before.completedTasks);

    // Deleted task returns 404
    const getDeletedRes = await request(app).get(`/api/tasks/${overdueTaskId}`);
    expect(getDeletedRes.status).toBe(404);

    // Global activities feed includes DELETED entry
    const recentRes = await request(app).get('/api/activities').query({ limit: 10 });
    expect(recentRes.status).toBe(200);
    const deletedEvent = recentRes.body.data.find(
      (a: { taskId: string; action: string }) =>
        a.taskId === overdueTaskId && a.action === 'DELETED',
    );
    expect(deletedEvent).toBeDefined();
  });

  it('treats date-only dueDate for today as non-overdue and handles invalid delete actorId safely', async () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const beforeStats = (await request(app).get('/api/dashboard/stats')).body.data;

    const createRes = await request(app).post('/api/tasks').send({
      title: 'Due today QA regression test',
      priority: 'LOW',
      dueDate: todayStr,
    });
    expect(createRes.status).toBe(201);
    const taskId = createRes.body.data.id as string;
    createdTaskIds.push(taskId);
    expect(createRes.body.data.dueDate).toBe(`${todayStr}T23:59:59.999Z`);

    const afterStats = (await request(app).get('/api/dashboard/stats')).body.data;
    expect(afterStats.overdueTasks).toBe(beforeStats.overdueTasks);

    // Malformed actorId query param should not break DELETE
    const delRes = await request(app).delete(`/api/tasks/${taskId}?actorId=invalid-uuid`);
    expect(delRes.status).toBe(200);
  });
});
