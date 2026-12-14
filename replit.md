# نۆرەی کێیە

A Kurdish (Sorani) family care rotation tracker with independent Jawad/ناسکە and Bahar/ئامینە sections. Each section has its own rotation settings and caregiver order.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/norey-keye run dev` — run the frontend (port 19541)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `SUPABASE_URL` and `SUPABASE_ANON_KEY` — Supabase project connection values
- Required env: `ADMIN_PASSWORD_HASH` — bcrypt hash of admin password (set in Replit Secrets)
- Required env: `BAHAR_ADMIN_PASSWORD` — Bahar section password (set in Replit Secrets)
- Required env: `BAHAR_ADMIN_ONLY_PASSWORD` — distinct password for the Bahar admin identity and settings writes (set in Replit Secrets)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, Tailwind CSS, shadcn/ui, wouter, Framer Motion
- API: Express 5
- DB: Supabase
- Validation: Zod (`zod/v4`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Font: IBM Plex Sans Arabic (Kurdish Sorani RTL)
- Password hashing: bcrypt (salt rounds: 12)

## Where things live

- `artifacts/norey-keye/` — React + Vite frontend (Kurdish RTL UI)
- `artifacts/api-server/` — Express backend
- `artifacts/api-server/src/lib/rotation.ts` — Pure rotation computation logic
- `artifacts/api-server/src/routes/rotation.ts` — Rotation API routes
- `artifacts/api-server/src/routes/auth.ts` — Admin auth route
- `artifacts/api-server/src/routes/bahar.ts` — Separate Bahar authentication and rotation API
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `supabase-setup.sql` — Supabase schema for medicines, payments, separate Jawad/Bahar visit logs, and both rotation sections

## Architecture decisions

- Rotation is computed deterministically from settings (startDate + duration + order); no need to store computed state.
- Admin password stored as bcrypt hash in `ADMIN_PASSWORD_HASH` env var (12 salt rounds).
- Bahar has a separate rotation settings table, caregiver order, care-recipient name, section password, and admin-only password; Bahar routes must never read or write Jawad settings.
- After the section password is accepted, caregivers choose their own name; choosing the fixed بەهار identity requires the distinct admin-only password before admin controls are granted.
- Bahar home visits are stored separately from Jawad visits in `bahar_member_visit_logs`.
- No user accounts — selected identity is stored in localStorage (`{ name, isAdmin, realm }`); Bahar users choose their caregiver name after password verification.
- Only جواد (Jawad) is admin; requires password 19781982 (bcrypt hashed).
- Rotation settings stored in `rotation_settings` table; most recent row wins.

## Product

**Rotation settings:**
- Start date: 21/07/2026
- First caretaker: جواد
- Turn duration: 15 days
- Order: جواد → ژیان → حەیران → جەیران → جەمال → (repeats forever)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing Supabase schema, run the relevant SQL in the Supabase SQL Editor, then restart the API server workflow.
- After changing `lib/api-spec/openapi.yaml`, run `pnpm --filter @workspace/api-spec run codegen` before building frontend.
- `ADMIN_PASSWORD_HASH` must be set in Replit Secrets; the API will return 500 if it's missing.
- `BAHAR_ADMIN_PASSWORD` must be set in Replit Secrets before users can enter the Bahar section.
- `BAHAR_ADMIN_ONLY_PASSWORD` must be set in Replit Secrets and differ from `BAHAR_ADMIN_PASSWORD`; Bahar settings writes require the admin-only password.
- Kurdish Sorani is RTL — all layout must use `dir="rtl"`.
- The `@import url(...)` for Google Fonts must be the very first line of `index.css`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
