import { apiRequest } from '../services/apiClient';
import type { User } from '../types';

export async function listUsers(): Promise<User[]> {
  return (await apiRequest<{ users: User[] }>('/api/users')).users;
}
export async function updateProfile(name: string): Promise<User> {
  return (await apiRequest<{ user: User }>('/api/users/me', { method: 'PATCH', body: { name } })).user;
}
