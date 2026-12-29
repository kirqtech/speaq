import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createSession, ensureUserPreferences, normalizeUsername, verifyPassword } from "@/lib/auth";
import { checkRateLimit, extractClientIp } from "@/lib/rate-limit";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_IP_MAX = 20;
const LOGIN_USER_MAX = 10;
// Pre-shaped scrypt hash (16-byte hex salt + 64-byte hex derived key) used when
// the username does not exist so timing stays comparable to a real verification.
const DUMMY_PASSWORD_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

const loginSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
});

export async function POST(req: Request) {
  try {
    const ip = extractClientIp(req);
    const ipLimit = checkRateLimit(`auth:login:ip:${ip}`, {
      max: LOGIN_IP_MAX,
      windowMs: LOGIN_WINDOW_MS,
    });
    if (!ipLimit.ok) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter username and password." }, { status: 400 });
    }

    const db = getDb();
    const username = normalizeUsername(parsed.data.username);
    const userLimit = checkRateLimit(`auth:login:user:${username}`, {
      max: LOGIN_USER_MAX,
      windowMs: LOGIN_WINDOW_MS,
    });
    if (!userLimit.ok) {
      return NextResponse.json(
        { error: "Too many sign-in attempts for this account. Please wait and try again." },
        { status: 429, headers: { "Retry-After": String(userLimit.retryAfterSeconds) } }
      );
    }
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.username, username))
      .limit(1);

    if (!user) {
      await verifyPassword(parsed.data.password, DUMMY_PASSWORD_HASH);
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    if (!(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    await db
      .update(schema.users)
      .set({ lastLoginAt: new Date() })
      .where(eq(schema.users.id, user.id));

    await ensureUserPreferences(user.id);
    await createSession(user.id, req.headers.get("user-agent"));

    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
      },
    });
  } catch (err) {
    console.error("login error:", err);
    return NextResponse.json({ error: "Failed to sign in." }, { status: 500 });
  }
}
