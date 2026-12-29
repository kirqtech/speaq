import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, extractClientIp, resetRateLimitsForTest } from "../src/lib/rate-limit";

describe("in-memory sliding-window rate limiter", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("allows requests up to max, blocks with Retry-After, and resets after window slides", () => {
    const start = 1_700_000_000_000;
    const opts = { max: 3, windowMs: 60_000 };

    expect(checkRateLimit("login:ip:1.2.3.4", { ...opts, now: start })).toEqual({
      ok: true,
      remaining: 2,
      retryAfterSeconds: 0,
    });
    expect(checkRateLimit("login:ip:1.2.3.4", { ...opts, now: start + 10_000 })).toEqual({
      ok: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(checkRateLimit("login:ip:1.2.3.4", { ...opts, now: start + 20_000 })).toEqual({
      ok: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });

    const blocked = checkRateLimit("login:ip:1.2.3.4", { ...opts, now: start + 25_000 });
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(35);

    // Different key stays independent.
    expect(checkRateLimit("login:ip:5.6.7.8", { ...opts, now: start + 25_000 }).ok).toBe(true);

    // Oldest slot falls out after 60s from `start`.
    const recovered = checkRateLimit("login:ip:1.2.3.4", { ...opts, now: start + 60_001 });
    expect(recovered).toEqual({
      ok: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });
  });

  it("extracts client IP safely from forwarding headers without trusting spoofed first hop", () => {
    // With default 1 trusted proxy hop, the rightmost hop is trusted over a spoofed leftmost value.
    const fwd = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.10" },
    });
    expect(extractClientIp(fwd)).toBe("203.0.113.10");

    // Multi-hop reverse proxy + CDN setup can pick the appropriate hop from the right.
    const multiHop = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "9.9.9.9, 198.51.100.42, 10.0.0.1" },
    });
    expect(extractClientIp(multiHop, { trustedProxyHops: 2 })).toBe("198.51.100.42");

    // Bracketed IPv6 literal is normalized cleanly.
    const ipv6 = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "[2001:db8::1]" },
    });
    expect(extractClientIp(ipv6)).toBe("2001:db8::1");

    // Falls back to x-real-ip when X-Forwarded-For is absent or contains invalid tokens.
    const real = new Request("http://localhost/api/auth/login", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(extractClientIp(real)).toBe("198.51.100.7");

    const garbage = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "not-an-ip, <script>", "x-real-ip": "198.51.100.9" },
    });
    expect(extractClientIp(garbage)).toBe("198.51.100.9");

    expect(extractClientIp(new Request("http://localhost/api/auth/login"))).toBe("unknown");
  });
});
