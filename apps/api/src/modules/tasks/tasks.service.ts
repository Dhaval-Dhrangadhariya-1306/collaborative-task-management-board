import type {
  CreateTaskPayload,
  PaginatedTasksResponse,
  Task,
  TaskActivity,
  TaskQueryParams,
  UpdateTaskPayload,
} from '@taskboard/shared';
import { AppError } from '../../utils/errors.js';
import * as activitiesService from '../activities/activities.service.js';
import * as usersRepository from '../users/users.repository.js';
import * as tasksRepository from './tasks.repository.js';
import type { ActivityInsertInput } from './tasks.repository.js';

function formatDueDateValue(isoDate: string | null): string | null {
  if (!isoDate) return null;
  return isoDate.slice(0, 10);
}

export async function listTasks(params: TaskQueryParams): Promise<PaginatedTasksResponse> {
  return tasksRepository.findTasks(params);
}

export async function getTaskById(id: string): Promise<Task> {
  const task = await tasksRepository.findTaskById(id);
  if (!task) {
    throw AppError.notFound(`Task with id ${id} was not found`);
  }
  return task;
}

export async function getTaskActivities(id: string): Promise<TaskActivity[]> {
  await getTaskById(id);
  return activitiesService.listTaskActivities(id);
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  let assigneeName: string | null = null;
  const assigneeId = payload.assigneeId ?? null;

  if (assigneeId) {
    const user = await usersRepository.findUserById(assigneeId);
    if (!user) {
      throw AppError.badRequest('Assigned team member does not exist', [
        { field: 'assigneeId', message: 'User not found' },
      ]);
    }
    assigneeName = user.name;
  }

  let actorId = payload.actorId ?? null;
  if (actorId) {
    const actor = await usersRepository.findUserById(actorId);
    if (!actor) {
      actorId = null;
    }
  } else {
    actorId = assigneeId;
  }

  const dueDate = payload.dueDate ? new Date(payload.dueDate) : null;

  const activities: ActivityInsertInput[] = [
    {
      actorId,
      action: 'CREATED',
      oldValue: null,
      newValue: payload.title,
    },
  ];

  if (assigneeName) {
    activities.push({
      actorId,
      action: 'ASSIGNEE_CHANGED',
      oldValue: 'Unassigned',
      newValue: assigneeName,
    });
  }

  return tasksRepository.createTaskWithActivities(
    {
      title: payload.title,
      description: payload.description ?? '',
      status: payload.status ?? 'OPEN',
      priority: payload.priority ?? 'MEDIUM',
      assigneeId,
      dueDate,
    },
    activities,
  );
}

export async function updateTask(id: string, payload: UpdateTaskPayload): Promise<Task> {
  const existing = await tasksRepository.findTaskById(id);
  if (!existing) {
    throw AppError.notFound(`Task with id ${id} was not found`);
  }

  let newAssigneeName: string | null = existing.assignee?.name ?? null;
  if (payload.assigneeId !== undefined) {
    if (payload.assigneeId === null) {
      newAssigneeName = null;
    } else {
      const user = await usersRepository.findUserById(payload.assigneeId);
      if (!user) {
        throw AppError.badRequest('Assigned team member does not exist', [
          { field: 'assigneeId', message: 'User not found' },
        ]);
      }
      newAssigneeName = user.name;
    }
  }

  let actorId = payload.actorId ?? null;
  if (actorId) {
    const actor = await usersRepository.findUserById(actorId);
    if (!actor) {
      actorId = null;
    }
  } else {
    actorId = payload.assigneeId !== undefined ? payload.assigneeId : existing.assigneeId;
  }

  const updates: Partial<{
    title: string;
    description: string;
    status: Task['status'];
    priority: Task['priority'];
    assigneeId: string | null;
    dueDate: Date | null;
  }> = {};

  const activities: ActivityInsertInput[] = [];

  if (payload.title !== undefined && payload.title !== existing.title) {
    updates.title = payload.title;
    activities.push({
      actorId,
      action: 'UPDATED',
      oldValue: existing.title,
      newValue: payload.title,
    });
  }

  if (payload.description !== undefined && payload.description !== existing.description) {
    updates.description = payload.description;
    if (updates.title === undefined) {
      activities.push({
        actorId,
        action: 'UPDATED',
        oldValue: existing.description || null,
        newValue: payload.description || null,
      });
    }
  }

  if (payload.status !== undefined && payload.status !== existing.status) {
    updates.status = payload.status;
    activities.push({
      actorId,
      action: 'STATUS_CHANGED',
      oldValue: existing.status,
      newValue: payload.status,
    });
  }

  if (payload.priority !== undefined && payload.priority !== existing.priority) {
    updates.priority = payload.priority;
    activities.push({
      actorId,
      action: 'PRIORITY_CHANGED',
      oldValue: existing.priority,
      newValue: payload.priority,
    });
  }

  if (payload.assigneeId !== undefined && payload.assigneeId !== existing.assigneeId) {
    updates.assigneeId = payload.assigneeId;
    activities.push({
      actorId,
      action: 'ASSIGNEE_CHANGED',
      oldValue: existing.assignee?.name ?? 'Unassigned',
      newValue: newAssigneeName ?? 'Unassigned',
    });
  }

  if (payload.dueDate !== undefined) {
    const existingDue = formatDueDateValue(existing.dueDate);
    const incomingDue = formatDueDateValue(payload.dueDate);
    if (existingDue !== incomingDue) {
      updates.dueDate = payload.dueDate ? new Date(payload.dueDate) : null;
      activities.push({
        actorId,
        action: 'DUE_DATE_CHANGED',
        oldValue: existingDue ?? 'No due date',
        newValue: incomingDue ?? 'No due date',
      });
    }
  }

  if (Object.keys(updates).length === 0) {
    return existing;
  }

  const updated = await tasksRepository.updateTaskWithActivities(id, updates, activities);
  if (!updated) {
    throw AppError.notFound(`Task with id ${id} was not found`);
  }
  return updated;
}

export async function deleteTask(id: string, actorId: string | null = null): Promise<void> {
  const existing = await tasksRepository.findTaskById(id);
  if (!existing) {
    throw AppError.notFound(`Task with id ${id} was not found`);
  }

  let resolvedActorId = actorId;
  if (resolvedActorId) {
    const actor = await usersRepository.findUserById(resolvedActorId);
    if (!actor) resolvedActorId = null;
  } else {
    resolvedActorId = existing.assigneeId;
  }

  const deleted = await tasksRepository.softDeleteTaskWithActivity(id, {
    actorId: resolvedActorId,
    action: 'DELETED',
    oldValue: existing.title,
    newValue: null,
  });

  if (!deleted) {
    throw AppError.notFound(`Task with id ${id} was not found`);
  }
}
