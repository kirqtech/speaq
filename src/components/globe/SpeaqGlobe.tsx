"use client";

import { useEffect, useRef } from "react";

interface RawGlobeData {
  q: number;
  c: Array<[string, number[][][]]>;
}

interface CountryStyle {
  id: string;
  name: string;
  nativeName: string;
  nativeLang: string;
  trackLabel: string;
  locale: string;
  hex: string;
  rgb: string;
  strongRgb: string;
  /** Center point for ambient regional light pool & bounding radius. */
  centerLat: number;
  centerLon: number;
  glowRadiusFactor: number;
  fillTop: number;
  fillBottom: number;
  edgeAlpha: number;
}

/**
 * Exact WCAG-verified speaq palette mapped to ISO 3166-1 numeric country IDs.
 * - Algerian Darja (#df7d54 / #f2a482 Casbah Terracotta): Algeria (012)
 * - Levantine Shami (#1ea67a / #68d4ae Damascus Emerald): Syria (760), Lebanon (422), Jordan (400), Palestine (275)
 * - German (#cfae62 / #e6cc8c Muted Slate-Brass): Germany (276), Austria (040), Switzerland (756)
 * - Bulgarian (#5ca37e / #8ec7a8 Dusty Sage / Pine): Bulgaria (100)
 * - Lithuanian (#d89c46 / #ecc07a Baltic Amber-Gold): Lithuania (440)
 */
const SUPPORTED_COUNTRY_STYLES: Readonly<Record<string, CountryStyle>> = {
  // Algerian Darja
  "012": {
    id: "012",
    name: "Algeria",
    nativeName: "الجزائر",
    nativeLang: "ar-DZ",
    trackLabel: "Arabic · Darja",
    locale: "ar-DZ",
    hex: "#df7d54",
    rgb: "223, 125, 84",
    strongRgb: "242, 164, 130",
    centerLat: 28.0,
    centerLon: 2.6,
    glowRadiusFactor: 0.42,
    fillTop: 0.34,
    fillBottom: 0.11,
    edgeAlpha: 0.56,
  },
  // Levantine Shami
  "760": {
    id: "760",
    name: "Syria",
    nativeName: "سوريا",
    nativeLang: "ar-SY",
    trackLabel: "Arabic · Shami",
    locale: "ar-LB",
    hex: "#1ea67a",
    rgb: "30, 166, 122",
    strongRgb: "104, 212, 174",
    centerLat: 34.8,
    centerLon: 38.6,
    glowRadiusFactor: 0.24,
    fillTop: 0.34,
    fillBottom: 0.12,
    edgeAlpha: 0.56,
  },
  "422": {
    id: "422",
    name: "Lebanon",
    nativeName: "لبنان",
    nativeLang: "ar-LB",
    trackLabel: "Arabic · Shami",
    locale: "ar-LB",
    hex: "#1ea67a",
    rgb: "30, 166, 122",
    strongRgb: "104, 212, 174",
    centerLat: 33.9,
    centerLon: 35.85,
    glowRadiusFactor: 0.16,
    fillTop: 0.4,
    fillBottom: 0.16,
    edgeAlpha: 0.62,
  },
  "400": {
    id: "400",
    name: "Jordan",
    nativeName: "الأردن",
    nativeLang: "ar-JO",
    trackLabel: "Arabic · Shami",
    locale: "ar-LB",
    hex: "#1ea67a",
    rgb: "30, 166, 122",
    strongRgb: "104, 212, 174",
    centerLat: 31.2,
    centerLon: 36.5,
    glowRadiusFactor: 0.2,
    fillTop: 0.33,
    fillBottom: 0.11,
    edgeAlpha: 0.55,
  },
  "275": {
    id: "275",
    name: "Palestine",
    nativeName: "فلسطين",
    nativeLang: "ar-PS",
    trackLabel: "Arabic · Shami",
    locale: "ar-LB",
    hex: "#1ea67a",
    rgb: "30, 166, 122",
    strongRgb: "104, 212, 174",
    centerLat: 31.95,
    centerLon: 35.25,
    glowRadiusFactor: 0.16,
    fillTop: 0.42,
    fillBottom: 0.18,
    edgeAlpha: 0.64,
  },
  // German (DACH)
  "276": {
    id: "276",
    name: "Germany",
    nativeName: "Deutschland",
    nativeLang: "de",
    trackLabel: "German",
    locale: "de-DE",
    hex: "#cfae62",
    rgb: "207, 174, 98",
    strongRgb: "230, 204, 140",
    centerLat: 51.1,
    centerLon: 10.4,
    glowRadiusFactor: 0.26,
    fillTop: 0.35,
    fillBottom: 0.12,
    edgeAlpha: 0.56,
  },
  "040": {
    id: "040",
    name: "Austria",
    nativeName: "Österreich",
    nativeLang: "de",
    trackLabel: "German",
    locale: "de-DE",
    hex: "#cfae62",
    rgb: "207, 174, 98",
    strongRgb: "230, 204, 140",
    centerLat: 47.6,
    centerLon: 14.1,
    glowRadiusFactor: 0.18,
    fillTop: 0.37,
    fillBottom: 0.13,
    edgeAlpha: 0.58,
  },
  "756": {
    id: "756",
    name: "Switzerland",
    nativeName: "Schweiz",
    nativeLang: "de",
    trackLabel: "German",
    locale: "de-DE",
    hex: "#cfae62",
    rgb: "207, 174, 98",
    strongRgb: "230, 204, 140",
    centerLat: 46.8,
    centerLon: 8.2,
    glowRadiusFactor: 0.16,
    fillTop: 0.38,
    fillBottom: 0.14,
    edgeAlpha: 0.6,
  },
  // Bulgarian
  "100": {
    id: "100",
    name: "Bulgaria",
    nativeName: "България",
    nativeLang: "bg",
    trackLabel: "Bulgarian",
    locale: "bg-BG",
    hex: "#5ca37e",
    rgb: "92, 163, 126",
    strongRgb: "142, 199, 168",
    centerLat: 42.73,
    centerLon: 25.49,
    glowRadiusFactor: 0.22,
    fillTop: 0.38,
    fillBottom: 0.13,
    edgeAlpha: 0.6,
  },
  // Lithuanian
  "440": {
    id: "440",
    name: "Lithuania",
    nativeName: "Lietuva",
    nativeLang: "lt",
    trackLabel: "Lithuanian",
    locale: "lt-LT",
    hex: "#d89c46",
    rgb: "216, 156, 70",
    strongRgb: "236, 192, 122",
    centerLat: 55.3,
    centerLon: 23.9,
    glowRadiusFactor: 0.2,
    fillTop: 0.4,
    fillBottom: 0.14,
    edgeAlpha: 0.62,
  },
};

