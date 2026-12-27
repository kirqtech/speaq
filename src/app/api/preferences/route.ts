import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { getTrackMeta, trackIdSchema } from "@/lib/languages/registry";

const prefsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(40, "Display name must be at most 40 characters.")
    .nullable()
    .optional(),
  activeDialect: trackIdSchema.optional(),
  arabicFont: z.enum(["modern", "classical", "display"]).optional(),
  arabicSize: z.string().min(1).max(16).optional(),
  harakatMode: z.enum(["adaptive", "full", "plain"]).optional(),
  showGermanHints: z.boolean().optional(),
  showArabiziHint: z.boolean().optional(),
  soundEffects: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  targetCefr: z.enum(["A1", "A2"]).optional(),
  dailyGoalCards: z.number().int().min(5).max(300).optional(),
  invisibleInkDefault: z.boolean().optional(),
  scriptMode: z.enum(["latin", "arabic"]).optional(),
  arabiziSettings: z
    .object({
      gh: z.enum(["gh", "3'"]),
      kh: z.enum(["kh", "7'", "5"]),
      qaf: z.enum(["q", "9"]),
      haa: z.enum(["7", "H"]),
    })
    .optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const prefs = await ensureUserPreferences(user.id);
  return NextResponse.json({ prefs });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = prefsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid preferences payload." },
      { status: 400 }
    );
  }

  const { displayName: rawDisplayName, ...prefFields } = parsed.data;
  const db = getDb();

  let nextDisplayName = user.displayName;
  if (rawDisplayName !== undefined) {
    nextDisplayName = rawDisplayName && rawDisplayName.length > 0 ? rawDisplayName : user.username;
    await db
      .update(schema.users)
      .set({ displayName: nextDisplayName })
      .where(eq(schema.users.id, user.id));
  }

  const existingPrefs = await ensureUserPreferences(user.id);
  const hasPrefUpdates = Object.keys(prefFields).length > 0;
  let updatedPrefs = existingPrefs;

  if (hasPrefUpdates) {
    const updatePayload = prefFields.activeDialect
      ? {
          ...prefFields,
          activeLanguage: getTrackMeta(prefFields.activeDialect).languageId,
          updatedAt: new Date(),
        }
      : {
          ...prefFields,
          updatedAt: new Date(),
        };
    const [updated] = await db
      .update(schema.userPreferences)
      .set(updatePayload)
      .where(eq(schema.userPreferences.userId, user.id))
      .returning();
    if (updated) updatedPrefs = updated;
  }

  return NextResponse.json({
    prefs: updatedPrefs,
    ...(rawDisplayName !== undefined ? { displayName: nextDisplayName } : {}),
  });
}
