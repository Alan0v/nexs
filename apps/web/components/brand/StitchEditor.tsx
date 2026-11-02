'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { isDark } from '@/lib/shop/color';
import { SHAPES } from './garment-shapes';

const COLS = 40;
const ROWS = 30;
const EMPTY = -1;

export type EditorYarn = { id: string; hex: string; label: string };

type Props = {
  yarns: EditorYarn[];
  canvasLabel: string;
  groupLabel: string;
  resetLabel: string;
  formatCount: (done: number, total: number) => string;
};

/** Which grid cells fall inside the sweater outline, found by rasterising it onto a tiny canvas. */
function sweaterCells() {
  const scale = (COLS * 4) / 500;
  const off = document.createElement('canvas');
  off.width = COLS * 4;
  off.height = ROWS * 4;
  const ctx = off.getContext('2d');
  if (!ctx) return [];
  ctx.setTransform(scale, 0, 0, scale, COLS * 2, ROWS * 4 * 0.46);
  ctx.fill(new Path2D(SHAPES.cardigan));
  const { data } = ctx.getImageData(0, 0, off.width, off.height);
  const cells: boolean[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push(data[((r * 4 + 2) * off.width + c * 4 + 2) * 4 + 3]! > 128);
  return cells;
}

function seedGrid(inside: boolean[]) {
  return inside.map((isInside, i) => {
    if (!isInside) return EMPTY;
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    if (r === 19 || r === 20) return 0;
    if (r >= 7 && r <= 8 && c > 12 && c < 27) return 1;
    return EMPTY;
  });
}

/** The studio teaser: a stitch chart of a sweater. Drag across it to recolour stitches. */
export function StitchEditor({ yarns, canvasLabel, groupLabel, resetLabel, formatCount }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const inside = useRef<boolean[]>([]);
  const grid = useRef<number[]>([]);
  const metrics = useRef({ cell: 0, dpr: 1 });
  const dragging = useRef(false);
  const [yarn, setYarn] = useState(0);
  const [counts, setCounts] = useState({ done: 0, total: 0 });

  const draw = useCallback(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const { cell, dpr } = metrics.current;
    const css = getComputedStyle(document.documentElement);
    const snow = css.getPropertyValue('--color-snow').trim();
    const coal = css.getPropertyValue('--color-coal').trim();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    let done = 0;
    let total = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (!inside.current[i]) continue;
        total++;
        const picked = yarns[grid.current[i]!];
        if (picked) done++;
        const x = c * cell;
        const y = r * cell;
        const pad = cell * 0.08;
        ctx.fillStyle = picked?.hex ?? snow;
        ctx.beginPath();
        ctx.roundRect(x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.28);
        ctx.fill();
        ctx.strokeStyle = picked && isDark(picked.hex) ? snow : coal;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = Math.max(1, cell * 0.07);
        ctx.lineCap = 'round';
        const u = cell * 0.17;
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        ctx.beginPath();
        ctx.moveTo(cx - u, cy - u);
        ctx.lineTo(cx + u, cy + u);
        ctx.moveTo(cx + u, cy - u);
        ctx.lineTo(cx - u, cy + u);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    setCounts((prev) => (prev.done === done && prev.total === total ? prev : { done, total }));
  }, [yarns]);

  useEffect(() => {
    const cv = canvas.current;
    const holder = cv?.parentElement;
    if (!cv || !holder) return;
    inside.current = sweaterCells();
    grid.current = seedGrid(inside.current);
    // The observer fires once on observe, which performs the first measure and draw.
    const observer = new ResizeObserver(() => {
      const width = holder.clientWidth;
      const cell = width / COLS;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      metrics.current = { cell, dpr };
      cv.width = width * dpr;
      cv.height = cell * ROWS * dpr;
      cv.style.height = `${cell * ROWS}px`;
      draw();
    });
    observer.observe(holder);
    return () => observer.disconnect();
  }, [draw]);

  const paint = (e: PointerEvent<HTMLCanvasElement>) => {
    const { cell } = metrics.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) / cell);
    const row = Math.floor((e.clientY - rect.top) / cell);
    for (let dy = -1; dy <= 0; dy++) {
      for (let dx = -1; dx <= 0; dx++) {
        const c = col + dx;
        const r = row + dy;
        if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
        const i = r * COLS + c;
        if (inside.current[i]) grid.current[i] = yarn;
      }
    }
    draw();
  };

  const reset = () => {
    grid.current = seedGrid(inside.current);
    draw();
  };

  return (
    <div className="grid gap-3.5">
      <canvas
        ref={canvas}
        aria-label={canvasLabel}
        role="img"
        className="block w-full cursor-crosshair touch-none rounded-[20px] bg-[color-mix(in_oklab,var(--color-coal)_88%,var(--color-snow))]"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          paint(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) paint(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-[18px] gap-y-2.5">
        <div className="flex gap-2" role="group" aria-label={groupLabel}>
          {yarns.map((y, i) => (
            <button
              key={y.id}
              type="button"
              aria-label={y.label}
              aria-pressed={i === yarn}
              onClick={() => setYarn(i)}
              style={{ backgroundColor: y.hex }}
              className="size-8 rounded-full border-0 shadow-[inset_0_0_0_1px_rgb(255_255_255/.2)] aria-pressed:outline-2 aria-pressed:outline-offset-[3px] aria-pressed:outline-snow"
            />
          ))}
        </div>
        <span className="font-mono text-xs text-snow/65 tabular-nums [unicode-bidi:plaintext]">{formatCount(counts.done, counts.total)}</span>
        <button
          type="button"
          onClick={reset}
          className="rounded-full border-[1.5px] border-dashed border-snow/60 bg-transparent px-3.5 py-[7px] text-[.85rem] text-snow hover:border-solid"
        >
          {resetLabel}
        </button>
      </div>
    </div>
  );
}
