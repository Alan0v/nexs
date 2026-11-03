import { useMemo, useState } from 'react';
import type { PanelId, Patch, StitchDesign, StitchType } from '@nexs/stitch';
import type { Tool } from '@/lib/studio/canvas-controller';
import type { StampChoice } from '@/lib/studio/ai-motifs';
import type { TileMode } from '@/lib/studio/motifs';

export type Highlight = { key: string; panelId: PanelId; rows: number[] };

/**
 * The editor's own choices: tool, brush, stitch, yarn, view and so on. They are the shopper's
 * working state for this visit, not part of the design, so they are not saved with the draft.
 */
export function useEditorTools(design: StitchDesign, firstYarn: string) {
  const [tool, setTool] = useState<Tool>('brush');
  const [brushSize, setBrushSize] = useState(1);
  const [mirror, setMirror] = useState(false);
  const [stitch, setStitch] = useState<StitchType>('sc');
  // Start painting in a yarn other than the base, so the first stroke visibly does something.
  const [yarn, setYarn] = useState(firstYarn);
  const [paintStitch, setPaintStitch] = useState(true);
  const [paintYarn, setPaintYarn] = useState(true);
  const [mode, setMode] = useState<'colour' | 'chart'>('colour');
  const [motifId, setMotifId] = useState<StampChoice>('stripes');
  const [tile, setTile] = useState<TileMode>('none');
  const [panelChoice, setPanelId] = useState<PanelId>(design.panels[0]!.id);
  const [highlight, setHighlight] = useState<Highlight | null>(null);

  // A rebuilt design may not have the panel that was open.
  const panelId = design.panels.some((p) => p.id === panelChoice) ? panelChoice : design.panels[0]!.id;

  const patch = useMemo<Patch>(
    () => ({ ...(paintStitch ? { stitch } : {}), ...(paintYarn ? { yarn } : {}) }),
    [paintStitch, paintYarn, stitch, yarn],
  );

  return {
    tool,
    setTool,
    brushSize,
    setBrushSize,
    mirror,
    setMirror,
    stitch,
    setStitch,
    yarn,
    setYarn,
    paintStitch,
    setPaintStitch,
    paintYarn,
    setPaintYarn,
    mode,
    setMode,
    motifId,
    setMotifId,
    tile,
    setTile,
    panelId,
    setPanelId,
    highlight,
    setHighlight,
    patch,
  };
}

export type EditorTools = ReturnType<typeof useEditorTools>;
