import { Link, useRouterState } from '@tanstack/react-router';
import {
  Activity,
  CheckSquare,
  Kanban,
  LayoutDashboard,
  Menu,
  Plus,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useActiveMember } from '@/hooks/useActiveMember';
import { useUsersLive } from '@/hooks/useTasks';
import { cn } from '@/lib/utils';

export function AppLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { users } = useUsersLive();
  const { activeMember, activeMemberId, setActiveMemberId } = useActiveMember();
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;
  const search = routerState.location.search as { mine?: boolean };

  const isDashboard = pathname === '/';
  const isMyTasks = pathname === '/tasks' && Boolean(search?.mine);
  const isAllTasks =
    (pathname === '/tasks' && !search?.mine) || pathname.startsWith('/tasks/');
  const isTeam = pathname === '/team';
  const isActivity = pathname === '/activity';

  const navItems = [
    {
      label: 'Dashboard',
      icon: LayoutDashboard,
      to: '/' as const,
      search: undefined,
      active: isDashboard,
    },
    {
      label: 'My Tasks',
      icon: UserCheck,
      to: '/tasks' as const,
      search: { mine: true } as const,
      active: isMyTasks,
    },
    {
      label: 'All Tasks',
      icon: Kanban,
      to: '/tasks' as const,
      search: {} as const,
      active: isAllTasks,
    },
    {
      label: 'Team',
      icon: Users,
      to: '/team' as const,
      search: undefined,
      active: isTeam,
    },
    {
      label: 'Activity',
      icon: Activity,
      to: '/activity' as const,
      search: undefined,
      active: isActivity,
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-900"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <CheckSquare className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">Alrize TaskBoard</div>
            <div className="text-[11px] text-slate-500">Team Workspace</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-4">
        <Button asChild className="w-full justify-center">
          <Link to="/tasks/new" onClick={() => setMobileMenuOpen(false)}>
            <Plus className="h-4 w-4" />
            New Task
          </Link>
        </Button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              search={item.search}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                item.active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <label
          htmlFor="active-member-select"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-500"
        >
          Acting as
        </label>
        <div className="flex items-center gap-2.5">
          {activeMember ? <Avatar name={activeMember.name} size="sm" /> : null}
          <select
            id="active-member-select"
            aria-label="Acting as team member"
            value={activeMemberId ?? ''}
            onChange={(e) => setActiveMemberId(e.target.value || null)}
            className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none"
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900">Alrize TaskBoard</span>
          </div>
          <Button asChild size="sm">
            <Link to="/tasks/new">
              <Plus className="h-3.5 w-3.5" />
              New
            </Link>
          </Button>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
