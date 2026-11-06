import type { ReactNode } from 'react';
import { Ball, box, bubble, Dot, Mark, Move, Rod, Sheet, Thread, type Tone } from './paper-parts';

const SWEATER = 'M94 60Q120 74 146 60L183 71L217 128L194 141L170 107V188H70V107L46 141L23 128L57 71Z';
const FRAYED_SWEATER = 'M94 60Q120 74 146 60L183 71L217 128L194 141L170 107V168Q158 180 146 168T120 168T94 168T70 168V107L46 141L23 128L57 71Z';
const HEART = 'M120 84C90 64 82 46 95 35C106 26 116 33 120 42C124 33 134 26 145 35C158 46 150 64 120 84Z';
/** Rows of a small heart, as a customer might chart one in the studio. */
const HEART_CELLS = ['.#.#.', '#####', '#####', '.###.', '..#..'];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function Hook({ tone = 'a' }: { tone?: Tone }) {
  return (
    <>
      <Rod d="M204 34L112 126Q100 137 90 128Q83 120 92 112" tone={tone} width={9} />
      <Rod d="M204 34L160 78" tone="c" width={18} />
    </>
  );
}

function Parcel({ top = 84 }: { top?: number }) {
  const height = 206 - top - 16;
  return (
    <>
      <Sheet d={box(46, top + 16, 148, height, 10)} tone="a" />
      <path d={`M120 ${top + 36}V${top + 16 + height}`} stroke="var(--pc)" strokeWidth={6} />
      <Sheet d={box(36, top, 168, 40, 8)} tone="b" />
      <path d={`M120 ${top}V${top + 40}`} stroke="var(--pc)" strokeWidth={6} />
    </>
  );
}

