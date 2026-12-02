import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, Clock, ListTodo, Mail } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/states';
import { useUsersLive } from '@/hooks/useTasks';

export function TeamPage() {
  const { users, isLoading, isError } = useUsersLive();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Team</h1>
        <p className="mt-1 text-sm text-slate-500">
          Workspace members and their current assigned and completed task counts.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : isError ? (
        <ErrorState message="Failed to load team members." />
      ) : users.length === 0 ? (
        <EmptyState
          title="No team members found"
          description="Run the database seed script to populate workspace members."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {users.map((member) => {
            const completionRate =
              member.assignedCount > 0
                ? Math.round((member.completedCount / member.assignedCount) * 100)
                : 0;

            return (
              <Card key={member.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-3.5">
                    <Avatar name={member.name} avatarUrl={member.avatarUrl} size="lg" />
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-slate-900">
                        {member.name}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{member.email}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                        <ListTodo className="h-3 w-3" aria-hidden="true" />
                        Assigned
                      </div>
                      <div className="mt-1 text-lg font-semibold text-slate-900">
                        {member.assignedCount}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Active
                      </div>
                      <div className="mt-1 text-lg font-semibold text-indigo-600">
                        {member.inProgressCount}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Done
                      </div>
                      <div className="mt-1 text-lg font-semibold text-emerald-600">
                        {member.completedCount}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Completion rate</span>
                      <span className="font-medium text-slate-700">{completionRate}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${completionRate}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3">
                  <Link
                    to="/tasks"
                    search={{ assigneeId: member.id }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    View assigned tasks
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
