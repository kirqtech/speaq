import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createSession, hashPassword, normalizeUsername } from "@/lib/auth";

function readDialectCookie(req: Request): "algerian" | "shami" {
  const cookieHeader = req.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith("speaq_dialect=")) continue;
    const raw = trimmed.slice("speaq_dialect=".length).trim();
    return raw === "shami" ? "shami" : "algerian";
  }
  return "algerian";
}

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters.")
    .max(32, "Username must be at most 32 characters.")
    .regex(/^[a-zA-Z0-9._-]+$/, "Letters, numbers, dots, underscores, or hyphens only."),
  password: z.string().min(4, "Password must be at least 4 characters.").max(128),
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

    const body = await req.json();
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
    await db
      .insert(schema.userPreferences)
      .values({ userId: user.id, activeDialect })
      .onConflictDoNothing();
    await createSession(user.id, req.headers.get("user-agent"));

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json({ error: "Failed to register account." }, { status: 500 });
  }
}
