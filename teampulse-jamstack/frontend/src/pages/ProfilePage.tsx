import { useState, type FormEvent } from 'react';
import { updateProfile } from '../api/users';
import { useAuth } from '../hooks/useAuth';
import { errorMessage } from '../utils/format';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      setUser(await updateProfile(name));
      setMessage({ ok: true, text: 'Profile updated' });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <h1>Profile</h1>
      <form className="card form" onSubmit={(e) => void submit(e)}>
        <label>
          Email
          <input value={user?.email ?? ''} readOnly />
        </label>
        <label>
          Display name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
        </label>
        {message && (
          <p className={message.ok ? 'form-success' : 'form-error'} role={message.ok ? 'status' : 'alert'}>
            {message.text}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          Save
        </button>
      </form>
    </div>
  );
}
