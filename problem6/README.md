# Scoreboard API Module - Specification

<!-- START doctoc -->

- [1. Overview](#1-overview)
  - [In scope](#in-scope)
  - [Out of scope](#out-of-scope)
- [2. Actors & Components](#2-actors--components)
- [3. Data Model](#3-data-model)
- [4. API Endpoints](#4-api-endpoints)
  - [`POST /api/actions/:actionType/start`](#post-apiactionsactiontypestart)
  - [`POST /api/scores/complete`](#post-apiscorescomplete)
  - [`GET /api/scores/top?limit=10` (public)](#get-apiscorestoplimit10-public)
  - [`GET /api/scores/me`](#get-apiscoresme)
  - [`WS /ws/scoreboard` (public)](#ws-wsscoreboard-public)
- [5. Preventing Unauthorized Score Increases](#5-preventing-unauthorized-score-increases)
- [6. Live Update Flow](#6-live-update-flow)
- [7. Non-Functional Requirements](#7-non-functional-requirements)
- [8. Diagram](#8-diagram)

<!-- END doctoc -->

## 1. Overview

This module is responsible for tracking user scores, exposing a live top-10 leaderboard,
and updating it in real time as users complete actions - while making sure only
legitimately-earned points can ever reach the board.

It is a backend module (API service). It does not care what the "action" is; it only cares
that a completed action is _authentic_ (really happened, really belongs to this user,
really hasn't been counted before) before it turns that action into points.

### In scope

- REST endpoints to mint an action attempt, complete it, and read the leaderboard.
- A WebSocket channel that pushes leaderboard updates to all connected clients.
- Abuse-prevention controls: auth, single-use action tokens, rate limiting, idempotency,
  and an immutable audit trail.

### Out of scope

- What the underlying user action actually is (game move, quiz answer, etc.) - the
  frontend/feature team owns that; this module only owns the "did it happen, how many
  points" decision.
- User registration/login itself (assumed to already exist and issue a JWT/session this
  module can verify).

---

## 2. Actors & Components

| Component                                                      | Responsibility                                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Client**                                                     | Browser/app. Renders the scoreboard, performs the user action, calls the API.     |
| **API Server (this module)**                                   | Validates requests, applies scoring rules, is the only writer of scores.          |
| **Auth Service** (existing)                                    | Issues/validates the user's JWT/session. Assumed external dependency.             |
| **Action Token Store** (Redis)                                 | Short-lived, single-use tokens proving an action attempt was started server-side. |
| **Primary DB** (Postgres)                                      | System of record: users, scores, and an append-only event log.                    |
| **Leaderboard Cache** (Redis sorted set)                       | Read-optimized projection of the top N, rebuildable from the DB.                  |
| **Pub/Sub** (Redis Pub/Sub, or DB `LISTEN/NOTIFY`, or a queue) | Fans out "score changed" events to all API server instances.                      |
| **WebSocket Gateway**                                          | Holds client connections, subscribes to Pub/Sub, pushes leaderboard snapshots.    |

---

## 3. Data Model

```
users
  id              PK
  username        text
  score           bigint      -- cached/materialized total, NOT the source of truth by itself
  updated_at      timestamptz

score_events                   -- append-only ledger; never updated or deleted
  id              PK
  user_id         FK -> users.id
  action_type     text
  points          int          -- decided by the server, never trusted from the client
  action_token    text UNIQUE  -- enforces "this token can only ever be redeemed once"
  idempotency_key text UNIQUE  -- enforces "this HTTP call can only ever apply once"
  created_at      timestamptz
```

`users.score` is a cached aggregate that is updated in the **same DB transaction** as the
`score_events` insert. `score_events` is the source of truth; a periodic reconciliation
job re-sums it and compares against `users.score` to detect drift or tampering (e.g. a
direct, unaudited write to the `score` column).

---

## 4. API Endpoints

All endpoints require `Authorization: Bearer <JWT>` unless marked public.

### `POST /api/actions/:actionType/start`

Mints a short-lived, single-use action token _before_ the client is allowed to perform
the action. This is the crux of the anti-cheat design (see §5) - points can only ever be
claimed against a token the server itself handed out.

```
Response 200
{ "actionToken": "opaque-string", "expiresAt": "2026-08-01T12:05:00Z" }
```

### `POST /api/scores/complete`

Called after the client finishes the action. Redeems the token and - if valid - awards
points and updates the score.

```
Headers: Idempotency-Key: <client-generated-uuid>
Body:    { "actionToken": "opaque-string", "actionType": "..." }

Response 200
{ "newScore": 1240, "rank": 7 }

Response 409  -- token already used / expired / doesn't belong to this user
Response 429  -- rate limit exceeded
```

Note the body deliberately has **no points/delta field**. The amount awarded is decided
entirely server-side from `actionType`, never supplied by the client.

### `GET /api/scores/top?limit=10` (public)

Returns the current top N, served from the Redis leaderboard cache.

```
Response 200
{ "top": [ { "userId": "...", "username": "...", "score": 1240 }, ... ] }
```

### `GET /api/scores/me`

Returns the caller's own score and rank (rank can be outside the top 10).

### `WS /ws/scoreboard` (public)

On connect, the server sends a full snapshot; thereafter it pushes a new snapshot
whenever the top 10 changes.

```
→ (on connect)     { "type": "snapshot", "top": [ ...10 entries... ] }
→ (on any change)  { "type": "update",   "top": [ ...10 entries... ] }
```

Sending the full 10-entry snapshot each time (rather than a diff) is a deliberate
simplicity choice - the payload is tiny and it eliminates an entire class of client-side
diff-application bugs.

---

## 5. Preventing Unauthorized Score Increases

This is the requirement that shapes the whole design, so it's worth stating the threat
model explicitly: a malicious user has full control of their own browser/network traffic
and can replay, forge, or directly call `POST /api/scores/complete` without ever really
doing the action. Defenses, layered:

1. **AuthN** - every scoring call requires a valid JWT; the user identity comes from the
   verified token, never from the request body.
2. **Server-issued action tokens** - the client cannot claim points out of thin air; it
   must first have called `/actions/:type/start` and received a token bound to
   `(userId, actionType)`, with a short TTL (e.g. 60s–5min depending on the action).
3. **Single use, enforced at the data layer** - `action_token` is a `UNIQUE` column (or a
   Redis `SETNX` with TTL). Redeeming it twice is a constraint violation, not an
   application-level "trust me" check - this closes the replay-attack gap even under
   concurrent duplicate requests.
4. **Idempotency key** - a client-generated UUID per attempt, also `UNIQUE`, protects
   against the _network_ retrying the same completion call (e.g. a mobile client retrying
   on a flaky connection) from double-counting.
5. **Server decides the points** - the amount awarded is looked up server-side by
   `actionType`; the client never sends (and the server never trusts) a score delta.
6. **Rate limiting** - per-user and per-IP sliding-window limits on both endpoints (e.g.
   Redis `INCR` + TTL) to blunt scripted/bot abuse even if a token were somehow leaked.
7. **Immutable audit log** - `score_events` is append-only, so every point awarded is
   traceable to a specific token, user, and timestamp, enabling after-the-fact fraud
   review and reversal (via a compensating event, never a mutation).
8. **Anomaly detection (async, out of the request path)** - a background job flags
   accounts whose score velocity is a statistical outlier vs. their own history/peer
   baseline, for manual review or soft-ban. This is detection, not prevention, and is
   explicitly a "nice to have" (see §7).
9. **Transport/edge** - HTTPS only, CORS restricted to known origins, standard WAF/DDoS
   protection at the edge. Infra-level, but a stated dependency of this module's security
   posture.

---

## 6. Live Update Flow

1. Client authenticates, calls `POST /api/actions/:type/start` → gets `actionToken`.
2. Client performs the actual action (opaque to this module).
3. Client calls `POST /api/scores/complete` with the token + an `Idempotency-Key`.
4. API server validates JWT, token (unused/unexpired/owned by caller), and rate limit.
5. In a single DB transaction: insert into `score_events`, update `users.score`.
6. On commit, server updates the Redis leaderboard ZSET (`ZADD`) and, if the update
   changed the top 10, publishes a `score.updated` event on Pub/Sub.
7. Every WebSocket Gateway instance is subscribed to that channel; each pushes a fresh
   `{ type: "update", top: [...] }` snapshot to its connected clients.
8. All viewers of the scoreboard see the new top 10 without polling or refreshing.

Read path (`GET /api/scores/top`) and the WS snapshot both read from the Redis ZSET, not
the primary DB - this keeps leaderboard reads cheap (`O(log N)`) and off the write path's
critical section entirely. The ZSET is a rebuildable projection; the DB remains the
source of truth.

---

## 7. Non-Functional Requirements

- **Scalability**: WebSocket Gateway instances are stateless with respect to leaderboard
  data - any instance can serve any client because updates are fanned out via Pub/Sub, so
  gateways scale horizontally without sticky sessions.
- **Consistency**: the DB write (score_events + users.score) is strongly consistent
  (single transaction); the leaderboard cache and WS push are eventually consistent by
  design (expected to lag by low tens of milliseconds).
- **Observability**: emit metrics for score-update rate, WS connection count, token
  redemption failures (by reason: expired/reused/invalid), and reconciliation drift.
- **Testability**: the anti-replay logic (unique token/idempotency constraints) should be
  covered by a concurrent-duplicate-request test, not just a sequential one.

---

## 8. Diagram

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API Server
    participant T as Token Store
    participant D as Primary DB
    participant P as Pub/Sub
    participant W as WS Gateway
    participant O as Other Clients

    C->>A: POST /actions/:type/start
    A->>T: write token (TTL)
    A-->>C: 200 { actionToken }
    Note over C: performs the action (opaque)
    C->>A: POST /scores/complete { actionToken }
    A->>T: redeem token (single use)
    A->>D: tx: insert score_events, update users.score
    A-->>C: 200 { newScore, rank }
    A->>P: publish score.updated
    P->>W: fan out
    W->>O: push { type: update, top }
```
