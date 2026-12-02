import { Router } from 'express';
import { recentActivityQuerySchema } from '@taskboard/shared';
import { validate } from '../../middleware/validate.js';
import * as activitiesController from './activities.controller.js';

export const activitiesRouter = Router();

activitiesRouter.get(
  '/',
  validate(recentActivityQuerySchema, 'query'),
  activitiesController.getRecentActivities,
);
