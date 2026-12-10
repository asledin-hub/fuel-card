#!/usr/bin/env node
/**
 * er-build — regenerates the ER artifacts in docs/er from drizzle/schema.ts.
 *
 *   pnpm er:build            regenerate text artifacts + SVG/PNG (if Chrome is found)
 *   pnpm er:build --check    verify the committed artifacts are up to date (CI)
 *   pnpm er:build --no-render
 *                            regenerate only the text artifacts
 *
 * Text artifacts (deterministic, safe to diff):
 *   docs/er/fuel-card-er.mmd    Mermaid
 *   docs/er/fuel-card-er.dbml   DBML for dbdiagram.io / dbdocs.io
 *   docs/er/fuel-card-er.puml   PlantUML
 *   docs/er/fuel-card-er.html   self-contained viewer (from the .template.html)
 *
 * Binary artifacts (rendered with headless Chrome/Edge when available):
 *   docs/er/fuel-card-er.svg
 *   docs/er/fuel-card-er.png
 *
 * Requires Node >= 22.18 (native TypeScript import).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getTableConfig } from "drizzle-orm/pg-core";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ER_DIR = join(ROOT, "docs", "er");
const ARGS = new Set(process.argv.slice(2));
const CHECK = ARGS.has("--check");
const NO_RENDER = ARGS.has("--no-render") || CHECK;

/* ------------------------------------------------------------------ *
 * Editorial metadata (the only hand-maintained part of this script)
 * ------------------------------------------------------------------ */

const TABLE_ORDER = [
  "Organization",
  "User",
  "Account",
  "Session",
  "VerificationToken",
  "PasswordResetToken",
  "FuelCard",
  "Driver",
  "Vehicle",
  "CardAssignment",
  "Transaction",
  "FuelPrice",
];

const TABLE_GROUPS = [
  {
    name: "Identity & Access",
    tables: ["Organization", "User", "Account", "Session", "VerificationToken", "PasswordResetToken"],
  },
  { name: "Fuel operations", tables: ["FuelCard", "Driver", "Vehicle", "CardAssignment", "Transaction", "FuelPrice"] },
];

const ENUM_ORDER = ["Role", "UserStatus", "Provider", "CardStatus", "SubscriptionStatus"];

const TABLE_NOTES = {
  Organization: "Tenant/workspace. Owns all domain data; holds trial and subscription state.",
  User: "Application account scoped to one organization. Admin invites; PENDING users activate by setting a password.",
  Account: "OAuth provider account (Google). Mirrors the NextAuth Account model.",
  Session: "Server-side session token (hashed at rest).",
  VerificationToken: "Email verification / magic-link token. No surrogate PK.",
  PasswordResetToken: "Single-use password reset token. No surrogate PK.",
  FuelCard: "Fuel card issued by a supplier; balance is money, never float.",
  Driver: "Driver who can receive a card assignment.",
  Vehicle: "Vehicle that can be paired with a card assignment.",
  CardAssignment: "Card <-> driver <-> vehicle link, with the admin who created it.",
  Transaction: "One fuel purchase. Driver/vehicle/supplier values are snapshots taken at purchase time.",
  FuelPrice: "Fuel price history; the latest effectiveFrom row is the current price.",
};

const COLUMN_NOTES = {
  "Organization.isDemo": "true for the isolated read-only demo workspace",
  "Organization.trialEndsAt": "end of the free-trial window (UTC)",
  "Organization.subscriptionStatus": "TRIALING | ACTIVE | PAST_DUE | CANCELED",
  "Organization.currentPeriodEnd": "billing period end, when a subscription exists",
  "Organization.stripeCustomerId": "Stripe customer id (nullable until billing is connected)",
  "Organization.stripeSubscriptionId": "Stripe subscription id (nullable until billing is connected)",
  "User.passwordHash": "NULL for Google-only / invited accounts",
  "Account.expires_at": "epoch seconds",
  "Account.refresh_token_expires_at": "epoch seconds",
  "FuelCard.colorCode": "UI accent color",
  "VerificationToken.userId": "NULL for pre-registration flows",
  "Transaction.supplierName": "snapshot at purchase time",
  "Transaction.unitPrice": "price per liter at purchase time",
  "Transaction.driverName": "snapshot at purchase time",
  "Transaction.carName": "snapshot at purchase time",
  "Transaction.plateNumber": "snapshot at purchase time",
};

