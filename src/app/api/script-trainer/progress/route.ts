import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createEmptyScriptProgress,
  mergeScriptProgress,
  rowToScriptProgressRecord,
  scriptKeySchema,
  scriptTrainerPutBodySchema,
  type ScriptProgressRecord,
} from "@/lib/script-trainer";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
  const keys = incomingEntries.map(([key]) => key);

  const existingRows = await db
    .select()
    .from(schema.userScriptTrainerProgress)
    .where(
      and(
        eq(schema.userScriptTrainerProgress.userId, user.id),
        inArray(schema.userScriptTrainerProgress.scriptKey, keys)
      )
    );

  const existingByKey = new Map(
    existingRows.map((row) => [row.scriptKey, rowToScriptProgressRecord(row)])
  );

  const updatedScripts: Record<string, ScriptProgressRecord> = {};
  const now = new Date();

  for (const [scriptKey, incoming] of incomingEntries) {
    const existing = existingByKey.get(scriptKey) ?? createEmptyScriptProgress();
    const merged = mergeScriptProgress(existing, incoming);
    const updatedAtDate =
      Date.parse(merged.updatedAt) > 0 ? new Date(merged.updatedAt) : now;

    await db
      .insert(schema.userScriptTrainerProgress)
      .values({
        userId: user.id,
        scriptKey,
        seenEntryIds: merged.seenEntryIds,
        masteredEntryIds: merged.masteredEntryIds,
        missedEntryIds: merged.missedEntryIds,
        decodedWordIds: merged.decodedWordIds,
        drillAttempts: merged.drillAttempts,
        drillCorrect: merged.drillCorrect,
        lastStage: merged.lastStage,
        updatedAt: updatedAtDate,
      })
      .onConflictDoUpdate({
        target: [
          schema.userScriptTrainerProgress.userId,
          schema.userScriptTrainerProgress.scriptKey,
        ],
        set: {
          seenEntryIds: merged.seenEntryIds,
          masteredEntryIds: merged.masteredEntryIds,
          missedEntryIds: merged.missedEntryIds,
          decodedWordIds: merged.decodedWordIds,
          drillAttempts: merged.drillAttempts,
          drillCorrect: merged.drillCorrect,
          lastStage: merged.lastStage,
          updatedAt: updatedAtDate,
        },
      });

    updatedScripts[scriptKey] = {
      ...merged,
      updatedAt: updatedAtDate.toISOString(),
    };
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
