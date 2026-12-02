import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton } from '@/components/ui/states';
import { useActiveMember } from '@/hooks/useActiveMember';
import { useTaskQuery, useUpdateTaskMutation, useUsersLive } from '@/hooks/useTasks';
import { TaskForm, type TaskFormValues } from './TaskForm';

export function EditTaskPage({ taskId }: { taskId: string }) {
  const navigate = useNavigate();
  const { users } = useUsersLive();
  const { activeMemberId } = useActiveMember();
  const { data: task, isLoading, isError, error, refetch } = useTaskQuery(taskId);
  const updateMutation = useUpdateTaskMutation();

  function handleSubmit(values: TaskFormValues) {
    updateMutation.mutate(
      {
        id: taskId,
        payload: {
          title: values.title,
          description: values.description,
          priority: values.priority,
          status: values.status,
          assigneeId: values.assigneeId || null,
          dueDate: values.dueDate || null,
          actorId: activeMemberId,
        },
      },
      {
        onSuccess: () => {
          navigate({ to: '/tasks/$taskId', params: { taskId } });
        },
      },
    );
  }

  if (isLoading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (isError || !task) {
    return (
      <ErrorState
        title="Could not load task for editing"
        message={error instanceof Error ? error.message : 'Task not found'}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to="/tasks/$taskId"
        params={{ taskId }}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to task details
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Edit Task</CardTitle>
          <CardDescription>
            Update task metadata, assignment, priority, due date, or workflow status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm
            key={task.id}
            mode="edit"
            initialTask={task}
            users={users}
            isSubmitting={updateMutation.isPending}
            serverError={
              updateMutation.isError
                ? updateMutation.error instanceof Error
                  ? updateMutation.error.message
                  : 'Failed to update task'
                : null
            }
            onSubmit={handleSubmit}
            onCancel={() => navigate({ to: '/tasks/$taskId', params: { taskId } })}
          />
        </CardContent>
      </Card>
    </div>
  );
}
