'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

type Props = { src: string; poster: string; className?: string };

/**
 * A silent decorative loop. Nothing downloads until it scrolls into view, and it pauses out of
 * view. Reduced motion or a data-saver connection keeps the still poster.
 */
export function LoopVideo({ src, poster, className }: Props) {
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

  return <video ref={video} src={src} poster={poster} muted loop playsInline preload="none" aria-hidden="true" className={cn('select-none', className)} />;
}
