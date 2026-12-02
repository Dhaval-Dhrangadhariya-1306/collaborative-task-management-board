import type { DashboardStats } from '@taskboard/shared';
import * as dashboardRepository from './dashboard.repository.js';

export async function fetchDashboardStats(): Promise<DashboardStats> {
  return dashboardRepository.getDashboardStats();
}
