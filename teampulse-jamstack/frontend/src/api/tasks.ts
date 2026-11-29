import { apiRequest } from '../services/apiClient';
import type { Task, TaskInput, TaskStatus } from '../types';

export interface TaskFilters {
  status?: TaskStatus | '';
  assignee?: string;
}

export async function listTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.assignee) params.set('assignee', filters.assignee);
  const qs = params.toString();
  return (await apiRequest<{ tasks: Task[] }>(`/api/tasks${qs ? `?${qs}` : ''}`)).tasks;
}
export async function getTask(id: string): Promise<Task> {
  return (await apiRequest<{ task: Task }>(`/api/tasks/${id}`)).task;
}
export async function createTask(input: TaskInput): Promise<Task> {
  return (await apiRequest<{ task: Task }>('/api/tasks', { method: 'POST', body: input })).task;
}
export async function updateTask(id: string, input: Partial<TaskInput>): Promise<Task> {
  return (await apiRequest<{ task: Task }>(`/api/tasks/${id}`, { method: 'PUT', body: input })).task;
}
export async function updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
  return (await apiRequest<{ task: Task }>(`/api/tasks/${id}/status`, { method: 'PATCH', body: { status } })).task;
}
export async function deleteTask(id: string): Promise<void> {
  await apiRequest<void>(`/api/tasks/${id}`, { method: 'DELETE' });
}
