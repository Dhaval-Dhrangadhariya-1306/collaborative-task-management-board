import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton } from '@/components/ui/states';
import { useRecentActivitiesQuery } from '@/hooks/useTasks';
import { ActivityTimeline } from './ActivityTimeline';

export function ActivityPage() {
  const { data: activities, isLoading, isError, error, refetch } = useRecentActivitiesQuery(50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Workspace Activity</h1>
        <p className="mt-1 text-sm text-slate-500">
          Complete audit trail of task creations, status transitions, priority updates, assignments,
          and deletions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Recorded directly in PostgreSQL transactions.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingSkeleton rows={5} />
          ) : isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : 'Failed to load workspace activity'}
              onRetry={() => refetch()}
            />
          ) : (
            <ActivityTimeline activities={activities ?? []} showTaskLink />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
