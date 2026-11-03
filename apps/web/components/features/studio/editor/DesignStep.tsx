'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { localize } from '@nexs/core';
import type { LocaleCode } from '@nexs/config';
import type { StitchDesign } from '@nexs/stitch';
import { useShop } from '@/components/features/shop/ShopProvider';
import { StepNav } from '@/components/features/studio/flow/StepNav';
import { formatCount } from '@/lib/format';
import { useStudioStore } from '@/lib/stores/studio-store';
import { aiIdOf, type StampChoice } from '@/lib/studio/ai-motifs';
import type { TileMode } from '@/lib/studio/motifs';
import type { PatternMode } from '@/lib/studio/pattern-mode';
import { needsMeasurements } from '@/lib/studio/steps';
import type { Cell } from '@/lib/studio/view';
import { AiPatternPanel } from './ai/AiPatternPanel';
import { ExternalPatternPanel } from './ai/external/ExternalPatternPanel';
import { AnalysisPanel } from './AnalysisPanel';
import { EditorCanvas, type CanvasHandle } from './EditorCanvas';
import { PanelTabs } from './PanelTabs';
import { Pickers } from './Pickers';
import { ReplaceColour } from './ReplaceColour';
import { StampOptions } from './StampOptions';
import { Toolbar } from './Toolbar';
import { useEditorTools } from './use-editor-tools';
import { useStampMotif } from './use-stamp-motif';

const FALLBACK_HEX = '#9ca3af';
const NO_ROWS: readonly number[] = [];

/** Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y, unless the shopper is typing in a field. */
function useUndoShortcuts(undo: () => void, redo: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === 'y') {
        event.preventDefault();
        redo();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [undo, redo]);
}

export function DesignStep({ patternMode }: { patternMode: PatternMode }) {
  const design = useStudioStore((s) => s.design);
  return design ? <DesignEditor design={design} patternMode={patternMode} /> : null;
}

