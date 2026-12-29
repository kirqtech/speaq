import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  rowToScriptProgressRecord,
  scriptKeySchema,
  scriptTrainerPutBodySchema,
  type ScriptProgressRecord,
} from "@/lib/script-trainer";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`script-trainer:get:${user.id}`, { max: 120, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many progress requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(schema.userScriptTrainerProgress)
    .where(eq(schema.userScriptTrainerProgress.userId, user.id));

  const scripts: Record<string, ScriptProgressRecord> = {};
  for (const row of rows) {
    scripts[row.scriptKey] = rowToScriptProgressRecord(row);
  }

  return NextResponse.json({ version: 1 as const, scripts });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`script-trainer:put:${user.id}`, { max: 60, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many progress updates. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = scriptTrainerPutBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid script trainer progress payload." },
      { status: 400 }
    );
  }

  const incomingEntries: Array<[string, ScriptProgressRecord]> =
    "scriptKey" in parsed.data
      ? [[parsed.data.scriptKey, parsed.data.progress]]
      : Object.entries(parsed.data.scripts);

  if (incomingEntries.length === 0) {
    return NextResponse.json({ version: 1 as const, scripts: {} });
  }

  const db = getDb();
  const updatedScripts: Record<string, ScriptProgressRecord> = {};
  const now = new Date();

  for (const [scriptKey, incoming] of incomingEntries) {
    const incomingDate =
      Date.parse(incoming.updatedAt) > 0 ? new Date(incoming.updatedAt) : now;
    const incomingIso = incomingDate.toISOString();
    const lockKey = `script-trainer:${user.id}:${scriptKey}`;

    const seenJson = JSON.stringify(incoming.seenEntryIds);
    const masteredJson = JSON.stringify(incoming.masteredEntryIds);
    const missedJson = JSON.stringify(incoming.missedEntryIds);
    const decodedJson = JSON.stringify(incoming.decodedWordIds);

    // Atomic per-(user, scriptKey) JSONB upsert serialized with pg_advisory_xact_lock
    // so concurrent multi-tab PUTs on neon-http cannot clobber each other.
    // Mirrors `mergeScriptProgress()` semantics exactly inside PostgreSQL.
    const result = await db.execute<{
      seen_entry_ids: string[];
      mastered_entry_ids: string[];
      missed_entry_ids: string[];
      decoded_word_ids: string[];
      drill_attempts: number;
      drill_correct: number;
      last_stage: string;
      updated_at: string | Date;
    }>(sql`
      WITH lock AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(hashtext(${lockKey}::text)) AS locked
      )
      INSERT INTO user_script_trainer_progress (
        user_id,
        script_key,
        seen_entry_ids,
        mastered_entry_ids,
        missed_entry_ids,
        decoded_word_ids,
        drill_attempts,
        drill_correct,
        last_stage,
        updated_at
      )
      SELECT
        ${user.id}::uuid,
        ${scriptKey}::text,
        ${seenJson}::jsonb,
        ${masteredJson}::jsonb,
        ${missedJson}::jsonb,
        ${decodedJson}::jsonb,
        ${incoming.drillAttempts}::int,
        ${incoming.drillCorrect}::int,
        ${incoming.lastStage}::text,
        ${incomingIso}::timestamptz
      FROM lock
      ON CONFLICT (user_id, script_key) DO UPDATE SET
        seen_entry_ids = COALESCE(
          (
            SELECT jsonb_agg(DISTINCT elem)
            FROM jsonb_array_elements_text(
              user_script_trainer_progress.seen_entry_ids || EXCLUDED.seen_entry_ids
            ) AS elem
            WHERE elem IS NOT NULL AND elem <> ''
          ),
          '[]'::jsonb
        ),
        mastered_entry_ids = COALESCE(
          (
            SELECT jsonb_agg(DISTINCT elem)
            FROM jsonb_array_elements_text(
              user_script_trainer_progress.mastered_entry_ids || EXCLUDED.mastered_entry_ids
            ) AS elem
            WHERE elem IS NOT NULL AND elem <> ''
          ),
          '[]'::jsonb
        ),
        decoded_word_ids = COALESCE(
          (
            SELECT jsonb_agg(DISTINCT elem)
            FROM jsonb_array_elements_text(
              user_script_trainer_progress.decoded_word_ids || EXCLUDED.decoded_word_ids
            ) AS elem
            WHERE elem IS NOT NULL AND elem <> ''
          ),
          '[]'::jsonb
        ),
        missed_entry_ids = CASE
          WHEN EXCLUDED.updated_at >= user_script_trainer_progress.updated_at THEN
            COALESCE(
              (
                SELECT jsonb_agg(DISTINCT elem)
                FROM jsonb_array_elements_text(
                  EXCLUDED.missed_entry_ids || user_script_trainer_progress.missed_entry_ids
                ) AS elem
                WHERE elem IS NOT NULL AND elem <> ''
                  AND (
                    EXCLUDED.missed_entry_ids ? elem
                    OR NOT (EXCLUDED.mastered_entry_ids ? elem)
                  )
              ),
              '[]'::jsonb
            )
          ELSE
            COALESCE(
              (
                SELECT jsonb_agg(DISTINCT elem)
                FROM jsonb_array_elements_text(
                  user_script_trainer_progress.missed_entry_ids || EXCLUDED.missed_entry_ids
                ) AS elem
                WHERE elem IS NOT NULL AND elem <> ''
                  AND (
                    user_script_trainer_progress.missed_entry_ids ? elem
                    OR NOT (user_script_trainer_progress.mastered_entry_ids ? elem)
                  )
              ),
              '[]'::jsonb
            )
        END,
        drill_attempts = GREATEST(user_script_trainer_progress.drill_attempts, EXCLUDED.drill_attempts),
        drill_correct = LEAST(
          GREATEST(user_script_trainer_progress.drill_attempts, EXCLUDED.drill_attempts),
          GREATEST(user_script_trainer_progress.drill_correct, EXCLUDED.drill_correct)
        ),
        last_stage = CASE
          WHEN EXCLUDED.updated_at >= user_script_trainer_progress.updated_at
            THEN EXCLUDED.last_stage
          ELSE user_script_trainer_progress.last_stage
        END,
        updated_at = GREATEST(user_script_trainer_progress.updated_at, EXCLUDED.updated_at)
      RETURNING
        seen_entry_ids,
        mastered_entry_ids,
        missed_entry_ids,
        decoded_word_ids,
        drill_attempts,
        drill_correct,
        last_stage,
        updated_at
    `);

    const row = result.rows?.[0];
    if (row) {
      const updatedDate =
        row.updated_at instanceof Date ? row.updated_at : new Date(row.updated_at);
      updatedScripts[scriptKey] = rowToScriptProgressRecord({
        seenEntryIds: row.seen_entry_ids ?? [],
        masteredEntryIds: row.mastered_entry_ids ?? [],
        missedEntryIds: row.missed_entry_ids ?? [],
        decodedWordIds: row.decoded_word_ids ?? [],
        drillAttempts: Number(row.drill_attempts ?? 0),
        drillCorrect: Number(row.drill_correct ?? 0),
        lastStage: row.last_stage ?? "learn",
        updatedAt: Number.isFinite(updatedDate.getTime()) ? updatedDate : now,
      });
    }
  }

  return NextResponse.json({ version: 1 as const, scripts: updatedScripts });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`script-trainer:delete:${user.id}`, { max: 30, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many reset requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const url = new URL(req.url);
  const scriptKeyParam = url.searchParams.get("scriptKey");
  const parsedKey = scriptKeySchema.safeParse(scriptKeyParam);
  if (!parsedKey.success) {
    return NextResponse.json({ error: "Invalid scriptKey query parameter." }, { status: 400 });
  }

  const db = getDb();
  await db
    .delete(schema.userScriptTrainerProgress)
    .where(
      and(
        eq(schema.userScriptTrainerProgress.userId, user.id),
        eq(schema.userScriptTrainerProgress.scriptKey, parsedKey.data)
      )
    );

  return NextResponse.json({ ok: true, scriptKey: parsedKey.data });
}
