import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { authValue } from '../test/helpers';
import { LoginPage } from './LoginPage';

function renderLogin(value = authValue({ user: null })) {
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<p>dashboard</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return value;
}

describe('LoginPage', () => {
  it('submits credentials and navigates to the dashboard', async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    renderLogin(authValue({ user: null, login }));
    await userEvent.type(screen.getByLabelText('Email'), 'alice@demo.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(login).toHaveBeenCalledWith('alice@demo.com', 'Password123!');
    expect(await screen.findByText('dashboard')).toBeInTheDocument();
  });

  it('shows the error returned by the server', async () => {
    const login = vi.fn().mockRejectedValue(new Error('Invalid email or password'));
    renderLogin(authValue({ user: null, login }));
    await userEvent.type(screen.getByLabelText('Email'), 'alice@demo.com');
    await userEvent.type(screen.getByLabelText('Password'), 'bad');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
  });

  it('redirects already authenticated users away from the login page', () => {
    renderLogin(authValue());
    expect(screen.getByText('dashboard')).toBeInTheDocument();
  });
});
