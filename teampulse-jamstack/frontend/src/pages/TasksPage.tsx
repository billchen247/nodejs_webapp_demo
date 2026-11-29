import { useMemo, useState } from 'react';
import * as api from '../api/tasks';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { TaskCard } from '../components/TaskCard';
import { TaskFilters, type TaskFilterValue } from '../components/TaskFilters';
import { TaskForm } from '../components/TaskForm';
import { useTasks } from '../hooks/useTasks';
import { useUsers } from '../hooks/useUsers';
import type { TaskInput } from '../types';

export function TasksPage() {
  const { tasks, loading, error, reload } = useTasks();
  const { users } = useUsers();
  const [filters, setFilters] = useState<TaskFilterValue>({ status: '', assignee: '' });
  const [creating, setCreating] = useState(false);

  const visible = useMemo(
    () =>
      tasks.filter(
        (t) => (!filters.status || t.status === filters.status) && (!filters.assignee || t.assignee?.id === filters.assignee),
      ),
    [tasks, filters],
  );

  const create = async (input: TaskInput) => {
    await api.createTask(input); // the TASK_CREATED event (or reload) adds it to the list
    await reload();
    setCreating(false);
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Tasks</h1>
        <button type="button" className="btn btn-primary" onClick={() => setCreating((c) => !c)}>
          {creating ? 'Close' : 'New task'}
        </button>
      </div>
      {creating && <TaskForm users={users} submitLabel="Create task" onSubmit={create} onCancel={() => setCreating(false)} />}
      <TaskFilters value={filters} users={users} onChange={setFilters} />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : visible.length === 0 ? (
        <EmptyState message="No tasks match your filters." />
      ) : (
        <ul className="task-list" aria-label="Tasks">
          {visible.map((t) => (
            <TaskCard key={t.id} task={t} />
          ))}
        </ul>
      )}
    </div>
  );
}
