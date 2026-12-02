import type { NextFunction, Request, Response } from 'express';
import type { CreateTaskPayload, TaskQueryParams, UpdateTaskPayload } from '@taskboard/shared';
import { z } from 'zod';
import { sendSuccess } from '../../utils/errors.js';
import * as tasksService from './tasks.service.js';

const optionalActorIdSchema = z.string().uuid().optional();

export async function getTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = req.query as unknown as TaskQueryParams;
    const result = await tasksService.listTasks(query);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getTaskById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const task = await tasksService.getTaskById(id);
    sendSuccess(res, task);
  } catch (error) {
    next(error);
  }
}

export async function createTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = req.body as CreateTaskPayload;
    const task = await tasksService.createTask(payload);
    sendSuccess(res, task, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const payload = req.body as UpdateTaskPayload;
    const task = await tasksService.updateTask(id, payload);
    sendSuccess(res, task);
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const parsedActor = optionalActorIdSchema.safeParse(req.query.actorId);
    const actorId = parsedActor.success ? (parsedActor.data ?? null) : null;
    await tasksService.deleteTask(id, actorId);
    sendSuccess(res, { id, deleted: true });
  } catch (error) {
    next(error);
  }
}

export async function getTaskActivities(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = req.params.id as string;
    const activities = await tasksService.getTaskActivities(id);
    sendSuccess(res, activities);
  } catch (error) {
    next(error);
  }
}
