import type { TaskActivity } from '@taskboard/shared';
import * as activitiesRepository from './activities.repository.js';

export async function listTaskActivities(taskId: string): Promise<TaskActivity[]> {
  return activitiesRepository.findActivitiesByTaskId(taskId);
}

export async function listRecentActivities(limit: number): Promise<TaskActivity[]> {
  return activitiesRepository.findRecentActivities(limit);
}