/** Relationship labels, keyed by "<ChildTable>.<fkColumn>". */
const REL_LABELS = {
  "User.organizationId": "has member",
  "Account.userId": "signs in with",
  "Session.userId": "owns",
  "VerificationToken.userId": "verifies",
  "PasswordResetToken.userId": "resets",
  "FuelCard.organizationId": "owns",
  "Driver.organizationId": "employs",
  "Vehicle.organizationId": "owns",
  "CardAssignment.organizationId": "scopes",
  "CardAssignment.cardId": "is assigned",
  "CardAssignment.driverId": "receives",
  "CardAssignment.vehicleId": "is paired with",
  "CardAssignment.assignedByUserId": "assigns",
  "Transaction.organizationId": "records",
  "Transaction.cardId": "is charged",
  "Transaction.driverId": "drives",
  "Transaction.vehicleId": "is fueled",
  "Transaction.createdByUserId": "creates",
  "FuelPrice.organizationId": "sets",
  "FuelPrice.updatedByUserId": "updates",
};

/* ------------------------------------------------------------------ *
 * Schema introspection
 * ------------------------------------------------------------------ */

const schema = await import(pathToFileURL(join(ROOT, "drizzle", "schema.ts")).href);

const enums = [];
const tableConfigs = [];

for (const value of Object.values(schema)) {
  if (
    typeof value === "function" &&
    typeof value.enumName === "string" &&
    Array.isArray(value.enumValues)
  ) {
    if (!enums.some((e) => e.name === value.enumName)) {
      enums.push({ name: value.enumName, values: [...value.enumValues] });
    }
    continue;
  }
  if (!value || typeof value !== "object") continue;
  try {
    const config = getTableConfig(value);
    if (config && typeof config.name === "string" && Array.isArray(config.columns)) {
      tableConfigs.push(config);
    }
  } catch {
    // Not a Drizzle table (relation objects, enums, ...).
  }
}

function baseType(column) {
  switch (column.columnType) {
    case "PgUUID":
      return "uuid";
    case "PgText":
      return "text";
    case "PgVarchar":
      return "varchar";
    case "PgInteger":
      return "integer";
    case "PgBigInt53":
    case "PgBigInt64":
      return "bigint";
    case "PgNumeric":
    case "PgDecimal":
      return "numeric";
    case "PgTimestamp":
      return column.withTimezone ? "timestamptz" : "timestamp";
    case "PgDate":
      return "date";
    case "PgBoolean":
      return "boolean";
    case "PgJsonb":
      return "jsonb";
    case "PgJson":
      return "json";
    case "PgEnumColumn":
      return column.getSQLType();
    default:
      return column.getSQLType().replace(/\s+/g, "_");
  }
}

function sizeLabel(column) {
  if (column.columnType === "PgVarchar" && column.length) return `varchar(${column.length})`;
  if (
    (column.columnType === "PgNumeric" || column.columnType === "PgDecimal") &&
    column.precision !== undefined
  ) {
    return `numeric(${column.precision},${column.scale ?? 0})`;
  }
  return null;
}

/** SQL type as written in the artifacts: no spaces, no timestamp precision noise. */
function displayType(column) {
  const size = sizeLabel(column);
  if (size) return size;
  if (column.columnType === "PgTimestamp") return column.withTimezone ? "timestamptz" : "timestamp";
  return baseType(column);
}

function rawDefault(column) {
  if (!column.hasDefault || column.default === undefined || column.default === null) return null;
  if (typeof column.default === "string") return column.default;
  const chunks = column.default.queryChunks ?? [];
  const text = chunks
    .map((chunk) => (chunk && typeof chunk === "object" && "value" in chunk ? String(chunk.value) : ""))
    .join("");
  return text.trim() || null;
}

