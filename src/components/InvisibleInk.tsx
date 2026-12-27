"use client";

import type { TextDirection, TrackId } from "@/lib/languages/types";
import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  radius: number;
  color: string;
  spark: boolean;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  phase: number;
  twinkle: number;
  twinklePhase: number;
  baseAlpha: number;
}

const TAU = Math.PI * 2;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface InvisibleInkProps {
  text: string;
  enabled: boolean;
  concealed: boolean;
  dialect?: TrackId;
  dir?: TextDirection;
  lang?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Faithful React/TS port of Nateq's InvisibleInkOverlay canvas particle veil.
 * Dissolves the target word into shimmering particles so you recall from memory/ear first.
 */
export function InvisibleInk({
  text,
  enabled,
  concealed,
  dialect = "shami",
  dir = "rtl",
  lang = "ar",
  className = "",
  children,
}: InvisibleInkProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isVeiled = enabled && concealed;

  useEffect(() => {
    const hostEl = hostRef.current;
    const textEl = textRef.current;
    const canvas = canvasRef.current;
    if (!hostEl || !textEl || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const accentRgb =
      window.getComputedStyle(document.documentElement).getPropertyValue("--accent-rgb").trim() ||
      "255, 255, 255";
    const sparkColor = `rgba(${accentRgb}, 0.82)`;

    const palette = [
      { color: "rgba(255, 255, 255, 0.78)", weight: 0.62, spark: false },
      { color: "rgba(161, 161, 170, 0.52)", weight: 0.3, spark: false },
      { color: sparkColor, weight: 0.08, spark: true },
    ];

    const pickColor = () => {
      let roll = Math.random();
      for (const entry of palette) {
        if (roll < entry.weight) return entry;
        roll -= entry.weight;
      }
      return palette[0]!;
    };

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf: number | null = null;
    let lastTime = 0;
    let elapsed = 0;

    const buildParticles = () => {
      if (!width || !height) {
        particles = [];
        return;
      }
      const count = Math.round(clamp(width * 0.45, 120, 260));
      const ampUnit = clamp(height * 0.08, 4, 16);
      particles = Array.from({ length: count }, () => {
        const p = pickColor();
        const xBias = (Math.random() + Math.random() + Math.random()) / 3;
        const yBias = (Math.random() + Math.random() + Math.random()) / 3;
        return {
          x: width * (0.06 + xBias * 0.88),
          y: height * (0.14 + yBias * 0.72),
          radius: rand(1, 2.2),
          color: p.color,
          spark: p.spark,
          ampX: rand(5, 16) * (height / 120) * 0.5 + rand(2, 7),
          ampY: rand(2, 6) * ampUnit * 0.18,
          freqX: rand(0.32, 1.05),
          freqY: rand(0.28, 0.86),
          phase: rand(0, TAU),
          twinkle: rand(0.8, 2.6),
          twinklePhase: rand(0, TAU),
          baseAlpha: rand(0.55, 1),
        };
      });
    };

    const fit = () => {
      const hostRect = hostEl.getBoundingClientRect();
      if (!hostRect.width || !hostRect.height) return;

      const range = document.createRange();
      range.selectNodeContents(textEl);
      let glyphRect = range.getBoundingClientRect();
      if (!glyphRect.width || !glyphRect.height) {
        glyphRect = textEl.getBoundingClientRect();
      }
      if (!glyphRect.width || !glyphRect.height) return;

      const fontSize = parseFloat(window.getComputedStyle(textEl).fontSize) || 40;
      const padX = clamp(fontSize * 0.28, 10, 26);
      const padY = clamp(fontSize * 0.2, 8, 18);

      const left = Math.max(-padX, glyphRect.left - hostRect.left - padX);
      const top = glyphRect.top - hostRect.top - padY;
      width = Math.max(1, Math.min(hostRect.width + padX - left, glyphRect.width + padX * 2));
      height = Math.max(1, glyphRect.height + padY * 2);

      const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      canvas.style.left = `${left.toFixed(2)}px`;
      canvas.style.top = `${top.toFixed(2)}px`;
      canvas.style.width = `${width.toFixed(2)}px`;
      canvas.style.height = `${height.toFixed(2)}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      const t = elapsed / 1000;
      const motion = reduceMotion ? 0.22 : 1;

      for (const p of particles) {
        const dx =
          (Math.sin(t * p.freqX + p.phase) * p.ampX +
            Math.sin(t * 0.41 + p.phase * 1.7) * p.ampX * 0.38) *
          motion;
        const dy =
          (Math.cos(t * p.freqY + p.phase * 1.3) * p.ampY +
            Math.sin(t * 0.57 + p.x * 0.02 + p.phase) * p.ampY * 0.5) *
          motion;
        const twinkle = 0.5 + 0.5 * Math.sin(t * p.twinkle + p.twinklePhase);
        const alpha = p.baseAlpha * (0.32 + 0.68 * twinkle);
        const radius = p.radius + twinkle * 0.32;

        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x + dx, p.y + dy, radius, 0, TAU);
        ctx.fill();

        if (p.spark && twinkle > 0.55) {
          ctx.globalAlpha = alpha * 0.16;
          ctx.beginPath();
          ctx.arc(p.x + dx, p.y + dy, radius * 3.4, 0, TAU);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const tick = (now: number) => {
      raf = null;
      const delta = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;
      elapsed += delta;
      draw();
      if (isVeiled) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    fit();
    const ro = new ResizeObserver(() => fit());
    ro.observe(hostEl);
    ro.observe(textEl);

    if (isVeiled) {
      lastTime = performance.now();
      raf = window.requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, width, height);
    }

    return () => {
      ro.disconnect();
      if (raf !== null) window.cancelAnimationFrame(raf);
    };
  }, [text, isVeiled, dialect]);

  return (
    <div ref={hostRef} className={`relative flex w-full justify-center ${className}`}>
      <div
        ref={textRef}
        className={`${dir === "rtl" ? "arabic-display" : "target-display"} ${isVeiled ? "is-ink-hidden" : ""}`}
        lang={lang}
        dir={dir}
      >
        {children}
      </div>
      <canvas
        ref={canvasRef}
        className={`invisible-ink-canvas ${isVeiled ? "is-visible" : ""}`}
        aria-hidden="true"
      />
    </div>
  );
}
