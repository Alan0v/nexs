'use client';

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useTranslations } from 'next-intl';
import { ArrowIcon, CloseIcon } from '@/components/ui/icons';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';

export type LightboxSlide = { key: string; alt: string; shownIn: string | null };

type Props = {
  slides: LightboxSlide[];
  /** The picture to open on, or null when closed. */
  start: number | null;
  onClose: () => void;
  /** Draws one picture, whole (object-contain), at the given index. */
  picture: (index: number, thumb: boolean) => ReactNode;
  title: string;
  /** The colourway's paper tint, behind the picture. */
  paper?: string;
};

const ZOOM = 2.6;
const DOUBLE_TAP_MS = 300;
/** The window is exactly the picture: as tall as the screen allows, never wider than the screen. */
const FRAME = 'w-[min(calc(100vw-24px),calc((100dvh-150px)*0.75),720px)]';

/**
 * A picture larger, in a window the size of the picture itself, on a dimmed page. A click zooms in
 * where it lands and the mouse looks around; a phone double-taps to zoom and drags to look around.
 * Not zoomed, a phone swipes between pictures; a computer has arrows, the keyboard and thumbnails.
 */
export function ProductLightbox(props: Props) {
  return (
    <Dialog
      open={props.start !== null}
      onClose={props.onClose}
      aria-label={props.title}
      className="w-auto! max-w-none! overflow-visible! rounded-none! bg-transparent! data-[open]:backdrop:bg-coal/75!"
    >
      {/* Only while open: closed, it would load full-size pictures nobody is looking at. A new
          opening is a new body, so it starts on the picture that was clicked. */}
      {props.start === null ? null : <Viewer key={props.start} {...props} start={props.start} />}
    </Dialog>
  );
}

function Viewer({ slides, start, onClose, picture, title, paper }: Props & { start: number }) {
  const t = useTranslations('product');
  const common = useTranslations('common');
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const lastTap = useRef(0);
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number } } | null>(null);
  const last = slides.length - 1;

  // Opening lands on the picture that was clicked, without sliding there from the first.
  useEffect(() => {
    track.current?.children[start]?.scrollIntoView({
      behavior: 'auto',
      inline: 'start',
      block: 'nearest',
    });
  }, [start]);

  const go = (index: number) => {
    const next = Math.max(0, Math.min(last, index));
    setZoomed(false);
    setAt(next);
    track.current?.children[next]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'start',
      block: 'nearest',
    });
  };

  const onScroll = () => {
    const el = track.current;
    if (el && !zoomed) setAt(Math.min(last, Math.round(Math.abs(el.scrollLeft) / el.clientWidth)));
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    go(at + ((e.key === 'ArrowRight') !== rtl ? 1 : -1));
  };

  const pointAt = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const clamp = (v: number) => Math.max(0, Math.min(100, v));

  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse') return;
    // A second tap close behind the first zooms in or out, at the finger.
    const now = performance.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (zoomed) setZoomed(false);
      else {
        setOrigin(pointAt(e));
        setZoomed(true);
      }
      return;
    }
    lastTap.current = now;
    if (zoomed) drag.current = { x: e.clientX, y: e.clientY, from: origin };
  };

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!zoomed) return;
    if (e.pointerType === 'mouse') {
      setOrigin(pointAt(e));
      return;
    }
    const from = drag.current;
    if (!from) return;
    // The picture follows the finger: drag right to see more of its left side.
    const r = e.currentTarget.getBoundingClientRect();
    const reach = 100 / (ZOOM - 1);
    setOrigin({
      x: clamp(from.from.x - ((e.clientX - from.x) / r.width) * reach),
      y: clamp(from.from.y - ((e.clientY - from.y) / r.height) * reach),
    });
  };

  const onClick = (e: MouseEvent<HTMLElement>) => {
    const kind = (e.nativeEvent as globalThis.PointerEvent).pointerType;
    if (kind && kind !== 'mouse') return;
    setOrigin(pointAt(e));
    setZoomed((z) => !z);
  };

  const arrow = (step: -1 | 1) => (
    <IconButton
      label={step < 0 ? t('previousPicture') : t('nextPicture')}
      disabled={step < 0 ? at <= 0 : at >= last}
      onClick={() => go(at + step)}
      className={cn(
        'absolute top-1/2 z-[3] size-12! -translate-y-1/2 bg-snow! text-coal shadow-[0_10px_30px_-12px_rgb(0_0_0/.6)] hover:bg-snow disabled:pointer-events-none disabled:opacity-0 touchy:hidden',
        step < 0 ? '-start-[68px]' : '-end-[68px]',
      )}
    >
      <ArrowIcon className={cn('size-5', step < 0 && 'rotate-180')} />
    </IconButton>
  );

  return (
    <div onKeyDown={onKey}>
      {/* A click on the dim space around the picture closes it, as a click on the backdrop would. */}
      <div
        className="grid min-h-dvh content-center justify-items-center gap-3 p-3"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className={cn('relative aspect-[3/4]', FRAME)}>
          <div
            className="absolute inset-0 overflow-hidden rounded-[18px] shadow-[0_30px_80px_-30px_rgb(0_0_0/.7)]"
            style={{ backgroundColor: paper }}
          >
            <div
              ref={track}
              onScroll={onScroll}
              className={cn(
                'flex h-full snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                zoomed ? 'overflow-hidden' : 'overflow-x-auto',
              )}
            >
              {slides.map((slide, i) => (
                <div
                  key={slide.key}
                  data-lightbox-picture={i}
                  onClick={onClick}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={() => (drag.current = null)}
                  className={cn(
                    'relative h-full w-full flex-none snap-center overflow-hidden select-none',
                    zoomed && i === at ? 'cursor-zoom-out touch-none' : 'cursor-zoom-in',
                  )}
                >
                  <div
                    className="absolute inset-0 transition-[scale] duration-500 ease-expo"
                    style={{
                      scale: zoomed && i === at ? String(ZOOM) : '1',
                      transformOrigin: `${origin.x}% ${origin.y}%`,
                    }}
                  >
                    {picture(i, false)}
                  </div>
                </div>
              ))}
            </div>
            {slides[at]?.shownIn ? (
              <span className="pointer-events-none absolute start-3 bottom-3 z-[2] rounded-full bg-bg/90 px-3 py-1.5 text-[.75rem] font-semibold">
                {t('shownIn', { colour: slides[at]!.shownIn! })}
              </span>
            ) : null}
          </div>
          <IconButton
            label={common('close')}
            onClick={onClose}
            className="absolute end-3 top-3 z-[4] bg-bg! shadow-[0_6px_16px_-8px_rgb(0_0_0/.5)]"
          >
            <CloseIcon />
          </IconButton>
          {slides.length > 1 ? (
            <>
              {arrow(-1)}
              {arrow(1)}
            </>
          ) : null}
        </div>

        {slides.length > 1 ? (
          <div className="flex items-center gap-3 text-snow">
            <span dir="ltr" className="font-mono text-[.78rem] font-semibold tabular-nums">
              {at + 1} / {slides.length}
            </span>
            <div className="flex gap-1.5" role="group" aria-label={title}>
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  aria-label={t('picture', { n: i + 1 })}
                  aria-current={at === i}
                  onClick={() => go(i)}
                  className="relative aspect-[3/4] w-9 flex-none overflow-hidden rounded-[6px] border-0 p-0 opacity-50 outline-[1.5px] outline-offset-2 outline-transparent transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-snow"
                  style={{ backgroundColor: paper }}
                >
                  {picture(i, true)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
