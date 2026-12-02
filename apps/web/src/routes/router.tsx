import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
} from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { ActivityPage } from '@/features/activity/ActivityPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TeamPage } from '@/features/members/TeamPage';
import { CreateTaskPage } from '@/features/tasks/CreateTaskPage';
import { EditTaskPage } from '@/features/tasks/EditTaskPage';
import { TaskDetailPage } from '@/features/tasks/TaskDetailPage';
import { TasksPage } from '@/features/tasks/TasksPage';

const rootRoute = createRootRoute({
  component: () => (
    <AppLayout>
      <Outlet />
    </AppLayout>
  ),
  notFoundComponent: () => (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you requested does not exist in this workspace.
      </p>
      <Button asChild className="mt-5">
        <Link to="/">Return to Dashboard</Link>
      </Button>
    </div>
  ),
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DashboardPage,
});

interface TasksSearchParams {
  mine?: boolean;
  assigneeId?: string;
}

const tasksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  validateSearch: (search: Record<string, unknown>): TasksSearchParams => ({
    mine: search.mine === true || search.mine === 'true' ? true : undefined,
    assigneeId: typeof search.assigneeId === 'string' ? search.assigneeId : undefined,
  }),
  component: function TasksRouteComponent() {
    const search = tasksRoute.useSearch();
    return <TasksPage mine={Boolean(search.mine)} initialAssigneeId={search.assigneeId} />;
  },
});

const newTaskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks/new',
  component: CreateTaskPage,
});

const taskDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks/$taskId',
  component: function TaskDetailRouteComponent() {
    const { taskId } = taskDetailRoute.useParams();
    return <TaskDetailPage taskId={taskId} />;
  },
});

const editTaskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks/$taskId/edit',
  component: function EditTaskRouteComponent() {
    const { taskId } = editTaskRoute.useParams();
    return <EditTaskPage taskId={taskId} />;
  },
});

const teamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/team',
  component: TeamPage,
});

const activityRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/activity',
  component: ActivityPage,
});

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  tasksRoute,
  newTaskRoute,
  taskDetailRoute,
  editTaskRoute,
  teamRoute,
  activityRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
