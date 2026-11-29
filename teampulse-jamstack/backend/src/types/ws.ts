export const CLIENT_MESSAGE_TYPES = ['AUTH', 'DEMO_ECHO', 'CHAT_MESSAGE', 'PING'] as const;
export const SERVER_MESSAGE_TYPES = [
  'AUTH_SUCCESS',
  'DEMO_ECHO_RESPONSE',
  'CHAT_MESSAGE',
  'TASK_CREATED',
  'TASK_UPDATED',
  'TASK_DELETED',
  'NOTIFICATION',
  'ACK',
  'ERROR',
  'PONG',
] as const;
export type ServerMessageType = (typeof SERVER_MESSAGE_TYPES)[number];

export interface Envelope<T = unknown> {
  type: ServerMessageType;
  payload: T;
  timestamp: string;
  eventId: string;
}
