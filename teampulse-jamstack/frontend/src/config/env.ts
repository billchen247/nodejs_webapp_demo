function required(name: 'VITE_API_BASE_URL' | 'VITE_WS_URL'): string {
  const value = import.meta.env[name] as string | undefined;
  if (!value) throw new Error(`${name} is not set. Copy frontend/.env.example to frontend/.env.`);
  return value.replace(/\/+$/, '');
}

export const API_BASE_URL = required('VITE_API_BASE_URL');
export const WS_URL = required('VITE_WS_URL');
