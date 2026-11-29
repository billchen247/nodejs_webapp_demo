import type { TaskStatus } from '../types';

const CLASS: Record<TaskStatus, string> = {
  'To Do': 'badge-todo',
  'In Progress': 'badge-progress',
  Done: 'badge-done',
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`badge ${CLASS[status]}`}>{status}</span>;
}