/** The design step: panel tabs and canvas on one side, tools, yarn and analysis on the other. */
function DesignEditor({ design, patternMode }: { design: StitchDesign; patternMode: PatternMode }) {
  const t = useTranslations('editor');
  const stitches = useTranslations('stitches');
  const panelNames = useTranslations('panels');
  const locale = useLocale() as LocaleCode;
  const { yarns, yarnById } = useShop();

  const templateId = useStudioStore((s) => s.templateId);
  const canUndo = useStudioStore((s) => s.canUndo);
  const canRedo = useStudioStore((s) => s.canRedo);
  const commit = useStudioStore((s) => s.commit);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const setStep = useStudioStore((s) => s.setStep);
  const aiMotifs = useStudioStore((s) => s.aiMotifs);

  const hexOf = useCallback((id: string) => yarnById.get(id)?.hex ?? FALLBACK_HEX, [yarnById]);
  const base = design.palette[0]!;
  const tools = useEditorTools(design, yarns.find((y) => y.id !== base)?.id ?? base);
  // Both AI panels end the same way: the new motif becomes the stamp, with the repeat it was designed for.
  const stampGenerated = (choice: StampChoice, tile: TileMode) => {
    tools.setMotifId(choice);
    tools.setTile(tile);
    tools.setTool('stamp');
  };
  const canvas = useRef<CanvasHandle>(null);
  const [cursorText, setCursorText] = useState('');
  useUndoShortcuts(undo, redo);

  const { panelId, setStitch, setYarn, setPaintStitch, setPaintYarn, setPanelId, setHighlight } = tools;
  const panel = design.panel(panelId);
  const yarnIds = useMemo(() => yarns.map((y) => y.id), [yarns]);
  const stampedMotifs = useMemo(() => aiMotifs.filter((m) => m.stamped), [aiMotifs]);
  const { choice: stampChoice, motif } = useStampMotif(tools.motifId, tools.patch, aiMotifs, yarnIds);
  const highlightRows = tools.highlight?.panelId === panelId ? tools.highlight.rows : NO_ROWS;
  const count = (n: number) => formatCount(n, locale);

  const describeCursor = (cell: Cell | null) => {
    if (!cell) return setCursorText('');
    const found = design.cell(panelId, cell[0], cell[1]);
    const where = { row: count(cell[1] + 1), col: count(cell[0] + 1) };
    setCursorText(
      found
        ? t('cursorAt', { ...where, stitch: stitches(found.stitch), yarn: localize(yarnById.get(found.yarn)?.name ?? { en: found.yarn }, locale) })
        : t('cursorOutside', where),
    );
  };

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-6 max-[1000px]:grid-cols-1">
        {/* The tools column is long; keep the canvas in view while scrolling it, so a stamp can be placed right away. */}
        <div className="grid min-w-0 gap-3 min-[1001px]:sticky min-[1001px]:top-[84px] min-[1001px]:self-start">
          <PanelTabs design={design} value={panelId} onChange={setPanelId} hexOf={hexOf} />
          <Toolbar
            tool={tools.tool}
            onTool={tools.setTool}
            brushSize={tools.brushSize}
            onBrushSize={tools.setBrushSize}
            mirror={tools.mirror}
            onMirror={tools.setMirror}
            mode={tools.mode}
            onMode={tools.setMode}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={undo}
            onRedo={redo}
            onZoom={(factor) => canvas.current?.zoomBy(factor)}
            onFit={() => canvas.current?.fit()}
          />
          <EditorCanvas
            ref={canvas}
            design={design}
            panelId={panelId}
            mode={tools.mode}
            tool={tools.tool}
            brushSize={tools.brushSize}
            mirror={tools.mirror}
            patch={tools.patch}
            motif={motif}
            tile={tools.tile}
            highlightRows={highlightRows}
            hexOf={hexOf}
            label={t('canvas', { panel: panelNames(panelId), cols: count(panel.cols), rows: count(panel.rows), count: count(panel.stitchCount) })}
            describedBy="canvas-hint"
            onCommit={commit}
            onPick={(picked) => {
              setStitch(picked.stitch);
              setYarn(picked.yarn);
              setPaintStitch(true);
              setPaintYarn(true);
            }}
            onTool={tools.setTool}
            onCursor={describeCursor}
          />
          <p id="canvas-hint" className="text-[.85rem] text-muted">
            {t('canvasHint')}
          </p>
          <p role="status" aria-live="polite" className="sr-only" data-testid="cursor-info">
            {cursorText}
          </p>
        </div>

        <aside className="grid min-w-0 gap-5">
          <Pickers
            stitch={tools.stitch}
            yarn={tools.yarn}
            paintStitch={tools.paintStitch}
            paintYarn={tools.paintYarn}
            onStitch={setStitch}
            onYarn={setYarn}
            onPaintStitch={setPaintStitch}
            onPaintYarn={setPaintYarn}
          />
          {tools.tool === 'stamp' && (
            <StampOptions
              motif={stampChoice}
              tile={tools.tile}
              generated={stampedMotifs}
              onMotif={(choice) => {
                tools.setMotifId(choice);
                // A generated motif comes with the repeat it was designed for.
                const entry = aiMotifs.find((m) => m.id === aiIdOf(choice));
                if (entry) tools.setTile(entry.motif.tile);
              }}
              onTile={tools.setTile}
            />
          )}
          {patternMode === 'api' && <AiPatternPanel onStamp={stampGenerated} />}
          {patternMode === 'external' && <ExternalPatternPanel onStamp={stampGenerated} />}
          <ReplaceColour design={design} panelId={panelId} onCommit={commit} />
          <AnalysisPanel
            design={design}
            highlight={tools.highlight}
            onHighlight={(next, target) => {
              setHighlight(next);
              if (target) setPanelId(target);
            }}
          />
        </aside>
      </div>

      <StepNav onBack={() => setStep(needsMeasurements(templateId) ? 'measurements' : 'start')} onNext={() => setStep('photos')} />
    </div>
  );
}
