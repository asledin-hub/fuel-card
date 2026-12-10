# FuelCard — Database ER Artifacts

Everything in this folder is generated from the single source of truth:
`drizzle/schema.ts` → `drizzle/migrations/0000_greedy_wind_dancer.sql`.

No credentials, hosts, or connection strings live here.

| File | Use it for |
| --- | --- |
| `fuel-card-er.html` | **Generated.** Open in a browser: interactive, zoomable diagram with **Download SVG / PNG** and print. Needs internet once (Mermaid CDN). |
| `fuel-card-er.svg` | **Generated.** Vector diagram (current: 4846 × 1329) — drop straight into a report or slide deck. |
| `fuel-card-er.png` | **Generated.** 2× raster (current: 9700 × 2666) — use when the document editor cannot handle SVG. |
| `fuel-card-er.mmd` | **Generated.** Mermaid source — paste into <https://mermaid.live>, GitHub/GitLab markdown, or VS Code Mermaid preview. |
| `fuel-card-er.dbml` | **Generated.** Paste into <https://dbdiagram.io> or <https://dbdocs.io> for an editable/exportable diagram + docs site. |
| `fuel-card-er.puml` | **Generated.** PlantUML source for <https://plantuml.com/plantuml> or the VS Code PlantUML extension. |
| `fuel-card-er.template.html` | Hand-edited HTML shell for the viewer (tokens `__STATS__` / `__MERMAID__`). Edit this, not the generated HTML. |
| `schema.sql` | Plain PostgreSQL DDL (dev/test databases only), copied from the Drizzle migration. |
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
to run on every pull request. Only **enable SVG/PNG rendering** needs a
Chromium-family browser.

Notes on hand-maintained metadata (table order, relationship labels, column
annotations) live at the top of `scripts/er-build.mjs`.

---

## 1. Diagram (Mermaid)

```mermaid
erDiagram
    USER ||--o{ ACCOUNT : "signs in with"
    USER ||--o{ SESSION : "owns"
    USER ||--o{ VERIFICATION_TOKEN : "verifies"
    USER ||--o{ PASSWORD_RESET_TOKEN : "resets"
    USER ||--o{ CARD_ASSIGNMENT : "assigns"
    USER ||--o{ TRANSACTION : "creates"
    USER ||--o{ FUEL_PRICE : "updates"

    FUEL_CARD ||--o{ CARD_ASSIGNMENT : "is assigned"
    DRIVER    ||--o{ CARD_ASSIGNMENT : "receives"
    VEHICLE   ||--o{ CARD_ASSIGNMENT : "is paired with"

    FUEL_CARD ||--o{ TRANSACTION : "is charged"
    DRIVER    ||--o{ TRANSACTION : "drives"
    VEHICLE   ||--o{ TRANSACTION : "is fueled"
```

The full attribute-level diagram is in `fuel-card-er.mmd` (rendered by `fuel-card-er.html`).

---

## 2. Enums

| Enum | Values | Default | Used by |
| --- | --- | --- | --- |
| `Role` | `USER`, `ADMIN` | `USER` | `User.role` |
| `UserStatus` | `PENDING`, `ACTIVE`, `DISABLED` | `PENDING` | `User.status` |
| `Provider` | `CREDENTIALS`, `GOOGLE` | `CREDENTIALS` | `User.provider` |
| `CardStatus` | `ACTIVE`, `INACTIVE` | `ACTIVE` | `FuelCard.status` |

---

## 3. Data dictionary

### 3.1 `User` — application accounts

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK, default `gen_random_uuid()` | |
| `name` | text | NOT NULL | Display name |
| `email` | varchar(320) | NOT NULL, UNIQUE (`User_email_unique`) | Login identifier |
| `passwordHash` | text | NULL | Argon/bcrypt hash; NULL for Google-only accounts |
| `role` | `Role` | NOT NULL, default `USER` | `ADMIN` unlocks management screens |
| `status` | `UserStatus` | NOT NULL, default `PENDING` | Self-registered users wait in `PENDING` until an admin approves |
| `provider` | `Provider` | NOT NULL, default `CREDENTIALS` | |
| `imageUrl` | text | NULL | OAuth avatar |
| `createdAt` | timestamptz(6) | NOT NULL, default `now()` | |
| `updatedAt` | timestamptz(6) | NOT NULL, default `now()` | Maintained by Drizzle `$onUpdate` |

