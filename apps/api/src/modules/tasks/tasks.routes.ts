import { Router } from 'express';
import {
  createTaskSchema,
  taskIdParamSchema,
  taskQuerySchema,
  updateTaskSchema,
} from '@taskboard/shared';
import { validate } from '../../middleware/validate.js';
import * as tasksController from './tasks.controller.js';

export const tasksRouter = Router();

tasksRouter.get('/', validate(taskQuerySchema, 'query'), tasksController.getTasks);
tasksRouter.post('/', validate(createTaskSchema, 'body'), tasksController.createTask);
tasksRouter.get('/:id', validate(taskIdParamSchema, 'params'), tasksController.getTaskById);
tasksRouter.patch(
  '/:id',
  validate(taskIdParamSchema, 'params'),
  validate(updateTaskSchema, 'body'),
  tasksController.updateTask,
);
tasksRouter.delete('/:id', validate(taskIdParamSchema, 'params'), tasksController.deleteTask);
tasksRouter.get(
  '/:id/activities',
  validate(taskIdParamSchema, 'params'),
  tasksController.getTaskActivities,
);
