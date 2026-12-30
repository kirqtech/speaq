const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_TZ_OFFSET_MINUTES = -12 * 60;
const MAX_TZ_OFFSET_MINUTES = 14 * 60;

export const TZ_HEADER_NAME = "x-speaq-tz";

/**
 * Returns the browser's IANA timezone identifier (e.g. "Europe/Berlin"),
 * or `null` during SSR / restricted environments.
 */
export function getClientTimeZone(): string | null {
  if (typeof Intl === "undefined" || typeof Intl.DateTimeFormat !== "function") {
    return null;
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof tz === "string" && tz.trim().length > 0 ? tz.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Returns a `Headers` instance with `x-speaq-tz` attached when a client
 * timezone is available, preserving any caller-supplied headers.
 */
export function withClientTzHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  if (!headers.has(TZ_HEADER_NAME)) {
    const tz = getClientTimeZone();
    if (tz) headers.set(TZ_HEADER_NAME, tz);
  }
  return headers;
}

/**
 * Reads timezone identifier/offset from `x-speaq-tz` header or `?tz=` / `?tzOffset=`
 * query params. Returns `null` when absent.
 */
export function extractRequestTimeZone(req: Request): string | null {
  const headerTz = req.headers.get(TZ_HEADER_NAME)?.trim();
  if (headerTz) return headerTz;
  try {
    const { searchParams } = new URL(req.url);
    const queryTz = (searchParams.get("tz") ?? searchParams.get("tzOffset"))?.trim();
    return queryTz || null;
  } catch {
    return null;
  }
}

/**
 * Resolves `YYYY-MM-DD` for an incoming Request using `x-speaq-tz` header or
 * `?tz=`/`?tzOffset=` query params, defaulting safely to UTC.
 */
export function resolveRequestIsoDate(req: Request, date: Date = new Date()): string {
  return resolveLocalIsoDate(date, extractRequestTimeZone(req));
}

/**
 * Formats `date` as `YYYY-MM-DD` in a caller-supplied timezone offset
 * (minutes east of UTC, matching ISO-8601 sign convention: e.g. `+120` for UTC+2,
 * `-300` for UTC-5). Defaults to UTC (`0`) when omitted or out of range.
 */
export function localIsoDate(date: Date = new Date(), tzOffsetMinutes = 0): string {
  const safeOffset =
    Number.isFinite(tzOffsetMinutes) &&
    tzOffsetMinutes >= MIN_TZ_OFFSET_MINUTES &&
    tzOffsetMinutes <= MAX_TZ_OFFSET_MINUTES
      ? Math.trunc(tzOffsetMinutes)
      : 0;
  return new Date(date.getTime() + safeOffset * 60_000).toISOString().slice(0, 10);
}

/**
 * Formats `date` as `YYYY-MM-DD` using either an IANA timezone name (e.g. "Europe/Berlin")
 * or a numeric offset in minutes east of UTC (e.g. "120" / "-300"). Falls back to UTC.
 */
export function resolveLocalIsoDate(
  date: Date = new Date(),
  tzParam?: string | null
): string {
  const raw = tzParam?.trim();
  if (!raw) return localIsoDate(date, 0);

  if (/^[+-]?\d+$/.test(raw)) {
    return localIsoDate(date, Number(raw));
  }

  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: raw,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    // Unknown timezone identifier — fall back to UTC.
  }

  return localIsoDate(date, 0);
}

/**
 * Adds `deltaDays` calendar days to a `YYYY-MM-DD` string using pure UTC date math
 * so arithmetic is immune to DST transitions.
 */
export function addIsoDays(isoDate: string, deltaDays: number): string {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day + Math.trunc(deltaDays)));
  return d.toISOString().slice(0, 10);
}

/**
 * Computes the current consecutive-day streak ending on `todayIso` (or on yesterday
 * if the learner has not yet completed activity today). No arbitrary day cap.
 */
export function computeCurrentStreak(
  activityDates: Iterable<string>,
  todayIso: string
): number {
  if (!ISO_DATE_RE.test(todayIso)) return 0;
  const active = activityDates instanceof Set ? activityDates : new Set(activityDates);
  if (active.size === 0) return 0;

  let cursor = todayIso;
  if (!active.has(cursor)) {
    cursor = addIsoDays(todayIso, -1);
    if (!active.has(cursor)) return 0;
  }

  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = addIsoDays(cursor, -1);
  }
  return streak;
}

export const GRACE_PASS_EARN_EVERY_DAYS = 5;
export const GRACE_PASS_MAX_BANKED = 2;

export interface ForgivingStreakResult {
  streak: number;
  /** Number of banked rest-day passes currently available (0..maxGracePasses). */
  gracePasses: number;
  maxGracePasses: number;
  /** True when a single missed day (yesterday, or the most recent gap of 1 day) was auto-bridged. */
  missedYesterdayRepaired: boolean;
  /** True when the learner missed 2+ consecutive days (calm fresh-start welcome, no guilt copy). */
  freshStart: boolean;
  /** Calendar days since the most recent active date (0 = today, 1 = yesterday, 2 = missed yesterday, etc.). */
  daysSinceLastActive: number | null;
  activeDaysTotal: number;
  /** Calm, non-guilt-inducing acknowledgment copy, or null for a normal active streak. */
  recoveryMessage: string | null;
}

