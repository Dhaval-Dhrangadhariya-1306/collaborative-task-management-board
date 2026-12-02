import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/errors.js';
import * as dashboardService from './dashboard.service.js';

export async function getDashboardStats(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const stats = await dashboardService.fetchDashboardStats();
    sendSuccess(res, stats);
  } catch (error) {
    next(error);
  }
}
