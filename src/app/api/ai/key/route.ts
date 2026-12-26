import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  canPersistEncryptedKeys,
  deleteUserGeminiKey,
  getUserSavedKeyMeta,
  saveUserGeminiKey,
  validateGeminiKeyFormat,
} from "@/lib/ai/byok";

const saveKeySchema = z.object({
  apiKey: z.string().trim().min(10).max(256),
});

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const saved = await getUserSavedKeyMeta(user.id);
    return NextResponse.json({
      serverConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      canPersistEncrypted: canPersistEncryptedKeys(),
      hasSavedKey: saved.hasSavedKey,
      keyLast4: saved.keyLast4,
      updatedAt: saved.updatedAt,
    });
  } catch (err) {
    console.error("ai/key GET error:", err);
    return NextResponse.json({ error: "Could not load API key status." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!canPersistEncryptedKeys()) {
      return NextResponse.json(
        {
          error:
            "Server-side encrypted storage is disabled (SPEAQ_KEY_ENCRYPTION_SECRET is not set). Keep your key in browser-only mode instead.",
          canPersistEncrypted: false,
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = saveKeySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid Gemini API key format." }, { status: 400 });
    }

    const cleaned = validateGeminiKeyFormat(parsed.data.apiKey);
    if (!cleaned) {
      return NextResponse.json({ error: "Invalid Gemini API key format." }, { status: 400 });
    }

    const saved = await saveUserGeminiKey(user.id, cleaned);
    return NextResponse.json({
      ok: true,
      hasSavedKey: saved.hasSavedKey,
      keyLast4: saved.keyLast4,
      updatedAt: saved.updatedAt,
      canPersistEncrypted: true,
    });
  } catch (err) {
    console.error("ai/key PUT error:", err);
    return NextResponse.json({ error: "Could not save encrypted API key." }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await deleteUserGeminiKey(user.id);
    return NextResponse.json({ ok: true, hasSavedKey: false, keyLast4: null });
  } catch (err) {
    console.error("ai/key DELETE error:", err);
    return NextResponse.json({ error: "Could not remove saved API key." }, { status: 500 });
  }
}
