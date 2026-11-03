import {
  brush,
  fill,
  paint,
  stamp,
  Stroke,
  type Edit,
  type Motif,
  type Panel,
  type PanelId,
  type Patch,
  type Result,
  type StitchDesign,
  type StitchType,
} from '@nexs/stitch';
import { drawPanel, readTheme, type Theme } from './draw';
import type { TileMode } from './motifs';
import {
  GUTTER_CELLS,
  cellAt,
  fitView,
  keepInReach,
  lineBetween,
  revealCell,
  zoomAt,
  type Cell,
  type Size,
  type View,
} from './view';

export type Tool = 'brush' | 'fill' | 'pick' | 'stamp' | 'hand';

export type CanvasConfig = {
  design: StitchDesign;
  panelId: PanelId;
  mode: 'colour' | 'chart';
  tool: Tool;
  brushSize: number;
  mirror: boolean;
  patch: Patch;
  motif: Motif;
  tile: TileMode;
  /** 0-based rows to flag. */
  highlightRows: readonly number[];
  hexOf: (yarnId: string) => string;
};

export type CanvasHooks = {
  /** A finished edit: a whole drag, or one fill, stamp or keyboard stroke. */
  commit: (design: StitchDesign, edit: Edit) => void;
  pick: (picked: { stitch: StitchType; yarn: string }) => void;
  setTool: (tool: Tool) => void;
  /** The keyboard cursor moved (null when it left the canvas), so the page can describe the stitch. */
  cursorMoved: (cell: Cell | null) => void;
};

const ZOOM_STEP = 1.25;
const TOOL_KEYS: Record<string, Tool> = { b: 'brush', f: 'fill', i: 'pick', s: 'stamp', h: 'hand' };

/**
 * Everything interactive about the editor canvas: drawing, pan and zoom, the pointer, touch and
 * keyboard tools. It lives outside React because a drag produces dozens of events a second; the
 * working design and the view are plain fields, and a frame is drawn only when one changed.
 */
export class CanvasController {
  private config: CanvasConfig | null = null;
  /** The design including the stroke in progress; committed to the page when the stroke ends. */
  private working: StitchDesign | null = null;
  private view: View = { scale: 10, tx: 0, ty: 0 };
  private size: Size = { width: 0, height: 0 };
  private dpr = 1;
  /** Follow the canvas size with a fresh fit, until the shopper zooms or pans themselves. */
  private fitted = true;
  /** Which panel and grid size is on screen; a different one is fitted afresh. */
  private gridKey = '';

  private hover: Cell | null = null;
  private cursor: Cell | null = null;
  private source: 'pointer' | 'keyboard' = 'keyboard';
  private focused = false;
  private spaceHeld = false;

  private readonly pointers = new Map<number, { x: number; y: number }>();
  private stroke: { strokes: Stroke; last: Cell } | null = null;
  private pan: { x: number; y: number; view: View } | null = null;
  private pinch: { dist: number; mid: { x: number; y: number }; view: View } | null = null;

  private frame = 0;
  private readonly theme: Theme;
  private readonly observer: ResizeObserver;
  private readonly cleanup: (() => void)[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    public hooks: CanvasHooks,
  ) {
    this.theme = readTheme();

    this.listen(canvas, 'pointerdown', this.onPointerDown);
    this.listen(canvas, 'pointermove', this.onPointerMove);
    this.listen(canvas, 'pointerup', this.onPointerEnd);
    this.listen(canvas, 'pointercancel', this.onPointerEnd);
    this.listen(canvas, 'pointerleave', this.onPointerLeave);
    this.listen(canvas, 'keydown', this.onKeyDown);
    this.listen(canvas, 'keyup', this.onKeyUp);
    this.listen(canvas, 'focus', this.onFocus);
    this.listen(canvas, 'blur', this.onBlur);
    // Not passive: Ctrl + wheel (and a trackpad pinch) must not zoom the whole page.
    this.listen(canvas, 'wheel', this.onWheel, { passive: false });

    this.observer = new ResizeObserver(() => this.measure());
    if (canvas.parentElement) this.observer.observe(canvas.parentElement);
  }

