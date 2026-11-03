'use client';

import { useEffect, useRef } from 'react';
import type { PanelId, StitchDesign } from '@nexs/stitch';
import { drawPanel, readTheme } from '@/lib/studio/draw';
import { fitView } from '@/lib/studio/view';

const SIZE = 52;

/** A tiny live picture of one panel, redrawn whenever the design changes. */
export function PanelThumb({ design, panelId, hexOf }: { design: StitchDesign; panelId: PanelId; hexOf: (yarnId: string) => string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    const panel = design.panels.find((p) => p.id === panelId);
    if (!element || !ctx || !panel) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    element.width = SIZE * dpr;
    element.height = SIZE * dpr;
    const size = { width: SIZE, height: SIZE };
    drawPanel({
      ctx,
      size,
      dpr,
      panel,
      fills: design.palette.map(hexOf),
      view: fitView(panel.cols, panel.rows, size, 0, 3),
      mode: 'colour',
      theme: readTheme(),
    });
  }, [design, panelId, hexOf]);

  return <canvas ref={canvas} aria-hidden="true" style={{ width: SIZE, height: SIZE }} className="block flex-none" />;
}
