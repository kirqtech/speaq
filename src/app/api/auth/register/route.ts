import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createSession, hashPassword, normalizeUsername } from "@/lib/auth";
import { getTrackMeta, resolveTrackId } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { checkRateLimit, extractClientIp } from "@/lib/rate-limit";

const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const REGISTER_IP_MAX = 10;

function readDialectCookie(req: Request): TrackId {
  const cookieHeader = req.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith("speaq_dialect=")) continue;
    const raw = trimmed.slice("speaq_dialect=".length).trim();
    return resolveTrackId(raw);
  }
  return resolveTrackId(null);
}

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters.")
    .max(32, "Username must be at most 32 characters.")
    .regex(/^[a-zA-Z0-9._-]+$/, "Letters, numbers, dots, underscores, or hyphens only."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  displayName: z.string().trim().min(1).max(40).optional(),
  inviteCode: z.string().trim().max(128).optional(),
});

export async function POST(req: Request) {
  try {
    // Optional self-host signup gates (open registration remains the default).
    const allowSignupRaw = process.env.SPEAQ_ALLOW_SIGNUP?.trim().toLowerCase();
    if (allowSignupRaw === "false" || allowSignupRaw === "0") {
      return NextResponse.json(
        { error: "New registrations are disabled on this instance." },
        { status: 403 }
      );
    }

    const ip = extractClientIp(req);
    const ipLimit = checkRateLimit(`auth:register:ip:${ip}`, {
      max: REGISTER_IP_MAX,
      windowMs: REGISTER_WINDOW_MS,
    });
    if (!ipLimit.ok) {
      return NextResponse.json(
        { error: "Too many account registrations from this address. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 }
      );
    }

    const requiredInvite = process.env.SPEAQ_INVITE_CODE?.trim();
    if (requiredInvite && parsed.data.inviteCode !== requiredInvite) {
      return NextResponse.json(
        { error: "A valid invite code is required to register on this instance." },
        { status: 403 }
      );
    }

    const db = getDb();
    const username = normalizeUsername(parsed.data.username);
    const existing = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.username, username))
      .limit(1);

    if (existing[0]) {
      return NextResponse.json(
        { error: "That username is already taken. Sign in instead." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const displayName = parsed.data.displayName || parsed.data.username.trim();
    const [user] = await db
      .insert(schema.users)
      .values({
        username,
        displayName,
        passwordHash,
        lastLoginAt: new Date(),
      })
      .returning({
        id: schema.users.id,
        username: schema.users.username,
        displayName: schema.users.displayName,
      });

    if (!user) {
      return NextResponse.json({ error: "Could not create account." }, { status: 500 });
    }

    const activeDialect = readDialectCookie(req);
    const activeLanguage = getTrackMeta(activeDialect).languageId;
    await db
      .insert(schema.userPreferences)
      .values({ userId: user.id, activeDialect, activeLanguage })
      .onConflictDoNothing();
    await createSession(user.id, req.headers.get("user-agent"));

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    const pgCode =
      (err as { code?: unknown; cause?: { code?: unknown } } | null)?.code ??
      (err as { cause?: { code?: unknown } } | null)?.cause?.code;
    if (pgCode === "23505") {
      return NextResponse.json(
        { error: "That username is already taken. Sign in instead." },
        { status: 409 }
      );
    }
    console.error("register error:", err);
    return NextResponse.json({ error: "Failed to register account." }, { status: 500 });
  }
}