/** Each spot: flat paper parts with a stitched edge, and one or two of them on the move. */
export const SPOTS = {
  'process-measure': (
    <>
      <Move kind="slide">
        <Sheet d={box(112, 156, 112, 36, 4)} tone="b" stitch={false} />
        {range(9).map((i) => (
          <Mark key={i} on="b" d={`M${128 + i * 11} 156v${i % 2 ? 9 : 16}`} />
        ))}
      </Move>
      <Sheet d="M24 112a74 74 0 1 0 148 0a74 74 0 1 0 -148 0Z" tone="a" />
      <Move kind="roll" at={[98, 112]}>
        <Sheet d="M64 112a34 34 0 1 0 68 0a34 34 0 1 0 -68 0Z" tone="b" />
        <Dot cx={98} cy={92} r={5} on="b" />
      </Move>
    </>
  ),
  'process-yarn': (
    <>
      <Move kind="bob" delay={0.3}>
        <Ball cx={72} cy={100} r={46} tone="b" />
      </Move>
      <Move kind="bob" delay={0.6}>
        <Ball cx={168} cy={100} r={46} tone="c" />
      </Move>
      <Thread d="M150 172C186 200 206 176 222 196" />
      <Move kind="bob">
        <Ball cx={118} cy={152} r={52} />
      </Move>
    </>
  ),
  'process-hook': (
    <>
      <Sheet d={box(26, 124, 132, 88, 10)} tone="b" />
      {range(3).flatMap((row) => range(5).map((col) => <Dot key={`${row}-${col}`} cx={52 + col * 20} cy={146 + row * 22} r={4} on="b" />))}
      <Thread d="M92 124C78 112 76 100 90 112" />
      <Move kind="tug">
        <Hook />
      </Move>
    </>
  ),
  'usp-payment': (
    <>
      <Move kind="sway" at={[100, 180]}>
        <g transform="rotate(-6 106 136)">
          <Sheet d={box(26, 86, 160, 100, 10)} tone="b" />
          <Dot cx={106} cy={136} r={24} on="b" />
        </g>
      </Move>
      <Move kind="pop" at={[160, 104]} delay={0.2}>
        <Sheet d={bubble(118, 34, 98, 68, 18, 24)} />
        <Dot cx={146} cy={68} r={5} />
        <Dot cx={167} cy={68} r={5} />
        <Dot cx={188} cy={68} r={5} />
      </Move>
    </>
  ),
  'usp-delivery': (
    <Move kind="bob">
      <Parcel />
      <Move kind="sway" at={[120, 84]}>
        <Rod d="M120 84C96 56 76 66 84 78C90 88 108 86 120 84C144 56 164 66 156 78C150 88 132 86 120 84" tone="c" width={6} />
      </Move>
    </Move>
  ),
  'page-about': (
    <>
      <Move kind="sway" at={[100, 40]}>
        <Sheet d="M40 56L122 38L154 148L74 170Z" tone="b" />
      </Move>
      <Thread d="M112 160C124 196 138 176 150 170" />
      <Ball cx={178} cy={166} r={46} roll />
      <Move kind="tug">
        <g transform="translate(-30 -4)">
          <Hook />
        </g>
      </Move>
    </>
  ),
  'page-care': (
    <>
      <Sheet d={box(18, 150, 112, 50, 12)} tone="b" />
      <Sheet d={box(26, 104, 96, 50, 12)} tone="b" />
      <Mark on="b" d="M56 104Q74 124 92 104" width={3} />
      {[0, 0.7, 1.4].map((delay, i) => (
        <Move key={delay} kind="drip" delay={delay}>
          <path d={`M${160 + i * 20} ${40 + (i % 2) * 18}c-10 14 -12 22 0 26c12 -4 10 -12 0 -26Z`} style={{ fill: 'var(--pc)' }} />
        </Move>
      ))}
      <Sheet d="M134 132H226C226 180 204 202 180 202C156 202 134 180 134 132Z" />
    </>
  ),
  'page-size': (
    <>
      <Sheet d={SWEATER} />
      <Move kind="slide">
        <g transform="translate(-5 0)">
          <Sheet d={box(52, 134, 146, 26, 3)} tone="b" stitch={false} />
          {range(12).map((i) => (
            <Mark key={i} on="b" d={`M${62 + i * 11.5} 134v${i % 2 ? 7 : 12}`} />
          ))}
        </g>
      </Move>
    </>
  ),
  'page-faq': (
    <>
      <Move kind="pop" at={[88, 150]} delay={0.5}>
        <Sheet d={bubble(24, 40, 134, 88, 22, 34)} tone="b" />
      </Move>
      <Move kind="pop" at={[160, 180]}>
        <Sheet d={bubble(82, 92, 134, 84, 22, 86)} />
        {[0, 1, 2].map((i) => (
          <Move key={i} kind="bob" delay={i * 0.18}>
            <Dot cx={129 + i * 20} cy={134} r={5} />
          </Move>
        ))}
      </Move>
    </>
  ),
  'page-contact': (
    <Move kind="bob">
      <Sheet d={box(32, 72, 176, 118, 12)} />
      <Mark d="M46 176L104 128M194 176L136 128" />
      <Move kind="sway" at={[120, 72]}>
        <Sheet d="M40 74H200L126 136Q120 141 114 136Z" tone="b" />
        <path d="M111 122a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z" style={{ fill: 'var(--pc)' }} />
      </Move>
    </Move>
  ),
  'page-legal': (
    <>
      <Move kind="bob">
        <Rod d="M82 118V82A38 38 0 0 1 158 82V118" tone="b" width={16} />
      </Move>
      <Sheet d={box(54, 108, 132, 104, 16)} />
      <Dot cx={120} cy={148} r={12} />
      <path d={box(115, 150, 10, 30, 4)} style={{ fill: 'var(--pa-ink)' }} />
    </>
  ),
  'state-404': (
    <>
      <Move kind="sway" at={[100, 22]}>
        <g transform="translate(-20 -38)">
          <Sheet d={FRAYED_SWEATER} />
        </g>
      </Move>
      <Thread d="M100 134C96 176 132 150 136 180C138 198 150 192 160 190" />
      <Ball cx={186} cy={180} r={36} tone="b" roll />
    </>
  ),
  'state-empty-bag': (
    <Move kind="sway" at={[120, 40]}>
      <Rod d="M86 100C86 34 154 34 154 100" tone="b" width={10} />
      <Sheet d="M54 92H186L176 196Q172 212 156 210Q120 202 84 210Q68 212 64 196Z" />
    </Move>
  ),
  'state-saved': (
    <Move kind="pop" at={[120, 124]}>
      <Sheet d="M120 206C50 158 26 114 54 74C80 40 110 56 120 84C130 56 160 40 186 74C214 114 190 158 120 206Z" />
    </Move>
  ),
  'state-order-placed': (
    <>
      <Parcel top={100} />
      <Move kind="pop" at={[120, 84]}>
        <g transform="translate(0 6)">
          <Sheet d={HEART} tone="c" stitch={false} />
        </g>
      </Move>
    </>
  ),
  'studio-grid': (
    <>
      <Sheet d={box(30, 30, 164, 182, 10)} tone="b" />
      {HEART_CELLS.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '#' ? (
            <Move key={`${x}-${y}`} kind="pop" at={[64 + x * 24, 76 + y * 24]} delay={(x + y) * 0.1}>
              <path d={box(53 + x * 24, 65 + y * 24, 22, 22, 3)} style={{ fill: 'var(--pa)' }} />
            </Move>
          ) : null,
        ),
      )}
      <Move kind="tug">
        <g transform="translate(26 58) scale(.86)">
          <Hook tone="c" />
        </g>
      </Move>
    </>
  ),
} as const satisfies Record<string, ReactNode>;

export type SpotName = keyof typeof SPOTS;
