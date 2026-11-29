import { useContext } from 'react';
import { SocketContext, type SocketContextValue } from '../context/SocketContext';

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}
