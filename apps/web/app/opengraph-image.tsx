import { ImageResponse } from 'next/og';

export const alt = 'Nexş — Custom Knitwear & Parametric Stitch-Grid Studio';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const KNOT_PATHS = [
  'M59.45 125.54A106.91 106.91 0 0 1 55.56 122.12A43 43 0 0 1 97.52 49.46A106.91 106.91 0 0 1 165.9 114.38',
  'M153.58 51.11A106.91 106.91 0 0 1 158.49 49.46A43 43 0 0 1 200.43 122.12A106.91 106.91 0 0 1 110.02 148.88',
  'M170.97 169.85A106.91 106.91 0 0 1 169.95 174.92A43 43 0 0 1 86.05 174.92A106.91 106.91 0 0 1 108.08 83.24',
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#1c1c1c',
          color: '#f3f4f6',
          padding: '64px 72px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <svg width="56" height="56" viewBox="0 0 256 256">
            {KNOT_PATHS.map((d) => (
              <path
                key={d}
                d={d}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="21"
                strokeLinecap="round"
              />
            ))}
          </svg>
          <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-0.03em' }}>NEXŞ</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 920 }}>
          <span
            style={{
              fontSize: 20,
              textTransform: 'uppercase',
              letterSpacing: '0.16em',
              color: '#fbbf24',
              fontWeight: 600,
            }}
          >
            Parametric Stitch-Grid CAD &amp; Made-to-Measure Crochet
          </span>
          <span style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.03em' }}>
            Made by hand, stitch by stitch.
          </span>
          <span style={{ fontSize: 26, color: '#d1d5db', lineHeight: 1.35 }}>
            Design your garment down to every stitch in our studio, or shop ready-to-order pieces.
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(243,244,246,0.2)',
            paddingTop: 24,
            fontSize: 22,
            color: '#d1d5db',
          }}
        >
          <span>nexs.studio</span>
          <span>EN · TR · AR · CKB · KMR</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
