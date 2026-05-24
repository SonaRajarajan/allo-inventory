# ALLO // INVENTORY NEXUS

> A race-condition-free inventory reservation platform built for the Allo Engineering take-home exercise.

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5-darkgreen?style=flat-square&logo=prisma)
![Redis](https://img.shields.io/badge/Redis-Upstash-red?style=flat-square&logo=redis)

---

## Live Demo

> 🔗 **[https://allo-inventory.vercel.app](https://allo-inventory.vercel.app)**
> 
> Pre-seeded with 6 products across 3 warehouses. No setup needed.

---

## How to Run Locally

### Prerequisites

- Node.js 18+
- A hosted Postgres instance (Supabase / Neon / Railway — all have free tiers)
- A Redis instance (Upstash free tier works perfectly)

### 1. Clone & install

```bash
git clone https://github.com/yourusername/allo-inventory
cd allo-inventory
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in your `.env.local`:

```env
DATABASE_URL="postgresql://..."         # Supabase / Neon connection string
REDIS_URL="rediss://..."                # Upstash Redis URL
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
CRON_SECRET="any-random-secret"
```

### 3. Run migrations & seed

```bash
npm run db:push     # Push Prisma schema to Postgres
npm run db:seed     # Seed 6 products × 3 warehouses
```

### 4. Start dev server

```bash
npm run dev
# → http://localhost:3000
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js App Router                    │
│                                                         │
│  /              → Product listing (SSR)                 │
│  /checkout/:id  → Reservation checkout (Client)         │
│                                                         │
│  /api/products           GET  list + available stock    │
│  /api/warehouses         GET  list warehouses           │
│  /api/reservations       POST create (race-safe)        │
│  /api/reservations/:id   GET  fetch single              │
│  /api/reservations/:id/confirm  POST confirm            │
│  /api/reservations/:id/release  POST release/cancel     │
│  /api/cron/cleanup       GET  release expired (cron)    │
└─────────────────────────────────────────────────────────┘
        │                         │
        ▼                         ▼
┌──────────────┐         ┌────────────────┐
│   Postgres   │         │     Redis      │
│   (Prisma)   │         │  (Upstash)     │
│              │         │                │
│ Products     │         │ Mutex locks    │
│ Warehouses   │         │ Idempotency    │
│ StockLevels  │         │ records (24h)  │
│ Reservations │         │                │
│ Idempotency  │         └────────────────┘
└──────────────┘
```

---

## Concurrency Model

This is the core of the exercise. Two simultaneous requests for the last unit must result in exactly one success and one 409. Here's how that's guaranteed:

### Layer 1: Redis Distributed Lock

```typescript
// Before touching any stock, acquire a per-(product,warehouse) mutex
const lockToken = await acquireLock(`stock:${productId}:${warehouseId}`);
if (!lockToken) return 503; // Another reservation in flight — retry

try {
  // ... do work
} finally {
  await releaseLock(lockKey, lockToken); // Always release
}
```

The lock uses `SET NX PX 5000` (atomic set-if-not-exists with 5s TTL). Only one process can hold it at a time. The TTL prevents deadlocks if the process crashes.

### Layer 2: SELECT FOR UPDATE (Postgres row lock)

Inside the Prisma transaction, we issue:

```sql
SELECT id, "totalUnits", reserved
FROM "StockLevel"
WHERE "productId" = $1 AND "warehouseId" = $2
FOR UPDATE
```

This acquires a **row-level exclusive lock** in Postgres. Even if Redis is unavailable (graceful degradation), the DB-level lock prevents phantom reads. Two transactions cannot both read `available = 1`, proceed, and double-book.

### Why both?

| Scenario | Redis alone | DB alone | Both |
|---|---|---|---|
| Single Postgres instance | ✓ | ✓ | ✓ |
| Redis unavailable | ✗ | ✓ | ✓ |
| Cross-region distributed | ✓ | Depends on isolation level | ✓ |
| Fast rejection (no DB trip) | ✓ | ✗ | ✓ |

Belt-and-suspenders. Redis catches most contention early (no DB round-trip), and the DB lock is the final safety net.

---

## Data Model

```prisma
model StockLevel {
  productId   String
  warehouseId String
  totalUnits  Int     // Physical units in warehouse
  reserved    Int     // Currently held by PENDING reservations

  // available = totalUnits - reserved (computed)
  @@unique([productId, warehouseId])
}

model Reservation {
  id          String            @id
  productId   String
  warehouseId String
  quantity    Int
  status      ReservationStatus // PENDING | CONFIRMED | RELEASED
  expiresAt   DateTime          // now() + 10 minutes
  confirmedAt DateTime?
  releasedAt  DateTime?
}
```

**Key insight**: We never decrement `totalUnits` at reservation time — only `reserved` goes up. When a reservation is **confirmed**, both `totalUnits` and `reserved` decrement together (atomic in a transaction). When released, only `reserved` decrements. This means `available = totalUnits - reserved` always reflects real-time purchasable stock.

---

## Reservation Expiry Mechanism

Three layers, in order of reliability:

### 1. Vercel Cron (Production — primary)

`vercel.json` schedules `GET /api/cron/cleanup` every minute:

```json
{ "crons": [{ "path": "/api/cron/cleanup", "schedule": "* * * * *" }] }
```

The endpoint finds all `PENDING` reservations where `expiresAt < now()`, sets them to `RELEASED`, and decrements `reserved` for each — all in a single transaction.

Protected by `Authorization: Bearer $CRON_SECRET` in production.

### 2. Lazy Cleanup on Read (fallback)

`releaseExpiredReservations()` is called on:
- `GET /api/products` — every product page load cleans up expired holds
- `GET /api/reservations/:id` — before returning reservation details

So even if cron fails, the next page load releases expired stock.

### 3. Client-side countdown → API call

The `<Countdown>` component fires `onExpire` when the timer hits zero, which calls `POST /api/reservations/:id/release`. This is a UX convenience, not relied upon for correctness.

---

## Idempotency (Bonus)

Pass an `Idempotency-Key` header on `POST /api/reservations` and `POST /api/reservations/:id/confirm`:

```bash
curl -X POST /api/reservations \
  -H "Idempotency-Key: client-generated-uuid-v4" \
  -H "Content-Type: application/json" \
  -d '{"productId":"...","warehouseId":"...","quantity":1}'
```

**Implementation**:
1. On receipt, check Redis for `idempotency:{key}`
2. If found → return cached `{statusCode, body}` immediately (no DB touch)
3. If not found → execute the request, store result in Redis with 24h TTL, return response

This means: network retries are safe. A client that retries a `POST /api/reservations` with the same key will get the original reservation back — not a second one.

---

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/products` | List all products with available stock per warehouse |
| `GET` | `/api/warehouses` | List all warehouses |
| `POST` | `/api/reservations` | Create reservation. `409` if insufficient stock |
| `GET` | `/api/reservations/:id` | Get reservation details |
| `POST` | `/api/reservations/:id/confirm` | Confirm purchase. `410` if expired |
| `POST` | `/api/reservations/:id/release` | Release reservation early |
| `GET` | `/api/cron/cleanup` | Release all expired reservations (cron) |

### Request body for `POST /api/reservations`

```json
{
  "productId": "cuid",
  "warehouseId": "cuid",
  "quantity": 1
}
```

### Error responses

| Status | Meaning |
|--------|---------|
| `409` | Not enough stock available |
| `410` | Reservation expired (on confirm) |
| `422` | Validation error (Zod) |
| `503` | Redis lock contention — safe to retry |

---

## Trade-offs & What I'd Do Differently

### What I'd add with more time

1. **Auth** — Reservations should be tied to a user session. Right now anyone with the ID can confirm/release.

2. **Webhook / SSE** — Instead of client-side expiry, push `reservation.expired` events via Server-Sent Events so multiple tabs stay in sync.

3. **Reservation queue** — For very high-contention SKUs (flash sales), a queue would be better than a lock. Users enter a virtual line; the server processes them sequentially.

4. **Optimistic UI** — The product listing could use SWR/React Query for background revalidation without full page reload.

5. **Multi-unit atomic reserve across warehouses** — Current implementation reserves from a single warehouse. A real system might need to fulfill from multiple warehouses and roll back atomically if any one fails.

6. **Metrics** — Track lock contention rate, reservation→confirmation rate, expiry rate. These tell you whether TTL is calibrated correctly.

### Trade-offs made

- **Lazy cleanup vs. event-driven**: Lazy cleanup is simpler to implement and reason about. The downside is that expired stock only appears available after a page load triggers cleanup. With cron every minute, the gap is acceptable.

- **Redis graceful degradation**: If Redis is unavailable, the code returns `"no-redis"` as the lock token and proceeds with DB-only locking. This is safe but adds latency for the DB lock to do all the work.

- **Single-warehouse reservation**: The exercise specifies reserving from one warehouse. A real system would need cross-warehouse allocation logic.

---

## Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Next.js 14 App Router | Required |
| Language | TypeScript | End-to-end type safety |
| ORM | Prisma | Type-safe DB client, great migration story |
| Database | Postgres (Supabase/Neon) | ACID, row-level locking, hosted |
| Cache/Lock | Redis (Upstash) | Atomic SET NX, fast, serverless-friendly |
| Validation | Zod | Shared schemas between API and forms |
| Styling | Tailwind CSS | Utility-first, no build overhead |
| Hosting | Vercel | Zero-config Next.js deployment + Cron |

---

## Git History Philosophy

Commits follow the flow of reasoning:
1. Schema first — model the domain before writing code
2. API layer — correctness before UI  
3. Concurrency layer — the hard part, done deliberately
4. UI layer — built on a solid foundation
5. Polish & edge cases

---

*Built for the Allo Engineering take-home. Questions welcome at the debrief.*
