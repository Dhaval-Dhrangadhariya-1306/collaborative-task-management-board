import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KpiCards } from '@/features/dashboard/KpiCards';

describe('KpiCards (Dashboard metrics)', () => {
  it('renders all five KPI cards with real values', () => {
    render(
      <KpiCards
        isLoading={false}
        stats={{
          totalTasks: 12,
          openTasks: 4,
          inProgressTasks: 3,
          blockedTasks: 1,
          completedTasks: 4,
          overdueTasks: 2,
        }}
      />,
    );

    expect(screen.getByText('Total Tasks')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Open Tasks')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('renders loading placeholders while fetching', () => {
    const { container } = render(<KpiCards isLoading={true} stats={undefined} />);
    const pulses = container.querySelectorAll('.animate-pulse');
    expect(pulses.length).toBe(5);
  });
});
