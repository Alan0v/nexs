import type { ReactNode } from 'react';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const GUIDE = { strokeWidth: 2.5, strokeDasharray: '9 7', fill: 'none' } as const;
const ARCH = 'M-62 -50 C -62 -170 62 -170 62 -50';

const POPCORN: ReadonlyArray<readonly [number, number]> = [
  [-50, -10],
  [0, 30],
  [50, -10],
  [-50, 70],
  [50, 70],
  [0, -50],
];

/** Stitch motifs drawn over a garment in `ink`. Keyed by `placeholderArt.motif`. */
export const MOTIFS: Record<string, (ink: string) => ReactNode> = {
  bobble: (s) => (
    <>
      {[-70, -30, 10, 50, 90].map((y) => (
        <g key={y} fill={s} opacity=".6">
          <circle cx={-64} cy={y} r={7} />
          <circle cx={64} cy={y} r={7} />
        </g>
      ))}
      <path d="M0 -96 V150" stroke={s} {...GUIDE} />
      {[-56, -10, 36, 82].map((y) => (
        <circle key={y} cx={16} cy={y} r={6} fill={s} />
      ))}
    </>
  ),
  loop: (s) => (
    <>
      <path d="M0 -96 V150" stroke={s} {...GUIDE} />
      {[-90, -40, 10, 60, 110].map((y) => (
        <path key={y} d={`M-100 ${y} q25 -18 50 0 t50 0 m50 0 q25 -18 50 0`} stroke={s} strokeWidth={2.4} fill="none" opacity=".55" />
      ))}
    </>
  ),
  shell: (s) => (
    <>
      <path
        d={range(8)
          .map((i) => `M${-124 + i * 31} 130 q15.5 24 31 0`)
          .join(' ')}
        stroke={s}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      {[-20, 30, 80].map((y) => (
        <path
          key={y}
          d={range(6)
            .map((i) => `M${-96 + i * 32} ${y} q16 18 32 0`)
            .join(' ')}
          stroke={s}
          strokeWidth={2.2}
          fill="none"
          opacity=".5"
        />
      ))}
    </>
  ),
  popcorn: (s) => (
    <>
      {POPCORN.map(([x, y]) => (
        <g key={`${x}:${y}`} fill={s} opacity=".7">
          <circle cx={x - 6} cy={y} r={6} />
          <circle cx={x + 6} cy={y} r={6} />
          <circle cx={x} cy={y - 9} r={6} />
        </g>
      ))}
    </>
  ),
  picot: (s) => (
    <>
      {range(6).map((i) => (
        <g key={i} fill="none" stroke={s} strokeWidth={2.4}>
          <circle cx={-40 + i * 7.4} cy={-124 + i * 16} r={3.6} />
          <circle cx={40 - i * 7.4} cy={-124 + i * 16} r={3.6} />
        </g>
      ))}
      <path d="M-108 120 H108" stroke={s} strokeWidth={2.4} strokeDasharray="4 6" fill="none" />
    </>
  ),
  granny: (s) => (
    <>
      <path d={ARCH} stroke={s} strokeWidth={12} fill="none" strokeLinecap="round" />
      {[-74, 0, 74].flatMap((x) =>
        [8, 84].map((y) => (
          <g key={`${x}:${y}`}>
            <rect x={x - 32} y={y - 32} width={64} height={64} rx={4} fill="none" stroke={s} strokeWidth={2.4} strokeDasharray="8 6" />
            <rect x={x - 13} y={y - 13} width={26} height={26} rx={3} fill={s} opacity=".45" />
          </g>
        )),
      )}
    </>
  ),
  net: (s) => (
    <>
      <path d={ARCH} stroke={s} strokeWidth={12} fill="none" strokeLinecap="round" />
      <g opacity=".55" stroke={s} strokeWidth={2.2} fill="none">
        {range(7).map((i) => (
          <g key={i}>
            <path d={`M${-110 + i * 36} -40 L${-110 + i * 36 + 60} 140`} />
            <path d={`M${-50 + i * 36} -40 L${-50 + i * 36 - 60} 140`} />
          </g>
        ))}
      </g>
    </>
  ),
  pompom: (s) => (
    <>
      <rect x={-140} y={50} width={280} height={62} rx={12} fill={s} opacity=".3" />
      {range(14).map((i) => (
        <path key={i} d={`M${-126 + i * 19} 58 V104`} stroke={s} strokeWidth={2.4} strokeLinecap="round" />
      ))}
      <circle cx={0} cy={-118} r={36} fill={s} opacity=".55" />
    </>
  ),
};
