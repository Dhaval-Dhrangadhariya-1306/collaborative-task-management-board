import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ApiSuccessResponse,
  CreateTaskInput,
  DashboardStats,
  PaginatedTasksResponse,
  Task,
  TaskActivity,
  TaskQueryInput,
  UpdateTaskInput,
  UserWithStats,
} from '@taskboard/shared';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const body = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok || !body || !body.success) {
    const errorPayload = body && !body.success ? body.error : null;
    throw new ApiClientError(
      response.status,
      errorPayload?.code ?? 'REQUEST_FAILED',
      errorPayload?.message ?? `Request failed with status ${response.status}`,
      errorPayload?.details ?? [],
    );
  }

  return body.data;
}

export function fetchTasks(params: TaskQueryInput = {}): Promise<PaginatedTasksResponse> {
  const searchParams = new URLSearchParams();
  if (params.search && params.search.trim()) searchParams.set('search', params.search.trim());
  if (params.status) searchParams.set('status', params.status);
  if (params.priority) searchParams.set('priority', params.priority);
  if (params.assigneeId) searchParams.set('assigneeId', params.assigneeId);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.sortBy) searchParams.set('sortBy', params.sortBy);
  if (params.sortOrder) searchParams.set('sortOrder', params.sortOrder);

  const qs = searchParams.toString();
  return request<PaginatedTasksResponse>(`/api/tasks${qs ? `?${qs}` : ''}`);
}

export function fetchTask(id: string): Promise<Task> {
  return request<Task>(`/api/tasks/${id}`);
}

export function createTask(payload: CreateTaskInput): Promise<Task> {
  return request<Task>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTask(id: string, payload: UpdateTaskInput): Promise<Task> {
  return request<Task>(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteTask(id: string, actorId?: string | null): Promise<{ id: string; deleted: boolean }> {
  const qs = actorId ? `?actorId=${encodeURIComponent(actorId)}` : '';
  return request<{ id: string; deleted: boolean }>(`/api/tasks/${id}${qs}`, {
    method: 'DELETE',
  });
}

export function fetchTaskActivities(id: string): Promise<TaskActivity[]> {
  return request<TaskActivity[]>(`/api/tasks/${id}/activities`);
}

export function fetchRecentActivities(limit = 30): Promise<TaskActivity[]> {
  return request<TaskActivity[]>(`/api/activities?limit=${limit}`);
}

export function fetchUsers(): Promise<UserWithStats[]> {
  return request<UserWithStats[]>('/api/users');
}

export function fetchDashboardStats(): Promise<DashboardStats> {
  return request<DashboardStats>('/api/dashboard/stats');
}
