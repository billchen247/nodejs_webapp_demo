import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { authValue } from '../test/helpers';
import { ProtectedRoute } from './ProtectedRoute';

function renderAt(value: ReturnType<typeof authValue>) {
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/secret" element={<p>secret page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects anonymous users to /login', () => {
    renderAt(authValue({ user: null }));
    expect(screen.getByText('login page')).toBeInTheDocument();
  });
  it('waits while the session is being restored', () => {
    renderAt(authValue({ user: null, loading: true }));
    expect(screen.getByRole('status')).toHaveTextContent(/restoring/i);
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
  });
  it('renders the page for authenticated users', () => {
    renderAt(authValue());
    expect(screen.getByText('secret page')).toBeInTheDocument();
  });
});
