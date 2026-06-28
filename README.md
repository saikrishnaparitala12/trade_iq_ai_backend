# TradeIQ AI — Backend

Node.js + TypeScript + Express + Prisma (PostgreSQL) backend for the **TradeIQ AI** SaaS trading platform. Mirrors the React frontend 1:1.

## Stack
- **Runtime**: Node.js 20+, TypeScript
- **Framework**: Express 4
- **ORM**: Prisma (PostgreSQL)
- **Auth**: JWT (access + refresh) with bcrypt
- **Validation**: Zod
- **Payments**: Stripe
- **Architecture**: Modular — `route → controller → service → repository → prisma`

## Setup
```bash
cd backend
cp .env.example .env        # fill DATABASE_URL, JWT_SECRET, STRIPE_*
npm install
npm run prisma:migrate      # create tables
npm run prisma:seed         # seed demo data
npm run dev                 # http://localhost:3000
```

## Folder Structure
```
backend/
├── prisma/
│   ├── schema.prisma       # all DB models
│   └── seed.ts             # demo data (mirrors src/lib/mock-data.ts)
└── src/
    ├── server.ts           # entrypoint
    ├── app.ts              # express app + middleware
    ├── config/
    │   ├── env.ts
    │   └── prisma.ts
    ├── middleware/
    │   ├── auth.ts         # requireAuth, requireAdmin
    │   ├── error.ts        # central error handler
    │   ├── validate.ts     # zod request validator
    │   └── rateLimit.ts
    ├── utils/
    │   ├── jwt.ts
    │   ├── password.ts
    │   ├── http.ts         # ApiError + ok/created helpers
    │   └── pagination.ts
    └── modules/
        ├── auth/           # login, signup, refresh, me
        ├── users/          # profile CRUD, settings
        ├── signals/        # AI signals CRUD + list
        ├── trades/         # trading journal
        ├── subscriptions/  # plans + Stripe
        ├── referrals/      # referral link + payouts
        ├── leaderboard/    # rankings
        ├── analytics/      # equity curve, monthly returns, win/loss
        ├── admin/          # user mgmt, revenue, admin signals
        └── notifications/  # user notification prefs
```

Each module has the same shape:
```
modules/<name>/
  <name>.routes.ts        # Express router
  <name>.controller.ts    # req/res orchestration
  <name>.service.ts       # business logic
  <name>.repository.ts    # Prisma queries
  <name>.schema.ts        # Zod payloads
  <name>.types.ts         # DTOs
```

## Endpoints (full map)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | – | Create account |
| POST | `/api/auth/login` | – | Email + password login |
| POST | `/api/auth/refresh` | – | Refresh access token |
| POST | `/api/auth/logout` | user | Revoke refresh token |
| GET  | `/api/auth/me` | user | Current user |
| GET  | `/api/users/me` | user | Profile |
| PATCH| `/api/users/me` | user | Update profile |
| PATCH| `/api/users/me/password` | user | Change password |
| GET  | `/api/users/me/notifications` | user | Notification prefs |
| PATCH| `/api/users/me/notifications` | user | Update prefs |
| DELETE | `/api/users/me` | user | Delete account |
| GET  | `/api/signals` | user | List (filter: category, status, direction) |
| GET  | `/api/signals/:id` | user | Signal details |
| POST | `/api/signals` | admin | Publish signal |
| PATCH| `/api/signals/:id` | admin | Update signal |
| DELETE | `/api/signals/:id` | admin | Delete signal |
| GET  | `/api/trades` | user | Journal — list user trades |
| POST | `/api/trades` | user | Add trade |
| GET  | `/api/trades/:id` | user | Trade detail |
| PATCH| `/api/trades/:id` | user | Edit trade |
| DELETE | `/api/trades/:id` | user | Delete trade |
| GET  | `/api/analytics/overview` | user | Equity + KPIs |
| GET  | `/api/analytics/equity-curve` | user | 90d curve |
| GET  | `/api/analytics/monthly-returns` | user | YTD by month |
| GET  | `/api/analytics/win-loss` | user | By asset class |
| GET  | `/api/leaderboard` | user | Top traders (90d) |
| GET  | `/api/subscriptions/plans` | – | Public plans |
| GET  | `/api/subscriptions/me` | user | Current subscription |
| POST | `/api/subscriptions/checkout` | user | Stripe checkout session |
| POST | `/api/subscriptions/portal` | user | Stripe billing portal |
| POST | `/api/subscriptions/webhook` | – | Stripe webhook |
| POST | `/api/subscriptions/cancel` | user | Cancel at period end |
| GET  | `/api/referrals/me` | user | Code + link + stats |
| GET  | `/api/referrals/me/referred` | user | Users referred by me |
| GET  | `/api/referrals/me/earnings` | user | Earnings ledger |
| GET  | `/api/admin/users` | admin | List users |
| PATCH| `/api/admin/users/:id` | admin | Edit user (plan/status) |
| DELETE | `/api/admin/users/:id` | admin | Delete user |
| GET  | `/api/admin/subscriptions` | admin | All subscriptions |
| GET  | `/api/admin/signals` | admin | All signals |
| GET  | `/api/admin/analytics/revenue` | admin | MRR by month |
| GET  | `/api/admin/analytics/kpis` | admin | DAU/MAU/etc |
| POST | `/api/calculator/position-size` | user | Position-size calc |
| GET  | `/api/watchlist` | user | Watchlist |
| POST | `/api/watchlist` | user | Add symbol |
| DELETE | `/api/watchlist/:symbol` | user | Remove symbol |
| GET  | `/api/health` | – | Healthcheck |

All responses are JSON `{ data, error?, meta? }`. Errors: `{ error: { code, message } }` with proper HTTP status.

## Data Model (Prisma)

See `prisma/schema.prisma`. Tables:
`User`, `RefreshToken`, `NotificationPrefs`, `Signal`, `Trade`,
`Subscription`, `Plan`, `Referral`, `ReferralEarning`, `WatchlistItem`,
`LeaderboardSnapshot`, `AuditLog`.

## Security
- JWT access token (15m) + httpOnly refresh cookie (30d)
- Role: `USER` | `ADMIN` (separate column — never trust client claims)
- Helmet, CORS allowlist, rate-limit on `/api/auth/*`
- All payloads Zod-validated
- Stripe webhook signature verified
