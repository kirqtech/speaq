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
