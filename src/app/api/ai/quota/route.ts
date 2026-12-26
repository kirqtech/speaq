import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  canPersistEncryptedKeys,
  getUserSavedKeyMeta,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { getQuotaStatus } from "@/lib/ai/models";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [resolved, saved] = await Promise.all([
    resolveGeminiKey({ userId: user.id, req }),
    getUserSavedKeyMeta(user.id),
  ]);

  const quota = await getQuotaStatus(undefined, {
    userId: user.id,
    keySource: resolved.source,
  });

  return NextResponse.json({
    ...quota,
    keyOrigin: resolved.origin,
    byokSaved: saved.hasSavedKey,
    byokLast4: resolved.source === "byok" ? resolved.keyLast4 : saved.keyLast4,
    canPersistEncrypted: canPersistEncryptedKeys(),
  });
}
