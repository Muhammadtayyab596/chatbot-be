# Stripe Integration — Context Summary

Snapshot of the Stripe payments integration added to this backend so future sessions can pick up without re-reading the whole codebase.

## Stack & versions
- Express 4 + Mongoose 8 + TypeScript (CommonJS, `esModuleInterop: true`)
- `stripe` v22.1.0 (current Stripe API — note: shape differs from older guides)
- JWT auth already in place; bcryptjs for hashing

## Stripe v22 type quirks (important)
- `import Stripe from 'stripe'` exposes only `StripeConstructor` namespace — `Stripe.Event`, `Stripe.Subscription`, etc. are NOT accessible from the default import.
- Workaround used: `import { Stripe } from 'stripe/cjs/stripe.core'` (only in `webhookService.ts`).
- API shape changes vs older docs:
  - Subscription period boundaries now live on `SubscriptionItem.current_period_{start,end}`, NOT on `Subscription`.
  - Invoice → subscription link is `invoice.parent.subscription_details.subscription`.
  - Invoice payment IDs are in `invoice.payments[].payment.{payment_intent,charge}` (an `ApiList<InvoicePayment>`).

## Data models
| File | Purpose |
| --- | --- |
| [src/models/User.ts](../src/models/User.ts) | Added `role: 'user' \| 'admin'` (default `user`, indexed) and `stripeCustomerId` (sparse-indexed). `publicUser()` now returns `role`. |
| [src/models/Plan.ts](../src/models/Plan.ts) | name, description, `interval: 'week'\|'month'\|'year'`, `amount` (smallest currency unit), `currency`, `stripeProductId`, `stripePriceId` (unique), `active`, `createdBy`. |
| [src/models/Subscription.ts](../src/models/Subscription.ts) | `user`, `plan`, `stripeCustomerId`, `stripeSubscriptionId` (unique), `stripePriceId`, full Stripe `status` enum, `currentPeriodStart/End`, `cancelAtPeriodEnd`, `canceledAt`. Exports `ACCESS_GRANTING_STATUSES = ['active','trialing']`. |
| [src/models/Payment.ts](../src/models/Payment.ts) | `user`, `subscription`, `stripeInvoiceId` (unique sparse), `stripePaymentIntentId`, `stripeChargeId`, `amount`, `currency`, `status: 'succeeded'\|'failed'\|'pending'\|'refunded'`, `paidAt`. |
| [src/models/WebhookEvent.ts](../src/models/WebhookEvent.ts) | Idempotency table — `stripeEventId` unique. Insert fails with `code: 11000` for duplicates; that's how `alreadyProcessed()` decides. |

## Services
- [src/services/planService.ts](../src/services/planService.ts)
  - `createPlan({ name, description, interval, amount, currency?, createdBy })` — creates Stripe Product + recurring Price, then `Plan` doc.
  - `listPlans({ activeOnly? })`, `setPlanActive(id, active)` (toggles Stripe price active flag).
  - Validates `interval` ∈ {week, month, year} and integer `amount > 0`. Throws `PlanError`.
- [src/services/billingService.ts](../src/services/billingService.ts)
  - `ensureStripeCustomer(user)` — lazily creates Stripe Customer and persists `stripeCustomerId`.
  - `createCheckoutSession(userId, planId)` — `mode: 'subscription'` Checkout, sets `metadata.userId/planId` on both session and `subscription_data`.
  - `createBillingPortalSession(userId)` — Stripe Billing Portal.
  - `getActiveSubscription(userId)` / `hasActiveSubscription(userId)` — uses `ACCESS_GRANTING_STATUSES`.
  - `cancelAtPeriodEnd(userId)` — flips `cancel_at_period_end` on Stripe + DB.
- [src/services/webhookService.ts](../src/services/webhookService.ts)
  - `constructEvent(rawBody, sig)` — verifies signature via `stripe.webhooks.constructEvent`.
  - `handleStripeEvent(event)` — dedupes via `WebhookEvent.create` (unique index trick), then dispatches:
    - `checkout.session.completed` → fetches subscription and upserts.
    - `customer.subscription.{created,updated,deleted,paused,resumed}` → upsert.
    - `invoice.paid`, `invoice.payment_succeeded` → record `Payment` as succeeded.
    - `invoice.payment_failed` → record `Payment` as failed.
  - Helpers: `idOf()`, `toDateFromUnix()`, `upsertSubscriptionFromStripe()`, `recordInvoicePayment()`.

