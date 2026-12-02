import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(
  'C:/Users/Dhaval Dhrangadhariy/.gemini/antigravity/brain/5216de26-177b-43eb-a5db-65900a16ce08/scratch/screenshots',
);

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

interface NetworkFailure {
  url: string;
  status: number;
  method: string;
}

function attachDiagnostics(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const networkFailures: NetworkFailure[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      networkFailures.push({
        url: res.url(),
        status: res.status(),
        method: res.request().method(),
      });
    }
  });

  return { consoleErrors, pageErrors, networkFailures };
}

async function readKpiNumbers(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  // Wait for KPI numbers to finish loading
  const kpiSection = page.getByRole('region', { name: 'Dashboard statistics' });
  await expect(kpiSection).toBeVisible();
  await expect(kpiSection.locator('.animate-pulse')).toHaveCount(0);

  const readMetric = async (label: string) => {
    const card = kpiSection.locator('div.rounded-xl', { hasText: label }).first();
    const text = await card.locator('p').textContent();
    return Number((text ?? '').trim());
  };

  return {
    total: await readMetric('Total Tasks'),
    open: await readMetric('Open Tasks'),
    inProgress: await readMetric('In Progress'),
    completed: await readMetric('Completed'),
    overdue: await readMetric('Overdue'),
  };
}

