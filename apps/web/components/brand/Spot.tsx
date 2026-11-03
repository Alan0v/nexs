import Image from 'next/image';
import { cn } from '@/lib/cn';

/** Paper cut-out illustrations in `public/art/spots`. Decorative: the words beside them carry the meaning. */
export type SpotName =
  | 'page-about'
  | 'page-care'
  | 'page-contact'
  | 'page-faq'
  | 'page-legal'
  | 'page-size'
  | 'process-hook'
  | 'process-measure'
  | 'process-yarn'
  | 'state-404'
  | 'state-empty-bag'
  | 'state-order-placed'
  | 'studio-grid'
  | 'usp-delivery'
  | 'usp-payment';

// Already sized and compressed WebP, so the image optimiser would only spend server time on them.
export function Spot({ name, className, priority }: { name: SpotName; className?: string; priority?: boolean }) {
  return <Image src={`/art/spots/${name}.webp`} alt="" width={640} height={640} unoptimized priority={priority} draggable={false} className={cn('h-auto select-none', className)} />;
}
