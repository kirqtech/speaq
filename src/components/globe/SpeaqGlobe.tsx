"use client";

import { useEffect, useRef } from "react";

interface RawGlobeData {
  q: number;
  c: Array<[string, number[][][]]>;
}

interface CountryStyle {
  hex: string;
  rgb: string;
  fillAlpha: number;
  strokeAlpha: number;
  glowAlpha: number;
}

/**
 * Exact WCAG-verified speaq palette mapped to ISO 3166-1 numeric country IDs.
 * - Algerian Darja (#df7d54 Casbah Terracotta): Algeria (012)
 * - Levantine Shami (#1ea67a Damascus Emerald): Syria (760), Lebanon (422), Jordan (400), Palestine (275)
 * - German (#cfae62 Muted Slate-Brass): Germany (276), Austria (040), Switzerland (756)
 * - Bulgarian (#5ca37e Dusty Sage / Pine): Bulgaria (100)
 * - Lithuanian (#d89c46 Baltic Amber-Gold): Lithuania (440)
 */
const SUPPORTED_COUNTRY_STYLES: Readonly<Record<string, CountryStyle>> = {
  // Algerian Darja
  "012": { hex: "#df7d54", rgb: "223, 125, 84", fillAlpha: 0.3, strokeAlpha: 0.84, glowAlpha: 0.24 },
  // Levantine Shami
  "760": { hex: "#1ea67a", rgb: "30, 166, 122", fillAlpha: 0.34, strokeAlpha: 0.86, glowAlpha: 0.26 },
  "422": { hex: "#1ea67a", rgb: "30, 166, 122", fillAlpha: 0.4, strokeAlpha: 0.9, glowAlpha: 0.32 },
  "400": { hex: "#1ea67a", rgb: "30, 166, 122", fillAlpha: 0.34, strokeAlpha: 0.86, glowAlpha: 0.26 },
  "275": { hex: "#1ea67a", rgb: "30, 166, 122", fillAlpha: 0.42, strokeAlpha: 0.9, glowAlpha: 0.34 },
  // German
  "276": { hex: "#cfae62", rgb: "207, 174, 98", fillAlpha: 0.32, strokeAlpha: 0.84, glowAlpha: 0.24 },
  "040": { hex: "#cfae62", rgb: "207, 174, 98", fillAlpha: 0.36, strokeAlpha: 0.86, glowAlpha: 0.26 },
  "756": { hex: "#cfae62", rgb: "207, 174, 98", fillAlpha: 0.38, strokeAlpha: 0.88, glowAlpha: 0.28 },
  // Bulgarian
  "100": { hex: "#5ca37e", rgb: "92, 163, 126", fillAlpha: 0.36, strokeAlpha: 0.86, glowAlpha: 0.26 },
  // Lithuanian
  "440": { hex: "#d89c46", rgb: "216, 156, 70", fillAlpha: 0.38, strokeAlpha: 0.88, glowAlpha: 0.28 },
};

interface DecodedRing {
  /** Packed unit-sphere Cartesian coords: [ux0, uy0, uz0, ux1, uy1, uz1, ...] */
  xyz: Float32Array;
  count: number;
}

interface DecodedCountry {
  id: string;
  style: CountryStyle | null;
  /** Array of polygons; each polygon is [outerRing, ...holeRings] */
  polygons: DecodedRing[][];
}

interface HorizonChain {
  /** Flat canvas coords [px0, py0, px1, py1, ...] */
  pts: number[];
  enterAngle: number | null;
  exitAngle: number | null;
}

const DEG2RAD = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const INITIAL_LAT = 40.0;
const INITIAL_LON = 14.5;
const STATIC_LAT = 40.0;
const STATIC_LON = 18.5;
/** Degrees per second (~0.047°/frame at 60fps — calm, meditative ~128s full orbit). */
const ROTATION_DEG_PER_SEC = 2.6;
const ZOOM_IN_DURATION_MS = 1800;
const HOVER_EASE_SPEED = 7.5;
const DATA_URL = "/data/world-50m-globe.json";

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

  // Iterate in reverse so smaller enclaves/coastal overlays win cleanly.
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
    const entry: DecodedCountry = { id, style, polygons };
    if (style) {
      supportedCountries.push(entry);
    } else {
      baseCountries.push(entry);
    }
  }

  return { baseCountries, supportedCountries };
}