  setConfig(config: CanvasConfig) {
    const panel = config.design.panels.find((p) => p.id === config.panelId);
    if (!panel) return;
    // A stroke owns the design until it ends; the page gets it back through `commit`.
    if (!this.stroke) this.working = config.design;
    const modeChanged = this.config !== null && this.config.mode !== config.mode;
    this.config = config;

    const key = `${config.panelId}:${panel.cols}x${panel.rows}`;
    if (key !== this.gridKey) {
      this.gridKey = key;
      this.cursor = null;
      this.fit();
    } else if (modeChanged && this.fitted) {
      this.fit();
    }
    this.canvas.style.cursor = this.pointerStyle();
    this.requestDraw();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    for (const off of this.cleanup) off();
  }

  zoomBy(factor: number) {
    this.zoom(factor, this.size.width / 2, this.size.height / 2);
  }

  fit() {
    const panel = this.panel();
    if (!panel || !this.size.width) return;
    this.view = fitView(panel.cols, panel.rows, this.size, this.config?.mode === 'chart' ? GUTTER_CELLS : 0);
    this.fitted = true;
    this.requestDraw();
  }

  // ---- geometry -----------------------------------------------------------------------------

  private panel(): Panel | undefined {
    return this.working?.panels.find((p) => p.id === this.config?.panelId);
  }

