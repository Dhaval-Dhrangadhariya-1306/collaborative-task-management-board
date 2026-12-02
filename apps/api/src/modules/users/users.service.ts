import type { UserWithStats } from '@taskboard/shared';
import * as usersRepository from './users.repository.js';

export async function listUsers(): Promise<UserWithStats[]> {
  return usersRepository.findAllUsersWithStats();
}
