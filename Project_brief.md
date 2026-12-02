## **1. Project brief**

Build a collaborative task board where a small team can create, assign, prioritize, and track work items.

## **2. Functional requirements**

### **A. Task management**

Users should be able to:

- Create a task with title and description.
- Assign a priority: Low, Medium, High, Critical.
- Assign it to a team member.
- Set a due date.
- Edit and delete tasks.
- View task details.

### **B. Task workflow**

Each task has one of four statuses:

Open

In Progress

Blocked

Completed

Allow users to change a task's status from the dashboard or its detail page.

A Kanban-style board is preferred, but a simple list view is acceptable.

### **C. Dashboard**

Display:

- Total tasks.
- Open tasks.
- Tasks in progress.
- Completed tasks.
- Overdue tasks.

Include filtering by status, priority, and assignee, along with a simple search (server-side).

### **D. Activity history**

Whenever a task is created or its status changes, record the activity.

For example:

```
10:30 - Task created
10:45 - Assigned to Rahul
11:20 - Status changed: Open → In Progress
12:15 - Status changed: In Progress → Blocked
```

This is a small feature, but introduces a useful concept: maintaining an audit trail rather than simply overwriting database records.

## **3. Technical requirements**

| Technology      | Expected usage                                       |
| --------------- | ---------------------------------------------------- |
| React           | Component-based frontend                             |
| TanStack Router | File-based or code-based routing                     |
| TanStack Query  | API queries, mutations, cache management             |
| TanStack DB     | Client-side collections and reactive data operations |
| Express         | REST API                                             |
| PostgreSQL      | Persistent storage                                   |
| Drizzle         | Schema, migrations and database queries              |

Suggested routes:

```
/tasks
/tasks/new
/tasks/$taskId
/tasks/$taskId/edit
```

Suggested API:

```
GET     /api/tasks
POST    /api/tasks
GET     /api/tasks/:id
PATCH   /api/tasks/:id
DELETE  /api/tasks/:id

GET     /api/users
GET     /api/tasks/:id/activities
```

## **5. Best practices they must follow**

| Area              | Requirement                                                |
| ----------------- | ---------------------------------------------------------- |
| Project structure | Separate frontend components, hooks, API clients and types |
| Backend           | Separate routes, controllers, services and database access |
| Validation        | Validate incoming requests using Zod                       |
| Database          | Use Drizzle migrations; no manual table creation           |
| Types             | Use TypeScript across frontend and backend                 |
| API errors        | Consistent error response structure                        |
| Configuration     | Use environment variables; provide `.env.example`          |
| Frontend          | Handle loading, error and empty states                     |
| Data fetching     | Avoid unnecessary requests and duplicate server state      |
| Code quality      | ESLint and Prettier / Biome / Oxlint                       |
| Git               | Meaningful commits and a proper README                     |

One important instruction: **Do not maintain multiple competing sources of truth for server data.** They should have a clear strategy for how TanStack Query and TanStack DB work together.
