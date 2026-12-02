# Collaborative Task Management Board (Alrize TaskBoard)

A production-quality, full-stack collaborative task management application where a small team can create, assign, prioritize, filter, and track work items through a Kanban workflow with persistent PostgreSQL storage, transactional activity history, and live dashboard metrics.

---

## Features

- **Dashboard & Real-Time KPIs**: Five live metrics computed in PostgreSQL (`Total Tasks`, `Open Tasks`, `In Progress`, `Completed`, `Overdue`).
- **Kanban Board & List View**: Four workflow columns (`Open`, `In Progress`, `Blocked`, `Completed`) with HTML5 drag-and-drop and accessible inline status selectors on every task card.
- **Server-Side Search, Filtering, Sorting & Pagination**: Case-insensitive search across title and description, filters by status, priority, and assignee (including unassigned), sorting, and pagination handled directly on the Express API + PostgreSQL.
- **Full Task CRUD**: Create, view, edit, and soft-delete tasks with confirmation dialogs and both client-side and server-side Zod validation.
- **Transactional Activity Audit Trail**: Automatically records `CREATED`, `STATUS_CHANGED`, `PRIORITY_CHANGED`, `ASSIGNEE_CHANGED`, `DUE_DATE_CHANGED`, `UPDATED`, and `DELETED` events inside PostgreSQL transactions alongside task mutations.
- **Team Overview**: View team members with initials/avatars and live assigned, active, and completed task counts.
- **Responsive & Accessible UI**: Desktop sidebar, mobile slide-over drawer, keyboard-accessible forms and controls, and clear loading, empty, and error states.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, TanStack Router, TanStack Query, TanStack DB (`@tanstack/react-db`, `@tanstack/query-db-collection`), Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide Icons |
| **Backend** | Node.js, Express, TypeScript, Zod, Helmet, CORS |
| **Database** | PostgreSQL 16, Drizzle ORM, Drizzle Kit migrations |
| **Tooling & Testing** | npm workspaces, Docker Compose, Vitest, Supertest, React Testing Library, ESLint, Prettier |

---

## Architecture & Folder Structure

```text
.
├── apps/
│   ├── api/
│   │   └── src/
│   │       ├── __tests__/         # Supertest + Vitest PostgreSQL integration tests
│   │       ├── config/            # Validated environment config
│   │       ├── db/                # Drizzle schema, connection pool, migrate & seed scripts
│   │       ├── middleware/        # Zod validation middleware, 404 & centralized error handler
│   │       ├── modules/
│   │       │   ├── activities/    # Repository, service, controller, routes
│   │       │   ├── dashboard/     # KPI aggregation repository, service, controller, routes
│   │       │   ├── tasks/         # Task CRUD, search/filter, transactional activity logging
│   │       │   └── users/         # Team members & task count stats
│   │       ├── utils/             # AppError and standardized response helpers
│   │       ├── app.ts             # Express app factory
│   │       └── server.ts          # HTTP server entrypoint
│   │
│   └── web/
│       └── src/
│           ├── components/
│           │   ├── layout/        # Desktop sidebar & mobile drawer navigation
│           │   └── ui/            # Reusable accessible UI primitives
│           ├── features/
│           │   ├── activity/      # Chronological activity timeline & feed page
│           │   ├── dashboard/     # KPI cards & dashboard workspace
│           │   ├── members/       # Team directory & workload overview
│           │   └── tasks/         # Kanban board, task cards, filters, forms, detail page
│           ├── hooks/             # TanStack Query + TanStack DB hooks, debounce, active member
│           ├── lib/               # API client, QueryClient, TanStack DB collections, utils
│           ├── routes/            # TanStack Router route tree
│           ├── test/              # Vitest + React Testing Library test suite
│           └── main.tsx
│
├── packages/
│   └── shared/                    # Shared Zod schemas, enums, labels, and TypeScript types
├── drizzle/                       # Generated Drizzle SQL migrations
├── docker-compose.yml             # PostgreSQL 16 service
├── drizzle.config.ts              # Drizzle Kit configuration
├── .env.example                   # Environment variable template
└── package.json                   # Root workspace scripts
```

---

## TanStack Query + TanStack DB Synchronization Strategy

To guarantee **zero competing sources of truth**:

1. **Single Authoritative Server Cache (TanStack Query)**:
   All HTTP requests go through `apps/web/src/lib/api.ts` and are cached by the shared `queryClient` (`apps/web/src/lib/queryClient.ts`).
2. **Query-Backed Reactive Collections (TanStack DB)**:
   `usersCollection` and `tasksCollection` (`apps/web/src/lib/collections.ts`) are created with `createCollection(queryCollectionOptions({ queryKey, queryFn, queryClient, getKey }))`. TanStack DB materializes reactive client collections directly from TanStack Query's cache rather than maintaining a separate store.
