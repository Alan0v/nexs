'use client';

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getRegion, regions, type LocaleCode } from '@nexs/config';
import { localize, normalizePhone } from '@nexs/core';
import { analyze } from '@nexs/stitch';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Button } from '@/components/ui/Button';
import { controlClass, Field } from '@/components/ui/Field';
import { useRouter } from '@/i18n/navigation';
import { PHONE_EXAMPLES } from '@/lib/checkout/customer-form';
import { formatCount } from '@/lib/format';
import { submitCustomRequestAction, type SubmitFields } from '@/lib/server/studio-actions';
import { useSetRegion } from '@/lib/shop/use-set-region';
import { useStudioStore } from '@/lib/stores/studio-store';
import { CONTACT_FIELDS, invalidContact, type ContactField } from '@/lib/studio/contact';
import { shownMeasurements } from '@/lib/studio/measurements';
import { coloursOf, panelImageSrc } from '@/lib/studio/panel-image';
import { MeasurementList } from './MeasurementList';
import { PanelPreviews } from './PanelPreviews';
import { YarnList } from './YarnList';

type Errors = SubmitFields;

const fieldId = (name: string) => `studio-${name}`;

function Block({ id, title, onEdit, editLabel, children }: { id: string; title: string; onEdit?: () => void; editLabel?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid content-start gap-3 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="text-xl">
          {title}
        </h2>
        {onEdit && (
          <button type="button" onClick={onEdit} className="rounded-full border-0 bg-transparent px-2 text-[.9rem] font-semibold underline underline-offset-4">
            {editLabel}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** The last step: everything the maker will see, the shopper's contact details, and Send. */
export function SendStep() {
  const t = useTranslations('review');
  const flow = useTranslations('studioFlow');
  const checkout = useTranslations('checkout');
  const e = useTranslations('errors');
  const regionNames = useTranslations('regions');
  const measure = useTranslations('measure');
  const analysisText = useTranslations('editor.analysis');
  const panelNames = useTranslations('panels');
  const locale = useLocale() as LocaleCode;
  const router = useRouter();
  const { yarns, yarnById } = useShop();
  const { regionId, setRegion, pending: regionPending } = useSetRegion();

  const design = useStudioStore((s) => s.design)!;
  const productId = useStudioStore((s) => s.productId);
  const notes = useStudioStore((s) => s.notes);
  const references = useStudioStore((s) => s.references);
  const contact = useStudioStore((s) => s.contact);
  const setContact = useStudioStore((s) => s.setContact);
  const setStep = useStudioStore((s) => s.setStep);
  const markSent = useStudioStore((s) => s.markSent);

  const summary = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [typedPhone, setTypedPhone] = useState('');
  const honeypot = useRef<HTMLInputElement>(null);

  const { stats, warnings } = useMemo(() => analyze(design), [design]);
  const panels = useMemo(() => {
    const colours = coloursOf(yarns);
    return design.panels.map((panel) => ({ id: panel.id, label: panelNames(panel.id), src: panelImageSrc(design, panel.id, colours) }));
  }, [design, yarns, panelNames]);

  const count = (n: number) => formatCount(n, locale);
  const normalizedPhone = typedPhone.trim() ? normalizePhone(typedPhone, regionId) : null;
  const dialled = getRegion(regionId).dialCode !== undefined;
  const invalid = [...CONTACT_FIELDS, 'notes' as const].filter((name) => errors[name]);

  const measurementRows = shownMeasurements(design.templateId, design.measurements).map(({ key, value }) => ({
    key,
    label: measure(`fields.${key}.label`),
    value: `${count(value)} ${measure('unit')}`,
  }));
  const yarnRows = design.palette
    .filter((id) => stats.byYarn[id])
    .map((id) => {
      const yarn = yarnById.get(id);
      return { id, name: yarn ? localize(yarn.name, locale) : id, hex: yarn?.hex ?? '#9ca3af', detail: analysisText('grams', { grams: count(stats.grams[id] ?? 0) }) };
    });

  const focusField = (name: string) => document.getElementById(fieldId(name))?.focus();
  const fail = (found: Errors, text: string | null) => {
    setErrors(found);
    setMessage(text);
    const first = [...CONTACT_FIELDS, 'notes' as const].find((name) => found[name]);
    if (first && first !== 'notes') focusField(first);
    else summary.current?.focus();
  };
  const clearError = (name: string) =>
    setErrors((prev) => {
      if (!(name in prev)) return prev;
      const next = { ...prev };
      delete next[name as ContactField];
      return next;
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;

    const bad = invalidContact(contact, regionId);
    if (bad.length) {
      fail(Object.fromEntries(bad.map((name) => [name, e(`fields.${name}`)])), null);
      return;
    }

    setErrors({});
    setMessage(null);
    setSending(true);
    submitCustomRequestAction({
      design: design.toData(),
      regionId,
      locale,
      baseProductId: productId,
      notes,
      referenceKeys: references.map((r) => r.key),
      contact,
      website: honeypot.current?.value ?? '',
    }).then(
      (result) => {
        if (!result.ok) {
          setSending(false);
          fail(result.fields ?? {}, result.message);
          return;
        }
        // The draft is gone from this device; the link below is how the shopper follows the request.
        markSent();
        router.push(`/request/${encodeURIComponent(result.number)}?t=${encodeURIComponent(result.token)}`);
      },
      () => {
        setSending(false);
        fail({}, e('generic'));
      },
    );
  };

  return (
    <div className="grid gap-[clamp(20px,3vw,32px)]">
      <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-[clamp(20px,3vw,32px)] max-[900px]:grid-cols-1">
        <div className="grid gap-[clamp(20px,3vw,32px)]">
          <Block id="review-design" title={t('design')} onEdit={() => setStep('design')} editLabel={t('edit')}>
            <PanelPreviews panels={panels} />
          </Block>
          <Block id="review-check" title={t('check')}>
            <p data-testid="check-count">{t('checkCount', { count: warnings.length })}</p>
            <p className="text-muted" data-testid="reassure">
              {t('reassure')}
            </p>
          </Block>
        </div>

        <div className="grid gap-[clamp(20px,3vw,32px)]">
          <Block id="review-yarns" title={t('yarns')}>
            <YarnList rows={yarnRows} />
          </Block>
          {measurementRows.length > 0 && (
            <Block id="review-measurements" title={t('measurements')} onEdit={() => setStep('measurements')} editLabel={t('edit')}>
              <MeasurementList rows={measurementRows} />
            </Block>
          )}
          <Block id="review-notes" title={`${t('notes')} · ${t('photos')}`} onEdit={() => setStep('photos')} editLabel={t('edit')}>
            <p>{t('photoCount', { count: references.length })}</p>
            <p className={notes ? 'whitespace-pre-line' : 'text-muted'}>{notes || t('noNotes')}</p>
          </Block>
        </div>
      </div>

      <form noValidate onSubmit={submit} onInput={(event) => clearError((event.target as HTMLInputElement).name)} className="relative grid gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-5" data-testid="send-form">
        <div aria-hidden="true" className="absolute size-0 overflow-hidden opacity-0">
          <label>
            {checkout('honeypot')}
            <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        <div>
          <h2 className="text-2xl">{t('contact')}</h2>
          <p className="text-muted">{t('contactHint')}</p>
        </div>

        <div ref={summary} tabIndex={-1} aria-live="assertive" aria-atomic="true" data-testid="form-summary" className="outline-offset-4 empty:sr-only">
          {(invalid.length > 0 || message) && (
            <div className="grid gap-2 rounded-2xl border-[1.5px] border-solid border-rose bg-rose/10 p-4">
              <p className="font-semibold">{invalid.length > 0 ? e('summary') : message}</p>
              {invalid.length > 0 && (
                <ul className="grid list-disc gap-1 ps-5">
                  {invalid.map((name) => (
                    <li key={name}>
                      <a
                        href={`#${fieldId(name)}`}
                        onClick={(event) => {
                          event.preventDefault();
                          focusField(name);
                        }}
                        className="underline underline-offset-4"
                      >
                        {errors[name]}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {invalid.length > 0 && message && <p>{message}</p>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 items-start gap-4 max-[640px]:grid-cols-1">
          <Field id={fieldId('name')} label={t('name')} error={errors.name}>
            {(aria) => (
              <input {...aria} name="name" type="text" autoComplete="name" value={contact.name} onChange={(event) => setContact('name', event.target.value)} className={controlClass} />
            )}
          </Field>
          <Field
            id={fieldId('phone')}
            label={t('phone')}
            error={errors.phone}
            hint={
              <>
                {checkout.rich(dialled ? 'phone.hintLocal' : 'phone.hintInternational', {
                  example: PHONE_EXAMPLES[regionId],
                  num: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
                })}
                {normalizedPhone && (
                  <span className="block" data-testid="phone-normalized">
                    {checkout('phone.savedAs')} <bdi dir="ltr">{normalizedPhone}</bdi>
                  </span>
                )}
              </>
            }
          >
            {(aria) => (
              <input
                {...aria}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                placeholder={PHONE_EXAMPLES[regionId]}
                value={contact.phone}
                onChange={(event) => setContact('phone', event.target.value)}
                onBlur={(event) => setTypedPhone(event.target.value)}
                className={`${controlClass} rtl:text-end`}
              />
            )}
          </Field>
          <Field id={fieldId('email')} label={t('email')} error={errors.email}>
            {(aria) => (
              <input
                {...aria}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                value={contact.email}
                onChange={(event) => setContact('email', event.target.value)}
                className={`${controlClass} rtl:text-end`}
              />
            )}
          </Field>
          <Field id="studio-region" label={t('region')} hint={checkout('regionHint')}>
            {(aria) => (
              <select {...aria} name="region" value={regionId} onChange={(event) => setRegion(event.target.value)} aria-busy={regionPending} className={controlClass}>
                {regions.map(({ id, currency }) => (
                  <option key={id} value={id}>
                    {regionNames(id)} · {currency}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <Button variant="stitch" onClick={() => setStep('photos')} data-testid="step-back">
            {flow('back')}
          </Button>
          <Button type="submit" variant="primary" disabled={sending} data-testid="send-request">
            {sending ? t('sending') : t('send')}
          </Button>
        </div>
      </form>
    </div>
  );
}
