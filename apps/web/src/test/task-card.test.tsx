import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Task } from '@taskboard/shared';
import { TaskCard } from '@/features/tasks/TaskCard';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, className }: { children: ReactNode; className?: string }) => (
    <a href="#task" className={className}>
      {children}
    </a>
  ),
}));

const sampleTask: Task = {
  id: '22222222-2222-4222-8222-222222222201',
  title: 'Implement OAuth PKCE callback',
  description: 'Validate state parameter and exchange authorization code on backend.',
  status: 'OPEN',
  priority: 'HIGH',
  assigneeId: '11111111-1111-4111-8111-111111111101',
  assignee: {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@nexcell.dev',
    avatarUrl: null,
  },
  dueDate: '2026-12-20T17:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

describe('TaskCard', () => {
  it('renders task title, description, priority, assignee, and allows status change', async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();

    render(<TaskCard task={sampleTask} onStatusChange={onStatusChange} />);

    expect(screen.getByText('Implement OAuth PKCE callback')).toBeInTheDocument();
    expect(screen.getByText(/Validate state parameter/)).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Aarav Mehta')).toBeInTheDocument();

    const statusSelect = screen.getByLabelText('Status for Implement OAuth PKCE callback');
    await user.selectOptions(statusSelect, 'IN_PROGRESS');

    expect(onStatusChange).toHaveBeenCalledWith(sampleTask.id, 'IN_PROGRESS');
  });
});
