import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ConnectionStatus } from './ConnectionStatus';
import { NotificationBell } from './NotificationBell';

const LINKS = [
  ['/dashboard', 'Dashboard'],
  ['/tasks', 'Tasks'],
  ['/chat', 'Chat'],
  ['/notifications', 'Notifications'],
  ['/websocket-demo', 'WebSocket demo'],
  ['/profile', 'Profile'],
] as const;

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };
  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">TeamPulse</span>
        <nav className="nav" aria-label="Main">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-right">
          <ConnectionStatus />
          <NotificationBell />
          <span className="user-name" data-testid="user-name">
            {user?.name}
          </span>
          <button type="button" className="btn btn-small" onClick={() => void signOut()}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
