import { useEffect, type RefObject } from 'react';

/** Closes a `<details>` dropdown on an outside press or Escape. */
export function useDetailsDismiss(root: RefObject<HTMLDetailsElement | null>) {
  useEffect(() => {
    const close = (e: Event) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) root.current?.removeAttribute('open');
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') root.current?.removeAttribute('open');
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [root]);
}