  private listen<K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ) {
    target.addEventListener(type, handler, options);
    this.cleanup.push(() => target.removeEventListener(type, handler, options));
  }

  private measure() {
    const holder = this.canvas.parentElement;
    if (!holder) return;
    const width = Math.max(1, Math.round(holder.clientWidth));
    const height = Math.max(1, Math.round(holder.clientHeight));
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.size = { width, height };
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    const panel = this.panel();
    if (panel) {
      if (this.fitted) this.fit();
      else this.view = keepInReach(this.view, panel.cols, panel.rows, this.size);
    }
    this.requestDraw();
  }

  private point(event: { clientX: number; clientY: number }) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private cellOf(p: { x: number; y: number }): Cell {
    return cellAt(this.view, this.panel()?.rows ?? 0, p.x, p.y);
  }

  private zoom(factor: number, px: number, py: number) {
    const panel = this.panel();
    if (!panel) return;
    this.view = keepInReach(zoomAt(this.view, factor, px, py), panel.cols, panel.rows, this.size);
    this.fitted = false;
    this.requestDraw();
  }

  private pointerStyle() {
    if (this.pan) return 'grabbing';
    if (this.spaceHeld || this.config?.tool === 'hand') return 'grab';
    return 'crosshair';
  }

  // ---- pointer ------------------------------------------------------------------------------

  private onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 1) return;
    this.canvas.setPointerCapture(event.pointerId);
    const p = this.point(event);
    this.pointers.set(event.pointerId, p);
    this.source = 'pointer';

    if (this.pointers.size >= 2) {
      // A second finger means pan and zoom, so undo whatever the first one started painting.
      this.abortStroke();
      this.pan = null;
      this.startPinch();
      return;
    }
    if (event.button === 1 || this.spaceHeld || this.config?.tool === 'hand') {
      event.preventDefault();
      this.pan = { x: p.x, y: p.y, view: this.view };
      this.canvas.style.cursor = this.pointerStyle();
      return;
    }
    this.hover = this.cellOf(p);
    this.begin(this.hover);
  };

  private onPointerMove = (event: PointerEvent) => {
    const p = this.point(event);
    if (!this.pointers.has(event.pointerId)) {
      const cell = this.cellOf(p);
      if (!this.hover || this.hover[0] !== cell[0] || this.hover[1] !== cell[1]) {
        this.hover = cell;
        if (this.source === 'pointer') this.requestDraw();
      }
      return;
    }
    this.pointers.set(event.pointerId, p);

    if (this.pinch && this.pointers.size >= 2) {
      this.movePinch();
    } else if (this.pan) {
      const panel = this.panel();
      if (!panel) return;
      this.view = keepInReach(
        { ...this.pan.view, tx: this.pan.view.tx + p.x - this.pan.x, ty: this.pan.view.ty + p.y - this.pan.y },
        panel.cols,
        panel.rows,
        this.size,
      );
      this.fitted = false;
      this.requestDraw();
    } else if (this.stroke) {
      const cell = this.cellOf(p);
      this.hover = cell;
      if (cell[0] !== this.stroke.last[0] || cell[1] !== this.stroke.last[1]) {
        this.paintCells(lineBetween(this.stroke.last, cell).slice(1));
        this.stroke.last = cell;
      }
    }
  };

  private onPointerEnd = (event: PointerEvent) => {
    if (!this.pointers.delete(event.pointerId)) return;
    if (this.pointers.size < 2) this.pinch = null;
    if (this.pointers.size === 0) {
      this.pan = null;
      this.finishStroke();
      this.canvas.style.cursor = this.pointerStyle();
    }
  };

  private onPointerLeave = () => {
    if (this.pointers.size) return;
    this.hover = null;
    this.requestDraw();
  };

  private onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const p = this.point(event);
    // Line-based wheels report small deltas; pixel-based trackpads report large ones.
    this.zoom(Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.05 : 0.0022)), p.x, p.y);
  };

  private startPinch() {
    const [a, b] = [...this.pointers.values()];
    if (!a || !b) return;
    this.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: this.view };
  }

  private movePinch() {
    const panel = this.panel();
    const [a, b] = [...this.pointers.values()];
    if (!this.pinch || !panel || !a || !b) return;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const zoomed = zoomAt(this.pinch.view, (Math.hypot(a.x - b.x, a.y - b.y) || 1) / this.pinch.dist, this.pinch.mid.x, this.pinch.mid.y);
    this.view = keepInReach(
      { ...zoomed, tx: zoomed.tx + mid.x - this.pinch.mid.x, ty: zoomed.ty + mid.y - this.pinch.mid.y },
      panel.cols,
      panel.rows,
      this.size,
    );
    this.fitted = false;
    this.requestDraw();
  }

  // ---- tools --------------------------------------------------------------------------------

  /** What a pointer-down (or the keyboard) does with the current tool at one stitch. */
  private begin(cell: Cell) {
    const config = this.config;
    if (!config || !this.working) return;
    if (config.tool === 'brush') {
      this.stroke = { strokes: new Stroke(), last: cell };
      this.paintCells([cell]);
    } else if (config.tool === 'fill') {
      this.commitNow(fill(this.working, config.panelId, cell, config.patch));
    } else if (config.tool === 'pick') {
      const picked = this.working.cell(config.panelId, cell[0], cell[1]);
      if (picked) this.hooks.pick(picked);
    } else if (config.tool === 'stamp') {
      this.commitNow(
        stamp(this.working, config.panelId, config.motif, [cell[0] - Math.floor(config.motif.cols / 2), cell[1] - Math.floor(config.motif.rows / 2)], config.tile),
      );
    }
  }

  private paintCells(cells: readonly Cell[]) {
    const { config, working } = this;
    const panel = this.panel();
    if (!config || !working || !panel || !this.stroke) return;
    const coords = cells.flatMap((cell) => brush(panel, cell, config.brushSize, config.mirror));
    const result = paint(working, config.panelId, coords, config.patch);
    this.working = result.design;
    this.stroke.strokes.add(result.edit);
    this.requestDraw();
  }

  private finishStroke() {
    if (!this.stroke) return;
    const edit = this.stroke.strokes.toEdit();
    this.stroke = null;
    if (edit.parts.length && this.working) this.hooks.commit(this.working, edit);
    // Nothing changed (or the page rejected it): fall back to the page's design.
    else if (this.config) this.working = this.config.design;
    this.requestDraw();
  }

  private abortStroke() {
    if (!this.stroke) return;
    this.stroke = null;
    if (this.config) this.working = this.config.design;
    this.requestDraw();
  }

  private commitNow({ design, edit }: Result) {
    if (!edit.parts.length) return;
    this.working = design;
    this.hooks.commit(design, edit);
  }

  // ---- keyboard -----------------------------------------------------------------------------

  private onFocus = () => {
    this.focused = true;
    if (this.source === 'keyboard') this.ensureCursor();
    this.requestDraw();
  };

  private onBlur = () => {
    this.focused = false;
    this.spaceHeld = false;
    this.requestDraw();
  };

  private onKeyDown = (event: KeyboardEvent) => {
    // Ctrl/Cmd shortcuts (undo, redo) belong to the page.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? 5 : 1;
    switch (event.key) {
      case 'ArrowLeft':
        return this.moveCursor(event, -step, 0);
      case 'ArrowRight':
        return this.moveCursor(event, step, 0);
      case 'ArrowUp':
        return this.moveCursor(event, 0, step);
      case 'ArrowDown':
        return this.moveCursor(event, 0, -step);
      case 'Enter':
        event.preventDefault();
        return this.applyAtCursor();
      case ' ':
        event.preventDefault();
        if (this.source === 'keyboard') return this.applyAtCursor();
        this.spaceHeld = true;
        this.canvas.style.cursor = this.pointerStyle();
        return;
      case '+':
      case '=':
        return this.zoomBy(ZOOM_STEP);
      case '-':
        return this.zoomBy(1 / ZOOM_STEP);
      case '0':
        return this.fit();
      default: {
        const tool = TOOL_KEYS[event.key.toLowerCase()];
        if (tool) this.hooks.setTool(tool);
      }
    }
  };

  private onKeyUp = (event: KeyboardEvent) => {
    if (event.key !== ' ') return;
    this.spaceHeld = false;
    this.canvas.style.cursor = this.pointerStyle();
  };

  private ensureCursor(): Cell | null {
    const panel = this.panel();
    if (!panel) return null;
    if (!this.cursor) {
      this.cursor = [Math.floor(panel.cols / 2), Math.floor(panel.rows / 2)];
      this.hooks.cursorMoved(this.cursor);
    }
    return this.cursor;
  }

  private moveCursor(event: KeyboardEvent, dc: number, dr: number) {
    event.preventDefault();
    const panel = this.panel();
    this.source = 'keyboard';
    const from = this.ensureCursor();
    if (!panel || !from) return;
    const next: Cell = [Math.min(panel.cols - 1, Math.max(0, from[0] + dc)), Math.min(panel.rows - 1, Math.max(0, from[1] + dr))];
    this.cursor = next;
    const revealed = revealCell(this.view, panel.rows, next, this.size);
    if (revealed.tx !== this.view.tx || revealed.ty !== this.view.ty) {
      this.view = revealed;
      this.fitted = false;
    }
    this.hooks.cursorMoved(next);
    this.requestDraw();
  }

  /** The keyboard's version of a click: one undo step per key press. */
  private applyAtCursor() {
    this.source = 'keyboard';
    const cell = this.ensureCursor();
    if (!cell) return;
    if (this.config?.tool === 'brush') {
      const { config, working } = this;
      const panel = this.panel();
      if (!config || !working || !panel) return;
      this.commitNow(paint(working, config.panelId, brush(panel, cell, config.brushSize, config.mirror), config.patch));
    } else {
      this.begin(cell);
    }
    this.requestDraw();
  }

  // ---- drawing ------------------------------------------------------------------------------

  private requestDraw() {
    if (!this.frame) this.frame = requestAnimationFrame(this.draw);
  }

  /** The stitches to outline: what the brush will cover, or what a click would stamp. */
  private outline(): Cell[] {
    const { config } = this;
    const panel = this.panel();
    if (!config || !panel) return [];
    const keyboard = this.source === 'keyboard';
    const cell = keyboard ? (this.focused ? this.cursor : null) : this.hover;
    if (!cell || config.tool === 'hand' || (!keyboard && this.pan)) return [];
    if (config.tool === 'brush') return brush(panel, cell, config.brushSize, config.mirror);
    if (config.tool === 'stamp' && config.tile === 'none') {
      const at: Cell = [cell[0] - Math.floor(config.motif.cols / 2), cell[1] - Math.floor(config.motif.rows / 2)];
      const covered: Cell[] = [];
      config.motif.cells.forEach((patch, i) => {
        if (patch) covered.push([at[0] + (i % config.motif.cols), at[1] + Math.floor(i / config.motif.cols)]);
      });
      return covered;
    }
    return [cell];
  }

  private draw = () => {
    this.frame = 0;
    const ctx = this.canvas.getContext('2d');
    const panel = this.panel();
    const { config, working } = this;
    if (!ctx || !panel || !config || !working || !this.size.width) return;
    drawPanel({
      ctx,
      size: this.size,
      dpr: this.dpr,
      panel,
      fills: working.palette.map(config.hexOf),
      view: this.view,
      mode: config.mode,
      theme: this.theme,
      highlightRows: config.highlightRows,
      outline: this.outline(),
      mirrorGuide: config.mirror && config.tool === 'brush',
    });
    this.canvas.dataset.scale = this.view.scale.toFixed(2);
  };
}
