import { eq } from 'drizzle-orm';
import { db, pool } from './index.js';
import { taskActivities, tasks, users } from './schema.js';

// Deterministic UUIDs so seed script is strictly idempotent and safe to rerun
const SEED_USERS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@nexcell.dev',
    avatarUrl: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Priya Sharma',
    email: 'priya.sharma@nexcell.dev',
    avatarUrl: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Rahul Nair',
    email: 'rahul.nair@nexcell.dev',
    avatarUrl: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Elena Rostova',
    email: 'elena.rostova@nexcell.dev',
    avatarUrl: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'Marcus Chen',
    email: 'marcus.chen@nexcell.dev',
    avatarUrl: null,
  },
] as const;

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(17, 0, 0, 0);
  return date;
}

const SEED_TASKS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    title: 'Design PostgreSQL schema & migration pipeline',
    description:
      'Define normalized tables for users, tasks, and activity audit trails with Drizzle ORM and indexed lookup columns.',
    status: 'COMPLETED' as const,
    priority: 'HIGH' as const,
    assigneeId: SEED_USERS[0].id,
    dueDate: daysFromNow(-4),
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    title: 'Implement server-side task search and filtering',
    description:
      'Support case-insensitive search across title and description plus status, priority, assignee filters and pagination.',
    status: 'IN_PROGRESS' as const,
    priority: 'HIGH' as const,
    assigneeId: SEED_USERS[2].id,
    dueDate: daysFromNow(2),
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    title: 'Audit API error responses & Zod validation schemas',
    description:
      'Ensure all endpoints return standardized error payloads with clear field-level validation details.',
    status: 'OPEN' as const,
    priority: 'MEDIUM' as const,
    assigneeId: SEED_USERS[1].id,
    dueDate: daysFromNow(5),
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    title: 'Resolve CI Docker Compose networking flake',
    description:
      'Investigate intermittent Postgres healthcheck timeout during integration test runs in GitHub Actions.',
    status: 'BLOCKED' as const,
    priority: 'CRITICAL' as const,
    assigneeId: SEED_USERS[4].id,
    dueDate: daysFromNow(-2),
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    title: 'Build Kanban drag-and-drop & quick status transitions',
    description:
      'Enable smooth status transitions directly from the Kanban board while keeping TanStack Query and TanStack DB synchronized.',
    status: 'IN_PROGRESS' as const,
    priority: 'CRITICAL' as const,
    assigneeId: SEED_USERS[3].id,
    dueDate: daysFromNow(-1),
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    title: 'Add keyboard navigation and ARIA labels to task modal',
    description:
      'Verify focus traps, escape-key dismissal, and screen-reader announcements across task creation and delete confirmation dialogs.',
    status: 'OPEN' as const,
    priority: 'LOW' as const,
    assigneeId: SEED_USERS[1].id,
    dueDate: daysFromNow(9),
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    title: 'Prepare release checklist for Q4 workspace rollout',
    description:
      'Document environment setup, migration steps, and smoke test plan for onboarding the product engineering squad.',
    status: 'COMPLETED' as const,
    priority: 'MEDIUM' as const,
    assigneeId: SEED_USERS[0].id,
    dueDate: daysFromNow(-6),
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    title: 'Optimize dashboard KPI aggregation queries',
    description:
      'Consolidate dashboard counts (total, open, in progress, completed, overdue) into a single filtered SQL query.',
    status: 'OPEN' as const,
    priority: 'HIGH' as const,
    assigneeId: null,
    dueDate: daysFromNow(3),
  },
];

async function seed() {
  console.log('Seeding database...');

  for (const user of SEED_USERS) {
    await db
      .insert(users)
      .values(user)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          name: user.name,
          avatarUrl: user.avatarUrl,
          updatedAt: new Date(),
        },
      });
  }

  let createdTasks = 0;
  for (const task of SEED_TASKS) {
    const existing = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(eq(tasks.id, task.id))
      .limit(1);

    if (existing.length === 0) {
      await db.transaction(async (tx) => {
        await tx.insert(tasks).values(task);
        await tx.insert(taskActivities).values({
          taskId: task.id,
          actorId: task.assigneeId ?? SEED_USERS[0].id,
          action: 'CREATED',
          oldValue: null,
          newValue: task.title,
        });

        if (task.status !== 'OPEN') {
          await tx.insert(taskActivities).values({
            taskId: task.id,
            actorId: task.assigneeId ?? SEED_USERS[0].id,
            action: 'STATUS_CHANGED',
            oldValue: 'OPEN',
            newValue: task.status,
          });
        }
      });
      createdTasks += 1;
    }
  }

  console.log(
    `Seed complete: ${SEED_USERS.length} users ensured, ${createdTasks} new tasks created (${SEED_TASKS.length - createdTasks} already existed).`,
  );
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
