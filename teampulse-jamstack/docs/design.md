# Design decisions

Short records of why things are the way they are, and what to change when requirements grow.

## Why JAMstack plus a stateful API

| Concern | Decision | Reason |
| --- | --- | --- |
| UI delivery | Pre-built static SPA on a CDN | Cheap, fast, no server rendering needed for an authenticated app |
| Dynamic behaviour | Client-side calls to an API origin | The "A" in JAMstack; keeps the frontend deployable independently |
| Real-time | Dedicated Node process with `ws` | Serverless functions and edge runtimes cannot hold long-lived sockets |
| No dev proxy | Browser calls API origin directly in dev too | Dev matches prod: CORS, CSP `connect-src` and WS `Origin` checks are exercised early |
| Build-time config | `VITE_API_BASE_URL`, `VITE_WS_URL` baked into the bundle | Static hosting has no runtime env; changing API URL means rebuild + redeploy |

Trade-off: two deployables and two origins, so CORS and WS origin validation are mandatory (and implemented).

## Authentication design

- **Bearer JWTs, no cookies.** No CSRF surface; CORS runs with `credentials: false`.
- **Access token** (15 min) is held only in memory. **Refresh token** (7 d) is in `sessionStorage`.
- **Rotation with reuse detection**: refresh tokens are hashed at rest, rotated on use, and presenting a rotated one revokes the chain.
- **Single-flight refresh** on the client prevents refresh stampedes when several requests 401 together.
- **Separate secrets** for access and refresh tokens, enforced at startup.
- Known weakness: `sessionStorage` is readable by XSS. Mitigated by a strict CSP, not eliminated. Production alternative: `HttpOnly; Secure; SameSite` cookie refresh token on a same-site API domain, or a BFF.

## WebSocket protocol design

- **Envelope** `{type, payload, timestamp, eventId}` for every frame; `eventId` gives idempotency and ack correlation.
- **Auth in the first frame, not the URL**, so tokens do not land in access logs or proxies. 5 s timeout closes unauthenticated sockets.
- **Origin check at upgrade** blocks cross-site WebSocket hijacking (browsers do not apply CORS to WS).
- **Server enforces token lifetime**: closes with `1008 Token expired` at `exp`. The client refreshes and reconnects; after repeated auth failures it logs out rather than looping.
- **Limits**: 64 KB max frame (`1009`), text-only JSON (`1007` for binary/malformed), Zod validation per message type.
- **Liveness**: 30 s ping/pong heartbeat terminates dead peers.
- **Writes go through services**, so a chat message sent over WS and one sent over REST behave identically (persist, ack, fan-out, notify).
- **Client resync**: `onReconnected` lets hooks refetch over REST after a reconnect, so missed pushes during a drop are recovered. WS is a latency optimisation, REST is the source of truth.

## Notification design

Single `notify()` path: upsert on `{recipient,type,resourceId,eventId}` then push only if newly inserted.
At-least-once triggers become exactly-once visible notifications. Offline users see them on next fetch.

## Security design

| Layer | Control |
| --- | --- |
| API headers | `helmet` with `default-src 'none'`, `frame-ancestors 'none'`, `x-powered-by` off |
| CORS | single exact origin, explicit methods/headers, no wildcard |
| Input | Zod on bodies/params, 64 KB JSON limit, Mongoose `sanitizeFilter` + `strictQuery` |
| Abuse | `express-rate-limit`: login 10 and refresh 60 per 15 min per IP (in-memory) |
| Secrets | env only, validated at boot; never in frontend; seed script refuses `NODE_ENV=production` |
| Frontend CSP | injected at build by `cspPlugin` (`script-src 'self'`, `connect-src` limited to API + WS origins) |
| Proxy | `trust proxy` = 1 in production so rate limiting sees the client IP behind the platform load balancer |

The CSP is a `<meta>` tag; `frame-ancestors`, `X-Frame-Options` and HSTS cannot be set that way and must come from the static host's headers (see the deployment guide).

## Scaling the WebSocket tier

Current: single instance, in-memory registry. To scale horizontally:

1. Add Redis pub/sub (or NATS). `sendToUsers` publishes `{userIds, envelope}` to a channel; every instance subscribes and delivers to its local sockets.
2. Keep sticky sessions optional: any instance can serve any socket once fan-out is shared.
3. Move rate-limit counters to a shared store (Redis) so limits hold across instances.
4. Notifications already dedupe in Mongo, so multi-instance writes stay safe.

`registry.ts` is the only module that needs to change, which is why fan-out is isolated behind `sendToUsers`.

## Alternatives considered

- **Socket.IO**: rooms/fallbacks are handy, but raw `ws` keeps the protocol explicit and teachable for the demo.
- **SSR/Next.js**: unnecessary for an authenticated dashboard; would add a server tier.
- **Managed realtime (Ably, Pusher, AppSync)**: removes the stateful server; a good production option, at the cost of vendor coupling.
- **Cookie sessions**: stronger against XSS, but needs same-site hosting or CSRF handling across two origins.

## Known limitations

See the README. In short: single instance, `sessionStorage` refresh token, in-memory rate limits, free-tier cold starts drop sockets.