/** Precompute unit-sphere lines for the latitude/longitude graticule. */
function buildGraticule(stepDeg = 15, sampleDeg = 3): Float32Array[] {
  const lines: Float32Array[] = [];

  // Parallels (latitude lines)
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

  // Meridians (longitude lines)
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

/**
 * Reusable scratch buffers for zero-allocation per-frame projection.
 */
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

/**
 * Project a ring and trace it onto the current canvas path.
 * When `forFill` is true, horizon crossings are stitched with CCW limb arcs
 * matching our normalized ring winding so clipped countries fill cleanly.
 */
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
  forFill: boolean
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
    if (zv >= 0) visCount++;
  }

  if (visCount === 0) return false;

  // Fast path: entire ring sits on the front hemisphere.
  if (visCount === count) {
    ctx.moveTo(cx + r * (vx[0] ?? 0), cy - r * (vy[0] ?? 0));
    for (let i = 1; i < count; i++) {
      ctx.lineTo(cx + r * (vx[i] ?? 0), cy - r * (vy[i] ?? 0));
    }
    ctx.closePath();
    return true;
  }

  // Ring crosses the horizon: split into visible chains with exact limb intersections.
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
        current.pts.push(cx + r * hx, cy - r * hy);
        current.exitAngle = ang;
        chains.push(current);
        current = null;
      }
    } else if (!visI && visJ) {
      const [hx, hy, ang] = horizonPoint(xi, yi, zi, xj, yj, zj);
      current = {
        pts: [cx + r * hx, cy - r * hy],
        enterAngle: ang,
        exitAngle: null,
      };
    }
  }

  // Merge wrap-around chain if the ring started and ended on the visible hemisphere.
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

  // Stitch chains around the horizon limb in CCW order to form closed fill subpaths.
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

      // Find the next chain whose enterAngle follows exitAngle in CCW screen order.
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

      if (bestIdx === startIdx) {
        break;
      }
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
  ctx.strokeStyle = "rgba(245, 241, 234, 0.036)";
  ctx.lineWidth = 0.75;
  ctx.stroke();
}