interface TrackBeacon {
  key: string;
  countryIds: readonly string[];
  label: string;
  meta: string;
  metaLang?: string;
  isCyrillic?: boolean;
  hex: string;
  rgb: string;
  strongHex: string;
  lat: number;
  lon: number;
  align: "left" | "right";
  offsetX: number;
  offsetY: number;
}

/**
 * Editorial atlas beacons pinned to each flagship city/region.
 * Offsets keep labels floating quietly in open water / desert with zero overlap.
 */
const TRACK_BEACONS: readonly TrackBeacon[] = [
  {
    key: "algerian",
    countryIds: ["012"],
    label: "Darja",
    meta: "دارجة · ar-DZ",
    metaLang: "ar-DZ",
    hex: "#df7d54",
    rgb: "223, 125, 84",
    strongHex: "#f2a482",
    lat: 36.75,
    lon: 3.05,
    align: "left",
    offsetX: -26,
    offsetY: -10,
  },
  {
    key: "shami",
    countryIds: ["760", "422", "400", "275"],
    label: "Shami",
    meta: "شامي · ar-LB",
    metaLang: "ar-LB",
    hex: "#1ea67a",
    rgb: "30, 166, 122",
    strongHex: "#68d4ae",
    lat: 33.89,
    lon: 36.05,
    align: "right",
    offsetX: 30,
    offsetY: 10,
  },
  {
    key: "german",
    countryIds: ["276", "040", "756"],
    label: "Deutsch",
    meta: "DE · AT · CH",
    hex: "#cfae62",
    rgb: "207, 174, 98",
    strongHex: "#e6cc8c",
    lat: 51.3,
    lon: 10.4,
    align: "left",
    offsetX: -52,
    offsetY: -12,
  },
  {
    key: "bulgarian",
    countryIds: ["100"],
    label: "Български",
    meta: "bg-BG",
    isCyrillic: true,
    hex: "#5ca37e",
    rgb: "92, 163, 126",
    strongHex: "#8ec7a8",
    lat: 42.7,
    lon: 23.32,
    align: "right",
    offsetX: 56,
    offsetY: 0,
  },
  {
    key: "lithuanian",
    countryIds: ["440"],
    label: "Lietuvių",
    meta: "lt-LT",
    hex: "#d89c46",
    rgb: "216, 156, 70",
    strongHex: "#ecc07a",
    lat: 54.69,
    lon: 25.28,
    align: "right",
    offsetX: 18,
    offsetY: -8,
  },
];

interface DecodedRing {
  /** Packed unit-sphere Cartesian coords: [ux0, uy0, uz0, ux1, uy1, uz1, ...] */
  xyz: Float32Array;
  count: number;
}

interface DecodedCountry {
  id: string;
  style: CountryStyle | null;
  /** Unit-sphere centroid for soft ambient regional lighting */
  centerXyz: [number, number, number] | null;
  /** Array of polygons; each polygon is [outerRing, ...holeRings] */
  polygons: DecodedRing[][];
}

interface HorizonChain {
  pts: number[];
  enterAngle: number | null;
  exitAngle: number | null;
}

const DEG2RAD = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const INITIAL_LAT = 40.5;
const INITIAL_LON = 15.0;
const STATIC_LAT = 40.5;
const STATIC_LON = 18.5;
/** Degrees per second (~0.036°/frame at 60fps — calm, meditative ~164s full orbit). */
const ROTATION_DEG_PER_SEC = 2.2;
const ZOOM_IN_DURATION_MS = 1900;
const HOVER_EASE_SPEED = 7.5;
const DATA_URL = "/data/world-50m-globe.json";

/** Static ultra-fine warm obsidian grain data URI (prevents gradient banding). */
const GRAIN_BG_IMAGE =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

function latLonToXyz(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = latDeg * DEG2RAD;
  const lon = lonDeg * DEG2RAD;
  const cosLat = Math.cos(lat);
  return [cosLat * Math.cos(lon), cosLat * Math.sin(lon), Math.sin(lat)];
}

function projectPoint(
  ux: number,
  uy: number,
  uz: number,
  cx: number,
  cy: number,
  r: number,
  cosLon: number,
  sinLon: number,
  cosLat: number,
  sinLat: number
): { x: number; y: number; z: number } {
  const x1 = ux * cosLon + uy * sinLon;
  const y1 = -ux * sinLon + uy * cosLon;
  const zv = x1 * cosLat + uz * sinLat;
  const yv = -x1 * sinLat + uz * cosLat;
  return { x: cx + r * y1, y: cy - r * yv, z: zv };
}

