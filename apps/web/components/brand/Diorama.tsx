'use client';

import { useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { onIntroSettled } from '@/lib/motion/intro-bus';
import { useMotion } from '@/lib/motion/use-motion';
import { Knot } from './Knot';
import { SHAPES } from './garment-shapes';

const RIBS = Array.from({ length: 17 }, (_, i) => -104 + i * 13);
const DASH = { strokeWidth: 2.6, strokeDasharray: '10 8', strokeLinecap: 'round', fill: 'none' } as const;

/**
 * The hero paper diorama: layered cut-outs that shift with the pointer, a sweater swinging on its
 * thread, and room (children) for overlays such as the shoppable hotspot.
 */
export function Diorama({ children }: { children?: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const swing = useRef<SVGGElement>(null);

  useMotion(
    () => {
      const el = frame.current;
      if (!el) return;
      const layers = gsap.utils.toArray<SVGGElement>('[data-depth]', el).map((layer) => ({
        depth: Number(layer.dataset.depth),
        x: gsap.quickTo(layer, 'x', { duration: 1, ease: 'power3' }),
        y: gsap.quickTo(layer, 'y', { duration: 1, ease: 'power3' }),
      }));
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((l) => {
          l.x(-nx * l.depth * 34);
          l.y(-ny * l.depth * 20);
        });
      };
      const leave = () =>
        layers.forEach((l) => {
          l.x(0);
          l.y(0);
        });
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      gsap.to(swing.current, { rotation: 2, svgOrigin: '400 -30', duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: frame },
  );

  useMotion(
    () =>
      onIntroSettled((animate) => {
        if (!animate || !frame.current) return;
        gsap.fromTo(
          frame.current,
          { clipPath: 'inset(12% 12% 12% 12% round 28px)', scale: 1.04 },
          { clipPath: 'inset(0% 0% 0% 0% round 28px)', scale: 1, duration: 1.5, ease: 'expo.out', clearProps: 'clipPath,transform' },
        );
      }),
    { scope: frame },
  );

  return (
    <div
      ref={frame}
      className="relative aspect-[8/9] max-h-[78vh] w-full justify-self-end overflow-hidden rounded-[28px] bg-coal max-[900px]:max-h-none max-[900px]:justify-self-stretch"
    >
      <svg className="absolute inset-0 size-full" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <filter id="nx-paper" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="9" stdDeviation="0" floodColor="var(--color-coal)" floodOpacity=".28" />
          </filter>
        </defs>
        <g data-depth="0.15">
          <circle cx="610" cy="200" r="118" fill="color-mix(in oklab, var(--color-rose) 32%, var(--color-coal))" />
          <circle cx="610" cy="200" r="98" stroke="var(--color-rose-2)" {...DASH} />
        </g>
        <g data-depth="0.35" filter="url(#nx-paper)">
          <path fill="var(--color-rose)" d="M-60 960 L-60 610 C 140 530 330 570 500 610 S 760 550 860 570 L860 960 Z" />
          <path stroke="var(--color-snow)" {...DASH} d="M-60 636 C 140 556 330 596 500 636 S 760 576 860 596" />
        </g>
        <g data-depth="0.6">
          <g ref={swing}>
            <path d="M400 -30 L400 268" stroke="var(--color-snow)" strokeWidth={2.5} opacity=".75" fill="none" />
            <path d="M383 292 Q 400 262 417 292" stroke="var(--color-snow)" strokeWidth={3} fill="none" strokeLinecap="round" />
            <g transform="translate(400 440)" filter="url(#nx-paper)">
              <path fill="var(--color-snow)" d={SHAPES.cardigan} />
            </g>
            <g transform="translate(400 440)">
              <path stroke="var(--color-rose)" {...DASH} transform="scale(.9)" d={SHAPES.cardigan} />
              <g>
                {RIBS.map((x) => (
                  <path key={x} d={`M${x} 128 V146`} stroke="var(--color-rose)" strokeWidth={2.6} strokeLinecap="round" opacity=".6" />
                ))}
              </g>
              <Knot x={-38} y={-44} width={76} height={76} className="text-rose" />
            </g>
          </g>
        </g>
        <g data-depth="0.85" filter="url(#nx-paper)">
          <path fill="color-mix(in oklab, var(--color-coal) 80%, var(--color-snow))" d="M-60 960 L-60 770 C 180 705 380 745 560 775 S 760 725 860 745 L860 960 Z" />
          <path stroke="var(--color-stone)" {...DASH} d="M-60 796 C 180 731 380 771 560 801 S 760 751 860 771" />
        </g>
        <g data-depth="1.15">
          <path d="M590 760 C 470 860 260 830 90 960" stroke="var(--color-gold)" strokeWidth={4} fill="none" strokeLinecap="round" />
          <g filter="url(#nx-paper)">
            <circle cx="650" cy="770" r="80" fill="var(--color-gold)" />
          </g>
          <g fill="none" stroke="var(--color-coal)" strokeOpacity=".35" strokeWidth={3.5} strokeLinecap="round">
            <path d="M580 744 C 626 712 698 718 722 762" />
            <path d="M572 784 C 628 744 710 754 728 804" />
            <path d="M588 830 C 636 794 690 798 704 838" />
            <path d="M640 692 C 594 748 604 820 652 850" />
          </g>
          <path d="M770 900 L700 720" stroke="var(--color-snow)" strokeWidth={13} strokeLinecap="round" fill="none" />
          <path d="M700 720 q -9 -17 5 -23" stroke="var(--color-snow)" strokeWidth={8} strokeLinecap="round" fill="none" />
          <Knot x={70} y={700} width={130} height={130} className="text-rose-2" />
          <g fill="none" stroke="var(--color-snow)" strokeWidth={3.2} strokeLinecap="round" opacity=".7">
            <path d="M90 170 l18 18 m0 -18 l-18 18" />
            <path d="M250 110 l14 14 m0 -14 l-14 14" />
            <path d="M130 420 v28 m-10 -28 h20" />
          </g>
        </g>
      </svg>
      {children}
    </div>
  );
}
