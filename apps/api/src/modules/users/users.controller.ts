import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/errors.js';
import * as usersService from './users.service.js';

export async function getUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const users = await usersService.listUsers();
    sendSuccess(res, users);
  } catch (error) {
    next(error);
  }
}