function getGlobeLayout(width: number, height: number): {
  cx: number;
  cy: number;
  r: number;
} {
  if (width >= 1024) {
    // Desktop: generous zoomed-in globe balanced on the right beside the calm AuthGate column.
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
  // Mobile: zoomed sphere cleanly framing the upper viewport without crowding the footer.
  const r = Math.min(Math.max(width * 0.72, 280), 330);
  return {
    cx: width * 0.5,
    cy: Math.max(height * 0.21, 195),
    r,
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function SpeaqGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;

    let baseCountries: DecodedCountry[] = [];
    let supportedCountries: DecodedCountry[] = [];
    const hoverAmount = new Map<string, number>();
    let pointerX: number | null = null;
    let pointerY: number | null = null;
    let hoveredId: string | null = null;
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

      // 1. Whisper-quiet outer atmospheric glow (neutral obsidian)
      const halo = ctx.createRadialGradient(cx, cy, r * 0.94, cx, cy, r * 1.18);
      halo.addColorStop(0, "rgba(232, 234, 240, 0.05)");
      halo.addColorStop(0.45, "rgba(232, 234, 240, 0.014)");
      halo.addColorStop(1, "rgba(232, 234, 240, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, 0, TWO_PI);
      ctx.fill();

      // 2. Sphere ocean base (clean neutral charcoal obsidian, zero reddish cast)
      const ocean = ctx.createRadialGradient(
        cx - r * 0.28,
        cy - r * 0.3,
        r * 0.06,
        cx,
        cy,
        r
      );
      ocean.addColorStop(0, "#141518");
      ocean.addColorStop(0.58, "#0a0b0d");
      ocean.addColorStop(1, "#050506");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.fillStyle = ocean;
      ctx.fill();

      // 3. Clip everything inside the sphere limb
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.clip();

      // 4. Subtle lat/lon graticule
      drawGraticule(ctx, graticule, cx, cy, r, cosLon, sinLon, cosLat, sinLat);

      if (dataReady) {
        // 5. Unsupported countries (clean matte dark slate-charcoal)
        ctx.beginPath();
        for (const country of baseCountries) {
          for (const rings of country.polygons) {
            for (const ring of rings) {
              traceRing(
                ctx,
                ring,
                cx,
                cy,
                r,
                cosLon,
                sinLon,
                cosLat,
                sinLat,
                scratch,
                true
              );
            }
          }
        }
        ctx.fillStyle = "#17181b";
        ctx.fill("evenodd");

        ctx.beginPath();
        for (const country of baseCountries) {
          for (const rings of country.polygons) {
            for (const ring of rings) {
              traceRing(
                ctx,
                ring,
                cx,
                cy,
                r,
                cosLon,
                sinLon,
                cosLat,
                sinLat,
                scratch,
                false
              );
            }
          }
        }
        ctx.strokeStyle = "rgba(232, 234, 240, 0.09)";
        ctx.lineWidth = 0.65;
        ctx.lineJoin = "round";
        ctx.stroke();

        // 6. Supported countries — clean matte-translucent fill (slightly darker, subtle hover lift)
        for (const country of supportedCountries) {
          const style = country.style;
          if (!style) continue;
          const h = hoverAmount.get(country.id) ?? 0;

          ctx.beginPath();
          let any = false;
          for (const rings of country.polygons) {
            for (const ring of rings) {
              if (
                traceRing(
                  ctx,
                  ring,
                  cx,
                  cy,
                  r,
                  cosLon,
                  sinLon,
                  cosLat,
                  sinLat,
                  scratch,
                  true
                )
              ) {
                any = true;
              }
            }
          }
          if (!any) continue;

          ctx.save();
          ctx.shadowColor = `rgba(${style.rgb}, ${Math.min(0.65, style.glowAlpha * 0.75 + h * 0.22)})`;
          ctx.shadowBlur = 10 + h * 8;
          ctx.fillStyle = `rgba(${style.rgb}, ${Math.min(0.68, style.fillAlpha + h * 0.16)})`;
          ctx.fill("evenodd");
          ctx.restore();
        }

        // 7. Supported countries — crisp border strokes (separates adjacent same-color neighbors cleanly)
        for (const country of supportedCountries) {
          const style = country.style;
          if (!style) continue;
          const h = hoverAmount.get(country.id) ?? 0;

          ctx.beginPath();
          let any = false;
          for (const rings of country.polygons) {
            for (const ring of rings) {
              if (
                traceRing(
                  ctx,
                  ring,
                  cx,
                  cy,
                  r,
                  cosLon,
                  sinLon,
                  cosLat,
                  sinLat,
                  scratch,
                  false
                )
              ) {
                any = true;
              }
            }
          }
          if (!any) continue;

          // Subtle dark seam underneath so Levant & DACH borders stay distinct
          ctx.strokeStyle = "rgba(9, 9, 11, 0.62)";
          ctx.lineWidth = 2.0;
          ctx.lineJoin = "round";
          ctx.stroke();

          ctx.strokeStyle = `rgba(${style.rgb}, ${Math.min(1, style.strokeAlpha + h * 0.14)})`;
          ctx.lineWidth = 1.05 + h * 0.25;
          ctx.lineJoin = "round";
          ctx.stroke();
        }
      }

      // 8. Soft spherical limb vignette for calm depth
      const vignette = ctx.createRadialGradient(cx, cy, r * 0.62, cx, cy, r);
      vignette.addColorStop(0, "rgba(5, 5, 6, 0)");
      vignette.addColorStop(0.76, "rgba(5, 5, 6, 0.16)");
      vignette.addColorStop(1, "rgba(5, 5, 6, 0.64)");
      ctx.fillStyle = vignette;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.fill();

      ctx.restore();

      // 9. Atmospheric outer rim hairline
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.strokeStyle = "rgba(232, 234, 240, 0.1)";
      ctx.lineWidth = 1;
      ctx.stroke();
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

      // Update hovered country hit-test & ease per-country glass brightness smoothly.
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
        // Keep the calm dark sphere visible if static data fails to load offline.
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
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
    />
  );
}