### 3.2 `Account` — OAuth account link (NextAuth-compatible)

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK, default `gen_random_uuid()` | |
| `userId` | uuid | NOT NULL, FK → `User.id` **CASCADE** | |
| `type` | text | NOT NULL | e.g. `oauth` |
| `provider` | text | NOT NULL | e.g. `google` |
| `providerAccountId` | text | NOT NULL | Provider-side id |
| `refresh_token` / `access_token` / `token` | text | NULL | Provider tokens (encrypted at rest recommended) |
| `expires_at` | integer | NULL | Epoch seconds |
| `refresh_token_expires_at` | integer | NULL | Epoch seconds |

### 3.3 `Session` — server sessions

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK | |
| `sessionToken` | varchar(256) | NOT NULL, UNIQUE | Cookie value |
| `userId` | uuid | NOT NULL, FK → `User.id` **CASCADE** | |
| `expires` | timestamptz(6) | NOT NULL | |

### 3.4 `VerificationToken` — email verification / magic links

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `identifier` | text | NOT NULL, UNIQUE | Usually the email |
| `token` | text | NOT NULL, UNIQUE | Single-use token |
| `expires` | timestamptz(6) | NOT NULL | |
| `type` | text | NULL | Flow discriminator |
| `userId` | uuid | NULL, FK → `User.id` **CASCADE** | NULL for pre-registration flows |

No surrogate primary key (identifier + token are the natural keys) — matches the
NextAuth model this schema was mirrored from.

### 3.5 `PasswordResetToken`

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `identifier` | text | NOT NULL, UNIQUE | |
| `token` | text | NOT NULL, UNIQUE | |
| `expires` | timestamptz(6) | NOT NULL | |
| `userId` | uuid | NOT NULL, FK → `User.id` **CASCADE** | |

### 3.6 `FuelCard` — the fuel card itself

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK | |
| `cardNumber` | varchar(32) | NOT NULL, UNIQUE | e.g. `FC-1001-8842` |
| `supplierCompany` | varchar(160) | NOT NULL | e.g. `Nile Petroleum` |
| `balance` | numeric(12,2) | NOT NULL, default `0` | Money — never float |
| `colorCode` | varchar(8) | NULL | UI accent, e.g. `#0d9488` |
| `status` | `CardStatus` | NOT NULL, default `ACTIVE` | |
| `createdAt` | timestamptz(6) | NOT NULL, default `now()` | |

### 3.7 `Driver`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `name` | varchar(160) | NOT NULL |
| `phone` | varchar(160) | NULL |

### 3.8 `Vehicle`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `carName` | varchar(160) | NOT NULL |
| `plateNumber` | varchar(16) | NOT NULL, UNIQUE |

### 3.9 `CardAssignment` — card ↔ driver ↔ vehicle link

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK | |
| `cardId` | uuid | NOT NULL, FK → `FuelCard.id` **CASCADE**, indexed | |
| `driverId` | uuid | NOT NULL, FK → `Driver.id` **CASCADE**, indexed | |
| `vehicleId` | uuid | NOT NULL, FK → `Vehicle.id` **CASCADE**, indexed | |
| `assignedAt` | timestamptz(6) | NOT NULL, default `now()` | |
| `assignedByUserId` | uuid | NOT NULL, FK → `User.id` **CASCADE** | Audit trail |

A card can be re-assigned: deleting the card / driver / vehicle removes its
assignments automatically.

### 3.10 `Transaction` — one fuel purchase

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK | |
| `orderId` | varchar(40) | NOT NULL, UNIQUE | Human-readable `ORD-YYYYMMDD-NNN` |
| `orderDateTime` | timestamptz(6) | NOT NULL, indexed | Purchase time (drives sort + reports) |
| `cardId` | uuid | NOT NULL, FK → `FuelCard.id` **RESTRICT**, indexed | Cannot delete a card with history |
| `supplierName` | varchar(160) | NOT NULL | Snapshot of the station name |
| `liters` | numeric(12,2) | NOT NULL | |
| `unitPrice` | numeric(12,4) | NOT NULL | Price per liter at purchase time |
| `totalPrice` | numeric(12,2) | NOT NULL | `liters × unitPrice` (stored, not derived) |
| `driverId` | uuid | NOT NULL, FK → `Driver.id` **RESTRICT**, indexed | |
| `vehicleId` | uuid | NOT NULL, FK → `Vehicle.id` **RESTRICT** | |
| `driverName` | varchar(160) | NOT NULL | Snapshot — survives driver rename |
| `carName` | varchar(160) | NOT NULL | Snapshot |
| `plateNumber` | varchar(16) | NOT NULL, indexed | Snapshot |
| `createdByUserId` | uuid | NOT NULL, FK → `User.id` **CASCADE** | Who recorded it |
| `createdAt` | timestamptz(6) | NOT NULL, default `now()` | |

