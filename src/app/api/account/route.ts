import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { destroySession, getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});

export async function DELETE(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Type "DELETE" to confirm permanent account deletion.' },
        { status: 400 }
      );
    }

    const db = getDb();

    // ai_usage_log uses ON DELETE SET NULL; remove this user's rows explicitly
    // before deleting the user row (all other user-owned tables cascade).
    await db.delete(schema.aiUsageLog).where(eq(schema.aiUsageLog.userId, user.id));
    await db.delete(schema.users).where(eq(schema.users.id, user.id));

    await destroySession();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("account delete error:", err);
    return NextResponse.json({ error: "Failed to delete account." }, { status: 500 });
  }
}
