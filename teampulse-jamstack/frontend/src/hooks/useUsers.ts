import { useEffect, useState } from 'react';
import { listUsers } from '../api/users';
import type { User } from '../types';
import { errorMessage } from '../utils/format';

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    listUsers()
      .then((u) => active && setUsers(u))
      .catch((e: unknown) => active && setError(errorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);
  return { users, loading, error };
}
