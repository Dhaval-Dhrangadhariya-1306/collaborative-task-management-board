import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCreateTaskMutation } from '@/hooks/useTasks';
import * as api from '@/lib/api';

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('Task mutation hooks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles createTask mutation success', async () => {
    const spy = vi.spyOn(api, 'createTask').mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333301',
      title: 'Created task',
      description: '',
      status: 'OPEN',
      priority: 'MEDIUM',
      assigneeId: null,
      assignee: null,
      dueDate: null,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    });

    const { result } = renderHook(() => useCreateTaskMutation(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ title: 'Created task' });
    });

    expect(spy).toHaveBeenCalledWith({ title: 'Created task' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('surfaces error state when createTask fails', async () => {
    vi.spyOn(api, 'createTask').mockRejectedValue(
      new api.ApiClientError(400, 'VALIDATION_ERROR', 'Title is required'),
    );

    const { result } = renderHook(() => useCreateTaskMutation(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await expect(result.current.mutateAsync({ title: '' })).rejects.toThrow('Title is required');
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Title is required');
  });
});
