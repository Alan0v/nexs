import type { MetadataRoute } from 'next';
import { brand } from '@nexs/config';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brand.name} — Custom Knitwear & Crochet Studio`,
    short_name: brand.name,
    description:
      'Custom knitwear and handmade-to-order crochet platform powered by parametric stitch-grid CAD software.',
    start_url: '/en',
    display: 'standalone',
    background_color: '#f3f4f6',
    theme_color: '#1c1c1c',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
