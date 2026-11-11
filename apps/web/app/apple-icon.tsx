import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

const KNOT_PATHS = [
  'M59.45 125.54A106.91 106.91 0 0 1 55.56 122.12A43 43 0 0 1 97.52 49.46A106.91 106.91 0 0 1 165.9 114.38',
  'M153.58 51.11A106.91 106.91 0 0 1 158.49 49.46A43 43 0 0 1 200.43 122.12A106.91 106.91 0 0 1 110.02 148.88',
  'M170.97 169.85A106.91 106.91 0 0 1 169.95 174.92A43 43 0 0 1 86.05 174.92A106.91 106.91 0 0 1 108.08 83.24',
];

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f3f4f6',
          borderRadius: 36,
        }}
      >
        <svg width="136" height="136" viewBox="0 0 256 256">
          {KNOT_PATHS.map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke="#1c1c1c"
              strokeWidth="21"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>
    ),
    { ...size },
  );
}