## Middleware
- [src/middleware/auth.ts](../src/middleware/auth.ts)
  - `requireAuth` is now async — verifies JWT AND fetches user to load fresh `role`. `req.user = { id, role }`.
  - `requireAdmin` — 403 if `role !== 'admin'`.
- [src/middleware/requireSubscription.ts](../src/middleware/requireSubscription.ts)
  - Use AFTER `requireAuth`. Admins bypass. Returns 402 with `{ error, code: 'SUBSCRIPTION_REQUIRED' }` if no active sub.

## Routes (mounted in [src/app.ts](../src/app.ts))
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/plans` | public | List active plans |
| GET | `/api/plans/admin` | admin | All plans |
| POST | `/api/plans/admin` | admin | Create plan (creates Stripe Product+Price) |
| PATCH | `/api/plans/admin/:id/active` | admin | Activate/deactivate |
| POST | `/api/billing/checkout` | user | `{ planId }` → Stripe Checkout URL |
| POST | `/api/billing/portal` | user | Stripe Billing Portal URL |
| GET | `/api/billing/subscription` | user | Current active subscription |
| DELETE | `/api/billing/subscription` | user | Cancel at period end |
| POST | `/api/billing/webhook` | Stripe sig | Webhook handler |
| GET | `/api/dashboard` | user + active sub | Gated dashboard payload |

**CRITICAL:** in [src/app.ts](../src/app.ts), the webhook route is registered with `express.raw({ type: 'application/json' })` BEFORE `app.use(express.json())`. Reordering this breaks signature verification.

## Config
- [src/config/stripe.ts](../src/config/stripe.ts) — exports `stripe = new Stripe(env.STRIPE_SECRET_KEY)`. Throws on missing key.
- [src/config/env.ts](../src/config/env.ts) — added `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL`.
- [.env.example](../.env.example) — documents all four with comments on how to obtain them.

## Scripts
- `npm run seed:admin` → [src/scripts/seedAdmin.ts](../src/scripts/seedAdmin.ts). Reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME`. Creates a new admin OR promotes existing user with that email. Default password `admin12345`.

## Local webhook testing
```
stripe listen --forward-to localhost:5000/api/billing/webhook
```
Paste the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.

## Build / lint status (last known good)
- `npm run build` — clean.
- `npm run lint` — only one pre-existing warning in `errorHandler.ts` (not from this work).

## Open / future considerations (not implemented)
- No trial period support exposed (could pass `subscription_data.trial_period_days` in checkout).
- No proration / plan-change endpoint — users cancel + resubscribe via portal.
- `Payment` records only invoice-level events; ad-hoc charges and refunds aren't handled.
- No retention/cleanup for `WebhookEvent` rows (TTL index could be added if volume grows).
- Multi-currency: `currency` defaults to `usd`, no per-region switching.

---

# Frontend integration

The `~/chatbot-rag/frontend/` React app (Vite + TS + Redux Toolkit + React Router 6) consumes everything above. It runs on `localhost:5173`; Vite proxies `/api` to `localhost:5000`.

## Routes

| Path | Auth | Purpose |
| --- | --- | --- |
| `/` | public | Landing |
| `/pricing` | public | Marketing pricing — clicking "Subscribe" without auth bounces to login with `?next=/pricing` |
| `/login`, `/register` | public | Both honour `?next=` query param |
| `/subscribe` | authed | Paywall — shown when an authed non-admin has no active sub |
| `/dashboard` | authed + active sub (admin bypass) | Chat UI |
| `/admin/users` | admin only | List, edit name/role, soft-delete |
| `/admin/plans` | admin only | List, create, edit name/desc, toggle active |
| `/admin/subscriptions` | admin only | Read-only table |

