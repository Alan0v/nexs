import type { MeasurementKey } from '@nexs/stitch';

type Tape =
  | { type: 'band'; y: number; rx: number; ry: number }
  | { type: 'span'; x1: number; y1: number; x2: number; y2: number };

/** Where the tape goes on the silhouette, in its 100 x 120 box. Data, so a new measurement is one line. */
const TAPES: Record<MeasurementKey, { figure: 'body' | 'head'; tape: Tape }> = {
  chest: { figure: 'body', tape: { type: 'band', y: 48, rx: 19, ry: 4.5 } },
  waist: { figure: 'body', tape: { type: 'band', y: 70, rx: 16.5, ry: 4 } },
  hips: { figure: 'body', tape: { type: 'band', y: 92, rx: 19, ry: 4.5 } },
  length: { figure: 'body', tape: { type: 'span', x1: 41, y1: 27, x2: 41, y2: 100 } },
  sleeve: { figure: 'body', tape: { type: 'span', x1: 74, y1: 35, x2: 77.5, y2: 84 } },
  head: { figure: 'head', tape: { type: 'band', y: 46, rx: 25, ry: 5 } },
};

// A plain front view: head, neck, shoulders, arms hanging at the sides, torso to the hip.
const BODY = 'M42 25h16l2 3c14 2 16 8 16 12l4 44h-7l-4-32v47H32V52L28 84h-7l4-44c0-4 2-10 16-12l2-3Z';

/**
 * A small line drawing of where to put the tape for one measurement. Decorative: the written
 * instructions next to it say the same thing, so it is hidden from assistive technology.
 */
export function MeasureDiagram({ measurement, className }: { measurement: MeasurementKey; className?: string }) {
  const { figure, tape } = TAPES[measurement];
  return (
    <svg viewBox="0 0 100 120" aria-hidden="true" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round" data-measure={measurement}>
      {figure === 'body' ? (
        <>
          <circle cx="50" cy="14" r="9" stroke="currentColor" strokeWidth="1.8" opacity=".55" />
          <path d={BODY} stroke="currentColor" strokeWidth="1.8" opacity=".55" />
        </>
      ) : (
        <>
          <path d="M26 56c0-26 11-40 24-40s24 14 24 40c0 16-7 28-24 28S26 72 26 56Z" stroke="currentColor" strokeWidth="1.8" opacity=".55" />
          <path d="M42 84v12M58 84v12" stroke="currentColor" strokeWidth="1.8" opacity=".55" />
        </>
      )}
      {tape.type === 'band' ? (
        <ellipse cx="50" cy={tape.y} rx={tape.rx} ry={tape.ry} stroke="var(--color-rose)" strokeWidth="2.6" strokeDasharray="5 4" />
      ) : (
        <>
          <path d={`M${tape.x1} ${tape.y1}L${tape.x2} ${tape.y2}`} stroke="var(--color-rose)" strokeWidth="2.6" strokeDasharray="5 4" />
          {[
            [tape.x1, tape.y1],
            [tape.x2, tape.y2],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="var(--color-rose)" stroke="none" />
          ))}
        </>
      )}
    </svg>
  );
}
