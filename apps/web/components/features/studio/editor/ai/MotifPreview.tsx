'use client';

import { useEffect, useRef } from 'react';
import type { Motif } from '@nexs/stitch';
import { useShop } from '@/components/features/shop/ShopProvider';
import { drawMotifPreview, previewCellSize } from '@/lib/studio/draw-motif';
import { readTheme } from '@/lib/studio/draw';

const FALLBACK_HEX = '#9ca3af';

type Props = {
  motif: Motif;
  /** Accessible name. Omit when the motif is named by text beside it (the canvas is then hidden from assistive tech). */
  label?: string;
  /** The largest size, in CSS pixels, the preview may take. */
  box?: { width: number; height: number };
};

/** A motif drawn in the yarns' colours, with chart symbols once the stitches are large enough. */
export function MotifPreview({ motif, label, box }: Props) {
  const { yarnById } = useShop();
  const canvas = useRef<HTMLCanvasElement>(null);
  const cell = previewCellSize(motif, box?.width, box?.height);
  const width = motif.cols * cell;
  const height = motif.rows * cell;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const dpr = window.devicePixelRatio || 1;
    // Sized here, not as attributes: the pixel ratio is only known in the browser.
    element.width = Math.round(width * dpr);
    element.height = Math.round(height * dpr);
    const ctx = element.getContext('2d');
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    const paper = css.getPropertyValue('--color-snow').trim() || '#f3f4f6';
    drawMotifPreview(ctx, motif, cell, dpr, (id) => yarnById.get(id)?.hex ?? FALLBACK_HEX, { ink: readTheme().ink, paper });
  }, [motif, cell, width, height, yarnById]);

  return (
    // The garment is a drawing, so the motif keeps its left-to-right layout in every language.
    <canvas
      ref={canvas}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-testid="ai-preview"
      className="block h-auto max-w-full rounded-lg"
      style={{ width }}
    />
  );
}
