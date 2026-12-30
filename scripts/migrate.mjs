#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

export const MIGRATION_FILENAME_RE = /^(\d{4})_[a-z0-9][a-z0-9_-]*\.sql$/;
export const DEFAULT_MIGRATIONS_DIR = path.resolve(process.cwd(), "src/db/migrations");

/**
 * Split a SQL file into executable statements.
 * Respects -- line comments, nested /* *\/ block comments, '...' strings ('' escape),
 * "..." identifiers ("" escape), and $$...$$ / $tag$...$tag$ dollar-quoted blocks.
 * Throws on unclosed strings, identifiers, comments, or dollar quotes.
 */
export function splitSqlStatements(sqlText) {
  const statements = [];
  let start = 0;
  let hasCode = false;
  let i = 0;
  const len = sqlText.length;

  const pushStatement = (endIdx) => {
    if (!hasCode) {
      start = endIdx + 1;
      return;
    }
    const stmt = sqlText.slice(start, endIdx).trim();
    if (stmt.length > 0) {
      statements.push(stmt);
    }
    start = endIdx + 1;
    hasCode = false;
  };

  while (i < len) {
    const ch = sqlText[i];
    const next = i + 1 < len ? sqlText[i + 1] : "";

    // Line comment: -- ... \n
    if (ch === "-" && next === "-") {
      i += 2;
      while (i < len && sqlText[i] !== "\n") {
        i += 1;
      }
      continue;
    }

    // Block comment: /* ... */ (Postgres supports nesting)
    if (ch === "/" && next === "*") {
      let depth = 1;
      i += 2;
      while (i < len && depth > 0) {
        if (sqlText[i] === "/" && sqlText[i + 1] === "*") {
          depth += 1;
          i += 2;
        } else if (sqlText[i] === "*" && sqlText[i + 1] === "/") {
          depth -= 1;
          i += 2;
        } else {
          i += 1;
        }
      }
      if (depth > 0) {
        throw new Error("Unclosed block comment (/* ... */) in SQL.");
      }
      continue;
    }

    // Single-quoted string literal: '...' with '' escape (plus backslash escapes for E'...' / e'...')
    if (ch === "'") {
      const prev = i > 0 ? sqlText[i - 1] : "";
      const prevPrev = i > 1 ? sqlText[i - 2] : "";
      const isEscapeString =
        (prev === "E" || prev === "e") && !/[A-Za-z0-9_$]/.test(prevPrev);
      hasCode = true;
      i += 1;
      let closed = false;
      while (i < len) {
        if (isEscapeString && sqlText[i] === "\\") {
          i += 2;
          continue;
        }
        if (sqlText[i] === "'") {
          if (sqlText[i + 1] === "'") {
            i += 2;
            continue;
          }
          i += 1;
          closed = true;
          break;
        }
        i += 1;
      }
      if (!closed) {
        throw new Error("Unclosed single-quoted string literal in SQL.");
      }
      continue;
    }

    // Double-quoted identifier: "..." with "" escape
    if (ch === '"') {
      hasCode = true;
      i += 1;
      let closed = false;
      while (i < len) {
        if (sqlText[i] === '"') {
          if (sqlText[i + 1] === '"') {
            i += 2;
            continue;
          }
          i += 1;
          closed = true;
          break;
        }
        i += 1;
      }
      if (!closed) {
        throw new Error("Unclosed double-quoted identifier in SQL.");
      }
      continue;
    }

    // Dollar-quoted block: $$...$$ or $tag$...$tag$
    if (ch === "$") {
      const rest = sqlText.slice(i);
      const tagMatch = rest.match(/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/);
      if (tagMatch) {
        const tag = tagMatch[0];
        hasCode = true;
        i += tag.length;
        const closeIdx = sqlText.indexOf(tag, i);
        if (closeIdx === -1) {
          throw new Error(`Unclosed dollar-quoted block (${tag}) in SQL.`);
        }
        i = closeIdx + tag.length;
        continue;
      }
    }

    if (ch === ";") {
      pushStatement(i);
      i += 1;
      continue;
    }

    if (!/\s/.test(ch)) {
      hasCode = true;
    }
    i += 1;
  }

  pushStatement(len);
  return statements;
}

