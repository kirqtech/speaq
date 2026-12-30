import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_MIGRATIONS_DIR,
  parseArgs,
  shouldSkipMigration,
  splitSqlStatements,
  validateMigrationFiles,
} from "../scripts/migrate.mjs";

const tempDirs: string[] = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "speaq-migrate-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("splitSqlStatements", () => {
  it("splits basic statements and ignores trailing empty statements", () => {
    const sql = `
      CREATE TABLE a (id int);
      ALTER TABLE a ADD COLUMN name text;
      ;
    `;
    expect(splitSqlStatements(sql)).toEqual([
      "CREATE TABLE a (id int)",
      "ALTER TABLE a ADD COLUMN name text",
    ]);
  });

  it("ignores semicolons inside line and nested block comments", () => {
    const sql = `
      -- comment; with; semicolons
      SELECT 1;
      /* outer; /* nested; */ still comment; */
      SELECT 2;
      -- trailing comment only
    `;
    const stmts = splitSqlStatements(sql);
    expect(stmts).toHaveLength(2);
    expect(stmts[0]).toContain("SELECT 1");
    expect(stmts[1]).toContain("SELECT 2");
  });

  it("handles single-quoted strings with escaped quotes and double-quoted identifiers", () => {
    const sql = `
      INSERT INTO notes (body) VALUES ('it''s a; test');
      CREATE TABLE "weird;name" (id int);
    `;
    expect(splitSqlStatements(sql)).toEqual([
      "INSERT INTO notes (body) VALUES ('it''s a; test')",
      'CREATE TABLE "weird;name" (id int)',
    ]);
  });

  it("handles E'...' / e'...' backslash escapes without splitting prematurely", () => {
    const sql = String.raw`
      INSERT INTO notes (body) VALUES (E'it\'s; ok\\');
      INSERT INTO notes (body) VALUES (e'semi\;colon');
      SELECT 'not_e' FROM foo;
    `;
    expect(splitSqlStatements(sql)).toEqual([
      String.raw`INSERT INTO notes (body) VALUES (E'it\'s; ok\\')`,
      String.raw`INSERT INTO notes (body) VALUES (e'semi\;colon')`,
      "SELECT 'not_e' FROM foo",
    ]);
  });

  it("handles anonymous and tagged dollar-quoted blocks", () => {
    const sql = `
      DO $$
      BEGIN
        PERFORM 1;
        PERFORM 2;
      END $$;
      CREATE FUNCTION f() RETURNS text AS $body$
        SELECT 'hello; world';
      $body$ LANGUAGE sql;
    `;
    expect(splitSqlStatements(sql)).toHaveLength(2);
    expect(splitSqlStatements(sql)[0]).toContain("PERFORM 1;");
    expect(splitSqlStatements(sql)[1]).toContain("$body$");
  });

  it("returns empty array for comment-only or whitespace-only input", () => {
    expect(splitSqlStatements("   -- just a comment\n/* block */\n")).toEqual([]);
  });

  it("throws on unclosed quotes or comments", () => {
    expect(() => splitSqlStatements("SELECT 'unclosed")).toThrow(/single-quoted/i);
    expect(() => splitSqlStatements('SELECT "unclosed')).toThrow(/double-quoted/i);
    expect(() => splitSqlStatements("SELECT /* unclosed")).toThrow(/block comment/i);
    expect(() => splitSqlStatements("DO $$ BEGIN PERFORM 1;")).toThrow(/dollar-quoted/i);
  });
});

describe("validateMigrationFiles", () => {
  it("accepts valid sequential migration files in sorted order", () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, "0002_second.sql"), "SELECT 2;");
    fs.writeFileSync(path.join(dir, "0001_first.sql"), "SELECT 1;");

    const result = validateMigrationFiles(dir);
    expect(result.map((m) => m.filename)).toEqual([
      "0001_first.sql",
      "0002_second.sql",
    ]);
  });

  it("rejects malformed filenames", () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, "bad_name.sql"), "SELECT 1;");
    expect(() => validateMigrationFiles(dir)).toThrow(/Invalid migration filename/i);
  });

  it("rejects duplicate 4-digit numeric prefixes", () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, "0001_alpha.sql"), "SELECT 1;");
    fs.writeFileSync(path.join(dir, "0001_beta.sql"), "SELECT 2;");
    expect(() => validateMigrationFiles(dir)).toThrow(/Duplicate migration prefix/i);
  });

  it("rejects empty or comment-only migration files", () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, "0001_empty.sql"), "-- nothing here\n");
    expect(() => validateMigrationFiles(dir)).toThrow(/no SQL statements/i);
  });

  it("validates the repository src/db/migrations directory", () => {
    const migrations = validateMigrationFiles(DEFAULT_MIGRATIONS_DIR);
    expect(migrations.length).toBeGreaterThanOrEqual(6);
    expect(migrations[0]?.filename).toBe("0001_polymorphic_fsrs_cards.sql");
    expect(migrations.some((m) => m.filename === "0005_error_mastery_spacing.sql")).toBe(true);
    expect(migrations.some((m) => m.filename === "0006_daily_goal_default_20.sql")).toBe(true);
  });
});

describe("shouldSkipMigration", () => {
  it("runs on Vercel production with --vercel-prod-only", () => {
    expect(
      shouldSkipMigration({
        flags: { vercelProdOnly: true, ifConfigured: false },
        env: { VERCEL_ENV: "production", DATABASE_URL: "postgresql://example" },
      })
    ).toEqual({ skip: false });
  });

  it("skips on Vercel preview and unset VERCEL_ENV with --vercel-prod-only", () => {
    expect(
      shouldSkipMigration({
        flags: { vercelProdOnly: true, ifConfigured: false },
        env: { VERCEL_ENV: "preview", DATABASE_URL: "postgresql://example" },
      }).skip
    ).toBe(true);

    expect(
      shouldSkipMigration({
        flags: { vercelProdOnly: true, ifConfigured: false },
        env: { DATABASE_URL: "postgresql://example" },
      }).skip
    ).toBe(true);
  });

  it("does not skip on Vercel production even when DATABASE_URL is missing (fail loud)", () => {
    expect(
      shouldSkipMigration({
        flags: { vercelProdOnly: true },
        env: { VERCEL_ENV: "production" },
      })
    ).toEqual({ skip: false });
  });

  it("handles --if-configured with and without DATABASE_URL", () => {
    expect(
      shouldSkipMigration({
        flags: { vercelProdOnly: false, ifConfigured: true },
        env: {},
      }).skip
    ).toBe(true);

    expect(
      shouldSkipMigration({
        flags: { vercelProdOnly: false, ifConfigured: true },
        env: { DATABASE_URL: "postgresql://example" },
      })
    ).toEqual({ skip: false });
  });
});

describe("parseArgs", () => {
  it("parses valid flags", () => {
    expect(parseArgs(["--dry-run", "--if-configured"])).toEqual({
      status: false,
      dryRun: true,
      baseline: false,
      ifConfigured: true,
      vercelProdOnly: false,
      validateOnly: false,
    });
  });

  it("rejects unknown flags", () => {
    expect(() => parseArgs(["--bogus"])).toThrow(/Unknown flag/i);
  });

  it("rejects mutually exclusive mode flags", () => {
    expect(() => parseArgs(["--status", "--baseline"])).toThrow(/Conflicting mode flags/i);
    expect(() => parseArgs(["--dry-run", "--validate-only"])).toThrow(/Conflicting mode flags/i);
  });
});
