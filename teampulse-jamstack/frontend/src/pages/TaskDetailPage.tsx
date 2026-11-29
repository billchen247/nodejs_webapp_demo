import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as api from '../api/tasks';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';
import { TaskForm } from '../components/TaskForm';
import { useSocket } from '../hooks/useSocket';
import { useUsers } from '../hooks/useUsers';
import { TASK_STATUSES, type Task, type TaskInput, type TaskStatus } from '../types';
import { errorMessage, formatDateTime } from '../utils/format';

export function TaskDetailPage() {
  const { taskId = '' } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();
  const { users } = useUsers();
  const [task, setTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTask(await api.getTask(taskId));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [taskId]);

  useEffect(() => {
    setTask(null);
    void load();
  }, [load]);

  useEffect(() => {
    const off = socket.subscribe((m) => {
      if (m.type === 'TASK_UPDATED' && (m.payload as Task).id === taskId) setTask(m.payload as Task);
      if (m.type === 'TASK_DELETED' && (m.payload as { id: string }).id === taskId) navigate('/tasks', { replace: true });
    });
    const offRe = socket.onReconnected(() => void load());
    return () => {
      off();
      offRe();
    };
  }, [socket, taskId, navigate, load]);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!task) return <LoadingState />;

  const changeStatus = async (status: TaskStatus) => {
    try {
      setActionError(null);
      setTask(await api.updateTaskStatus(task.id, status));
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };
  const save = async (input: TaskInput) => {
    setTask(await api.updateTask(task.id, input));
    setEditing(false);
  };
  const remove = async () => {
    try {
      await api.deleteTask(task.id);
      navigate('/tasks', { replace: true });
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <div className="page">
      <Link to="/tasks">&larr; All tasks</Link>
      {editing ? (
        <TaskForm users={users} initial={task} submitLabel="Save changes" onSubmit={save} onCancel={() => setEditing(false)} />
      ) : (
        <article className="card">
          <div className="page-head">
            <h1>{task.title}</h1>
            <StatusBadge status={task.status} />
          </div>
          <p>{task.description || <span className="muted">No description.</span>}</p>
          <dl className="details">
            <dt>Assignee</dt>
            <dd>{task.assignee?.name ?? 'Unassigned'}</dd>
            <dt>Created by</dt>
            <dd>{task.creator?.name ?? 'Unknown'}</dd>
            <dt>Updated</dt>
            <dd>{formatDateTime(task.updatedAt)}</dd>
          </dl>
          <div className="form-actions">
            <label>
              Status
              <select value={task.status} onChange={(e) => void changeStatus(e.target.value as TaskStatus)}>
                {TASK_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button type="button" className="btn" onClick={() => setEditing(true)}>
              Edit
            </button>
            {confirmDelete ? (
              <>
                <button type="button" className="btn btn-danger" onClick={() => void remove()}>
                  Confirm delete
                </button>
                <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>
                  Keep
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            )}
          </div>
          {actionError && (
            <p className="form-error" role="alert">
              {actionError}
            </p>
          )}
        </article>
      )}
    </div>
  );
}
