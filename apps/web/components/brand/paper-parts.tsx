import { useId, type CSSProperties, type ReactNode } from 'react';

/** The drawing kit behind the spot icons. All coordinates are in a 240 by 240 box. */
export type Tone = 'a' | 'b' | 'c';
export type MoveKind = 'sway' | 'bob' | 'roll' | 'pop' | 'slide' | 'tug' | 'drip';

const STITCH = { width: 2.4, dash: '7 5', inset: 7 };
const fill = (tone: Tone): CSSProperties => ({ fill: `var(--p${tone})` });
const ink = (tone: Tone) => `var(--p${tone}-ink)`;

/** A rounded rectangle as a path, so every shape goes through `Sheet` alike. */
export const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

export const disc = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** A speech bubble with its tail under the box, at `tail` from the left edge. */
export const bubble = (x: number, y: number, w: number, h: number, r: number, tail: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + tail + 18}L${x + tail} ${y + h + 20}V${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

/**
 * One piece of cut paper: its shadow, its colour, and a dashed line exactly inside its edge. The
 * line is a wide dashed stroke masked down to a thin band, so it follows any shape without a
 * second hand-drawn path.
 */
export function Sheet({ d, tone = 'a', stitch = true }: { d: string; tone?: Tone; stitch?: boolean }) {
  const id = `s${useId().replace(/\W/g, '')}`;
  return (
    <>
      <path d={d} className="pi-shadow" transform="translate(4 6)" />
      <path d={d} style={fill(tone)} />
      {stitch && (
        <>
          <mask id={id} maskUnits="userSpaceOnUse" x="-20" y="-20" width="280" height="280">
            <path d={d} fill="#fff" />
            <path d={d} fill="none" stroke="#000" strokeWidth={STITCH.inset * 2 - STITCH.width} strokeLinejoin="round" />
          </mask>
          <path
            d={d}
            fill="none"
            stroke={ink(tone)}
            strokeWidth={STITCH.inset * 2 + STITCH.width}
            strokeDasharray={STITCH.dash}
            strokeLinejoin="round"
            className="pm-stitch"
            mask={`url(#${id})`}
          />
        </>
      )}
    </>
  );
}

/** A thick line of paper, for hooks, handles and shackles. */
export function Rod({ d, tone = 'a', width = 12 }: { d: string; tone?: Tone; width?: number }) {
  const line = { d, fill: 'none', strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <>
      <path {...line} className="pi-shadow-line" transform="translate(4 6)" />
      <path {...line} stroke={`var(--p${tone})`} />
    </>
  );
}

/** Yarn: a thin line. */
export function Thread({ d, tone = 'a' }: { d: string; tone?: Tone }) {
  return <path d={d} fill="none" stroke={`var(--p${tone})`} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />;
}

/** Marks drawn on a sheet, in the ink that reads on its tone. */
export function Mark({ d, on = 'a', width = 2.4, dashed }: { d: string; on?: Tone; width?: number; dashed?: boolean }) {
  return <path d={d} fill="none" stroke={ink(on)} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? STITCH.dash : undefined} />;
}

/** A filled dot in the ink that reads on its tone. */
export function Dot({ cx, cy, r, on = 'a' }: { cx: number; cy: number; r: number; on?: Tone }) {
  return <path d={disc(cx, cy, r)} style={{ fill: ink(on) }} />;
}

/** A part that moves. `at` is the point it turns or grows around. */
export function Move({ kind, at = [120, 120], delay = 0, children }: { kind: MoveKind; at?: readonly [number, number]; delay?: number; children: ReactNode }) {
  return (
    <g className={`pm-${kind}`} style={{ transformOrigin: `${at[0]}px ${at[1]}px`, animationDelay: `${delay}s` }}>
      {children}
    </g>
  );
}

/** A ball of yarn: a disc wrapped in stitched arcs, which turn when `roll` is set. */
export function Ball({ cx, cy, r, tone = 'a', roll }: { cx: number; cy: number; r: number; tone?: Tone; roll?: boolean }) {
  const arc = (a: number, b: number, c: number, e: number) => `M${cx + a * r} ${cy + b * r}Q${cx + c * r} ${cy + e * r} ${cx - a * r} ${cy - b * r}`;
  const arcs = (
    <>
      <Mark on={tone} dashed d={arc(-0.78, -0.32, 0.1, 0.34)} />
      <Mark on={tone} dashed d={arc(-0.5, -0.66, 0.42, -0.1)} />
      <Mark on={tone} dashed d={arc(-0.3, 0.74, -0.34, -0.1)} />
    </>
  );
  return (
    <>
      <Sheet d={disc(cx, cy, r)} tone={tone} stitch={false} />
      {roll ? (
        <Move kind="roll" at={[cx, cy]}>
          {arcs}
        </Move>
      ) : (
        arcs
      )}
    </>
  );
}
