export interface User {
  id: string;
  name: string;
  email: string;
}
export interface UserRef {
  id: string;
  name: string;
}
export type TaskStatus = 'To Do' | 'In Progress' | 'Done';
export const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Done'];

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  creator: UserRef | null;
  assignee: UserRef | null;
  team: string;
  createdAt: string;
  updatedAt: string;
}
export interface TaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  assignee?: string | null;
}
export interface Team {
  id: string;
  name: string;
  description: string;
}
export interface Conversation {
  id: string;
  type: 'direct' | 'team';
  team: string | null;
  participants: UserRef[];
  lastMessage: ChatMessage | null;
  updatedAt: string;
}
export interface ChatMessage {
  id: string;
  conversation: string;
  sender: UserRef | null;
  content: string;
  createdAt: string;
}
export interface MessagePage {
  messages: ChatMessage[];
  hasMore: boolean;
  nextCursor: string | null;
}
export interface AppNotification {
  id: string;
  type: 'task_assigned' | 'task_updated' | 'task_completed' | 'task_deleted' | 'direct_message' | 'team_message';
  text: string;
  resourceType: 'task' | 'conversation';
  resourceId: string;
  read: boolean;
  timestamp: string;
  eventId: string;
}

export type WsStatus = 'disconnected' | 'connecting' | 'authenticating' | 'connected' | 'reconnecting';

export interface WsEnvelope<T = unknown> {
  type: string;
  payload: T;
  timestamp: string;
  eventId: string;
}