test.describe('Final Acceptance Tests — Collaborative Task Board', () => {
  test('Phase 1: Inspect all 8 screens for layout, typography, states, and zero console/network errors', async ({
    page,
  }) => {
    const diag = attachDiagnostics(page);

    // 1. Dashboard
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText('Total Tasks', { exact: true })).toBeVisible();
    await expect(page.getByText('Overdue', { exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Open column' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'In Progress column' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Blocked column' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Completed column' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-dashboard.png'), fullPage: true });

    // 2. All Tasks (Board + List view)
    await page.getByRole('link', { name: 'All Tasks' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole('heading', { name: 'All Tasks' })).toBeVisible();
    await page.getByRole('button', { name: 'List' }).click();
    await expect(page.locator('table')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-all-tasks.png'), fullPage: true });
    await page.getByRole('button', { name: 'Board' }).click();

    // 3. My Tasks
    await page.getByRole('link', { name: 'My Tasks' }).click();
    await expect(page).toHaveURL(/\/tasks\?mine=true/);
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-my-tasks.png'), fullPage: true });

    // 4. Create Task + client-side validation check
    await page.getByRole('link', { name: 'New Task' }).first().click();
    await expect(page).toHaveURL(/\/tasks\/new$/);
    await expect(page.getByRole('heading', { name: 'Create New Task' })).toBeVisible();
    await page.getByRole('button', { name: 'Create Task' }).click();
    await expect(page.getByText('Title is required')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-create-task.png'), fullPage: true });

    // 5. Task Details (open first seeded task)
    await page.goto('/tasks');
    const firstTaskLink = page.locator('article a').first();
    await expect(firstTaskLink).toBeVisible();
    await firstTaskLink.click();
    await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
    await expect(page.getByRole('heading', { name: 'Activity History' })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '05-task-details.png'),
      fullPage: true,
    });

    // 6. Edit Task
    await page.getByRole('link', { name: 'Edit Task' }).click();
    await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+\/edit$/);
    await expect(page.getByRole('heading', { name: 'Edit Task' })).toBeVisible();
    await expect(page.getByLabel('Status')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-edit-task.png'), fullPage: true });

    // 7. Team
    await page.getByRole('link', { name: 'Team', exact: true }).click();
    await expect(page).toHaveURL(/\/team$/);
    await expect(page.getByRole('heading', { name: 'Team' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aarav Mehta' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Priya Sharma' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-team.png'), fullPage: true });

    // 8. Activity History
    await page.getByRole('link', { name: 'Activity' }).click();
    await expect(page).toHaveURL(/\/activity$/);
    await expect(page.getByRole('heading', { name: 'Workspace Activity' })).toBeVisible();
    await expect(page.locator('ol li').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-activity.png'), fullPage: true });

    expect(diag.consoleErrors, 'Console errors').toEqual([]);
    expect(diag.pageErrors, 'Page errors').toEqual([]);
    expect(diag.networkFailures, 'Network failures').toEqual([]);
  });

  test('Phase 2: Full 12-step Functional User Journey with KPI & persistence verification', async ({
    page,
  }) => {
    const diag = attachDiagnostics(page);

    // Baseline KPIs
    const baseline = await readKpiNumbers(page);
    expect(baseline.total).toBeGreaterThanOrEqual(8);

    // 1–4. Create task with assignee, CRITICAL priority, and due date
    await page.getByRole('link', { name: 'New Task' }).first().click();
    await expect(page).toHaveURL(/\/tasks\/new$/);

    await page.getByLabel(/Title/i).fill('Playwright E2E Acceptance Task');
    await page.getByLabel(/Description/i).fill('Full lifecycle browser acceptance verification');
    await page.getByLabel(/Priority/i).selectOption('CRITICAL');

    const assigneeSelect = page.getByLabel(/Assignee/i);
    const priyaOption = await assigneeSelect
      .locator('option', { hasText: 'Priya Sharma' })
      .getAttribute('value');
    expect(priyaOption).toBeTruthy();
    await assigneeSelect.selectOption(priyaOption!);

    await page.getByLabel(/Due Date/i).fill('2026-12-20');

    const createRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/tasks') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Create Task' }).click();
    const createResp = await createRespPromise;
    expect(createResp.status()).toBe(201);

    await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
    const taskUrl = page.url();
    await expect(page.getByRole('heading', { name: 'Playwright E2E Acceptance Task' })).toBeVisible();
    await expect(page.getByText('Critical', { exact: true })).toBeVisible();
    await expect(page.locator('main').getByText('Priya Sharma').first()).toBeVisible();
    await expect(page.getByText('Dec 20, 2026')).toBeVisible();

    // Check KPIs after creation
    const afterCreate = await readKpiNumbers(page);
    expect(afterCreate.total).toBe(baseline.total + 1);
    expect(afterCreate.open).toBe(baseline.open + 1);

    // 5. Edit task title
    await page.goto(taskUrl);
    await page.getByRole('link', { name: 'Edit Task' }).click();
    await expect(page).toHaveURL(/\/edit$/);
    await page.getByLabel(/Title/i).fill('Playwright E2E Acceptance Task (Edited)');
    const editRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/tasks/') && res.request().method() === 'PATCH',
    );
    await page.getByRole('button', { name: 'Save Changes' }).click();
    expect((await editRespPromise).status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Playwright E2E Acceptance Task (Edited)' }),
    ).toBeVisible();

    // 6–8. Change status: IN_PROGRESS -> BLOCKED -> COMPLETED
    const statusSelect = page.getByLabel('Workflow Status');
    for (const nextStatus of ['IN_PROGRESS', 'BLOCKED', 'COMPLETED'] as const) {
      const patchPromise = page.waitForResponse(
        (res) => res.url().includes('/api/tasks/') && res.request().method() === 'PATCH',
      );
      await statusSelect.selectOption(nextStatus);
      expect((await patchPromise).status()).toBe(200);
    }

    // 9. Verify all changes in Activity History
    const timeline = page.locator('ol');
    await expect(timeline).toContainText('created this task');
    await expect(timeline).toContainText('updated assignee');
    await expect(timeline).toContainText('updated task details');
    await expect(timeline).toContainText('Playwright E2E Acceptance Task (Edited)');
    await expect(timeline).toContainText('In Progress');
    await expect(timeline).toContainText('Blocked');
    await expect(timeline).toContainText('Completed');

    // Verify KPIs after moving to COMPLETED
    const afterComplete = await readKpiNumbers(page);
    expect(afterComplete.total).toBe(baseline.total + 1);
    expect(afterComplete.completed).toBe(baseline.completed + 1);
    expect(afterComplete.open).toBe(baseline.open);

    // 10. Delete the task
    await page.goto(taskUrl);
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('heading', { name: 'Delete this task?' })).toBeVisible();
    const deletePromise = page.waitForResponse(
      (res) => res.url().includes('/api/tasks/') && res.request().method() === 'DELETE',
    );
    await page.getByRole('button', { name: 'Delete Task' }).click();
    expect((await deletePromise).status()).toBe(200);
    await expect(page).toHaveURL(/\/tasks$/);

    // 11–12. Refresh browser and verify deleted task remains deleted + KPIs restored
    await page.reload();
    await expect(page.getByRole('heading', { name: 'All Tasks' })).toBeVisible();
    await expect(page.getByText('Playwright E2E Acceptance Task (Edited)')).toHaveCount(0);

    const afterDelete = await readKpiNumbers(page);
    expect(afterDelete.total).toBe(baseline.total);
    expect(afterDelete.completed).toBe(baseline.completed);
    expect(afterDelete.open).toBe(baseline.open);

    expect(diag.consoleErrors, 'Console errors').toEqual([]);
    expect(diag.pageErrors, 'Page errors').toEqual([]);
    expect(diag.networkFailures, 'Network failures').toEqual([]);
  });

  test('Phase 3: Server-side filtering, search, combined filters, clear filters, and My Tasks', async ({
    page,
  }) => {
    const diag = attachDiagnostics(page);

    await page.goto('/tasks');
    await expect(page.getByRole('heading', { name: 'All Tasks' })).toBeVisible();

    // Filter by Status = BLOCKED
    const statusReq = page.waitForResponse(
      (res) => res.url().includes('/api/tasks') && res.url().includes('status=BLOCKED'),
    );
    await page.getByLabel('Filter by status').selectOption('BLOCKED');
    expect((await statusReq).status()).toBe(200);
    await expect(
      page.getByRole('link', { name: 'Resolve CI Docker Compose networking flake' }),
    ).toBeVisible();

    // Clear filters
    await page.getByRole('button', { name: 'Clear filters' }).click();

    // Filter by Priority = CRITICAL
    const priorityReq = page.waitForResponse(
      (res) => res.url().includes('/api/tasks') && res.url().includes('priority=CRITICAL'),
    );
    await page.getByLabel('Filter by priority').selectOption('CRITICAL');
    expect((await priorityReq).status()).toBe(200);
    await expect(
      page.getByRole('link', { name: 'Build Kanban drag-and-drop & quick status transitions' }),
    ).toBeVisible();

    // Combine with Status = IN_PROGRESS and Search = "Kanban"
    const combinedReq = page.waitForResponse(
      (res) =>
        res.url().includes('/api/tasks') &&
        res.url().includes('priority=CRITICAL') &&
        res.url().includes('status=IN_PROGRESS') &&
        res.url().includes('search=Kanban'),
    );
    await page.getByLabel('Filter by status').selectOption('IN_PROGRESS');
    await page.getByLabel('Search tasks').fill('Kanban');
    expect((await combinedReq).status()).toBe(200);
    await expect(page.locator('article')).toHaveCount(1);
    await expect(
      page.getByRole('link', { name: 'Build Kanban drag-and-drop & quick status transitions' }),
    ).toBeVisible();

    // Empty state via unmatched search
    const emptyReq = page.waitForResponse(
      (res) => res.url().includes('/api/tasks') && res.url().includes('search=nonexistent_xyz_999'),
    );
    await page.getByLabel('Search tasks').fill('nonexistent_xyz_999');
    expect((await emptyReq).status()).toBe(200);
    await expect(page.getByText('No tasks found')).toBeVisible();

    // Clear filters restores full board
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.locator('article').first()).toBeVisible();

    // Filter by Assignee = Rahul Nair
    const assigneeSelect = page.getByLabel('Filter by assignee');
    const rahulId = await assigneeSelect
      .locator('option', { hasText: 'Rahul Nair' })
      .getAttribute('value');
    expect(rahulId).toBeTruthy();
    const assigneeReq = page.waitForResponse(
      (res) => res.url().includes('/api/tasks') && res.url().includes(`assigneeId=${rahulId}`),
    );
    await assigneeSelect.selectOption(rahulId!);
    expect((await assigneeReq).status()).toBe(200);
    await expect(
      page.getByRole('link', { name: 'Implement server-side task search and filtering' }),
    ).toBeVisible();

    // My Tasks mode + switching back to All assignees
    await page.getByRole('link', { name: 'My Tasks' }).click();
    await expect(page).toHaveURL(/\/tasks\?mine=true/);
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible();
    await page.getByLabel('Filter by assignee').selectOption('');
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole('heading', { name: 'All Tasks' })).toBeVisible();

    expect(diag.consoleErrors, 'Console errors').toEqual([]);
    expect(diag.pageErrors, 'Page errors').toEqual([]);
    expect(diag.networkFailures, 'Network failures').toEqual([]);
  });

  test('Phase 4: Responsive verification across Desktop, Laptop, Tablet, and Mobile viewports', async ({
    page,
  }) => {
    const diag = attachDiagnostics(page);

    const viewports = [
      { name: 'Desktop', width: 1440, height: 900, expectDesktopSidebar: true },
      { name: 'Laptop', width: 1366, height: 768, expectDesktopSidebar: true },
      { name: 'Tablet', width: 768, height: 1024, expectDesktopSidebar: false },
      { name: 'Mobile', width: 390, height: 844, expectDesktopSidebar: false },
    ] as const;

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ['/', '/tasks', '/tasks/new']) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');

        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(overflow, `Horizontal overflow on ${vp.name} (${vp.width}x${vp.height}) at ${route}`).toBe(
          false,
        );
      }

      await page.goto('/');
      if (vp.expectDesktopSidebar) {
        await expect(page.locator('aside').first()).toBeVisible();
      } else {
        const menuBtn = page.getByRole('button', { name: 'Open navigation menu' });
        await expect(menuBtn).toBeVisible();
        await menuBtn.click();
        await expect(page.getByRole('button', { name: 'Close navigation menu' })).toBeVisible();
        if (vp.name === 'Tablet') {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-tablet-drawer.png') });
        }
        await page.getByRole('button', { name: 'Close navigation menu' }).click();
      }

      if (vp.name === 'Mobile') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-mobile-dashboard.png'), fullPage: true });
      }
    }

    expect(diag.consoleErrors, 'Console errors').toEqual([]);
    expect(diag.pageErrors, 'Page errors').toEqual([]);
    expect(diag.networkFailures, 'Network failures').toEqual([]);
  });
});