/**
 * Validate and load all SQL migration files from `dirPath`.
 * Enforces NNNN_slug.sql naming, unique 4-digit prefixes, and non-empty parseable SQL.
 */
export function validateMigrationFiles(dirPath = DEFAULT_MIGRATIONS_DIR) {
  if (!fs.existsSync(dirPath)) {
    throw new Error(`Migrations directory not found: ${dirPath}`);
  }

  const entries = fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const seenPrefixes = new Map();
  const migrations = [];

  for (const filename of entries) {
    const match = filename.match(MIGRATION_FILENAME_RE);
    if (!match) {
      throw new Error(
        `Invalid migration filename "${filename}". Expected NNNN_slug.sql (4 digits, underscore, lowercase slug).`
      );
    }

    const prefix = match[1];
    if (seenPrefixes.has(prefix)) {
      throw new Error(
        `Duplicate migration prefix "${prefix}": "${seenPrefixes.get(prefix)}" and "${filename}".`
      );
    }
    seenPrefixes.set(prefix, filename);

    const fullPath = path.join(dirPath, filename);
    const content = fs.readFileSync(fullPath, "utf8");
    let statements;
    try {
      statements = splitSqlStatements(content);
    } catch (err) {
      throw new Error(
        `Failed to parse migration "${filename}": ${err instanceof Error ? err.message : String(err)}`
      );
    }

    if (statements.length === 0) {
      throw new Error(`Migration file "${filename}" contains no SQL statements.`);
    }

    migrations.push({ filename, prefix, fullPath, statements });
  }

  return migrations;
}

/**
 * Determine whether migration execution should be skipped based on CLI flags and env.
 */
export function shouldSkipMigration({ flags, env }) {
  if (flags.vercelProdOnly && env.VERCEL_ENV !== "production") {
    const current = env.VERCEL_ENV || "unset";
    return {
      skip: true,
      reason: `Skipping DB migrations (--vercel-prod-only): VERCEL_ENV is "${current}" (not "production").`,
    };
  }
  if (flags.ifConfigured && !env.DATABASE_URL) {
    return {
      skip: true,
      reason: "Skipping DB migrations (--if-configured): DATABASE_URL is not set.",
    };
  }
  return { skip: false };
}

export function parseArgs(argv) {
  const flags = {
    status: false,
    dryRun: false,
    baseline: false,
    ifConfigured: false,
    vercelProdOnly: false,
    validateOnly: false,
  };

  for (const arg of argv) {
    switch (arg) {
      case "--status":
        flags.status = true;
        break;
      case "--dry-run":
        flags.dryRun = true;
        break;
      case "--baseline":
        flags.baseline = true;
        break;
      case "--if-configured":
        flags.ifConfigured = true;
        break;
      case "--vercel-prod-only":
        flags.vercelProdOnly = true;
        break;
      case "--validate-only":
        flags.validateOnly = true;
        break;
      default:
        throw new Error(`Unknown flag: ${arg}`);
    }
  }

  const modes = [
    flags.status && "--status",
    flags.dryRun && "--dry-run",
    flags.baseline && "--baseline",
    flags.validateOnly && "--validate-only",
  ].filter(Boolean);
  if (modes.length > 1) {
    throw new Error(
      `Conflicting mode flags: ${modes.join(", ")}. Pass at most one mode flag.`
    );
  }

  return flags;
}

async function hasSchemaMigrationsTable(sql) {
  const rows = await sql.query(
    "SELECT to_regclass('schema_migrations') IS NOT NULL AS exists"
  );
  return Boolean(rows[0]?.exists);
}

async function getAppliedMigrations(sql) {
  const exists = await hasSchemaMigrationsTable(sql);
  if (!exists) {
    return { tableExists: false, applied: new Set() };
  }
  const rows = await sql.query(
    "SELECT filename FROM schema_migrations ORDER BY filename ASC"
  );
  return {
    tableExists: true,
    applied: new Set(rows.map((r) => r.filename)),
  };
}

