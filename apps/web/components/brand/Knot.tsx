import type { SVGProps } from 'react';
import { KNOT_PATHS, KNOT_STROKE_WIDTH, KNOT_VIEWBOX } from './knot-paths';

type KnotProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  /** Accessible name. Omit for decorative use (the knot is then hidden from assistive tech). */
  title?: string;
};

/**
 * The Nexş trefoil knot. Colour comes from `currentColor`, so set it with a text colour class.
 * Paths carry pathLength=1 and sit in a `.spin` group so motion code can draw and turn them
 * (see lib/motion/draw-knot.ts).
 */
export function Knot({ title, className, ...rest }: KnotProps) {
  return (
    <svg
      viewBox={KNOT_VIEWBOX}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      overflow="visible"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <g className="spin">
        {KNOT_PATHS.map((d) => (
          <path
            key={d.slice(0, 16)}
            d={d}
            pathLength={1}
            fill="none"
            stroke="currentColor"
            strokeWidth={KNOT_STROKE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
  );
}