function normalizeTable(config) {
  const tableUniqueColumns = new Set();
  for (const constraint of config.uniqueConstraints ?? []) {
    if (constraint.columns?.length === 1) tableUniqueColumns.add(constraint.columns[0].name);
  }

  const columns = config.columns.map((column) => ({
    name: column.name,
    type: baseType(column),
    sqlType: displayType(column),
    size: sizeLabel(column),
    notNull: column.notNull,
    primary: column.primary,
    unique: Boolean(column.isUnique) || tableUniqueColumns.has(column.name),
    hasDefault: column.hasDefault,
    defaultValue: rawDefault(column),
    note: COLUMN_NOTES[`${config.name}.${column.name}`] ?? null,
    foreignKeys: [],
  }));

  const byName = new Map(columns.map((column) => [column.name, column]));

  const foreignKeys = (config.foreignKeys ?? []).map((fk) => {
    const reference = fk.reference();
    const parentTable = getTableConfig(reference.foreignTable).name;
    const childColumn = reference.columns.map((c) => c.name).join(",");
    const parentColumn = reference.foreignColumns.map((c) => c.name).join(",");
    for (const column of reference.columns) {
      const info = byName.get(column.name);
      if (info) info.foreignKeys.push({ parentTable, parentColumn });
    }
    return {
      name: fk.getName(),
      childColumn,
      parentTable,
      parentColumn,
      onDelete: fk.onDelete ?? "no action",
    };
  });

  const indexes = (config.indexes ?? []).map((index) => ({
    name: index.config?.name ?? "",
    columns: (index.config?.columns ?? []).map((c) => c.name),
    unique: Boolean(index.config?.unique),
  }));

  return { name: config.name, columns, foreignKeys, indexes };
}

const tableRank = (name) => {
  const index = TABLE_ORDER.indexOf(name);
  return index === -1 ? TABLE_ORDER.length : index;
};

enums.sort((a, b) => {
  const rank = (name) => {
    const index = ENUM_ORDER.indexOf(name);
    return index === -1 ? ENUM_ORDER.length : index;
  };
  return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);
});

const tables = tableConfigs
  .map(normalizeTable)
  .sort((a, b) => tableRank(a.name) - tableRank(b.name) || a.name.localeCompare(b.name));

const relationships = tables
  .flatMap((table) =>
    table.foreignKeys.map((fk) => ({
      child: table.name,
      childColumn: fk.childColumn,
      parent: fk.parentTable,
      parentColumn: fk.parentColumn,
      onDelete: fk.onDelete,
      label: REL_LABELS[`${table.name}.${fk.childColumn}`] ?? "references",
    })),
  )
  .sort(
    (a, b) =>
      tableRank(a.child) - tableRank(b.child) ||
      a.childColumn.localeCompare(b.childColumn) ||
      a.parent.localeCompare(b.parent),
  );

const mermaidName = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();

function readLatestMigrationSql() {
  const migrationsDir = join(ROOT, "drizzle", "migrations");
  if (!existsSync(migrationsDir)) return null;
  const files = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  if (files.length === 0) return null;
  const latest = files[files.length - 1];
  const body = readFileSync(join(migrationsDir, latest), "utf8").trimEnd() + "\n";
  const header = [
    "-- FuelCard — PostgreSQL DDL",
    "-- GENERATED from drizzle/migrations/" + latest + " by `pnpm er:build`. Do not edit by hand.",
    "-- Apply with: pnpm db:migrate",
    "",
    "",
  ].join("\n");
  return { file: latest, content: header + body };
}

/* ------------------------------------------------------------------ *
 * Renderers
 * ------------------------------------------------------------------ */