async function ensureSchemaMigrationsTable(sql) {
  await sql.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

async function main() {
  dotenv.config({ path: ".env.local", quiet: true });

  const flags = parseArgs(process.argv.slice(2));

  if (flags.validateOnly) {
    const migrations = validateMigrationFiles(DEFAULT_MIGRATIONS_DIR);
    console.log(
      `Validated ${migrations.length} migration file(s) in src/db/migrations.`
    );
    return;
  }

  const skipCheck = shouldSkipMigration({ flags, env: process.env });
  if (skipCheck.skip) {
    console.log(skipCheck.reason);
    return;
  }

  const migrations = validateMigrationFiles(DEFAULT_MIGRATIONS_DIR);

  if (!process.env.DATABASE_URL) {
    console.error("ERROR: DATABASE_URL is not set.");
    process.exitCode = 1;
    return;
  }

  const sql = neon(process.env.DATABASE_URL);

  if (flags.status) {
    const { tableExists, applied } = await getAppliedMigrations(sql);
    if (!tableExists) {
      console.log(
        "schema_migrations table does not exist yet (read-only status check)."
      );
    }
    let appliedCount = 0;
    let pendingCount = 0;
    for (const m of migrations) {
      if (applied.has(m.filename)) {
        console.log(`  [applied] ${m.filename}`);
        appliedCount += 1;
      } else {
        console.log(`  [pending] ${m.filename}`);
        pendingCount += 1;
      }
    }
    console.log(`Status: ${appliedCount} applied, ${pendingCount} pending.`);
    return;
  }

  if (flags.dryRun) {
    const { tableExists, applied } = await getAppliedMigrations(sql);
    const pending = migrations.filter((m) => !applied.has(m.filename));
    if (!tableExists) {
      console.log("Note: schema_migrations table does not exist yet (dry run).");
    }
    if (pending.length === 0) {
      console.log(
        `Database is up to date (${applied.size} applied, 0 pending).`
      );
      return;
    }
    console.log(`Would apply ${pending.length} migration(s):`);
    for (const m of pending) {
      console.log(`  - ${m.filename} (${m.statements.length} statement(s))`);
    }
    return;
  }

  if (flags.baseline) {
    await ensureSchemaMigrationsTable(sql);
    const { applied } = await getAppliedMigrations(sql);
    let recorded = 0;
    for (const m of migrations) {
      if (!applied.has(m.filename)) {
        await sql.query(
          "INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING",
          [m.filename]
        );
        console.log(`  [baselined] ${m.filename}`);
        recorded += 1;
      }
    }
    console.log(
      `Baseline complete: ${recorded} newly recorded (${migrations.length} total tracked).`
    );
    return;
  }

  await ensureSchemaMigrationsTable(sql);
  const { applied } = await getAppliedMigrations(sql);
  const pending = migrations.filter((m) => !applied.has(m.filename));

  if (pending.length === 0) {
    console.log(`Database is up to date (${applied.size} applied, 0 pending).`);
    return;
  }

  console.log(`Applying ${pending.length} pending migration(s)...`);
  for (const m of pending) {
    console.log(`  -> ${m.filename} (${m.statements.length} statement(s))`);
    for (let idx = 0; idx < m.statements.length; idx += 1) {
      try {
        await sql.query(m.statements[idx]);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(
          `ERROR applying ${m.filename} (statement ${idx + 1}/${m.statements.length}): ${message}\n` +
            `Note: statements execute sequentially over Neon HTTP (non-transactional). ` +
            `Earlier statements in this file may already be applied; ensure migrations are idempotent (IF NOT EXISTS / IF EXISTS) before re-running.`
        );
        process.exit(1);
      }
    }
    await sql.query(
      "INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING",
      [m.filename]
    );
    console.log(`  [applied] ${m.filename}`);
  }
  console.log(`Successfully applied ${pending.length} migration(s).`);
}

let isDirectExecution = false;
if (process.argv[1]) {
  try {
    isDirectExecution =
      import.meta.url === pathToFileURL(fs.realpathSync(path.resolve(process.argv[1]))).href;
  } catch {
    isDirectExecution = false;
  }
}

if (isDirectExecution) {
  main().catch((err) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`ERROR: ${message}`);
    process.exit(1);
  });
}
