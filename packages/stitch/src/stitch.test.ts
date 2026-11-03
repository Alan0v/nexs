import { describe, expect, it } from 'vitest';
import {
  History,
  SIZE_PRESETS,
  StitchDesign,
  StitchError,
  Stroke,
  analyze,
  brush,
  fill,
  motifFromText,
  paint,
  panelToSvg,
  replace,
  stamp,
} from './index';

const M = SIZE_PRESETS.M;
const sweater = () => StitchDesign.create({ templateId: 'sweater', measurements: M, baseYarn: 'snow' });

describe('StitchDesign.create', () => {
  it('sizes panels from measurements and gauge', () => {
    const front = sweater().panel('front');
    // (96 / 2 + 4) cm * 16 sts / 10 cm, 60 cm * 18 rows / 10 cm
    expect(front.cols).toBe(83);
    expect(front.rows).toBe(108);
  });

  it('cuts the neckline out of the top centre but keeps the shoulders', () => {
    const d = sweater();
    const front = d.panel('front');
    const top = front.rows - 1;
    expect(front.has(Math.floor(front.cols / 2), top)).toBe(false);
    // Below the sloped shoulder line, near the side edge.
    expect(front.has(4, Math.floor(front.rows * 0.9))).toBe(true);
    expect(front.has(Math.floor(front.cols / 2), 0)).toBe(true);
  });

  it('needs the measurements its template uses', () => {
    expect(() => StitchDesign.create({ templateId: 'beanie', measurements: { chest: 96, length: 60 }, baseYarn: 'rose' })).toThrow(StitchError);
    const beanie = StitchDesign.create({ templateId: 'beanie', measurements: { chest: 96, length: 60, head: 56 }, baseYarn: 'rose' });
    expect(beanie.panels.map((p) => p.id)).toEqual(['body']);
  });
});

describe('saved format', () => {
  it('round-trips through compact data', () => {
    const { design } = paint(sweater(), 'front', [[10, 10], [11, 10]], { yarn: 'rose', stitch: 'dc' });
    const data = design.toData();
    expect(data.panels[0]!.cells.length).toBeLessThan(2000);
    const back = StitchDesign.fromData(JSON.parse(JSON.stringify(data)));
    expect(back.cell('front', 10, 10)).toEqual({ stitch: 'dc', yarn: 'rose' });
    expect(back.cell('front', 12, 10)).toEqual({ stitch: 'sc', yarn: 'snow' });
    expect(back.toData()).toEqual(data);
  });

  it('rejects cells that do not fit the panel or palette', () => {
    const data = sweater().toData();
    expect(() => StitchDesign.fromData({ ...data, panels: [{ ...data.panels[0]!, cells: '0.0*5' }] })).toThrow(StitchError);
    expect(() => StitchDesign.fromData({ ...data, panels: [{ ...data.panels[0]!, cells: data.panels[0]!.cells.replace('0.0', '0.7') }] })).toThrow(StitchError);
    expect(() => StitchDesign.fromData({ ...data, templateId: 'kimono' })).toThrow();
  });
});

describe('editing', () => {
  it('never paints outside the outline', () => {
    const d = sweater();
    const front = d.panel('front');
    const neck = [Math.floor(front.cols / 2), front.rows - 1] as const;
    expect(paint(d, 'front', [neck], { yarn: 'rose' }).edit.parts).toEqual([]);
  });

  it('mirrors a brush across the centre column', () => {
    const d = sweater();
    const coords = brush(d.panel('front'), [5, 20], 1, true);
    const { design } = paint(d, 'front', coords, { yarn: 'gold' });
    expect(design.cell('front', 5, 20)?.yarn).toBe('gold');
    expect(design.cell('front', 83 - 1 - 5, 20)?.yarn).toBe('gold');
  });

  it('fills only the connected area of the same stitch', () => {
    let d = sweater();
    // A rose line across row 30 splits the front in two.
    d = paint(d, 'front', Array.from({ length: 83 }, (_, c) => [c, 30] as const), { yarn: 'rose' }).design;
    d = fill(d, 'front', [5, 5], { yarn: 'midnight' }).design;
    expect(d.cell('front', 40, 0)?.yarn).toBe('midnight');
    expect(d.cell('front', 40, 30)?.yarn).toBe('rose');
    expect(d.cell('front', 40, 31)?.yarn).toBe('snow');
  });

  it('replaces one yarn everywhere', () => {
    const { design } = replace(sweater(), { yarn: 'snow' }, { yarn: 'coal' });
    expect(analyze(design).stats.byYarn).toEqual({ coal: analyze(sweater()).stats.stitches });
  });

  it('tiles a motif along a row', () => {
    const motif = { cols: 2, rows: 1, cells: [{ yarn: 'rose', stitch: 'bobble' as const }, null] };
    const { design } = stamp(sweater(), 'front', motif, [0, 10], 'row');
    expect(design.cell('front', 0, 10)).toEqual({ yarn: 'rose', stitch: 'bobble' });
    expect(design.cell('front', 1, 10)?.yarn).toBe('snow');
    expect(design.cell('front', 2, 10)?.stitch).toBe('bobble');
    expect(design.cell('front', 2, 11)?.stitch).toBe('sc');
  });

  it('undoes and redoes a whole drag as one step', () => {
    const start = sweater();
    const history = new History();
    const stroke = new Stroke();
    let d = start;
    for (const c of [3, 4, 5, 4]) {
      const r = paint(d, 'front', [[c, 8]], { yarn: 'rose' });
      stroke.add(r.edit);
      d = r.design;
    }
    history.record(stroke.toEdit());
    d = history.undo(d);
    expect(d.toData().panels).toEqual(start.toData().panels);
    d = history.redo(d);
    expect([3, 4, 5].map((c) => d.cell('front', c, 8)?.yarn)).toEqual(['rose', 'rose', 'rose']);
    expect(history.canRedo).toBe(false);
  });
});

