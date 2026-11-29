# WebSocket demo

1. Log in (e.g. `alice@demo.com` / `Password123!`) and open **WebSocket demo** in the navigation.
2. The page shows connection state, authentication, reconnect count and the last close code.
3. Send an echo message: the server replies with `DEMO_ECHO_RESPONSE` and the text appears under *Received echo*.

## Protocol

All frames are JSON: `{ "type", "payload", "timestamp", "eventId" }`, max 64 KB.

```text
client → AUTH         { accessToken }         (must be the first message, within 5 s)
server → AUTH_SUCCESS { userId }
client → DEMO_ECHO    { message }   server → DEMO_ECHO_RESPONSE { message }
client → PING                       server → PONG
client → CHAT_MESSAGE { conversationId, content }   server → ACK, then CHAT_MESSAGE to participants
server → TASK_CREATED | TASK_UPDATED | TASK_DELETED | NOTIFICATION
```

Close codes: `1008` unauthenticated / token expired / origin or policy violation, `1009` message too big, `1007` invalid data.

## Token expiry demo

The server closes the socket with `1008 Token expired` when the access token expires. The client refreshes the token
(single shared refresh), reconnects and re-authenticates; after 3 consecutive auth failures it logs out instead of looping.
Run the API with `ACCESS_TOKEN_EXPIRES_IN=10s` to watch *Reconnections* increment every ~10 s (the E2E suite does this).
