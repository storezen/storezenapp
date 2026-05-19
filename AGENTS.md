# Project Memory

## Critical Reminders
- **Before/after push**: Run database migrations if any schema changes are needed
  - `pnpm db:migrate:run` — apply pending migrations
  - `pnpm db:migrate` — generate migration files (when schema changes)
  - `pnpm db:seed` — seed after fresh migration
- **Build**: `pnpm build:web` (web only) or `pnpm build` (full monorepo)
- **Dev**: `pnpm dev:web` (port 3001) or `pnpm dev:all` (api + web parallel)
- **Test**: `pnpm --filter web test` — runs 17+ unit tests across Button, Badge, Skeleton, TagInput (vitest + React Testing Library + jsdom)
- **Database diagnostics**: `GET /api/health/db` — shows tables, columns, migrations, admin status
- **Admin recovery**: `POST /api/auth/admin/ensure` — re-runs `ensureAdminUser()` (safe, idempotent)
- **Deploy API**: `curl -s -X POST "https://api.render.com/deploy/srv-d850bi3tqb8s73flv2tg?key=Aee4xz0clBQ"` (API)
- **Deploy Web**: `curl -s -X POST "https://api.render.com/deploy/srv-d850lmrrjlhs73diop50?key=oYoRp6nMx6I"` (Web)
- **API deploy hook key**: `Aee4xz0clBQ` (Render API key for deploy hooks)
- **Web deploy hook key**: `oYoRp6nMx6I`

## Auth & Role Flow
- **Admin login**: `POST /auth/admin/login` → `setTokens(res.token, res.refreshToken)` (localStorage) + `setCookie("admin_token", res.token)` (for middleware)
- **Merchant login**: Standard `POST /auth/login` → `setTokens()` (only localStorage `token`, NO `admin_token` cookie)
- **Middleware**: Checks `admin_token` cookie → falls back to `token` → calls `/auth/me` → verifies `plan === "admin" || isAdmin === true`
- **Admin Layout**: Client-side check `user.plan !== "admin"` → redirects to `/account`
- **Merchant Layout**: Client-side check `user.plan === "admin"` → redirects to `/admin`
- **Logout**: `clearTokens()` clears localStorage + `admin_token` cookie

## Route Structure
| Group | Routes | Theme | Auth |
|-------|--------|-------|------|
| `(marketing)/` | `/`, `/features`, `/pricing`, `/contact`, `/privacy`, `/terms`, `/influencer` | Light | Public |
| `(merchant)/` | `/login`, `/register`, `/cart`, `/checkout`, `/[slug]`, `/category/[slug]`, setup/* | Light | Public + Protected |
| `(merchant)/account/*` | `/account`, `/orders`, `/products`, `/customers`, `/analytics`, `/reports`, `/homepage`, `/theme`, `/team`, `/developers`, `/billing`, `/settings` | Light | Protected (merchant) |
| `admin/` | `/admin`, `/admin/login`, `/admin/stores`, `/admin/users`, `/admin/orders`, `/admin/products`, `/admin/cms`, `/admin/billing`, `/admin/analytics`, `/admin/notifications`, `/admin/integrations`, `/admin/logs`, `/admin/feature-flags`, `/admin/settings` | Dark | Protected (admin only) |

## Theme System (Dark Mode)
- **Strategy**: `darkMode: "class"` in tailwind.config. `<html>` gets `dark` class via `ThemeProvider`
- **Toggle**: Sun/Moon icon in admin header + merchant account header. Persists in localStorage (`storezen_theme`)
- **Global CSS Overrides**: `globals.css` has `.dark .bg-white`, `.dark .text-zinc-900` etc. — no component changes needed for merchant/marketing pages
- **Shared UI components** (Input, Button, Card, Dialog, Skeleton) have explicit `dark:` variants
- **Admin pages**: Explicit dark classes (`bg-zinc-950`, `bg-zinc-900/60`, etc.) + `dark` class activation
- **Merchant/storefront/marketing pages**: Light classes auto-dark via CSS overrides when `dark` class active
- **Admin sidebar**: 12 modules in 3 sections (Main/Operations/System), collapsible, `bg-zinc-900/60`, dark logo `bg-zinc-800`

## Tech Stack
- **Frontend**: Next.js 14.2, React 18, Tailwind CSS, Framer Motion, TanStack Query, Socket.IO
- **API**: Express 5, Drizzle ORM, PostgreSQL, BullMQ, Sentry
- **Monorepo**: Turborepo with pnpm workspaces
- **Packages**: `apps/web`, `apps/api`, `packages/*` (lib, db, ai, shipping, whatsapp, etc.)

## Key Architecture Decisions
- No need for `(admin)/` route group — `admin/` at top level is fine
- `(merchant)/page.tsx` removed (conflicted with `(marketing)/page.tsx` on `/`); storefront served via `(merchant)/[slug]/page.tsx` on subdomain
- Toast notifications (`pushToast`) rendered via `AdminToastRenderer` in admin layout (dark themed, top-right)
- `GlobalLoadingOverlay` supports `variant="light"|"dark"` prop

## Packages @storepk/web uses
- `@dnd-kit/*` — drag & drop (homepage builder, variant matrix)
- `@radix-ui/*` — dialog, slot primitives
- `@tanstack/react-query` — server state
- `framer-motion` — animations
- `lucide-react` — icons
- `socket.io-client` — real-time (merchant analytics)
- `tailwind-merge` / `clsx` / `class-variance-authority` — class utilities
