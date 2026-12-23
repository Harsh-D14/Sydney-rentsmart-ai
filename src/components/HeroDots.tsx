"use client";

import { useEffect, useRef } from "react";
import australia from "@/data/australia_dots.json";

// ---------------------------------------------------------------------------
// The banner picture: loose dots gather into a map of Australia. New South
// Wales is lit, because that is where the data comes from, and Sydney is the
// yellow dot.
//
// Put it first inside a `relative` banner. Mark the banner's text with
// data-dots-clear, so the dots stay out of its way, and with
// data-dots-beside where the map should sit next to that text.
// ---------------------------------------------------------------------------

const MAP_COLS = 36;
const MAP_ROWS = 33;
/** Below this many pixels per dot the map stops looking like Australia. */
const MIN_STEP = 3;

const WHITE = "#ffffff";
const SKY = "#6fa8e6";
const YELLOW = "#ffbd3d";
const RED = "#f5141c";

type Box = { left: number; top: number; right: number; bottom: number };

/** The space the text itself takes, not the full width of its block. */
function textBox(el: Element, origin: DOMRect): Box {
  const range = document.createRange();
  range.selectNodeContents(el);
  const b = range.getBoundingClientRect();
  return {
    left: b.left - origin.left,
    top: b.top - origin.top,
    right: b.right - origin.left,
    bottom: b.bottom - origin.top,
  };
}

/** Same scatter on every visit. */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function draw(canvas: HTMLCanvasElement, maxStep: number) {
  const banner = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  if (!banner || !ctx) return;

  const origin = canvas.getBoundingClientRect();
  const w = origin.width;
  const h = origin.height;
  if (w === 0 || h === 0) return;
  const scale = Math.max(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.scale(scale, scale);

  const phone = w < 640;
  const margin = phone ? 12 : 26;

  // --- Where the map goes: right edge, in the room left by the text ---
  const beside = [...banner.querySelectorAll("[data-dots-beside]")].map((el) => textBox(el, origin));
  const textRight = Math.max(0, ...beside.map((b) => b.right));
  const room = w - textRight - margin - (phone ? 8 : 40);
  let step = Math.min(maxStep, room / MAP_COLS, (h - 24) / MAP_ROWS);
  let right = w - margin;
  const showMap = beside.length > 0 && step >= MIN_STEP;
  if (!showMap) {
    step = 0;
    right = w;
  }
  const x0 = right - MAP_COLS * step;
  // On a phone the map sits beside the paragraph, below the big heading
  const top = phone && beside.length > 0 ? Math.min(...beside.map((b) => b.top)) - 8 : 0;
  const y0 = phone
    ? Math.max(8, Math.min(top, h - MAP_ROWS * step - 8))
    : Math.max(10, Math.min(28, (h - MAP_ROWS * step) / 2));

  const dot = (x: number, y: number, r: number, fill: string, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // --- Loose dots, gathering towards the map ---
  const pad = phone ? 5 : 14;
  const keepClear = [...banner.querySelectorAll("[data-dots-clear], [data-dots-beside]")]
    .map((el) => textBox(el, origin));
  const random = seededRandom(5);
  const count = Math.min(420, Math.round((w * h) / (phone ? 1300 : 1450)));
  const midY = y0 + 17 * step;
  for (let i = 0; i < count; i++) {
    const t = Math.pow(random(), 0.7);
    const near = showMap ? t * t * t : 0;
    const x = t * (showMap ? x0 + step : w);
    const y = random() * h * (1 - near) + (midY + (random() - 0.5) * 15 * step) * near;
    const c = random();
    const r = (0.8 + random()) * (0.8 + 0.5 * t);
    const onText = keepClear.some(
      (b) => x > b.left - pad && x < b.right + pad && y > b.top - pad && y < b.bottom + pad,
    );
    if (onText) continue;
    const fill = c < 0.03 ? YELLOW : c < 0.06 ? RED : c < 0.6 ? SKY : "#e6f1ff";
    dot(x, y, r, fill, 0.25 + 0.55 * t);
  }

  // --- Australia ---
  if (showMap) {
    for (const [a, b, inNsw] of australia.dots) {
      dot(
        x0 + a * step,
        y0 + b * step,
        step * (inNsw ? 0.37 : 0.3),
        inNsw ? WHITE : SKY,
        inNsw ? 1 : 0.72,
      );
    }
    const [sx, sy] = australia.sydney;
    dot(x0 + sx * step, y0 + sy * step, step * 1.5, YELLOW, 0.3);
    dot(x0 + sx * step, y0 + sy * step, step * 0.8, YELLOW, 1);
  }
}

export default function HeroDots({ maxStep = 9.6 }: { maxStep?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;
    const redraw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(canvas, maxStep));
    };
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    document.fonts?.ready.then(redraw); // the text moves when the font arrives
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [maxStep]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
