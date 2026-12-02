import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserWithStats } from '@taskboard/shared';
import { TaskForm } from '@/features/tasks/TaskForm';

const mockUsers: UserWithStats[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@nexcell.dev',
    avatarUrl: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    assignedCount: 2,
    completedCount: 1,
    inProgressCount: 1,
  },
];

describe('TaskForm', () => {
  it('shows validation error when submitting without a title', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <TaskForm
        mode="create"
        users={mockUsers}
        isSubmitting={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits validated values when form is valid', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <TaskForm
        mode="create"
        users={mockUsers}
        isSubmitting={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/Title/i), 'Ship v1.0 release notes');
    await user.type(screen.getByLabelText(/Description/i), 'Summarize new endpoints and migrations.');
    await user.selectOptions(screen.getByLabelText(/Priority/i), 'HIGH');
    await user.selectOptions(screen.getByLabelText(/Assignee/i), mockUsers[0]!.id);
    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Ship v1.0 release notes',
        description: 'Summarize new endpoints and migrations.',
        priority: 'HIGH',
        assigneeId: mockUsers[0]!.id,
      }),
    );
  });

  it('displays server error banner when provided', () => {
    render(
      <TaskForm
        mode="edit"
        users={mockUsers}
        isSubmitting={false}
        serverError="Assigned team member does not exist"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Assigned team member does not exist');
  });
});
