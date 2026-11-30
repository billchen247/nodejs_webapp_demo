# Architecture

TeamPulse is a JAMstack-style app: a **pre-built static SPA** served from a CDN, talking to a **separate, stateful API**
over REST and WebSocket. There is no server-side rendering and no dev proxy; the browser always calls the API origin directly.

## System context

```mermaid
flowchart LR
  U[Browser] -->|HTTPS GET static assets| CDN[Static host / CDN<br/>frontend/dist]
  U -->|HTTPS REST /api, Bearer JWT| API[API service<br/>Node 22 + Express 5]
  U <-->|WSS /ws, AUTH first frame| API
  API -->|Mongoose| DB[(MongoDB / Atlas)]
```

| Tier | Tech | Runs where | State |
| --- | --- | --- | --- |
| Frontend | React 19, Vite, React Router, Context API | Static host/CDN (built once) | none (access token in memory, refresh token in `sessionStorage`) |
| API | Express 5, `ws`, Zod, jsonwebtoken | Long-running Node process | in-memory WebSocket registry |
| Data | MongoDB via Mongoose 9 | Managed (Atlas) | all durable data |

The WebSocket server shares the API's HTTP server (`serverFactory.ts`) and handles the `upgrade` event for `/ws` only.
This is why the API cannot run as serverless functions: it needs a persistent process holding open sockets.

## Backend layout

```text
backend/src
  server.ts           bootstrap: env -> Mongo -> HTTP+WS listen -> graceful shutdown (SIGTERM/SIGINT, 10 s force exit)
  serverFactory.ts    createServer(createApp()) + attachWebSocketServer (shared with tests)
  app.ts              helmet (deny-all CSP), CORS (single origin), 64 KB JSON limit, request log, /health, /api
  routes/             REST routing + rate limiters (login, refresh)
  controllers/        thin HTTP adapters (Zod validation via middleware/validate.ts)
  services/           business logic: auth, token, task, team, conversation, message, notification
  models/             User, Team, Task, Conversation, Message, Notification, RefreshTokenSession
  websocket/          server.ts (handshake, auth, dispatch, heartbeat) and registry.ts (userId -> sockets)
  config/             env.ts (fail-fast validation), db.ts
```

Layering: `routes -> controllers -> services -> models`. WebSocket handlers call the same services as REST
(`sendMessage` is shared), so there is a single code path for each business action.

## Frontend layout

```text
frontend/src
  config/env.ts       reads VITE_API_BASE_URL / VITE_WS_URL at build time (throws if missing)
  services/           authService, tokenStore, wsService (reconnecting WebSocket client), HTTP client
  context/            AuthContext, SocketContext, NotificationsContext
  hooks/              useAuth, useSocket, useTasks, useMessages, useNotifications, useUsers
  api/                typed REST wrappers
  pages/ components/  Dashboard, Chat, Conversation, Notifications, Profile, WebSocket demo, Login
```

Provider order matters: `AuthContext` -> `SocketContext` (connects when a user exists, disconnects on logout) ->
`NotificationsContext` and feature hooks that `subscribe` to socket messages.

## Data model

```mermaid
erDiagram
  USER ||--o{ TASK : "creator / assignee"
  TEAM ||--o{ TASK : has
  TEAM }o--o{ USER : members
  CONVERSATION }o--o{ USER : participants
  CONVERSATION ||--o{ MESSAGE : contains
  USER ||--o{ MESSAGE : sender
  USER ||--o{ NOTIFICATION : recipient
  USER ||--o{ REFRESH_TOKEN_SESSION : owns
```

Notable indexes: unique `{recipient,type,resourceId,eventId}` on notifications (idempotency); unique sorted `directKey`
per direct-conversation pair; unique one team conversation per team; `{conversation, _id:-1}` for message paging;
TTL index on `RefreshTokenSession.expiresAt` (+24 h).

## Key flows

### Login and token refresh

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  B->>A: POST /api/auth/login
  A-->>B: accessToken (15m), refreshToken (7d)
  Note over B: access in memory, refresh in sessionStorage
  B->>A: GET /api/... (Bearer access)
  A-->>B: 401 TOKEN_EXPIRED
  B->>A: POST /api/auth/refresh (single shared promise)
  A-->>B: new pair; old refresh token marked rotated
  B->>A: retry original request once
```

Refresh tokens are stored hashed (SHA-256) and rotated on every use; replaying a rotated token revokes the whole chain.

### WebSocket lifecycle

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: HTTP Upgrade /ws (Origin checked)
  S-->>C: 101 Switching Protocols
  C->>S: AUTH {accessToken} (within 5 s)
  S-->>C: AUTH_SUCCESS {userId, expiresAt}
  Note over S: register(userId, socket); expiry timer set to token exp
  C->>S: CHAT_MESSAGE {conversationId, content}
  S-->>C: ACK
  S-->>C: CHAT_MESSAGE (to all participants' sockets)
  S-->>C: close 1008 "Token expired"
  C->>S: refresh token, reconnect, AUTH again
```

### Event fan-out and notifications

```mermaid
flowchart LR
  REST[REST: task create/update/delete] --> SVC[taskService]
  WSIN[WS: CHAT_MESSAGE] --> MSG[messageService]
  SVC --> N[notificationService.notify]
  MSG --> N
  N -->|upsert, unique key| DB[(Notification)]
  N -->|only if newly inserted| REG[registry.sendToUsers]
  SVC --> REG
  MSG --> REG
  REG --> S1[user sockets]
```

Persist first, then publish; because the upsert is idempotent and publishing only happens for new inserts,
retries and replays never produce duplicate notifications.

## Cross-cutting concerns

- **Config**: `config/env.ts` validates env with Zod and fails fast (secrets >= 32 chars and distinct, `CLIENT_ORIGIN` a URL).
- **Security**: see [design.md](design.md#security-design).
- **Observability**: structured request logs (method, path without query, status, ms); `/health` returns 200/503 based on Mongo state.
- **Shutdown**: on SIGTERM the server closes sockets with `1001`, stops HTTP, disconnects Mongo.
- **Testing**: Vitest + Supertest (API, in-memory Mongo), Vitest + RTL (UI), Playwright E2E (starts DB, API and Vite).

## Scaling boundary

The registry is a process-local `Map<userId, Set<WebSocket>>`. With more than one API instance, a message handled on
instance A will not reach a socket held by instance B. See [design.md](design.md#scaling-the-websocket-tier).
