import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { MAX_REFERENCE_BYTES, MAX_REFERENCES } from '@nexs/core';
import { uploadReferenceAction } from '@/lib/server/studio-actions';
import { useStudioStore } from '@/lib/stores/studio-store';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** A photo that is on its way up, or that could not be added. Finished photos live in the store. */
export type PendingPhoto = {
  id: number;
  name: string;
  status: 'uploading' | 'error';
  previewUrl?: string;
  message?: string;
};

/**
 * Checks each chosen file in the browser (type, size, how many), then uploads the good ones one at
 * a time so each shows its own progress and its own error. The server checks everything again.
 */
export function useReferenceUploads() {
  const t = useTranslations('references');
  const generic = useTranslations('errors')('generic');
  const locale = useLocale();
  const addReference = useStudioStore((s) => s.addReference);
  const [pending, setPending] = useState<PendingPhoto[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const nextId = useRef(0);
  const previews = useRef(new Map<number, string>());

  // Previews of photos that never made it into the draft are freed when the step goes away.
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const update = (id: number, patch: Partial<PendingPhoto>) => setPending((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const drop = (id: number) => {
    const url = previews.current.get(id);
    if (url) URL.revokeObjectURL(url);
    previews.current.delete(id);
    setPending((all) => all.filter((p) => p.id !== id));
  };

  const upload = useCallback(
    async (id: number, file: File, previewUrl: string) => {
      const form = new FormData();
      form.set('file', file);
      form.set('locale', locale);
      try {
        const result = await uploadReferenceAction(form);
        if (!result.ok) return update(id, { status: 'error', message: result.message });
        // The store keeps the preview from here on, so it must not be freed with the step.
        previews.current.delete(id);
        addReference({ ...result.reference, name: file.name }, previewUrl);
        setPending((all) => all.filter((p) => p.id !== id));
      } catch {
        update(id, { status: 'error', message: generic });
      }
    },
    [addReference, generic, locale],
  );

  const add = useCallback(
    (files: File[]) => {
      let used = useStudioStore.getState().references.length + pending.filter((p) => p.status === 'uploading').length;
      for (const file of files) {
        const id = nextId.current++;
        const name = file.name || t('unnamed');
        const refuse = (message: string) => setPending((all) => [...all, { id, name, status: 'error', message }]);

        if (used >= MAX_REFERENCES) refuse(t('errors.limit', { max: MAX_REFERENCES }));
        else if (!ACCEPTED_TYPES.includes(file.type)) refuse(t('errors.type', { name }));
        else if (file.size > MAX_REFERENCE_BYTES) refuse(t('errors.size', { name }));
        else {
          used++;
          const previewUrl = URL.createObjectURL(file);
          previews.current.set(id, previewUrl);
          setPending((all) => [...all, { id, name, status: 'uploading', previewUrl }]);
          queue.current = queue.current.then(() => upload(id, file, previewUrl));
        }
      }
    },
    [pending, t, upload],
  );

  return { pending, add, dismiss: drop };
}
