'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { BrushIcon, FillIcon, FitIcon, HandIcon, MirrorIcon, PickIcon, RedoIcon, StampIcon, UndoIcon, ZoomInIcon, ZoomOutIcon } from '@/components/ui/icons';
import { cn } from '@/lib/cn';
import type { Tool } from '@/lib/studio/canvas-controller';

const TOOLS: { id: Tool; icon: ReactNode; key: string }[] = [
  { id: 'brush', icon: <BrushIcon />, key: 'B' },
  { id: 'fill', icon: <FillIcon />, key: 'F' },
  { id: 'pick', icon: <PickIcon />, key: 'I' },
  { id: 'stamp', icon: <StampIcon />, key: 'S' },
  { id: 'hand', icon: <HandIcon />, key: 'H' },
];

const BRUSH_SIZES = [1, 3, 5];

const button =
  'inline-grid size-[42px] flex-none place-items-center rounded-full border-[1.5px] border-transparent bg-transparent hover:bg-sunk disabled:pointer-events-none disabled:opacity-35 aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow';

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5 rounded-full border-[1.5px] border-dashed border-coal/35 p-0.5">
      {children}
    </div>
  );
}

type Props = {
  tool: Tool;
  onTool: (tool: Tool) => void;
  brushSize: number;
  onBrushSize: (size: number) => void;
  mirror: boolean;
  onMirror: (on: boolean) => void;
  mode: 'colour' | 'chart';
  onMode: (mode: 'colour' | 'chart') => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onZoom: (factor: number) => void;
  onFit: () => void;
};

/** Tools, brush options, undo/redo, zoom and the colour/chart switch. Every control is a real button. */
export function Toolbar(p: Props) {
  const t = useTranslations('editor');
  const brush = p.tool === 'brush';

  return (
    <div role="toolbar" aria-label={t('toolbar')} className="flex flex-wrap items-center gap-2">
      <Group label={t('toolbar')}>
        {TOOLS.map(({ id, icon, key }) => (
          <button
            key={id}
            type="button"
            aria-pressed={p.tool === id}
            aria-keyshortcuts={key}
            title={`${t(`tools.${id}`)} (${key})`}
            aria-label={t(`tools.${id}`)}
            data-testid={`tool-${id}`}
            onClick={() => p.onTool(id)}
            className={button}
          >
            {icon}
          </button>
        ))}
      </Group>

      <Group label={t('brushSize')}>
        {BRUSH_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            disabled={!brush}
            aria-pressed={p.brushSize === size}
            aria-label={t('sizeOption', { count: size })}
            title={t('sizeOption', { count: size })}
            data-testid={`brush-${size}`}
            onClick={() => p.onBrushSize(size)}
            className={cn(button, 'text-[.9rem] font-bold tabular-nums')}
          >
            {size}
          </button>
        ))}
        <button
          type="button"
          disabled={!brush}
          aria-pressed={p.mirror}
          aria-label={t('mirror')}
          title={`${t('mirror')}: ${t('mirrorHint')}`}
          data-testid="tool-mirror"
          onClick={() => p.onMirror(!p.mirror)}
          className={button}
        >
          <MirrorIcon />
        </button>
      </Group>

      <Group label={t('undo')}>
        <button type="button" disabled={!p.canUndo} aria-label={t('undo')} title={`${t('undo')} (Ctrl+Z)`} data-testid="undo" onClick={p.onUndo} className={button}>
          <UndoIcon />
        </button>
        <button type="button" disabled={!p.canRedo} aria-label={t('redo')} title={`${t('redo')} (Ctrl+Shift+Z)`} data-testid="redo" onClick={p.onRedo} className={button}>
          <RedoIcon />
        </button>
      </Group>

      <Group label={t('zoomFit')}>
        <button type="button" aria-label={t('zoomOut')} title={t('zoomOut')} data-testid="zoom-out" onClick={() => p.onZoom(1 / 1.25)} className={button}>
          <ZoomOutIcon />
        </button>
        <button type="button" aria-label={t('zoomIn')} title={t('zoomIn')} data-testid="zoom-in" onClick={() => p.onZoom(1.25)} className={button}>
          <ZoomInIcon />
        </button>
        <button type="button" aria-label={t('zoomFit')} title={t('zoomFit')} data-testid="zoom-fit" onClick={p.onFit} className={button}>
          <FitIcon />
        </button>
      </Group>

      <Group label={t('view')}>
        {(['colour', 'chart'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={p.mode === mode}
            data-testid={`view-${mode}`}
            onClick={() => p.onMode(mode)}
            className="rounded-full border-[1.5px] border-transparent bg-transparent px-3.5 py-2 text-[.9rem] font-semibold hover:bg-sunk aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow"
          >
            {t(`views.${mode}`)}
          </button>
        ))}
      </Group>
    </div>
  );
}
