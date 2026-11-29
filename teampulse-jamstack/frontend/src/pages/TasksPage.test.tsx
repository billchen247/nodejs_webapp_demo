import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as tasksApi from '../api/tasks';
import { alice, makeSocket, Providers } from '../test/helpers';
import type { Task } from '../types';
import { TasksPage } from './TasksPage';

vi.mock('../api/tasks');
vi.mock('../api/users', () => ({
  listUsers: vi.fn().mockResolvedValue([alice, { id: 'u2', name: 'Bob', email: 'bob@demo.com' }]),
}));

const task = (over: Partial<Task>): Task => ({
  id: 't1', title: 'Design page', description: '', status: 'To Do', creator: { id: 'u1', name: 'Alice' },
  assignee: { id: 'u2', name: 'Bob' }, team: 'team', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', ...over,
});

function renderPage(socket = makeSocket()) {
  render(
    <Providers socket={socket.value}>
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>
    </Providers>,
  );
  return socket;
}

beforeEach(() => {
  vi.mocked(tasksApi.listTasks).mockReset().mockResolvedValue([task({}), task({ id: 't2', title: 'Ship', status: 'Done', assignee: null })]);
});

describe('TasksPage', () => {
  it('lists tasks and filters by status and assignee', async () => {
    renderPage();
    expect(await screen.findByText('Design page')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Done');
    expect(screen.queryByText('Design page')).not.toBeInTheDocument();
    expect(screen.getByText('Ship')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Status'), '');
    await userEvent.selectOptions(screen.getByLabelText('Assignee'), 'Bob');
    expect(screen.queryByText('Ship')).not.toBeInTheDocument();
  });

  it('creates a task with an assignee', async () => {
    const created = task({ id: 't3', title: 'Write docs' });
    vi.mocked(tasksApi.createTask).mockResolvedValue(created);
    renderPage();
    await screen.findByText('Design page');
    await userEvent.click(screen.getByRole('button', { name: 'New task' }));
    await userEvent.type(screen.getByLabelText('Title'), 'Write docs');
    const form = screen.getByRole('button', { name: 'Create task' }).closest('form') as HTMLElement;
    await userEvent.selectOptions(within(form).getByLabelText('Assignee'), 'Bob');
    vi.mocked(tasksApi.listTasks).mockResolvedValue([created]);
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(tasksApi.createTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Write docs', assignee: 'u2' }));
    expect(await screen.findByText('Write docs')).toBeInTheDocument();
  });

  it('validates that a title is required', async () => {
    renderPage();
    await screen.findByText('Design page');
    await userEvent.click(screen.getByRole('button', { name: 'New task' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(tasksApi.createTask).not.toHaveBeenCalled();
  });

  it('applies real-time create, update and delete events', async () => {
    const socket = renderPage();
    await screen.findByText('Design page');
    act(() => socket.emit('TASK_CREATED', task({ id: 't9', title: 'Live task' })));
    expect(screen.getByText('Live task')).toBeInTheDocument();
    act(() => socket.emit('TASK_UPDATED', task({ id: 't1', title: 'Design page v2', status: 'In Progress' })));
    expect(screen.getByText('Design page v2')).toBeInTheDocument();
    act(() => socket.emit('TASK_DELETED', { id: 't9' }));
    expect(screen.queryByText('Live task')).not.toBeInTheDocument();
  });

  it('shows an error state with retry, and an empty state', async () => {
    vi.mocked(tasksApi.listTasks).mockRejectedValueOnce(new Error('Boom'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Boom');
    vi.mocked(tasksApi.listTasks).mockResolvedValue([]);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No tasks match your filters.')).toBeInTheDocument();
  });
});
