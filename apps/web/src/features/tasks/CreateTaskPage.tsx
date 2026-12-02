import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useActiveMember } from '@/hooks/useActiveMember';
import { useCreateTaskMutation, useUsersLive } from '@/hooks/useTasks';
import { TaskForm, type TaskFormValues } from './TaskForm';

export function CreateTaskPage() {
  const navigate = useNavigate();
  const { users } = useUsersLive();
  const { activeMemberId } = useActiveMember();
  const createMutation = useCreateTaskMutation();

  function handleSubmit(values: TaskFormValues) {
    createMutation.mutate(
      {
        title: values.title,
        description: values.description,
        priority: values.priority,
        status: 'OPEN',
        assigneeId: values.assigneeId || null,
        dueDate: values.dueDate || null,
        actorId: activeMemberId,
      },
      {
        onSuccess: (created) => {
          navigate({ to: '/tasks/$taskId', params: { taskId: created.id } });
        },
      },
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to="/tasks"
        search={{}}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to tasks
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Create New Task</CardTitle>
          <CardDescription>
            Add a work item, assign a team member, set priority, and schedule a due date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm
            mode="create"
            users={users}
            isSubmitting={createMutation.isPending}
            serverError={
              createMutation.isError
                ? createMutation.error instanceof Error
                  ? createMutation.error.message
                  : 'Failed to create task'
                : null
            }
            onSubmit={handleSubmit}
            onCancel={() => navigate({ to: '/tasks', search: {} })}
          />
        </CardContent>
      </Card>
    </div>
  );
}
