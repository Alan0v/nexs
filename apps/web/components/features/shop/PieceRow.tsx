'use client';

import { useRef } from 'react';
import type { Product } from '@nexs/core';
import { maskReveal } from '@/lib/motion/mask-reveal';
import { useMotion } from '@/lib/motion/use-motion';
import { ProductCard } from './ProductCard';

/** A titled row of product cards, or nothing when there is nothing to show. */
export function PieceRow({
  title,
  pieces,
  testId,
}: {
  title: string;
  pieces: Product[];
  testId: string;
}) {
  const grid = useRef<HTMLDivElement>(null);
  useMotion(
    () => {
      if (grid.current) maskReveal(grid.current, '[data-card]');
    },
    { scope: grid },
  );
  if (pieces.length === 0) return null;
  return (
    <section className="wrap pb-[clamp(40px,6vw,80px)]" data-testid={testId}>
      <h2 className="mb-6 text-[clamp(1.6rem,3vw,2.4rem)] leading-none">{title}</h2>
      <div
        ref={grid}
        className="grid grid-cols-4 gap-x-5 gap-y-[34px] max-[1080px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-x-3 max-[640px]:gap-y-6"
      >
        {pieces.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
