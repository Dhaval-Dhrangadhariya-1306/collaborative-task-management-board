import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flag,
  Pencil,
  PlusCircle,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type ActivityAction,
  type TaskActivity,
  type TaskPriority,
  type TaskStatus,
} from '@taskboard/shared';
import { EmptyState } from '@/components/ui/states';
import { formatDateTime } from '@/lib/utils';

function formatActivityValue(action: ActivityAction, value: string | null): string | null {
  if (!value) return null;
  if (action === 'STATUS_CHANGED' && value in TASK_STATUS_LABELS) {
    return TASK_STATUS_LABELS[value as TaskStatus];
  }
  if (action === 'PRIORITY_CHANGED' && value in TASK_PRIORITY_LABELS) {
    return TASK_PRIORITY_LABELS[value as TaskPriority];
  }
  return value;
}

function getActionMeta(action: ActivityAction) {
  switch (action) {
    case 'CREATED':
      return { label: 'created this task', icon: PlusCircle, tone: 'bg-indigo-50 text-indigo-600' };
    case 'STATUS_CHANGED':
      return { label: 'changed status', icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' };
    case 'PRIORITY_CHANGED':
      return { label: 'updated priority', icon: Flag, tone: 'bg-amber-50 text-amber-600' };
    case 'ASSIGNEE_CHANGED':
      return { label: 'updated assignee', icon: UserPlus, tone: 'bg-sky-50 text-sky-600' };
    case 'DUE_DATE_CHANGED':
      return { label: 'updated due date', icon: Calendar, tone: 'bg-violet-50 text-violet-600' };
    case 'DELETED':
      return { label: 'deleted task', icon: Trash2, tone: 'bg-rose-50 text-rose-600' };
    default:
      return { label: 'updated task details', icon: Pencil, tone: 'bg-slate-100 text-slate-600' };
  }
}

export function ActivityTimeline({
  activities,
  showTaskLink = false,
}: {
  activities: TaskActivity[];
  showTaskLink?: boolean;
}) {
  if (activities.length === 0) {
    return (
      <EmptyState
        title="No activity recorded yet"
        description="Changes to task status, priority, assignee, and due date will appear here automatically."
      />
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-6">
      {activities.map((activity) => {
        const meta = getActionMeta(activity.action);
        const Icon = meta.icon;
        const oldVal = formatActivityValue(activity.action, activity.oldValue);
        const newVal = formatActivityValue(activity.action, activity.newValue);

        return (
          <li key={activity.id} className="relative">
            <span
              className={`absolute -left-[35px] flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${meta.tone}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>

            <div className="rounded-lg border border-slate-200/80 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">
                    {activity.actorName ?? 'System'}
                  </span>{' '}
                  {meta.label}
                  {showTaskLink && activity.taskTitle ? (
                    <>
                      {' '}
                      on{' '}
                      {activity.taskId && activity.action !== 'DELETED' ? (
                        <Link
                          to="/tasks/$taskId"
                          params={{ taskId: activity.taskId }}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {activity.taskTitle}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-800">{activity.taskTitle}</span>
                      )}
                    </>
                  ) : null}
                </p>
                <time
                  dateTime={activity.createdAt}
                  className="text-xs text-slate-400"
                >
                  {formatDateTime(activity.createdAt)}
                </time>
              </div>

              {oldVal || newVal ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {oldVal ? (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                      {oldVal}
                    </span>
                  ) : null}
                  {oldVal && newVal ? (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  ) : null}
                  {newVal ? (
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                      {newVal}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