/** Even-odd point-in-polygon hit test against a front-hemisphere projected ring. */
function pointInRing(
  px: number,
  py: number,
  ring: DecodedRing,
  cx: number,
  cy: number,
  r: number,
  cosLon: number,
  sinLon: number,
  cosLat: number,
  sinLat: number
): boolean {
  const { xyz, count } = ring;
  let inside = false;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let anyFront = false;

  const sx = new Float32Array(count);
  const sy = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const ux = xyz[o] ?? 0;
    const uy = xyz[o + 1] ?? 0;
    const uz = xyz[o + 2] ?? 0;
    const x1 = ux * cosLon + uy * sinLon;
    const y1 = -ux * sinLon + uy * cosLon;
    const zv = x1 * cosLat + uz * sinLat;
    if (zv >= 0) anyFront = true;
    const x = cx + r * y1;
    const y = cy - r * (-x1 * sinLat + uz * cosLat);
    sx[i] = x;
    sy[i] = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  if (!anyFront || px < minX || px > maxX || py < minY || py > maxY) return false;

  for (let i = 0, j = count - 1; i < count; j = i++) {
    const xi = sx[i] ?? 0;
    const yi = sy[i] ?? 0;
    const xj = sx[j] ?? 0;
    const yj = sy[j] ?? 0;
    const crosses = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function hitTestSupportedCountries(
  countries: DecodedCountry[],
  px: number,
  py: number,
  cx: number,
  cy: number,
  r: number,
  cosLon: number,
  sinLon: number,
  cosLat: number,
  sinLat: number
): string | null {
  const dx = px - cx;
  const dy = py - cy;
  if (dx * dx + dy * dy > r * r) return null;

  for (let c = countries.length - 1; c >= 0; c--) {
    const country = countries[c];
    if (!country) continue;
    for (const rings of country.polygons) {
      const outer = rings[0];
      if (!outer) continue;
      if (pointInRing(px, py, outer, cx, cy, r, cosLon, sinLon, cosLat, sinLat)) {
        return country.id;
      }
    }
  }
  return null;
}

function decodeGlobeData(raw: RawGlobeData): {
  baseCountries: DecodedCountry[];
  supportedCountries: DecodedCountry[];
} {
  const invQ = 1 / raw.q;
  const baseCountries: DecodedCountry[] = [];
  const supportedCountries: DecodedCountry[] = [];

  for (const [id, rawPolys] of raw.c) {
    const polygons: DecodedRing[][] = [];
    for (const rawRings of rawPolys) {
      const rings: DecodedRing[] = [];
      for (const enc of rawRings) {
        const count = enc.length >> 1;
        if (count < 3) continue;
        const xyz = new Float32Array(count * 3);
        let qLon = 0;
        let qLat = 0;
        for (let i = 0; i < count; i++) {
          const idx = i << 1;
          if (i === 0) {
            qLon = enc[0] ?? 0;
            qLat = enc[1] ?? 0;
          } else {
            qLon += enc[idx] ?? 0;
            qLat += enc[idx + 1] ?? 0;
          }
          const lon = qLon * invQ * DEG2RAD;
          const lat = qLat * invQ * DEG2RAD;
          const cosLat = Math.cos(lat);
          const o = i * 3;
          xyz[o] = cosLat * Math.cos(lon);
          xyz[o + 1] = cosLat * Math.sin(lon);
          xyz[o + 2] = Math.sin(lat);
        }
        rings.push({ xyz, count });
      }
      if (rings.length > 0) {
        polygons.push(rings);
      }
    }
    if (polygons.length === 0) continue;
    const style = SUPPORTED_COUNTRY_STYLES[id] ?? null;
    const centerXyz = style ? latLonToXyz(style.centerLat, style.centerLon) : null;
    const entry: DecodedCountry = { id, style, centerXyz, polygons };
    if (style) {
      supportedCountries.push(entry);
    } else {
      baseCountries.push(entry);
    }
  }

  return { baseCountries, supportedCountries };
}

function buildGraticule(stepDeg = 15, sampleDeg = 3): Float32Array[] {
  const lines: Float32Array[] = [];

  for (let latDeg = -75; latDeg <= 75; latDeg += stepDeg) {
    const lat = latDeg * DEG2RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const steps = Math.floor(360 / sampleDeg) + 1;
    const arr = new Float32Array(steps * 3);
    for (let i = 0; i < steps; i++) {
      const lon = (-180 + i * sampleDeg) * DEG2RAD;
      const o = i * 3;
      arr[o] = cosLat * Math.cos(lon);
      arr[o + 1] = cosLat * Math.sin(lon);
      arr[o + 2] = sinLat;
    }
    lines.push(arr);
  }

  for (let lonDeg = -180; lonDeg < 180; lonDeg += stepDeg) {
    const lon = lonDeg * DEG2RAD;
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);
    const steps = Math.floor(180 / sampleDeg) + 1;
    const arr = new Float32Array(steps * 3);
    for (let i = 0; i < steps; i++) {
      const lat = (-90 + i * sampleDeg) * DEG2RAD;
      const cosLat = Math.cos(lat);
      const o = i * 3;
      arr[o] = cosLat * cosLon;
      arr[o + 1] = cosLat * sinLon;
      arr[o + 2] = Math.sin(lat);
    }
    lines.push(arr);
  }

  return lines;
}

function horizonPoint(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number
): [number, number, number] {
  const denom = z1 - z2;
  const t = denom === 0 ? 0.5 : z1 / denom;
  let hx = x1 + t * (x2 - x1);
  let hy = y1 + t * (y2 - y1);
  const len = Math.hypot(hx, hy);
  if (len > 1e-6) {
    hx /= len;
    hy /= len;
  } else {
    hx = 1;
    hy = 0;
  }
  return [hx, hy, Math.atan2(-hy, hx)];
}

function ccwDelta(fromAngle: number, toAngle: number): number {
  let d = (fromAngle - toAngle) % TWO_PI;
  if (d < 0) d += TWO_PI;
  return d;
}

interface ProjScratch {
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
}

function ensureScratch(scratch: ProjScratch, count: number): void {
  if (scratch.vx.length < count) {
    const next = Math.max(count, scratch.vx.length * 2, 256);
    scratch.vx = new Float32Array(next);
    scratch.vy = new Float32Array(next);
    scratch.vz = new Float32Array(next);
  }
}

interface ScreenBounds {
  minY: number;
  maxY: number;
}

function traceRing(
  ctx: CanvasRenderingContext2D,
  ring: DecodedRing,
  cx: number,
  cy: number,
  r: number,
  cosLon: number,
  sinLon: number,
  cosLat: number,
  sinLat: number,
  scratch: ProjScratch,
  forFill: boolean,
  bounds?: ScreenBounds
): boolean {
  const { xyz, count } = ring;
  ensureScratch(scratch, count);
  const { vx, vy, vz } = scratch;

  let visCount = 0;
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const ux = xyz[o] ?? 0;
    const uy = xyz[o + 1] ?? 0;
    const uz = xyz[o + 2] ?? 0;

    const x1 = ux * cosLon + uy * sinLon;
    const y1 = -ux * sinLon + uy * cosLon;
    const zv = x1 * cosLat + uz * sinLat;

    vx[i] = y1;
    vy[i] = -x1 * sinLat + uz * cosLat;
    vz[i] = zv;
    if (zv >= 0) {
      visCount++;
      if (bounds) {
        const sy = cy - r * (vy[i] ?? 0);
        if (sy < bounds.minY) bounds.minY = sy;
        if (sy > bounds.maxY) bounds.maxY = sy;
      }
    }
  }

  if (visCount === 0) return false;

  if (visCount === count) {
    ctx.moveTo(cx + r * (vx[0] ?? 0), cy - r * (vy[0] ?? 0));
    for (let i = 1; i < count; i++) {
      ctx.lineTo(cx + r * (vx[i] ?? 0), cy - r * (vy[i] ?? 0));
    }
    ctx.closePath();
    return true;
  }

  const chains: HorizonChain[] = [];
  let current: HorizonChain | null = null;

  for (let i = 0; i < count; i++) {
    const j = i + 1 === count ? 0 : i + 1;
    const xi = vx[i] ?? 0;
    const yi = vy[i] ?? 0;
    const zi = vz[i] ?? 0;
    const xj = vx[j] ?? 0;
    const yj = vy[j] ?? 0;
    const zj = vz[j] ?? 0;
    const visI = zi >= 0;
    const visJ = zj >= 0;

    if (visI) {
      if (!current) {
        current = { pts: [], enterAngle: null, exitAngle: null };
      }
      current.pts.push(cx + r * xi, cy - r * yi);
    }

    if (visI && !visJ) {
      const [hx, hy, ang] = horizonPoint(xi, yi, zi, xj, yj, zj);
      if (current) {
        const sy = cy - r * hy;
        if (bounds) {
          if (sy < bounds.minY) bounds.minY = sy;
          if (sy > bounds.maxY) bounds.maxY = sy;
        }
        current.pts.push(cx + r * hx, sy);
        current.exitAngle = ang;
        chains.push(current);
        current = null;
      }
    } else if (!visI && visJ) {
      const [hx, hy, ang] = horizonPoint(xi, yi, zi, xj, yj, zj);
      const sy = cy - r * hy;
      if (bounds) {
        if (sy < bounds.minY) bounds.minY = sy;
        if (sy > bounds.maxY) bounds.maxY = sy;
      }
      current = {
        pts: [cx + r * hx, sy],
        enterAngle: ang,
        exitAngle: null,
      };
    }
  }

  if (current) {
    const first = chains[0];
    if (first && first.enterAngle === null) {
      first.pts = [...current.pts, ...first.pts];
      first.enterAngle = current.enterAngle;
    } else {
      chains.push(current);
    }
  }

  if (chains.length === 0) return false;

  if (!forFill) {
    for (const chain of chains) {
      const pts = chain.pts;
      if (pts.length < 4) continue;
      ctx.moveTo(pts[0] ?? 0, pts[1] ?? 0);
      for (let p = 2; p < pts.length; p += 2) {
        ctx.lineTo(pts[p] ?? 0, pts[p + 1] ?? 0);
      }
    }
    return true;
  }

  const visited = new Uint8Array(chains.length);
  for (let startIdx = 0; startIdx < chains.length; startIdx++) {
    if (visited[startIdx]) continue;
    let idx = startIdx;
    let started = false;
    let safety = 0;

    while (!visited[idx] && safety++ <= chains.length) {
      const chain = chains[idx];
      if (!chain) break;
      visited[idx] = 1;
      const pts = chain.pts;
      if (pts.length >= 2) {
        if (!started) {
          ctx.moveTo(pts[0] ?? 0, pts[1] ?? 0);
          started = true;
        } else {
          ctx.lineTo(pts[0] ?? 0, pts[1] ?? 0);
        }
        for (let p = 2; p < pts.length; p += 2) {
          ctx.lineTo(pts[p] ?? 0, pts[p + 1] ?? 0);
        }
      }

      if (chain.exitAngle === null) break;

      let bestIdx = -1;
      let bestDelta = Infinity;
      for (let k = 0; k < chains.length; k++) {
        const candidate = chains[k];
        if (!candidate || candidate.enterAngle === null) continue;
        if (k !== startIdx && visited[k]) continue;
        const d = ccwDelta(chain.exitAngle, candidate.enterAngle);
        if (d < bestDelta) {
          bestDelta = d;
          bestIdx = k;
        }
      }

      if (bestIdx === -1) break;
      const targetEnter = chains[bestIdx]?.enterAngle;
      if (targetEnter === null || targetEnter === undefined) break;
      ctx.arc(cx, cy, r, chain.exitAngle, targetEnter, true);

      if (bestIdx === startIdx) break;
      idx = bestIdx;
    }

    if (started) {
      ctx.closePath();
    }
  }

  return true;
}

