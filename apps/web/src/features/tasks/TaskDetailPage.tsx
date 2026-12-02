import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Calendar, Clock, Pencil, Trash2, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import type { TaskStatus } from '@taskboard/shared';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '@taskboard/shared';
import { Avatar } from '@/components/ui/avatar';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { ErrorState, LoadingSkeleton } from '@/components/ui/states';
import { ActivityTimeline } from '@/features/activity/ActivityTimeline';
import { useActiveMember } from '@/hooks/useActiveMember';
import {
  useDeleteTaskMutation,
  useTaskActivitiesQuery,
  useTaskQuery,
  useUpdateTaskMutation,
} from '@/hooks/useTasks';
import { cn, formatDateTime, formatShortDate, isTaskOverdue } from '@/lib/utils';

export function TaskDetailPage({ taskId }: { taskId: string }) {
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { activeMemberId } = useActiveMember();

  const {
    data: task,
    isLoading,
    isError,
    error,
    refetch,
  } = useTaskQuery(taskId);

  const {
    data: activities,
    isLoading: activitiesLoading,
    isError: activitiesError,
    refetch: refetchActivities,
  } = useTaskActivitiesQuery(taskId);

  const updateMutation = useUpdateTaskMutation();
  const deleteMutation = useDeleteTaskMutation();

  function handleStatusChange(newStatus: TaskStatus) {
    if (!task || task.status === newStatus) return;
    updateMutation.mutate({
      id: task.id,
      payload: {
        status: newStatus,
        actorId: activeMemberId,
      },
    });
  }

  function handleDeleteConfirm() {
    if (!task) return;
    deleteMutation.mutate(
      { id: task.id, actorId: activeMemberId },
      {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          navigate({ to: '/tasks', search: {} });
        },
      },
    );
  }

  if (isLoading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (isError || !task) {
    return (
      <div className="space-y-4">
        <Link
          to="/tasks"
          search={{}}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tasks
        </Link>
        <ErrorState
          title="Task not found"
          message={error instanceof Error ? error.message : 'Unable to load task details.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const overdue = isTaskOverdue(task.dueDate, task.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/tasks"
          search={{}}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tasks
        </Link>

        <div className="flex items-center gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link to="/tasks/$taskId/edit" params={{ taskId: task.id }}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Task
            </Link>
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {updateMutation.isError || deleteMutation.isError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {updateMutation.isError
            ? updateMutation.error instanceof Error
              ? updateMutation.error.message
              : 'Failed to update task.'
            : deleteMutation.error instanceof Error
              ? deleteMutation.error.message
              : 'Failed to delete task.'}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={task.status} />
                <PriorityBadge priority={task.priority} />
                {overdue ? (
                  <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                    Overdue
                  </span>
                ) : null}
              </div>
              <CardTitle className="text-xl leading-snug">{task.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {task.description || 'No description provided for this task.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity History</CardTitle>
            </CardHeader>
            <CardContent>
              {activitiesLoading ? (
                <LoadingSkeleton rows={3} />
              ) : activitiesError ? (
                <ErrorState
                  message="Failed to load activity history."
                  onRetry={() => refetchActivities()}
                />
              ) : (
                <ActivityTimeline activities={activities ?? []} />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm uppercase tracking-wider text-slate-500">
                Task Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <label
                  htmlFor="detail-status-select"
                  className="block text-xs font-medium text-slate-500"
                >
                  Workflow Status
                </label>
                <select
                  id="detail-status-select"
                  value={task.status}
                  disabled={updateMutation.isPending}
                  onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus-visible:border-indigo-500 focus-visible:outline-none"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {TASK_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-medium text-slate-500">Assignee</div>
                <div className="mt-1.5 flex items-center gap-2.5">
                  {task.assignee ? (
                    <>
                      <Avatar
                        name={task.assignee.name}
                        avatarUrl={task.assignee.avatarUrl}
                        size="sm"
                      />
                      <div>
                        <div className="font-medium text-slate-900">{task.assignee.name}</div>
                        <div className="text-xs text-slate-500">{task.assignee.email}</div>
                      </div>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <UserIcon className="h-4 w-4 text-slate-400" />
                      Unassigned
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-medium text-slate-500">Due Date</div>
                <div
                  className={cn(
                    'mt-1.5 flex items-center gap-1.5 font-medium',
                    overdue ? 'text-rose-600' : 'text-slate-800',
                  )}
                >
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {formatShortDate(task.dueDate)}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-medium text-slate-500">Created</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-slate-700">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {formatDateTime(task.createdAt)}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-medium text-slate-500">Last Updated</div>
                <div className="mt-1.5 text-slate-700">{formatDateTime(task.updatedAt)}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete this task?"
        description={`"${task.title}" will be removed from active task boards and KPI metrics. Its deletion will be recorded in the activity audit trail.`}
        confirmLabel="Delete Task"
        isPending={deleteMutation.isPending}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
