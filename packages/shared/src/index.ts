import { z } from 'zod';

export const TASK_STATUSES = ['OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const ACTIVITY_ACTIONS = [
  'CREATED',
  'STATUS_CHANGED',
  'PRIORITY_CHANGED',
  'ASSIGNEE_CHANGED',
  'DUE_DATE_CHANGED',
  'UPDATED',
  'DELETED',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export const TASK_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'dueDate',
  'priority',
  'title',
] as const;
export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  BLOCKED: 'Blocked',
  COMPLETED: 'Completed',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export const activityActionSchema = z.enum(ACTIVITY_ACTIONS);

const optionalIsoDateSchema = z
  .union([z.string(), z.null()])
  .optional()
  .refine(
    (val) => {
      if (val === undefined || val === null || val === '') return true;
      const parsed = Date.parse(val);
      return !Number.isNaN(parsed);
    },
    { message: 'Due date must be a valid date string' },
  )
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return `${val}T23:59:59.999Z`;
    }
    return new Date(val).toISOString();
  });

const optionalUuidOrNullSchema = z
  .union([z.string().uuid('Must be a valid UUID'), z.literal(''), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === null) return null;
    return val;
  });

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .optional()
    .default(''),
  status: taskStatusSchema.optional().default('OPEN'),
  priority: taskPrioritySchema.optional().default('MEDIUM'),
  assigneeId: optionalUuidOrNullSchema,
  dueDate: optionalIsoDateSchema,
  actorId: optionalUuidOrNullSchema,
});

export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type CreateTaskPayload = z.output<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title cannot be empty')
      .max(200, 'Title must be at most 200 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, 'Description must be at most 5000 characters')
      .optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: optionalUuidOrNullSchema,
    dueDate: optionalIsoDateSchema,
    actorId: optionalUuidOrNullSchema,
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.status !== undefined ||
      data.priority !== undefined ||
      data.assigneeId !== undefined ||
      data.dueDate !== undefined,
    { message: 'At least one field must be provided for update' },
  );

export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type UpdateTaskPayload = z.output<typeof updateTaskSchema>;

export const taskIdParamSchema = z.object({
  id: z.string().uuid('Invalid task ID format'),
});

export const taskQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  assigneeId: z
    .union([z.string().uuid('Invalid assigneeId'), z.literal('unassigned')])
    .optional(),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit must be at most 100')
    .default(50),
  sortBy: z.enum(TASK_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});

export type TaskQueryParams = z.output<typeof taskQuerySchema>;
export type TaskQueryInput = z.input<typeof taskQuerySchema>;

export const recentActivityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserWithStats extends User {
  assignedCount: number;
  completedCount: number;
  inProgressCount: number;
}

export interface TaskAssignee {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assignee: TaskAssignee | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskActivity {
  id: string;
  taskId: string | null;
  taskTitle?: string | null;
  actorId: string | null;
  actorName: string | null;
  action: ActivityAction;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface DashboardStats {
  totalTasks: number;
  openTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  completedTasks: number;
  overdueTasks: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedTasksResponse {
  items: Task[];
  pagination: PaginationMeta;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details: ApiErrorDetail[];
  };
}
