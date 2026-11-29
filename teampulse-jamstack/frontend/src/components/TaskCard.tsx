import { Link } from 'react-router-dom';
import type { Task } from '../types';
import { StatusBadge } from './StatusBadge';

export function TaskCard({ task }: { task: Task }) {
  return (
    <li className="card task-card">
      <div className="task-card-head">
        <Link to={`/tasks/${task.id}`} className="task-title">
          {task.title}
        </Link>
        <StatusBadge status={task.status} />
      </div>
      <p className="muted">
        {task.assignee ? `Assigned to ${task.assignee.name}` : 'Unassigned'} · created by {task.creator?.name ?? 'unknown'}
      </p>
    </li>
  );
}
