'use server';

import { getTranslations } from 'next-intl/server';
import { DEFAULT_LOCALE, localeCodeSchema, regionIdSchema } from '@nexs/config';
import { DomainError, MAX_REFERENCE_BYTES } from '@nexs/core';
import { StitchError } from '@nexs/stitch';
import { CONTACT_FIELDS, type ContactField } from '@/lib/studio/contact';
import { clientAddress, issuesOf } from './action-support';
import { allowRequest } from './rate-limit';
import { customRequests } from './shop';

/** 20 uploads and 3 requests per 10 minutes from one address. */
const UPLOAD_LIMIT = { limit: 20, windowMs: 10 * 60 * 1000 };
const REQUEST_LIMIT = { limit: 3, windowMs: 10 * 60 * 1000 };

export type Reference = { key: string; contentType: string; bytes: number };

export type UploadResult = { ok: true; reference: Reference } | { ok: false; message: string };

export type SubmitInput = {
  /** The design as `StitchDesign.toData()` made it; the domain parses it again. */
  design: unknown;
  regionId: unknown;
  locale: unknown;
  baseProductId: unknown;
  notes: unknown;
  referenceKeys: unknown;
  contact: Partial<Record<ContactField, unknown>>;
  /** Hidden field only bots fill in. */
  website: unknown;
};

export type SubmitFields = Partial<Record<ContactField | 'notes', string>>;

export type SubmitResult = { ok: true; number: string; token: string } | { ok: false; message: string; fields?: SubmitFields };

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Domain codes that have a message of their own; anything else gets the generic one. */
const UPLOAD_CODES = ['reference_type', 'reference_too_large'] as const;
const SUBMIT_CODES = ['measurement_missing', 'product_unavailable', 'too_many_references', 'reference_missing'] as const;
const known = <T extends string>(codes: readonly T[], code: string) => codes.find((c) => c === code);

/** Stores one inspiration photo. One file per call so each shows its own progress and error. */
export async function uploadReferenceAction(formData: FormData): Promise<UploadResult> {
  const locale = localeCodeSchema.safeParse(formData.get('locale'));
  const lang = locale.success ? locale.data : DEFAULT_LOCALE;
  const [t, e] = await Promise.all([
    getTranslations({ locale: lang, namespace: 'studioErrors' }),
    getTranslations({ locale: lang, namespace: 'errors' }),
  ]);
  const fail = (message: string): UploadResult => ({ ok: false, message });

  if (!allowRequest(`upload:${await clientAddress()}`, UPLOAD_LIMIT)) return fail(t('rateLimitedUpload'));

  const file = formData.get('file');
  if (!(file instanceof File)) return fail(e('generic'));
  // Checked before the body is read into memory; the service checks again on the bytes it gets.
  if (file.size > MAX_REFERENCE_BYTES) return fail(t('reference_too_large'));

  try {
    const reference = await customRequests.addReference(new Uint8Array(await file.arrayBuffer()));
    return { ok: true, reference };
  } catch (error) {
    if (error instanceof DomainError) {
      const code = known(UPLOAD_CODES, error.code);
      if (code) return fail(t(code));
    }
    console.error('[nexs] storing a reference photo failed:', error instanceof Error ? error.name : 'unknown');
    return fail(e('generic'));
  }
}

export async function submitCustomRequestAction(input: SubmitInput): Promise<SubmitResult> {
  const locale = localeCodeSchema.safeParse(input.locale);
  const lang = locale.success ? locale.data : DEFAULT_LOCALE;
  const [t, e] = await Promise.all([
    getTranslations({ locale: lang, namespace: 'studioErrors' }),
    getTranslations({ locale: lang, namespace: 'errors' }),
  ]);
  const fail = (message: string, fields?: SubmitFields): SubmitResult => ({ ok: false, message, fields });

  // A real shopper never sees this input. Say nothing useful to a bot that filled it in.
  if (typeof input.website === 'string' && input.website !== '') return fail(e('generic'));

  if (!allowRequest(`request:${await clientAddress()}`, REQUEST_LIMIT)) return fail(t('rateLimitedSend'));

  const region = regionIdSchema.safeParse(input.regionId);
  if (!locale.success || !region.success) return fail(e('generic'));

  const keys = Array.isArray(input.referenceKeys) ? input.referenceKeys.filter((k): k is string => typeof k === 'string') : [];
  const email = text(input.contact?.email).trim();

  try {
    const request = await customRequests.submit({
      design: input.design,
      regionId: region.data,
      locale: locale.data,
      baseProductId: text(input.baseProductId) || undefined,
      notes: text(input.notes),
      referenceKeys: keys,
      contact: { name: text(input.contact?.name), phone: text(input.contact?.phone), email: email || undefined },
    });
    return { ok: true, number: request.number, token: request.data.trackingToken };
  } catch (error) {
    const issues = issuesOf(error);
    if (issues) {
      const fields: SubmitFields = {};
      for (const { path } of issues) {
        const field = CONTACT_FIELDS.find((f) => f === path[1]);
        if (path[0] === 'contact' && field) fields[field] = e(`fields.${field}`);
        else if (path[0] === 'notes') fields.notes = t('notes');
      }
      if (Object.keys(fields).length) return fail(e('summary'), fields);
      return fail(t('design_invalid'));
    }
    if (error instanceof StitchError) return fail(t('design_invalid'));
    if (error instanceof DomainError) {
      if (error.code === 'phone_invalid') return fail(e('summary'), { phone: e('fields.phone') });
      const code = known(SUBMIT_CODES, error.code);
      return fail(code ? t(code) : e('generic'));
    }
    // Only the error's type is logged: messages and stacks can carry what the shopper typed.
    console.error('[nexs] sending a custom request failed:', error instanceof Error ? error.name : 'unknown');
    return fail(e('generic'));
  }
}
