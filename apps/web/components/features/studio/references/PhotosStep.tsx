'use client';

import { useState, type DragEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { MAX_REFERENCES } from '@nexs/core';
import type { LocaleCode } from '@nexs/config';
import { StepNav } from '@/components/features/studio/flow/StepNav';
import { CloseIcon, ImageIcon } from '@/components/ui/icons';
import { IconButton } from '@/components/ui/IconButton';
import { controlClass } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/format';
import { useStudioStore } from '@/lib/stores/studio-store';
import { MAX_NOTES } from '@/lib/studio/draft';
import { ACCEPTED_TYPES, useReferenceUploads } from './use-reference-uploads';

const tile = 'relative grid aspect-square place-items-center overflow-hidden rounded-2xl border-[1.5px] border-dashed border-coal/35 bg-sunk';

/** Up to four inspiration photos and free-text notes for the maker. */
export function PhotosStep() {
  const t = useTranslations('references');
  const locale = useLocale() as LocaleCode;
  const references = useStudioStore((s) => s.references);
  const previews = useStudioStore((s) => s.previews);
  const notes = useStudioStore((s) => s.notes);
  const setNotes = useStudioStore((s) => s.setNotes);
  const removeReference = useStudioStore((s) => s.removeReference);
  const setStep = useStudioStore((s) => s.setStep);
  const { pending, add, dismiss } = useReferenceUploads();
  const [over, setOver] = useState(false);

  const total = references.length + pending.filter((p) => p.status === 'uploading').length;
  const full = total >= MAX_REFERENCES;

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    add([...event.dataTransfer.files]);
  };

  return (
    <div className="grid gap-[clamp(24px,4vw,40px)]">
      <section aria-labelledby="photos-title" className="grid gap-4">
        <div>
          <h2 id="photos-title" className="text-2xl">
            {t('title')}
          </h2>
          <p className="mt-1 text-muted">{t('hint', { max: MAX_REFERENCES })}</p>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          data-testid="photo-drop"
          className={cn(
            'grid justify-items-center gap-2 rounded-3xl border-[1.5px] border-dashed p-8 text-center transition-colors',
            over ? 'border-solid border-coal bg-sunk' : 'border-coal/35',
          )}
        >
          <ImageIcon className="size-8 text-muted" />
          <p>
            {over ? (
              t('dropActive')
            ) : (
              <>
                {t('drop')}{' '}
                <label className="cursor-pointer font-semibold underline underline-offset-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-midnight">
                  {t('choose')}
                  <input
                    type="file"
                    multiple
                    accept={ACCEPTED_TYPES.join(',')}
                    disabled={full}
                    data-testid="reference-input"
                    className="sr-only"
                    onChange={(event) => {
                      add([...(event.target.files ?? [])]);
                      // Clearing the input lets the same file be chosen again after removing it.
                      event.target.value = '';
                    }}
                  />
                </label>
              </>
            )}
          </p>
          <p className="text-[.85rem] text-muted tabular-nums" data-testid="photo-count">
            {t('count', { count: formatCount(total, locale), max: formatCount(MAX_REFERENCES, locale) })}
          </p>
        </div>

        <div role="alert" className="grid gap-2 empty:hidden" data-testid="photo-errors">
          {pending
            .filter((p) => p.status === 'error')
            .map((p) => (
              <p key={p.id} className="flex items-start gap-2 rounded-2xl border-[1.5px] border-solid border-rose bg-rose/10 p-3 font-medium">
                <span aria-hidden="true" className="mt-[.45em] size-2 flex-none rounded-full bg-rose" />
                <span className="flex-1">{p.message}</span>
                <button type="button" onClick={() => dismiss(p.id)} className="rounded-full border-0 bg-transparent px-2 underline underline-offset-4">
                  {t('dismiss')}
                </button>
              </p>
            ))}
        </div>

        {(references.length > 0 || pending.some((p) => p.status === 'uploading')) && (
          <ul className="grid grid-cols-4 gap-3 max-[640px]:grid-cols-2" data-testid="photo-list">
            {references.map((reference) => (
              <li key={reference.key} className={tile} data-testid="photo-thumb">
                {previews[reference.key] ? (
                  // A local object URL: next/image cannot optimise it, and it never leaves the browser.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previews[reference.key]} alt={reference.name} className="size-full object-cover" />
                ) : (
                  <span className="grid place-items-center gap-1 p-2 text-center text-[.8rem] text-muted">
                    <ImageIcon className="size-6" />
                    <span className="line-clamp-2 break-all">{reference.name}</span>
                  </span>
                )}
                <IconButton
                  label={t('remove', { name: reference.name })}
                  onClick={() => removeReference(reference.key)}
                  className="absolute end-1.5 top-1.5 size-8 bg-bg/90"
                >
                  <CloseIcon className="size-4" />
                </IconButton>
              </li>
            ))}
            {pending
              .filter((p) => p.status === 'uploading')
              .map((p) => (
                <li key={p.id} className={tile} aria-busy="true" data-testid="photo-uploading">
                  {p.previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.previewUrl} alt="" className="size-full object-cover opacity-50" />
                  )}
                  <span role="status" className="absolute inset-x-0 bottom-0 bg-coal/80 p-1.5 text-center text-[.8rem] font-semibold text-snow">
                    {t('uploading')}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="notes-title" className="grid gap-2">
        <h2 id="notes-title" className="text-2xl">
          {t('notes')}
        </h2>
        <label htmlFor="studio-notes" className="text-muted">
          {t('notesHint')}
        </label>
        <textarea
          id="studio-notes"
          value={notes}
          maxLength={MAX_NOTES}
          rows={5}
          onChange={(event) => setNotes(event.target.value)}
          className={controlClass}
          data-testid="notes"
        />
        <p className="text-end text-[.85rem] text-muted tabular-nums" data-testid="notes-counter">
          {t('counter', { count: formatCount(notes.length, locale), max: formatCount(MAX_NOTES, locale) })}
        </p>
      </section>

      <StepNav onBack={() => setStep('design')} onNext={() => setStep('send')} />
    </div>
  );
}
