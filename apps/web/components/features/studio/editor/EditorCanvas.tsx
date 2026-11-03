'use client';

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import type { Edit, Motif, PanelId, Patch, StitchDesign, StitchType } from '@nexs/stitch';
import { CanvasController, type Tool } from '@/lib/studio/canvas-controller';
import type { TileMode } from '@/lib/studio/motifs';
import type { Cell } from '@/lib/studio/view';

export type CanvasHandle = { zoomBy: (factor: number) => void; fit: () => void };

type Props = {
  ref?: Ref<CanvasHandle>;
  design: StitchDesign;
  panelId: PanelId;
  mode: 'colour' | 'chart';
  tool: Tool;
  brushSize: number;
  mirror: boolean;
  patch: Patch;
  motif: Motif;
  tile: TileMode;
  highlightRows: readonly number[];
  hexOf: (yarnId: string) => string;
  label: string;
  describedBy: string;
  onCommit: (design: StitchDesign, edit: Edit) => void;
  onPick: (picked: { stitch: StitchType; yarn: string }) => void;
  onTool: (tool: Tool) => void;
  onCursor: (cell: Cell | null) => void;
};

/**
 * The garment canvas. A thin shell: the controller owns drawing and input (see
 * `CanvasController`); this component creates it, hands it the latest props and lays out the
 * element. It stays left-to-right in every language, because the garment is a drawing.
 */
export function EditorCanvas({ ref, label, describedBy, onCommit, onPick, onTool, onCursor, ...config }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<CanvasController | null>(null);
  const callbacks = useRef({ onCommit, onPick, onTool, onCursor });

  useEffect(() => {
    callbacks.current = { onCommit, onPick, onTool, onCursor };
  });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const next = new CanvasController(element, {
      commit: (design, edit) => callbacks.current.onCommit(design, edit),
      pick: (picked) => callbacks.current.onPick(picked),
      setTool: (tool) => callbacks.current.onTool(tool),
      cursorMoved: (cell) => callbacks.current.onCursor(cell),
    });
    controller.current = next;
    return () => {
      next.destroy();
      controller.current = null;
    };
  }, []);

  const { design, panelId, mode, tool, brushSize, mirror, patch, motif, tile, highlightRows, hexOf } = config;
  useEffect(() => {
    controller.current?.setConfig({ design, panelId, mode, tool, brushSize, mirror, patch, motif, tile, highlightRows, hexOf });
  }, [design, panelId, mode, tool, brushSize, mirror, patch, motif, tile, highlightRows, hexOf]);

  useImperativeHandle(ref, () => ({ zoomBy: (factor) => controller.current?.zoomBy(factor), fit: () => controller.current?.fit() }), []);

  return (
    <div dir="ltr" className="relative h-[clamp(340px,64vh,640px)] overflow-hidden rounded-[20px] bg-[color-mix(in_oklab,var(--color-coal)_9%,var(--color-snow))] shadow-[inset_0_0_0_1.5px_var(--color-line)]">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="application"
        aria-label={label}
        aria-describedby={describedBy}
        data-testid="stitch-canvas"
        className="absolute inset-0 block size-full touch-none outline-offset-[-4px]"
      />
    </div>
  );
}