### 3.11 `FuelPrice` — price history

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK | |
| `unitPrice` | numeric(12,4) | NOT NULL | Price per liter |
| `effectiveFrom` | timestamptz(6) | NOT NULL | Latest row = current price |
| `updatedByUserId` | uuid | NOT NULL, FK → `User.id` **CASCADE** | |

---

## 4. Relationships & referential actions

| Parent | Child | FK | Cardinality | On delete |
| --- | --- | --- | --- | --- |
| `User` | `Account` | `Account.userId` | 1 : 0..* | CASCADE |
| `User` | `Session` | `Session.userId` | 1 : 0..* | CASCADE |
| `User` | `VerificationToken` | `VerificationToken.userId` | 1 : 0..* | CASCADE |
| `User` | `PasswordResetToken` | `PasswordResetToken.userId` | 1 : 0..* | CASCADE |
| `User` | `CardAssignment` | `assignedByUserId` | 1 : 0..* | CASCADE |
| `User` | `Transaction` | `createdByUserId` | 1 : 0..* | CASCADE |
| `User` | `FuelPrice` | `updatedByUserId` | 1 : 0..* | CASCADE |
| `FuelCard` | `CardAssignment` | `CardAssignment.cardId` | 1 : 0..* | CASCADE |
| `Driver` | `CardAssignment` | `CardAssignment.driverId` | 1 : 0..* | CASCADE |
| `Vehicle` | `CardAssignment` | `CardAssignment.vehicleId` | 1 : 0..* | CASCADE |
| `FuelCard` | `Transaction` | `Transaction.cardId` | 1 : 0..* | RESTRICT |
| `Driver` | `Transaction` | `Transaction.driverId` | 1 : 0..* | RESTRICT |
| `Vehicle` | `Transaction` | `Transaction.vehicleId` | 1 : 0..* | RESTRICT |

`RESTRICT` on transactions is deliberate: financial history must not disappear
when a card, driver, or vehicle is removed. Deactivate instead (`FuelCard.status`
/ `User.status`), or reassign/soft-delete in the DB layer.

---

## 5. Indexes

| Table | Index | Columns | Why |
| --- | --- | --- | --- |
| `CardAssignment` | `CardAssignment_cardId_idx` | `cardId` | "Who holds this card?" lookups |
| `CardAssignment` | `CardAssignment_driverId_idx` | `driverId` | Driver history |
| `CardAssignment` | `CardAssignment_vehicleId_idx` | `vehicleId` | Vehicle history |
| `Transaction` | `Transaction_orderDateTime_idx` | `orderDateTime` | Default sort + date-range reports |
| `Transaction` | `Transaction_cardId_idx` | `cardId` | Per-card filtering |
| `Transaction` | `Transaction_driverId_idx` | `driverId` | Per-driver filtering |
| `Transaction` | `Transaction_plateNumber_idx` | `plateNumber` | Per-vehicle filtering |

Unique constraints (`User.email`, `FuelCard.cardNumber`, `Vehicle.plateNumber`,
`Transaction.orderId`, `Session.sessionToken`, token identifiers) already create
their own indexes.

---

## 6. Design notes & known gaps

1. **Postgres enums vs mock strings.** The UI mock layer uses lowercase values
   (`admin`, `user`; `invited`/`active`/`disabled`). The DB uses
   `ADMIN`/`USER` and `PENDING`/`ACTIVE`/`DISABLED`. A mapper is required when
   wiring `MockStoreProvider` to the real data layer.
2. **Snapshots are intentional.** `Transaction.driverName`, `carName`,
   `plateNumber`, `supplierName`, and `unitPrice` freeze the values at purchase
   time so historical reports never change when master data is edited.
3. **No "current assignment" uniqueness.** `CardAssignment` allows several rows
   for the same card/driver. When wiring the DB, add a partial unique index
   (e.g. `UNIQUE (cardId) WHERE unassignedAt IS NULL`, which also needs an
   `unassignedAt` column) if a card may only have one active assignment.
4. **`Account` lacks `UNIQUE (provider, providerAccountId)`.** NextAuth normally
   enforces it. Add it (plus `@@unique([userId, provider])` if desired) before
   enabling Google sign-in.
5. **Token tables have no surrogate PK.** Matches the original Prisma/NextAuth
   models; `identifier` and `token` are unique, which is sufficient for lookups.
6. **Money and volume use `numeric`, never `float`.** `balance`/`totalPrice` are
   `numeric(12,2)`; `unitPrice` is `numeric(12,4)` to preserve sub-cent pricing.
7. **No stored totals on `FuelCard`.** Balance is a column that transactions
   must update in a single DB transaction (`UPDATE ... SET balance = balance - total`).
8. **`gen_random_uuid()`** requires PostgreSQL 13+. On older servers run
   `CREATE EXTENSION IF NOT EXISTS pgcrypto;` first.