3. **Server-Side Filtered Queries**:
   Paginated, searched, and filtered task queries (`useTasksQuery`) execute against the Express REST API (`GET /api/tasks?...`) so filtering and search always happen on PostgreSQL.
4. **Unified Post-Mutation Reconciliation**:
   Mutations (`useCreateTaskMutation`, `useUpdateTaskMutation`, `useDeleteTaskMutation`) call the Express API and invoke `invalidateTaskRelatedQueries(taskId)` on success. Invalidating `['tasks']`, `['users']`, `['dashboard', 'stats']`, and `['activities']` automatically resynchronizes both TanStack Query consumers and TanStack DB `useLiveQuery` subscribers without duplicate fetching or fragile manual cache stitching.

---

## Database Schema

Managed exclusively via Drizzle migrations (`drizzle/`):

- **`users`**: `id` (UUID PK), `name`, `email` (unique), `avatar_url`, `created_at`, `updated_at`.
- **`tasks`**: `id` (UUID PK), `title`, `description`, `status` (`OPEN | IN_PROGRESS | BLOCKED | COMPLETED`), `priority` (`LOW | MEDIUM | HIGH | CRITICAL`), `assignee_id` (nullable FK → `users.id`, `ON DELETE SET NULL`), `due_date` (nullable), `deleted_at` (nullable soft-delete timestamp), `created_at`, `updated_at`. Indexed on `status`, `priority`, `assignee_id`, `due_date`, and `deleted_at`.
- **`task_activities`**: `id` (UUID PK), `task_id` (FK → `tasks.id`, `ON DELETE CASCADE`), `actor_id` (nullable FK → `users.id`, `ON DELETE SET NULL`), `action`, `old_value`, `new_value`, `created_at`. Indexed on `(task_id, created_at)` and `created_at`.

---

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node 24)
- npm 10+
- Docker Desktop (for PostgreSQL via Docker Compose)

### 1. Environment Setup

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start PostgreSQL

```bash
docker compose up -d
```

### 4. Run Migrations & Seed Data

```bash
npm run db:migrate
npm run db:seed
```

The seed script is idempotent and safe to rerun without duplicating users or tasks.

### 5. Start Development Servers

```bash
npm run dev
```

- **Frontend (Vite)**: http://localhost:5173
- **Backend API (Express)**: http://localhost:4000

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run API and Web dev servers concurrently |
| `npm run build` | Build `@taskboard/shared`, `@taskboard/api`, and `@taskboard/web` |
| `npm run typecheck` | Run TypeScript checks across all workspaces |
| `npm run lint` | Run ESLint across the monorepo |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run backend integration tests and frontend unit/component tests |
| `npm run test:api` | Run Express + PostgreSQL integration tests |
| `npm run test:web` | Run React component & hook tests |
| `npm run db:generate` | Generate new Drizzle SQL migrations from schema changes |
| `npm run db:migrate` | Apply pending Drizzle migrations to PostgreSQL |
| `npm run db:seed` | Seed realistic team members and sample tasks (idempotent) |

---

## REST API Reference

All responses follow a consistent envelope:

- **Success**: `{ "success": true, "data": ... }`
- **Error**: `{ "success": false, "error": { "code": "...", "message": "...", "details": [] } }`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `GET` | `/api/tasks` | List tasks (`search`, `status`, `priority`, `assigneeId`, `page`, `limit`, `sortBy`, `sortOrder`) |
| `POST` | `/api/tasks` | Create a task and record activity in a transaction |
| `GET` | `/api/tasks/:id` | Fetch task details by UUID |
| `PATCH` | `/api/tasks/:id` | Update task fields and record changed-field activities in a transaction |
| `DELETE` | `/api/tasks/:id` | Soft-delete a task and record a `DELETED` activity entry |
| `GET` | `/api/tasks/:id/activities` | Chronological activity history for a task |
| `GET` | `/api/activities` | Recent workspace-wide activity feed (`limit`) |
| `GET` | `/api/users` | List team members with assigned, in-progress, and completed task counts |
| `GET` | `/api/dashboard/stats` | Live KPI counts (`totalTasks`, `openTasks`, `inProgressTasks`, `blockedTasks`, `completedTasks`, `overdueTasks`) |

---

## Frontend Routes

- `/` — Dashboard with 5 KPI cards and filterable Kanban board
- `/tasks` — All Tasks / My Tasks (`?mine=true`) with Board & List views and pagination
- `/tasks/new` — Create a new task
- `/tasks/$taskId` — Task detail view with inline status update, delete confirmation, and activity timeline
- `/tasks/$taskId/edit` — Edit task form
- `/team` — Team members directory and completion stats
- `/activity` — Workspace-wide activity audit feed

---

## Known Limitations

- **No Authentication Layer**: Per the project brief, no login or user-registration system is implemented. The sidebar includes an **Acting as** member switcher so team members can view "My Tasks" and attribute activity history entries cleanly.
- **No Real-Time WebSockets**: Changes made by other users appear on query invalidation/refetch rather than push notifications.