describe('analyze', () => {
  it('counts stitches and yarn', () => {
    const { stats, warnings } = analyze(sweater());
    expect(stats.stitches).toBeGreaterThan(20000);
    // A size M worsted sweater weighs roughly 600-900 g.
    expect(stats.grams.snow).toBeGreaterThan(500);
    expect(stats.grams.snow).toBeLessThan(900);
    expect(stats.colourChanges).toBe(0);
    expect(warnings).toEqual([]);
  });

  it('warns about rows a maker would push back on', () => {
    let d = sweater();
    const stripe = (c: number) => ['rose', 'gold', 'midnight', 'coal'][c % 4]!;
    for (let c = 2; c < 30; c++) d = paint(d, 'front', [[c, 12]], { yarn: stripe(c) }).design;
    d = paint(d, 'front', [[0, 20]], { stitch: 'bobble' }).design;
    d = paint(d, 'front', [[40, 40]], { yarn: 'rose' }).design;
    d = paint(d, 'front', [[41, 50]], { stitch: 'tr' }).design;
    const codes = analyze(d).warnings.map((w) => `${w.code}:${w.rows.join('|') || w.count}`);
    expect(codes).toEqual(expect.arrayContaining(['many_colours_row:13', 'busy_row:13', 'edge_texture:21', 'uneven_row:51']));
    expect(codes.some((c) => c.startsWith('lone_stitch'))).toBe(true);
  });
});

describe('motifFromText', () => {
  const heart = {
    name: 'Heart',
    rows: ['.A.A.', 'AAAAA', '.AAA.', '..A..'],
    legend: [{ symbol: 'A', yarn: 'rose', stitch: 'sc' }],
    tile: 'row',
  };

  it('turns text rows into a bottom-up motif that stamps', () => {
    const { motif, tile } = motifFromText(heart, ['rose', 'snow']);
    expect([motif.cols, motif.rows, tile]).toEqual([5, 4, 'row']);
    // The heart's point (last text row) is the motif's bottom row.
    expect(motif.cells.slice(0, 5).map((c) => (c ? 'A' : '.')).join('')).toBe('..A..');
    const { design } = stamp(sweater(), 'front', motif, [0, 40], tile);
    expect(design.cell('front', 2, 40)?.yarn).toBe('rose');
    expect(design.cell('front', 7, 40)?.yarn).toBe('rose');
  });

  it('rejects ragged rows, unknown symbols and yarns that are not offered', () => {
    expect(() => motifFromText({ ...heart, rows: ['AA', 'A'] }, ['rose'])).toThrow(StitchError);
    expect(() => motifFromText({ ...heart, rows: ['AB'] }, ['rose'])).toThrow(/not in the legend/);
    expect(() => motifFromText(heart, ['snow'])).toThrow(/not available/);
    expect(() => motifFromText({ ...heart, rows: ['...'] }, ['rose'])).toThrow(/empty/);
    expect(() => motifFromText({ ...heart, rows: Array(25).fill('A') }, ['rose'])).toThrow(StitchError);
  });
});

describe('panelToSvg', () => {
  it('draws merged colour runs and, in chart mode, symbols', () => {
    const { design } = paint(sweater(), 'back', [[10, 10]], { yarn: 'rose', stitch: 'dc' });
    const svg = panelToSvg(design, 'back', { colours: { snow: '#f3f4f6', rose: '#f43f5e' } });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('#f43f5e');
    expect((svg.match(/<rect/g) ?? []).length).toBeLessThan(400);
    const chart = panelToSvg(design, 'back', { colours: {}, mode: 'chart', rowNumbers: true });
    expect(chart).toContain('<path');
    expect(chart).toContain('>108<');
  });
});
