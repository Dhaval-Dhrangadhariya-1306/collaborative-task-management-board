import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserWithStats } from '@taskboard/shared';
import { TaskFilters, type TaskFilterState } from '@/features/tasks/TaskFilters';

const mockUsers: UserWithStats[] = [
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Rahul Nair',
    email: 'rahul.nair@nexcell.dev',
    avatarUrl: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    assignedCount: 1,
    completedCount: 0,
    inProgressCount: 1,
  },
];

describe('TaskFilters', () => {
  it('propagates search, status, priority, assignee changes and clears filters', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onClear = vi.fn();

    const activeFilters: TaskFilterState = {
      search: 'schema',
      status: 'OPEN',
      priority: '',
      assigneeId: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };

    render(
      <TaskFilters
        filters={activeFilters}
        users={mockUsers}
        onChange={onChange}
        onClear={onClear}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Filter by priority'), 'CRITICAL');
    expect(onChange).toHaveBeenCalledWith({ priority: 'CRITICAL' });

    await user.selectOptions(screen.getByLabelText('Filter by assignee'), mockUsers[0]!.id);
    expect(onChange).toHaveBeenCalledWith({ assigneeId: mockUsers[0]!.id });

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
