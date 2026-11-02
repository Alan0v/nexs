export const SHAPES = {
  cardigan:
    'M-62 -118 Q0 -84 62 -118 L150 -92 L232 42 L176 74 L118 -6 L118 150 L-118 150 L-118 -6 L-176 74 L-232 42 L-150 -92 Z',
  top: 'M-64 -128 Q0 -64 64 -128 L118 -110 L104 -20 L124 130 L-124 130 L-104 -20 L-118 -110 Z',
  vest: 'M-46 -136 L0 -40 L46 -136 L122 -114 L108 -24 L120 140 L-120 140 L-108 -24 L-122 -114 Z',
  tote: 'M-120 -50 H120 L108 150 H-108 Z',
  beanie: 'M-130 70 C -130 -110 130 -110 130 70 Z',
} as const;

export type GarmentShape = keyof typeof SHAPES;