function diffIsoDays(fromIso: string, toIso: string): number {
  const fromMatch = ISO_DATE_RE.exec(fromIso);
  const toMatch = ISO_DATE_RE.exec(toIso);
  if (!fromMatch || !toMatch) return 0;
  const fromMs = Date.UTC(Number(fromMatch[1]), Number(fromMatch[2]) - 1, Number(fromMatch[3]));
  const toMs = Date.UTC(Number(toMatch[1]), Number(toMatch[2]) - 1, Number(toMatch[3]));
  return Math.round((toMs - fromMs) / 86_400_000);
}

/**
 * Deterministically computes a forgiving "never miss twice" streak directly from
 * recorded `daily_activity` ISO dates (zero DB drift, zero monetized streak-freeze patterns):
 *  - Automatically banks 1 Grace Pass per 5 active days (capped at `maxBanked`, default 2).
 *  - Silently spends 1 banked pass to bridge a single missed day.
 *  - On a 2+ day gap, resets gently with `freshStart: true` instead of punitive copy.
 */
export function computeForgivingStreak(
  activityDates: Iterable<string>,
  todayIso: string,
  options?: { maxBanked?: number; earnEveryDays?: number }
): ForgivingStreakResult {
  const earnEveryDays = Math.max(1, Math.trunc(options?.earnEveryDays ?? GRACE_PASS_EARN_EVERY_DAYS));
  const maxGracePasses = Math.max(1, Math.min(3, Math.trunc(options?.maxBanked ?? GRACE_PASS_MAX_BANKED)));

  const empty: ForgivingStreakResult = {
    streak: 0,
    gracePasses: 0,
    maxGracePasses,
    missedYesterdayRepaired: false,
    freshStart: false,
    daysSinceLastActive: null,
    activeDaysTotal: 0,
    recoveryMessage: null,
  };

  if (!ISO_DATE_RE.test(todayIso)) return empty;

  const uniqueValid = new Set<string>();
  for (const d of activityDates) {
    if (ISO_DATE_RE.test(d) && d <= todayIso) {
      uniqueValid.add(d);
    }
  }
  if (uniqueValid.size === 0) return empty;

  const sorted = Array.from(uniqueValid).sort();
  let gracePasses = 0;
  let activeDaysSinceEarn = 0;
  let streak = 0;
  let lastDate: string | null = null;
  let lastGapBridgedDate: string | null = null;

  for (const date of sorted) {
    if (lastDate === null) {
      streak = 1;
      activeDaysSinceEarn = 1;
    } else {
      const gap = diffIsoDays(lastDate, date);
      if (gap === 1) {
        streak += 1;
        activeDaysSinceEarn += 1;
      } else if (gap === 2 && gracePasses > 0) {
        // Single missed day between lastDate and date -> silently auto-bridge.
        gracePasses -= 1;
        lastGapBridgedDate = addIsoDays(lastDate, 1);
        streak += 1;
        activeDaysSinceEarn += 1;
      } else {
        // 2+ missed days (or no pass available) -> fresh start.
        streak = 1;
        activeDaysSinceEarn = 1;
        lastGapBridgedDate = null;
      }
    }

    if (activeDaysSinceEarn >= earnEveryDays) {
      gracePasses = Math.min(maxGracePasses, gracePasses + 1);
      activeDaysSinceEarn = 0;
    }

    lastDate = date;
  }

  const daysSinceLastActive = lastDate ? diffIsoDays(lastDate, todayIso) : null;
  const yesterdayIso = addIsoDays(todayIso, -1);

  if (daysSinceLastActive === 0) {
    const missedYesterdayRepaired = lastGapBridgedDate === yesterdayIso;
    return {
      streak,
      gracePasses,
      maxGracePasses,
      missedYesterdayRepaired,
      freshStart: false,
      daysSinceLastActive,
      activeDaysTotal: sorted.length,
      recoveryMessage: missedYesterdayRepaired ? "Rest day covered — welcome back" : null,
    };
  }

  if (daysSinceLastActive === 1) {
    return {
      streak,
      gracePasses,
      maxGracePasses,
      missedYesterdayRepaired: false,
      freshStart: false,
      daysSinceLastActive,
      activeDaysTotal: sorted.length,
      recoveryMessage: null,
    };
  }

  if (daysSinceLastActive === 2 && gracePasses > 0) {
    // Yesterday alone was missed and we have a banked pass to bridge it silently.
    return {
      streak,
      gracePasses: gracePasses - 1,
      maxGracePasses,
      missedYesterdayRepaired: true,
      freshStart: false,
      daysSinceLastActive,
      activeDaysTotal: sorted.length,
      recoveryMessage: "Rest day covered — welcome back",
    };
  }

  // 2+ missed days (or no banked pass left) -> gentle fresh-start state.
  return {
    streak: 0,
    gracePasses,
    maxGracePasses,
    missedYesterdayRepaired: false,
    freshStart: true,
    daysSinceLastActive,
    activeDaysTotal: sorted.length,
    recoveryMessage: "Pick up where you left off",
  };
}