Non-admins hitting `/admin/*` are bounced to `/dashboard` by [`RequireAdmin`](frontend/src/routes/guards/RequireAdmin.tsx). Authed non-admin users hitting `/dashboard` without an active sub are bounced to `/subscribe` by [`RequireSubscription`](frontend/src/routes/guards/RequireSubscription.tsx).

## State (Redux Toolkit slices)

| Slice | What it owns |
| --- | --- |
| `auth` | user (incl. `role`), JWT, bootstrapped flag — extended from existing |
| `subscription` | current user's sub, checkout/portal/cancel loading flags, bootstrapped flag |
| `plans` | `publicPlans` (active only) and `allPlans` (admin) with mutating flag |
| `users` | admin user list with mutating flag |
| `adminSubscriptions` | admin list of all subs |
| `chat` | unchanged |

## Bootstrap chain

1. `AuthBootstrap` reads localStorage token → calls `GET /auth/me` → sets `auth.bootstrapped`.
2. `useSubscriptionBootstrap` (called from `<AppShell />`) — once auth settles, fires `GET /billing/subscription` for non-admins. Skipped for admins. Reset on logout.
3. Route guards then evaluate `bootstrapped` flags before redirecting to avoid flicker.

## Stripe redirect flow

1. User clicks "Subscribe" → `POST /api/billing/checkout` → returns `{ url }`.
2. `window.location.assign(url)` — full-page redirect to Stripe Checkout.
3. Stripe → after pay → `STRIPE_SUCCESS_URL` = `http://localhost:5173/dashboard?checkout=success` (set in [`.env.development`](backend/.env.development)).
4. `AppLayout` sees `?checkout=success`, toasts confirmation, refetches `/billing/subscription`, removes the query param.

The webhook usually wins the race (subscription is in DB before refetch), but if not, the user can hit refresh and the second fetch finds it.

## Header subscription badge

The `<SubscriptionBadge />` in `AppLayout` shows the current plan. Clicking opens a popover with:
- **Change plan** → `/pricing`
- **Manage billing** → `POST /billing/portal`, full-page redirect to Stripe Billing Portal
- **Cancel subscription** → confirms, then `DELETE /billing/subscription` (cancel-at-period-end)

Admins see a static `Admin` badge instead.

## Soft-delete behaviour (frontend ↔ backend)

- Admin clicks Delete on a user → `DELETE /api/users/:id`.
- Backend: marks `deletedAt`, cancels active Stripe subs immediately (`stripe.subscriptions.cancel`).
- The deleted user is filtered out of subsequent `loginUser` and `requireAuth` lookups, so any active session token becomes invalid on the next request. That hits the axios 401 interceptor, which clears the token and redirects to `/login`.
- Admin can't delete themselves — backend `softDeleteUser` checks `currentUserId` and the frontend disables the Delete button on the row.

## Plan editing constraints

- Stripe Prices are immutable on `unit_amount`, `currency`, `recurring.interval`. So `PATCH /api/plans/:id` only accepts `name` / `description`.
- Frontend [AdminPlans](frontend/src/pages/admin/AdminPlans.tsx) modal reflects this: edit form only exposes name + description with a "to change the price, deactivate this plan and create a new one" hint.
- Deactivating a plan calls `stripe.prices.update(id, { active: false })`. Existing subscribers keep paying on the old price; new checkout sessions can no longer use it. The plan disappears from the public `/api/plans` listing.

## Files added (frontend)

```
src/
  app/SubscriptionBootstrap.tsx
  components/Modal.tsx, PlanCard.tsx, SubscriptionBadge.tsx
  features/
    adminSubscriptions/{adminSubscriptionsSlice,adminSubscriptionsSelectors}.ts
    plans/{plansSlice,plansSelectors}.ts
    subscription/{subscriptionSlice,subscriptionSelectors}.ts
    users/{usersSlice,usersSelectors}.ts
  layouts/AdminLayout.tsx
  pages/Pricing.tsx, Subscribe.tsx
  pages/admin/{AdminUsers,AdminPlans,AdminSubscriptions}.tsx
  routes/adminRoutes.tsx
  routes/guards/{RequireAdmin,RequireSubscription}.tsx
  services/{billing,plan,user}.service.ts
  types/billing.ts
  utils/format.ts
```
