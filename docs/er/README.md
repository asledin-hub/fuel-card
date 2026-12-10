# FuelCard — Database ER Artifacts

Everything in this folder is generated from the single source of truth:
`drizzle/schema.ts` → `drizzle/migrations/0000_exotic_gideon.sql`.

No credentials, hosts, or connection strings live here.

| File | Use it for |
| --- | --- |
| `fuel-card-er.html` | **Generated.** Open in a browser: interactive, zoomable diagram with **Download SVG / PNG** and print. Needs internet once (Mermaid CDN). |
| `fuel-card-er.svg` | **Generated.** Vector diagram — drop straight into a report or slide deck. |
| `fuel-card-er.png` | **Generated.** 2× raster — use when the document editor cannot handle SVG. |
| `fuel-card-er.mmd` | **Generated.** Mermaid source — paste into <https://mermaid.live>, GitHub/GitLab markdown, or VS Code Mermaid preview. |
| `fuel-card-er.dbml` | **Generated.** Paste into <https://dbdiagram.io> or <https://dbdocs.io> for an editable/exportable diagram + docs site. |
| `fuel-card-er.puml` | **Generated.** PlantUML source for <https://plantuml.com/plantuml> or the VS Code PlantUML extension. |
| `fuel-card-er.template.html` | Hand-edited HTML shell for the viewer (tokens `__STATS__` / `__MERMAID__`). Edit this, not the generated HTML. |
| `schema.sql` | **Generated.** Plain PostgreSQL DDL (dev/test databases only), copied from the latest Drizzle migration. |
| `phase2-er.md` (in `docs/`) | The Drizzle schema file itself, documented. |

## Regenerating

After changing `drizzle/schema.ts`:

```bash
pnpm db:generate      # 1. write a new SQL migration into drizzle/migrations
pnpm er:build         # 2. rebuild every ER artifact from the schema
```

`pnpm er:build` introspects the live Drizzle schema (`getTableConfig`) and rewrites
`.mmd`, `.dbml`, `.puml`, the generated `.html`, and — when Chrome/Edge is installed —
the `.svg` and `.png` (headless Chrome; set `CHROME_PATH` to point at a specific binary).

Useful flags and variants:

```bash
pnpm er:build --no-render   # text artifacts only, no browser needed
pnpm er:check               # CI: exit 1 if the committed artifacts are stale
```

Requirements: Node ≥ 22.18 (native TypeScript import of `drizzle/schema.ts`).
The text artifacts are fully deterministic — no timestamps — so `er:check` is safe
to run on every pull request. Only SVG/PNG rendering needs a Chromium-family browser.

Notes on hand-maintained metadata (table order, relationship labels, column
annotations) live at the top of `scripts/er-build.mjs`.

## ERD at a glance

- **12 tables, 5 enums, 20 relationships** (PostgreSQL).
- Multi-tenant: every domain row is scoped by `organizationId` → `Organization.id`.
- `Organization` owns users and all fuel-domain data (cards, drivers, vehicles,
  assignments, transactions, fuel prices).
- `User` owns auth records (`Account`, `Session`, `VerificationToken`, `PasswordResetToken`)
  and is the actor for assignments/transactions/price updates.
- `FuelCard`, `Driver`, `Vehicle` are the master data referenced by operational rows.

## Enums

| Enum | Values | Default | Used by |
| --- | --- | --- | --- |
| `Role` | `USER`, `ADMIN` | `USER` | `User.role` |
| `UserStatus` | `PENDING`, `ACTIVE`, `DISABLED` | `PENDING` | `User.status` |
| `Provider` | `CREDENTIALS`, `GOOGLE` | `CREDENTIALS` | `User.provider` |
| `CardStatus` | `ACTIVE`, `INACTIVE` | `ACTIVE` | `FuelCard.status` |
| `SubscriptionStatus` | `TRIALING`, `ACTIVE`, `PAST_DUE`, `CANCELED` | `TRIALING` | `Organization.subscriptionStatus` |

## Tenant & identity

| Table | Purpose | Key columns |
| --- | --- | --- |
| `Organization` | Tenant/workspace + trial/subscription state | `name`, `isDemo`, `trialEndsAt`, `subscriptionStatus`, `currentPeriodEnd`, Stripe ids |
| `User` | App account (one org per user) | `organizationId`, `email` (global unique), `passwordHash` (nullable), `role`, `status`, `provider` |
| `Account` | OAuth provider link | `userId`, `provider`, `providerAccountId`, tokens |
| `Session` | Server session | `sessionToken` (unique, hashed at rest), `userId`, `expires` |
| `VerificationToken` | Email verification / magic link | `identifier`, `token`, `expires`, optional `userId` |
| `PasswordResetToken` | Password reset | `identifier`, `token`, `expires`, `userId` |

## Fuel domain

| Table | Purpose | Key columns |
| --- | --- | --- |
| `FuelCard` | Fuel card + balance | `organizationId`, `cardNumber` (unique per org), `supplierCompany`, `balance` numeric(12,2), `status` |
| `Driver` | Driver master record | `organizationId`, `name`, `phone` |
| `Vehicle` | Vehicle master record | `organizationId`, `carName`, `plateNumber` (unique per org) |
| `CardAssignment` | Card ↔ driver ↔ vehicle link | `organizationId`, `cardId`, `driverId`, `vehicleId`, `assignedByUserId`, `assignedAt` |
| `Transaction` | Fuel purchase record | `organizationId`, `orderId` (unique per org), card/driver/vehicle FKs, snapshot fields, money/liters, `createdByUserId` |
| `FuelPrice` | Fuel price history | `organizationId`, `unitPrice`, `effectiveFrom`, `updatedByUserId` |

## Relationship notes

- `Organization` is the tenant root: users and every fuel-domain row carry `organizationId` with `ON DELETE CASCADE`.
- `User.email` is globally unique (one login → one organization). Domain uniques are per-org: (`organizationId`,`cardNumber`), (`organizationId`,`plateNumber`), (`organizationId`,`orderId`).
- `Transaction` keeps FKs to `FuelCard`/`Driver`/`Vehicle` (`ON DELETE RESTRICT`) and also stores snapshot fields (`supplierName`, `driverName`, `carName`, `plateNumber`, `unitPrice`) so history survives master-data edits.
- `CardAssignment` cascades when a card/driver/vehicle/user/org is removed (operational link, not financial history).

## Design notes / gaps to be aware of

1. **No `UNIQUE (provider, providerAccountId)` on `Account`** yet (add before production OAuth linking).
2. **`VerificationToken` / `PasswordResetToken`** have no surrogate PK (NextAuth-shaped); fine, but note for tooling that expects `id`.
3. **One active assignment per card** is not enforced by a partial unique index yet; enforce in application logic or add a partial index.
4. **Money is `numeric`** (correct) — never use float. Application math should use integer cents.
5. **Session token is stored as a bearer value today** in schema shape; implementation should store a hash.
6. **`pgcrypto` / `gen_random_uuid()`** requires PostgreSQL 13+ (or the `pgcrypto` extension on older setups).
7. **No `updatedAt` on domain tables** (only `User`/`Organization`) — add if audit/history requires it.

## Regenerating after schema changes

When the schema changes, regenerate in this order:

```bash
pnpm db:generate
pnpm er:build
pnpm er:check
```

Commit the migration, the updated `docs/er/*` artifacts, and any schema-related code together.
