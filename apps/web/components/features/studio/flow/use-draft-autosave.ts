import { useEffect } from 'react';
import { useStudioStore } from '@/lib/stores/studio-store';
import { writeDraft } from '@/lib/studio/draft';

const SAVE_AFTER_MS = 250;

function save() {
  const s = useStudioStore.getState();
  // Nothing chosen yet means nothing worth keeping; a sent request must never come back as a draft.
  if (s.sent || !s.templateId) return;
  writeDraft({
    step: s.step,
    templateId: s.templateId,
    productId: s.productId,
    baseYarn: s.baseYarn,
    measurements: s.measurements,
    design: s.design,
    notes: s.notes,
    references: s.references,
    contact: s.contact,
    aiMotifs: s.aiMotifs,
    aiExternal: s.aiExternal,
  });
}

/**
 * Keeps the studio's state in local storage while `enabled`: shortly after the last change, and
 * again when the tab is hidden or closed so the final stroke is not lost to the delay.
 */
export function useDraftAutosave(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    const unsubscribe = useStudioStore.subscribe(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, SAVE_AFTER_MS);
    });
    const flush = () => {
      window.clearTimeout(timer);
      save();
    };
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      unsubscribe();
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, [enabled]);
}
