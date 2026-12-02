import { RotateCcw, Search } from 'lucide-react';
import type {
  SortOrder,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  UserWithStats,
} from '@taskboard/shared';
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from '@taskboard/shared';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/form-controls';

export interface TaskFilterState {
  search: string;
  status: TaskStatus | '';
  priority: TaskPriority | '';
  assigneeId: string;
  sortBy: TaskSortField;
  sortOrder: SortOrder;
}

export function TaskFilters({
  filters,
  users,
  onChange,
  onClear,
}: {
  filters: TaskFilterState;
  users: UserWithStats[];
  onChange: (patch: Partial<TaskFilterState>) => void;
  onClear: () => void;
}) {
  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    Boolean(filters.assigneeId);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks by title or description..."
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            className="pl-9"
          />
        </div>

        <div className="lg:col-span-2">
          <NativeSelect
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value as TaskStatus | '' })}
          >
            <option value="">All statuses</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="lg:col-span-2">
          <NativeSelect
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => onChange({ priority: e.target.value as TaskPriority | '' })}
          >
            <option value="">All priorities</option>
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="lg:col-span-2">
          <NativeSelect
            aria-label="Filter by assignee"
            value={filters.assigneeId}
            onChange={(e) => onChange({ assigneeId: e.target.value })}
          >
            <option value="">All assignees</option>
            <option value="unassigned">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex items-center gap-2 lg:col-span-2">
          <NativeSelect
            aria-label="Sort tasks"
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':') as [TaskSortField, SortOrder];
              onChange({ sortBy, sortOrder });
            }}
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="dueDate:asc">Due date (soonest)</option>
            <option value="priority:desc">Priority (highest)</option>
            <option value="title:asc">Title (A–Z)</option>
          </NativeSelect>

          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClear}
              title="Clear filters"
              aria-label="Clear filters"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
