export const MIGRATION_FILENAME_RE: RegExp;
export const DEFAULT_MIGRATIONS_DIR: string;

export interface MigrationFile {
  filename: string;
  prefix: string;
  fullPath: string;
  statements: string[];
}

export interface MigrationFlags {
  status?: boolean;
  dryRun?: boolean;
  baseline?: boolean;
  ifConfigured?: boolean;
  vercelProdOnly?: boolean;
  validateOnly?: boolean;
}

export type SkipDecision =
  | { skip: true; reason: string }
  | { skip: false };

export function splitSqlStatements(sqlText: string): string[];
export function validateMigrationFiles(dirPath?: string): MigrationFile[];
export function shouldSkipMigration(input: {
  flags: MigrationFlags;
  env: Record<string, string | undefined>;
}): SkipDecision;
export function parseArgs(argv: string[]): Required<MigrationFlags>;
