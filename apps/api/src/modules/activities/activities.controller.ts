import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/errors.js';
import * as activitiesService from './activities.service.js';

export async function getRecentActivities(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const limit = Number(req.query.limit ?? 30);
    const activities = await activitiesService.listRecentActivities(limit);
    sendSuccess(res, activities);
  } catch (error) {
    next(error);
  }
}
