import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/authController.js';
import * as conversations from '../controllers/conversationController.js';
import * as notifications from '../controllers/notificationController.js';
import * as tasks from '../controllers/taskController.js';
import * as users from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

export interface RateLimitOptions {
  loginMax: number;
  refreshMax: number;
}

const limiter = (max: number, message: string) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message } },
  });

export function apiRouter(limits: RateLimitOptions): Router {
  const r = Router();

  r.post('/auth/login', limiter(limits.loginMax, 'Too many login attempts. Try again later.'), auth.login);
  r.post('/auth/refresh', limiter(limits.refreshMax, 'Too many refresh attempts. Try again later.'), auth.refresh);
  r.post('/auth/logout', auth.logout);

  r.use(requireAuth);
  r.get('/auth/me', auth.me);
  r.patch('/users/me', users.updateMe);
  r.get('/users', users.listUsers);
  r.get('/teams', users.listTeams);
  r.get('/teams/:teamId/members', users.teamMembers);

  r.get('/tasks', tasks.list);
  r.post('/tasks', tasks.create);
  r.get('/tasks/:taskId', tasks.get);
  r.put('/tasks/:taskId', tasks.update);
  r.patch('/tasks/:taskId/status', tasks.updateStatus);
  r.delete('/tasks/:taskId', tasks.remove);

  r.get('/conversations', conversations.list);
  r.post('/conversations/direct', conversations.createDirect);
  r.get('/conversations/:conversationId/messages', conversations.messages);

  r.get('/notifications', notifications.list);
  r.get('/notifications/unread-count', notifications.unreadCount);
  r.patch('/notifications/read-all', notifications.markAllRead);
  r.patch('/notifications/:notificationId/read', notifications.markRead);
  return r;
}