function mermaidNote(column) {
  const parts = [];
  if (column.size) parts.push(column.size);
  if (column.notNull && !column.primary) parts.push("NOT NULL");
  if (column.defaultValue) parts.push(`default ${column.defaultValue}`);
  if (column.note) parts.push(column.note);
  return parts.join(", ").replace(/"/g, "'");
}

function mermaidKeys(column) {
  const keys = [];
  if (column.primary) keys.push("PK");
  else {
    if (column.foreignKeys.length) keys.push("FK");
    if (column.unique) keys.push("UK");
  }
  return keys.join(", ");
}

function renderMermaid() {
  const lines = [];
  lines.push("%% FuelCard — Entity Relationship Diagram (Mermaid)");
  lines.push("%% GENERATED by `pnpm er:build` from drizzle/schema.ts — do not edit by hand.");
  lines.push("%% Render: mermaid.live | GitHub markdown | docs/er/fuel-card-er.html");
  lines.push("");
  lines.push("erDiagram");

  for (const table of tables) {
    lines.push(`    ${mermaidName(table.name)} {`);
    for (const column of table.columns) {
      const keys = mermaidKeys(column);
      const note = mermaidNote(column);
      lines.push(
        `        ${column.type} ${column.name}${keys ? ` ${keys}` : ""}${note ? ` "${note}"` : ""}`.trimEnd(),
      );
    }
    lines.push("    }");
  }

  lines.push("");
  for (const rel of relationships) {
    lines.push(
      `    ${mermaidName(rel.parent)} ||--o{ ${mermaidName(rel.child)} : "${rel.label}"`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

const dbmlQuote = (value) => String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

function dbmlDefault(column) {
  if (!column.defaultValue) return null;
  const value = column.defaultValue;
  if (enums.some((e) => e.name === column.type)) return `default: '${dbmlQuote(value)}'`;
  if (/^-?\d+(\.\d+)?$/.test(value)) return `default: ${value}`;
  if (/^(true|false)$/i.test(value)) return `default: ${value.toLowerCase()}`;
  if (value.startsWith("'") || value.startsWith('"')) return `default: ${value}`;
  return `default: \`${value}\``;
}

function renderDbml() {
  const lines = [];
  lines.push("// FuelCard — DBML schema (paste into https://dbdiagram.io or https://dbdocs.io)");
  lines.push("// GENERATED by `pnpm er:build` from drizzle/schema.ts — do not edit by hand.");
  lines.push("");

  for (const e of enums) {
    lines.push(`Enum ${e.name} {`);
    for (const value of e.values) lines.push(`  ${value}`);
    lines.push("}");
    lines.push("");
  }

  for (const table of tables) {
    lines.push(`Table ${table.name} {`);
    for (const column of table.columns) {
      const flags = [];
      if (column.primary) flags.push("pk");
      if (column.notNull) flags.push("not null");
      if (column.unique && !column.primary) flags.push("unique");
      const def = dbmlDefault(column);
      if (def) flags.push(def);
      if (column.note) flags.push(`note: '${dbmlQuote(column.note)}'`);
      lines.push(`  ${column.name} ${column.sqlType}${flags.length ? ` [${flags.join(", ")}]` : ""}`);
    }
    if (table.indexes.length) {
      lines.push("");
      lines.push("  indexes {");
      for (const index of table.indexes) {
        lines.push(`    ${index.columns.join(", ")} [name: '${index.name}']`);
      }
      lines.push("  }");
    }
    lines.push("}");
    if (TABLE_NOTES[table.name]) {
      lines.push("");
      lines.push(`Note: '${dbmlQuote(TABLE_NOTES[table.name])}'`);
    }
    lines.push("");
  }

  for (const rel of relationships) {
    lines.push(
      `Ref: ${rel.child}.${rel.childColumn} > ${rel.parent}.${rel.parentColumn} [delete: ${rel.onDelete}]`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

function renderPlantUml() {
  const lines = [];
  lines.push("@startuml fuel-card-er");
  lines.push("' FuelCard — ER diagram (PlantUML)");
  lines.push("' GENERATED by `pnpm er:build` from drizzle/schema.ts — do not edit by hand.");
  lines.push("' Render: plantuml.com/plantuml | VS Code PlantUML extension");
  lines.push("hide circle");
  lines.push("skinparam linetype ortho");
  lines.push("skinparam classAttributeIconSize 0");
  lines.push("skinparam shadowing false");
  lines.push("skinparam defaultFontName \"Segoe UI\"");
  lines.push("");
  lines.push("title FuelCard — Entity Relationship Diagram");
  lines.push("");

  const enumLines = [];
  for (const e of enums) {
    enumLines.push(`  enum ${e.name} {`);
    for (const value of e.values) enumLines.push(`    ${value}`);
    enumLines.push("  }");
    enumLines.push("");
  }
  enumLines.push(...[]);
  if (enumLines.length) {
    lines.push('package "Enums" {');
    lines.push(...enumLines);
    lines.push("}");
    lines.push("");
  }

  const grouped = new Set();
  for (const group of TABLE_GROUPS) {
    const members = tables.filter((t) => group.tables.includes(t.name));
    if (!members.length) continue;
    lines.push(`package "${group.name}" {`);
    for (const table of members) {
      grouped.add(table.name);
      lines.push("");
      lines.push(`  class ${table.name} <<table>> {`);
      for (const column of table.columns) {
        const marks = [];
        if (column.primary) marks.push("PK");
        if (column.foreignKeys.length) marks.push("FK");
        if (column.unique && !column.primary) marks.push("UK");
        if (!column.notNull && !column.primary) marks.push("nullable");
        const label = marks.length ? ` <<${marks.join(", ")}>>` : "";
        lines.push(`    + ${column.name} : ${column.sqlType}${label}`);
      }
      lines.push("  }");
    }
    lines.push("}");
    lines.push("");
  }

  const rest = tables.filter((t) => !grouped.has(t.name));
  if (rest.length) {
    lines.push('package "Other" {');
    for (const table of rest) {
      lines.push(`  class ${table.name} <<table>> {`);
      for (const column of table.columns) {
        lines.push(`    + ${column.name} : ${column.sqlType}`);
      }
      lines.push("  }");
    }
    lines.push("}");
    lines.push("");
  }

  for (const rel of relationships) {
    lines.push(`${rel.parent} "1" --> "0..*" ${rel.child} : ${rel.label}`);
  }
  lines.push("");
  lines.push("@enduml");
  lines.push("");
  return lines.join("\n");
}

function renderHtml(mermaidSource) {
  const templatePath = join(ER_DIR, "fuel-card-er.template.html");
  const template = readFileSync(templatePath, "utf8");
  const stats = `${tables.length} tables · ${enums.length} enums · ${relationships.length} relationships · PostgreSQL (Drizzle)`;
  return template
    .replaceAll("__STATS__", stats)
    .replaceAll("__MERMAID__", mermaidSource.trimEnd());
}

/* ------------------------------------------------------------------ *
 * Headless rendering (Chrome / Edge)
 * ------------------------------------------------------------------ */

function findBrowser() {
  const env = process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (env && existsSync(env)) return env;

  const programFiles = process.env["ProgramFiles"] || "C:\\Program Files";
  const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  const localAppData = process.env.LOCALAPPDATA || "";

  const candidates =
    process.platform === "win32"
      ? [
          join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
          join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
          join(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
          join(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
          join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
          ]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/usr/bin/microsoft-edge",
            "/usr/bin/microsoft-edge-stable",
          ];

  return candidates.find((candidate) => candidate && existsSync(candidate)) ?? null;
}

function runBrowser(browser, args) {
  const result = spawnSync(browser, args, {
    encoding: "utf8",
    timeout: 180_000,
    maxBuffer: 128 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return result.stdout ?? "";
}

function extractSvg(dom) {
  const match = dom.match(/<svg[^>]*class="[^"]*erDiagram[^"]*"[\s\S]*?<\/svg>/);
  if (!match) throw new Error("headless browser did not render the diagram (no <svg class=\"erDiagram\">)");
  let svg = match[0];

  // Mermaid marks the root as responsive; the artifact needs intrinsic dimensions.
  svg = svg.replace(/\s+style="[^"]*max-width[^"]*"/, "");
  svg = svg.replace(/&nbsp;/g, "&#160;");

  const width = Number(svg.match(/\swidth="([\d.]+)"/)?.[1] ?? 0);
  const height = Number(svg.match(/\sheight="([\d.]+)"/)?.[1] ?? 0);
  const viewBox = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);

  const w = width || Number(viewBox?.[1] ?? 0);
  const h = height || Number(viewBox?.[2] ?? 0);
  if (!w || !h) throw new Error("rendered SVG has no usable dimensions");

  // White backing so the vector is readable on dark pages/printers.
  const insertAt = svg.indexOf(">") + 1;
  svg =
    svg.slice(0, insertAt) +
    `<rect x="0" y="0" width="100%" height="100%" fill="#ffffff"/>` +
    svg.slice(insertAt);

  return { svg, width: Math.ceil(w), height: Math.ceil(h) };
}

function renderDiagram(browser, htmlPath) {
  const profile = join(tmpdir(), `er-build-${process.pid}-${Date.now()}`);
  const baseArgs = [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
    `--user-data-dir=${profile}`,
    "--virtual-time-budget=15000",
  ];
  const url = pathToFileURL(htmlPath).href;

  try {
    const dom = runBrowser(browser, [...baseArgs, "--dump-dom", url]);
    const { svg, width, height } = extractSvg(dom);
    const svgPath = join(ER_DIR, "fuel-card-er.svg");
    writeFileSync(svgPath, svg, "utf8");

    const pngPath = join(ER_DIR, "fuel-card-er.png");
    runBrowser(browser, [
      ...baseArgs,
      "--force-device-scale-factor=2",
      `--window-size=${width + 4},${height + 4}`,
      `--screenshot=${pngPath}`,
      `${url}?export=1`,
    ]);

    if (!existsSync(pngPath) || statSync(pngPath).size < 1000) {
      throw new Error("headless browser did not write the PNG (check --screenshot support)");
    }

    return {
      svg: { width, height, bytes: statSync(svgPath).size },
      png: { bytes: statSync(pngPath).size },
    };
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

const mermaid = renderMermaid();
const dbml = renderDbml();
const plantuml = renderPlantUml();
const html = renderHtml(mermaid);
const migration = readLatestMigrationSql();

const outputs = [
  { file: "fuel-card-er.mmd", content: mermaid },
  { file: "fuel-card-er.dbml", content: dbml },
  { file: "fuel-card-er.puml", content: plantuml },
  { file: "fuel-card-er.html", content: html },
];
if (migration) {
  outputs.push({ file: "schema.sql", content: migration.content });
} else {
  console.warn("schema.sql: skipped — no SQL migration found in drizzle/migrations");
}

mkdirSync(ER_DIR, { recursive: true });

if (CHECK) {
  const stale = outputs.filter(({ file, content }) => {
    const path = join(ER_DIR, file);
    return !existsSync(path) || readFileSync(path, "utf8") !== content;
  });
  if (stale.length) {
    console.error("ER artifacts are stale. Run `pnpm er:build` and commit the result:");
    for (const { file } of stale) console.error(`  - docs/er/${file}`);
    process.exit(1);
  }
  console.log(`ER artifacts up to date (${tables.length} tables, ${enums.length} enums, ${relationships.length} relationships).`);
  process.exit(0);
}

for (const { file, content } of outputs) {
  writeFileSync(join(ER_DIR, file), content, "utf8");
  console.log(`wrote docs/er/${file}`);
}

console.log(
  `schema: ${tables.length} tables, ${enums.length} enums, ${relationships.length} relationships`,
);

if (NO_RENDER) {
  console.log("graphics: skipped (--no-render)");
} else {
  const browser = findBrowser();
  if (!browser) {
    console.warn(
      "graphics: skipped — no Chrome/Edge found. Set CHROME_PATH to enable SVG/PNG rendering.",
    );
  } else {
    try {
      const result = renderDiagram(browser, join(ER_DIR, "fuel-card-er.html"));
      console.log(
        `wrote docs/er/fuel-card-er.svg (${result.svg.width}x${result.svg.height}, ${Math.round(result.svg.bytes / 1024)} KB)`,
      );
      console.log(`wrote docs/er/fuel-card-er.png (${Math.round(result.png.bytes / 1024)} KB)`);
    } catch (error) {
      console.warn(`graphics: rendering failed — ${error.message}`);
      console.warn("text artifacts were still updated.");
      process.exitCode = 1;
    }
  }
}