function drawGraticule(
  ctx: CanvasRenderingContext2D,
  lines: Float32Array[],
  cx: number,
  cy: number,
  r: number,
  cosLon: number,
  sinLon: number,
  cosLat: number,
  sinLat: number
): void {
  ctx.beginPath();
  for (const line of lines) {
    const count = line.length / 3;
    let penDown = false;
    let prevX = 0;
    let prevY = 0;
    let prevZ = 0;
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      const ux = line[o] ?? 0;
      const uy = line[o + 1] ?? 0;
      const uz = line[o + 2] ?? 0;

      const x1 = ux * cosLon + uy * sinLon;
      const y1 = -ux * sinLon + uy * cosLon;
      const zv = x1 * cosLat + uz * sinLat;
      const yv = -x1 * sinLat + uz * cosLat;

      if (zv >= 0) {
        const px = cx + r * y1;
        const py = cy - r * yv;
        if (!penDown) {
          if (i > 0 && prevZ < 0) {
            const [hx, hy] = horizonPoint(prevX, prevY, prevZ, y1, yv, zv);
            ctx.moveTo(cx + r * hx, cy - r * hy);
            ctx.lineTo(px, py);
          } else {
            ctx.moveTo(px, py);
          }
          penDown = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else if (penDown) {
        const [hx, hy] = horizonPoint(prevX, prevY, prevZ, y1, yv, zv);
        ctx.lineTo(cx + r * hx, cy - r * hy);
        penDown = false;
      }

      prevX = y1;
      prevY = yv;
      prevZ = zv;
    }
  }
  ctx.strokeStyle = "rgba(245, 241, 234, 0.026)";
  ctx.lineWidth = 0.6;
  ctx.stroke();
}

function getGlobeLayout(width: number, height: number): {
  cx: number;
  cy: number;
  r: number;
} {
  if (width >= 1024) {
    const r = Math.min(Math.max(height * 0.84, 620), Math.max(width * 0.56, 620));
    return {
      cx: width * 0.68,
      cy: height * 0.6,
      r,
    };
  }
  if (width >= 640) {
    const r = Math.min(Math.max(width * 0.78, 460), height * 0.72);
    return {
      cx: width * 0.56,
      cy: height * 0.56,
      r,
    };
  }
  const r = Math.min(Math.max(width * 0.64, 248), 290);
  return {
    cx: width * 0.5,
    cy: Math.max(height * 0.165, 155),
    r,
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function SpeaqGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const beaconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const beaconLabelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const tooltipDotRef = useRef<HTMLSpanElement | null>(null);
  const tooltipEyebrowRef = useRef<HTMLSpanElement | null>(null);
  const tooltipTitleRef = useRef<HTMLSpanElement | null>(null);
  const tooltipNativeRef = useRef<HTMLSpanElement | null>(null);
  const tooltipLocaleRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;

    let baseCountries: DecodedCountry[] = [];
    let supportedCountries: DecodedCountry[] = [];
    const beaconXyz = TRACK_BEACONS.map((b) => latLonToXyz(b.lat, b.lon));
    const hoverAmount = new Map<string, number>();
    let pointerX: number | null = null;
    let pointerY: number | null = null;
    let hoveredId: string | null = null;
    let lastTooltipId: string | null = null;
    const graticule = buildGraticule(15, 3);
    const scratch: ProjScratch = {
      vx: new Float32Array(512),
      vy: new Float32Array(512),
      vz: new Float32Array(512),
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let layout = getGlobeLayout(1440, 900);
    let dataReady = false;
    let disposed = false;

    let lonDeg = reducedMotion ? STATIC_LON : INITIAL_LON;
    const latDeg = reducedMotion ? STATIC_LAT : INITIAL_LAT;
    let rafId: number | null = null;
    let lastTs = 0;
    let mountTs = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout = getGlobeLayout(width, height);
    };

    const updateOverlays = (
      cx: number,
      cy: number,
      r: number,
      cosLon: number,
      sinLon: number,
      cosLat: number,
      sinLat: number
    ) => {
      const isDesktop = width >= 1024;
      const isMobile = width < 640;

      // Update floating editorial atlas beacons directly in the DOM (zero React re-renders).
      for (let i = 0; i < TRACK_BEACONS.length; i++) {
        const el = beaconRefs.current[i];
        const beacon = TRACK_BEACONS[i];
        const xyz = beaconXyz[i];
        if (!el || !beacon || !xyz) continue;

        const pt = projectPoint(xyz[0], xyz[1], xyz[2], cx, cy, r, cosLon, sinLon, cosLat, sinLat);

        // Fade smoothly as pins approach the horizon limb or slide behind the left AuthGate scrim.
        const horizonFade = clamp((pt.z - 0.16) / 0.28, 0, 1);
        const scrimFade = isDesktop ? clamp((pt.x - width * 0.34) / (width * 0.08), 0, 1) : 1;
        const viewportFade =
          pt.x > 12 && pt.x < width - 12 && pt.y > 12 && pt.y < (isMobile ? height * 0.48 : height - 16)
            ? 1
            : 0;
        const baseOpacity = dataReady ? horizonFade * scrimFade * viewportFade : 0;

        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0)`;
        el.style.opacity = baseOpacity.toFixed(3);

        const labelEl = beaconLabelRefs.current[i];
        if (labelEl) {
          if (!isDesktop) {
            labelEl.style.opacity = "0";
          } else {
            let maxHover = 0;
            for (const cid of beacon.countryIds) {
              const hv = hoverAmount.get(cid) ?? 0;
              if (hv > maxHover) maxHover = hv;
            }
            // Hide resting label while the hover card is showing for that track (zero double-vision).
            const labelOpacity = hoveredId && beacon.countryIds.includes(hoveredId)
              ? 0
              : 0.8 + maxHover * 0.2;
            labelEl.style.opacity = labelOpacity.toFixed(3);
          }
        }
      }

      // Update floating editorial hover pill when pointer rests over a supported country.
      const tooltipEl = tooltipRef.current;
      if (!tooltipEl) return;

      const activeStyle = hoveredId && isDesktop && pointerX !== null && pointerY !== null
        ? SUPPORTED_COUNTRY_STYLES[hoveredId] ?? null
        : null;

      if (!activeStyle || pointerX === null || pointerY === null) {
        tooltipEl.style.opacity = "0";
        tooltipEl.style.transform = tooltipEl.dataset.lastTransform || "translate3d(-9999px, -9999px, 0) scale(0.97)";
        return;
      }

      if (lastTooltipId !== activeStyle.id) {
        lastTooltipId = activeStyle.id;
        tooltipEl.style.borderColor = `rgba(${activeStyle.rgb}, 0.34)`;
        tooltipEl.style.background = `radial-gradient(ellipse 90% 90% at 50% -25%, rgba(${activeStyle.rgb}, 0.16) 0%, transparent 72%), linear-gradient(180deg, rgba(22, 20, 19, 0.92) 0%, rgba(12, 11, 10, 0.95) 100%)`;

        if (tooltipDotRef.current) {
          tooltipDotRef.current.style.backgroundColor = activeStyle.hex;
          tooltipDotRef.current.style.boxShadow = `0 0 8px rgba(${activeStyle.rgb}, 0.75)`;
        }
        if (tooltipEyebrowRef.current) {
          tooltipEyebrowRef.current.textContent = activeStyle.trackLabel;
          tooltipEyebrowRef.current.style.color = `rgb(${activeStyle.strongRgb})`;
        }
        if (tooltipTitleRef.current) {
          tooltipTitleRef.current.textContent = activeStyle.name;
        }
        if (tooltipNativeRef.current) {
          tooltipNativeRef.current.textContent = activeStyle.nativeName;
          tooltipNativeRef.current.setAttribute("lang", activeStyle.nativeLang);
          tooltipNativeRef.current.setAttribute(
            "dir",
            activeStyle.nativeLang.startsWith("ar") ? "rtl" : "ltr"
          );
        }
        if (tooltipLocaleRef.current) {
          tooltipLocaleRef.current.textContent = activeStyle.locale;
        }
      }

      const tx = clamp(pointerX + 18, 20, width - 220);
      const ty = clamp(pointerY - 18, 20, height - 104);
      const tf = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1)`;
      tooltipEl.dataset.lastTransform = tf;
      tooltipEl.style.transform = tf;
      tooltipEl.style.opacity = "1";
    };

    const drawFrame = (now: number) => {
      if (disposed || width === 0 || height === 0) return;

      const zoomProgress =
        reducedMotion || mountTs === 0
          ? 1
          : Math.min(1, Math.max(0, (now - mountTs) / ZOOM_IN_DURATION_MS));
      const zoomFactor = 0.88 + 0.12 * easeOutCubic(zoomProgress);

      const { cx, cy } = layout;
      const r = layout.r * zoomFactor;
      const lonRad = lonDeg * DEG2RAD;
      const latRad = latDeg * DEG2RAD;
      const cosLon = Math.cos(lonRad);
      const sinLon = Math.sin(lonRad);
      const cosLat = Math.cos(latRad);
      const sinLat = Math.sin(latRad);

      ctx.clearRect(0, 0, width, height);

      // 1. Soft atmospheric Fresnel outer bloom (warm-neutral obsidian ivory)
      const halo = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.16);
      halo.addColorStop(0, "rgba(245, 241, 234, 0.055)");
      halo.addColorStop(0.32, "rgba(245, 241, 234, 0.018)");
      halo.addColorStop(1, "rgba(245, 241, 234, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.16, 0, TWO_PI);
      ctx.fill();

      // 2. Sphere ocean base — rich warm-neutral obsidian with upper-right studio key light
      const ocean = ctx.createRadialGradient(
        cx + r * 0.18,
        cy - r * 0.36,
        r * 0.05,
        cx,
        cy,
        r
      );
      ocean.addColorStop(0, "#151312");
      ocean.addColorStop(0.42, "#0d0c0b");
      ocean.addColorStop(0.82, "#070606");
      ocean.addColorStop(1, "#040404");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.fillStyle = ocean;
      ctx.fill();

      // 3. Clip everything inside the sphere limb
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.clip();

      // 4. Ultra-fine lat/lon graticule (editorial atlas restraint)
      drawGraticule(ctx, graticule, cx, cy, r, cosLon, sinLon, cosLat, sinLat);

      if (dataReady) {
        // 5. Unsupported landmasses — quiet carved obsidian relief, minimal internal border noise
        ctx.beginPath();
        for (const country of baseCountries) {
          for (const rings of country.polygons) {
            for (const ring of rings) {
              traceRing(ctx, ring, cx, cy, r, cosLon, sinLon, cosLat, sinLat, scratch, true);
            }
          }
        }
        const landGrad = ctx.createRadialGradient(
          cx + r * 0.22,
          cy - r * 0.34,
          r * 0.08,
          cx,
          cy,
          r * 1.05
        );
        landGrad.addColorStop(0, "#1d1b19");
        landGrad.addColorStop(0.48, "#131211");
        landGrad.addColorStop(1, "#0a0909");
        ctx.fillStyle = landGrad;
        ctx.fill("evenodd");

        // Whisper-quiet continent/border hairlines (no noisy Risk-board puzzle lines)
        ctx.beginPath();
        for (const country of baseCountries) {
          for (const rings of country.polygons) {
            for (const ring of rings) {
              traceRing(ctx, ring, cx, cy, r, cosLon, sinLon, cosLat, sinLat, scratch, false);
            }
          }
        }
        ctx.strokeStyle = "rgba(245, 241, 234, 0.045)";
        ctx.lineWidth = 0.55;
        ctx.lineJoin = "round";
        ctx.stroke();

        // 6. Diffused ambient color pools floating over the surrounding atlas (mirrors TodayView card glow)
        for (const country of supportedCountries) {
          const style = country.style;
          const centerXyz = country.centerXyz;
          if (!style || !centerXyz) continue;
          const pt = projectPoint(
            centerXyz[0],
            centerXyz[1],
            centerXyz[2],
            cx,
            cy,
            r,
            cosLon,
            sinLon,
            cosLat,
            sinLat
          );
          if (pt.z < -0.1) continue;
          const h = hoverAmount.get(country.id) ?? 0;
          const frontFade = clamp((pt.z + 0.08) / 0.42, 0, 1);
          const poolR = r * style.glowRadiusFactor * (1 + h * 0.22);
          const pool = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, poolR);
          pool.addColorStop(0, `rgba(${style.rgb}, ${((0.095 + h * 0.075) * frontFade).toFixed(3)})`);
          pool.addColorStop(0.45, `rgba(${style.rgb}, ${((0.032 + h * 0.028) * frontFade).toFixed(3)})`);
          pool.addColorStop(1, `rgba(${style.rgb}, 0)`);
          ctx.fillStyle = pool;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, poolR, 0, TWO_PI);
          ctx.fill();
        }

        // 7. Supported countries — velvety directional obsidian gradients (matches .hero-surface craft)
        for (const country of supportedCountries) {
          const style = country.style;
          if (!style) continue;
          const h = hoverAmount.get(country.id) ?? 0;
          const bounds: ScreenBounds = { minY: Infinity, maxY: -Infinity };

          ctx.beginPath();
          let any = false;
          for (const rings of country.polygons) {
            for (const ring of rings) {
              if (
                traceRing(ctx, ring, cx, cy, r, cosLon, sinLon, cosLat, sinLat, scratch, true, bounds)
              ) {
                any = true;
              }
            }
          }
          if (!any) continue;

          // Deep obsidian backing so each supported region feels like a jewel-tinted recessed inlay
          ctx.save();
          ctx.fillStyle = "rgba(10, 9, 9, 0.72)";
          ctx.fill("evenodd");

          // Subtle top-lit tonal gradient (matches top specular light on TodayView cards/buttons)
          const gradTop = Number.isFinite(bounds.minY) ? bounds.minY : cy - 80;
          const gradBot = Number.isFinite(bounds.maxY) ? Math.max(bounds.maxY, gradTop + 12) : cy + 80;
          const fillGrad = ctx.createLinearGradient(0, gradTop, 0, gradBot);
          fillGrad.addColorStop(
            0,
            `rgba(${style.strongRgb}, ${Math.min(0.62, style.fillTop + h * 0.16).toFixed(3)})`
          );
          fillGrad.addColorStop(
            0.48,
            `rgba(${style.rgb}, ${Math.min(0.5, style.fillTop * 0.64 + h * 0.12).toFixed(3)})`
          );
          fillGrad.addColorStop(
            1,
            `rgba(${style.rgb}, ${Math.min(0.36, style.fillBottom + h * 0.08).toFixed(3)})`
          );

          ctx.shadowColor = `rgba(${style.rgb}, ${(0.16 + h * 0.24).toFixed(3)})`;
          ctx.shadowBlur = 12 + h * 10;
          ctx.fillStyle = fillGrad;
          ctx.fill("evenodd");
          ctx.restore();
        }

        // 8. Razor-thin precision borders (dark contact seam + luminous accent-strong hairline)
        for (const country of supportedCountries) {
          const style = country.style;
          if (!style) continue;
          const h = hoverAmount.get(country.id) ?? 0;

          ctx.beginPath();
          let any = false;
          for (const rings of country.polygons) {
            for (const ring of rings) {
              if (traceRing(ctx, ring, cx, cy, r, cosLon, sinLon, cosLat, sinLat, scratch, false)) {
                any = true;
              }
            }
          }
          if (!any) continue;

          // Subtle dark outer seam separates Levant & DACH neighbors crisply
          ctx.strokeStyle = "rgba(6, 5, 5, 0.72)";
          ctx.lineWidth = 1.4;
          ctx.lineJoin = "round";
          ctx.stroke();

          // Luminous hairline rim tinted with accent-strong (no chunky saturated crayon border)
          ctx.strokeStyle = `rgba(${style.strongRgb}, ${Math.min(0.95, style.edgeAlpha + h * 0.32).toFixed(3)})`;
          ctx.lineWidth = 0.72 + h * 0.28;
          ctx.lineJoin = "round";
          ctx.stroke();
        }
      }

      // 9. Soft spherical limb vignette for museum-print depth
      const vignette = ctx.createRadialGradient(cx, cy, r * 0.56, cx, cy, r);
      vignette.addColorStop(0, "rgba(4, 4, 4, 0)");
      vignette.addColorStop(0.72, "rgba(4, 4, 4, 0.2)");
      vignette.addColorStop(1, "rgba(4, 4, 4, 0.78)");
      ctx.fillStyle = vignette;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.fill();

      // 10. Subtle warm ivory inner top-right sheen across the glass hemisphere edge
      const limbLight = ctx.createRadialGradient(
        cx + r * 0.48,
        cy - r * 0.62,
        r * 0.08,
        cx,
        cy,
        r * 1.02
      );
      limbLight.addColorStop(0, "rgba(245, 241, 234, 0.045)");
      limbLight.addColorStop(0.55, "rgba(245, 241, 234, 0)");
      limbLight.addColorStop(1, "rgba(245, 241, 234, 0)");
      ctx.fillStyle = limbLight;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.fill();

      ctx.restore();

      // 11. Base hairline sphere rim + directional studio specular arc (matches .hero-surface rim)
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.strokeStyle = "rgba(245, 241, 234, 0.065)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      const rimGrad = ctx.createLinearGradient(
        cx + r * 0.65,
        cy - r * 0.85,
        cx - r * 0.7,
        cy + r * 0.7
      );
      rimGrad.addColorStop(0, "rgba(245, 241, 234, 0.22)");
      rimGrad.addColorStop(0.32, "rgba(245, 241, 234, 0.08)");
      rimGrad.addColorStop(0.65, "rgba(245, 241, 234, 0)");
      rimGrad.addColorStop(1, "rgba(245, 241, 234, 0)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // 12. Sync crisp webfont editorial beacons & hover pill
      updateOverlays(cx, cy, r, cosLon, sinLon, cosLat, sinLat);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = 0;
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (lastTs === 0) lastTs = now;
      if (mountTs === 0) mountTs = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (!reducedMotion && document.visibilityState === "visible") {
        lonDeg = (lonDeg + ROTATION_DEG_PER_SEC * dt) % 360;
      }

      if (dataReady && pointerX !== null && pointerY !== null) {
        const zoomProgress =
          reducedMotion || mountTs === 0
            ? 1
            : Math.min(1, Math.max(0, (now - mountTs) / ZOOM_IN_DURATION_MS));
        const rNow = layout.r * (0.88 + 0.12 * easeOutCubic(zoomProgress));
        const lonRad = lonDeg * DEG2RAD;
        const latRad = latDeg * DEG2RAD;
        hoveredId = hitTestSupportedCountries(
          supportedCountries,
          pointerX,
          pointerY,
          layout.cx,
          layout.cy,
          rNow,
          Math.cos(lonRad),
          Math.sin(lonRad),
          Math.cos(latRad),
          Math.sin(latRad)
        );
      } else {
        hoveredId = null;
      }

      let hoverAnimating = false;
      for (const country of supportedCountries) {
        const target = country.id === hoveredId ? 1 : 0;
        const prev = hoverAmount.get(country.id) ?? 0;
        const next = prev + (target - prev) * Math.min(1, dt * HOVER_EASE_SPEED);
        if (Math.abs(next - target) < 0.005) {
          hoverAmount.set(country.id, target);
        } else {
          hoverAmount.set(country.id, next);
          hoverAnimating = true;
        }
      }

      drawFrame(now);

      if ((!reducedMotion || hoverAnimating) && document.visibilityState === "visible") {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target && target.closest("main")) {
        pointerX = null;
        pointerY = null;
      } else {
        const rect = canvas.getBoundingClientRect();
        pointerX = e.clientX - rect.left;
        pointerY = e.clientY - rect.top;
      }
      if (reducedMotion && rafId === null && document.visibilityState === "visible") {
        startLoop();
      }
    };

    const handlePointerLeave = () => {
      pointerX = null;
      pointerY = null;
      hoveredId = null;
      if (reducedMotion && rafId === null && document.visibilityState === "visible") {
        startLoop();
      }
    };

    const startLoop = () => {
      if (disposed || rafId !== null) return;
      if (reducedMotion || document.visibilityState !== "visible") {
        drawFrame(performance.now());
        return;
      }
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    };

    const handleResize = () => {
      resize();
      drawFrame(performance.now());
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      stopLoop();
      if (reducedMotion) {
        lonDeg = STATIC_LON;
      }
      startLoop();
    };

    resize();
    drawFrame(performance.now());

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery.addEventListener("change", handleMotionChange);

    const controller = new AbortController();
    fetch(DATA_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Globe data fetch failed: ${res.status}`);
        return res.json() as Promise<RawGlobeData>;
      })
      .then((raw) => {
        if (disposed) return;
        const decoded = decodeGlobeData(raw);
        baseCountries = decoded.baseCountries;
        supportedCountries = decoded.supportedCountries;
        dataReady = true;
        mountTs = performance.now();
        drawFrame(mountTs);
        startLoop();
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
      });

    return () => {
      disposed = true;
      stopLoop();
      controller.abort();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden select-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Whisper-quiet editorial film grain eliminates banding in dark obsidian gradients */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: GRAIN_BG_IMAGE,
          backgroundRepeat: "repeat",
          backgroundSize: "180px 180px",
          opacity: 0.026,
          mixBlendMode: "screen",
        }}
      />

      {/* Real-webfont editorial atlas beacons (Fraunces + Sofia Sans + IBM Plex Mono + Arabic) */}
      <div className="absolute inset-0 overflow-hidden">
        {TRACK_BEACONS.map((beacon, i) => (
          <div
            key={beacon.key}
            ref={(el) => {
              beaconRefs.current[i] = el;
            }}
            className="absolute left-0 top-0 will-change-transform"
            style={{
              opacity: 0,
              transition: "opacity 220ms ease",
            }}
          >
            {/* Outer delicate halo ring */}
            <span
              className="absolute -left-[5px] -top-[5px] block h-[10px] w-[10px] rounded-full"
              style={{
                border: `1px solid rgba(${beacon.rgb}, 0.5)`,
                backgroundColor: `rgba(${beacon.rgb}, 0.14)`,
                boxShadow: `0 0 12px rgba(${beacon.rgb}, 0.42)`,
              }}
            />
            {/* Crisp luminous city pin dot */}
            <span
              className="absolute -left-[2px] -top-[2px] block h-[4px] w-[4px] rounded-full"
              style={{
                backgroundColor: beacon.strongHex,
              }}
            />

            {/* Editorial label (desktop only for calm mobile framing) */}
            <div
              ref={(el) => {
                beaconLabelRefs.current[i] = el;
              }}
              className="hidden lg:flex absolute items-center gap-2 whitespace-nowrap"
              style={{
                top: beacon.offsetY - 12,
                ...(beacon.align === "right"
                  ? { left: beacon.offsetX }
                  : { right: -beacon.offsetX, flexDirection: "row-reverse" }),
                transition: "opacity 180ms ease",
              }}
            >
              <span
                className="block h-px w-4"
                style={{
                  background:
                    beacon.align === "right"
                      ? `linear-gradient(90deg, rgba(${beacon.rgb}, 0.65), rgba(${beacon.rgb}, 0.1))`
                      : `linear-gradient(270deg, rgba(${beacon.rgb}, 0.65), rgba(${beacon.rgb}, 0.1))`,
                }}
              />
              <div
                className="flex flex-col leading-none"
                style={{
                  textAlign: beacon.align === "right" ? "left" : "right",
                  textShadow: "0 1px 12px rgba(0, 0, 0, 0.96)",
                }}
              >
                <span
                  className={beacon.isCyrillic ? "text-[12.5px] font-medium tracking-[0.01em]" : "font-display-serif text-[13.5px] font-normal tracking-[-0.01em]"}
                  style={{
                    color: "rgba(245, 241, 234, 0.94)",
                    ...(beacon.isCyrillic ? { fontFamily: "var(--font-cyrillic)", fontFeatureSettings: "\"locl\" 1" } : {}),
                  }}
                >
                  {beacon.label}
                </span>
                <span
                  lang={beacon.metaLang}
                  className="mt-[3px] text-[9.5px] tracking-[0.09em]"
                  style={{
                    fontFamily: "var(--font-mono)",
                    color: "rgba(245, 241, 234, 0.56)",
                  }}
                >
                  {beacon.meta}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Editorial hover pill matching the logged-in obsidian glass design language */}
      <div
        ref={tooltipRef}
        className="hidden lg:block absolute left-0 top-0 min-w-[176px] rounded-[14px] border px-3.5 py-2.5 backdrop-blur-md will-change-transform"
        style={{
          opacity: 0,
          transform: "translate3d(-9999px, -9999px, 0) scale(0.97)",
          borderColor: "rgba(245, 241, 234, 0.12)",
          boxShadow:
            "inset 0 1px 0 0 rgba(245, 241, 234, 0.11), 0 18px 44px -14px rgba(0, 0, 0, 0.9)",
          transition: "opacity 160ms ease, border-color 180ms ease",
        }}
      >
        <div className="flex items-center gap-1.5">
          <span
            ref={tooltipDotRef}
            className="h-[6px] w-[6px] rounded-full shrink-0"
          />
          <span
            ref={tooltipEyebrowRef}
            className="text-[9.5px] font-medium uppercase tracking-[0.13em]"
            style={{ fontFamily: "var(--font-mono)" }}
          />
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-4">
          <span
            ref={tooltipTitleRef}
            className="font-display-serif text-[16px] leading-tight text-[#f5f1ea]"
          />
          <span
            ref={tooltipNativeRef}
            className="text-[12px] text-[rgba(245,241,234,0.58)]"
          />
        </div>
        <div
          className="mt-1.5 border-t pt-1.5 flex items-center justify-between"
          style={{ borderColor: "rgba(245, 241, 234, 0.08)" }}
        >
          <span
            ref={tooltipLocaleRef}
            className="text-[9.5px] tracking-[0.09em] text-[rgba(245,241,234,0.44)]"
            style={{ fontFamily: "var(--font-mono)" }}
          />
          <span className="text-[9.5px] tracking-[0.06em] text-[rgba(245,241,234,0.38)]">
            Spoken track
          </span>
        </div>
      </div>
    </div>
  );
}
