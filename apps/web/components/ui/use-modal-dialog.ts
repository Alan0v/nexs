import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion/draw-knot';

/**
 * Drives a native <dialog>: showModal() when `open`, an animated close otherwise.
 * The element gets `data-open` one frame after opening so CSS can transition in and out.
 * Escape and clicks on the backdrop call `onClose`; `onClose` must be idempotent.
 */
export function useModalDialog(open: boolean, onClose: () => void, exitMs = 300) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
      const frame = requestAnimationFrame(() => {
        el.dataset.open = 'true';
      });
      return () => cancelAnimationFrame(frame);
    }
    if (!el.open) return;
    delete el.dataset.open;
    const timer = window.setTimeout(() => el.close(), prefersReducedMotion() ? 0 : exitMs);
    return () => window.clearTimeout(timer);
  }, [open, exitMs]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    const backdrop = (event: MouseEvent) => {
      if (event.target === el) onClose();
    };
    el.addEventListener('cancel', cancel);
    el.addEventListener('close', onClose);
    el.addEventListener('click', backdrop);
    return () => {
      el.removeEventListener('cancel', cancel);
      el.removeEventListener('close', onClose);
      el.removeEventListener('click', backdrop);
    };
  }, [onClose]);

  return ref;
}
