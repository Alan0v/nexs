'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

/** The paper stop-motion clips in `public/video`, each a webm, an mp4 for Safari, and a poster. */
export type LoopName = 'studio-loop' | 'story-loop' | 'design-wait' | 'order-placed' | 'delivery-loop' | 'not-found';

/**
 * A silent decorative loop. Nothing downloads until it scrolls into view, and it pauses out of
 * view. Reduced motion or a data-saver connection keeps the still poster.
 */
export function LoopVideo({ name, className }: { name: LoopName; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      // Autoplay can be refused (low power mode); the poster then simply stays.
      if (entry?.isIntersecting) void el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <video ref={video} poster={`/video/${name}.webp`} muted loop playsInline preload="none" aria-hidden="true" data-loop={name} className={cn('select-none', className)}>
      <source src={`/video/${name}.webm`} type="video/webm" />
      <source src={`/video/${name}.mp4`} type="video/mp4" />
    </video>
  );
}
