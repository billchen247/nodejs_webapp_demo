import { TASK_STATUSES, type TaskStatus, type User } from '../types';

export interface TaskFilterValue {
  status: TaskStatus | '';
  assignee: string;
}

export function TaskFilters({ value, users, onChange }: { value: TaskFilterValue; users: User[]; onChange: (v: TaskFilterValue) => void }) {
  return (
    <div className="filters">
      <label>
        Status
        <select value={value.status} onChange={(e) => onChange({ ...value, status: e.target.value as TaskStatus | '' })}>
          <option value="">All</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Assignee
        <select value={value.assignee} onChange={(e) => onChange({ ...value, assignee: e.target.value })}>
          <option value="">Anyone</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
