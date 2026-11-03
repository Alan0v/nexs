import { StitchDesign, type TemplateId } from '@nexs/stitch';
import { MAX_REFERENCES } from '@nexs/core';
import { parseExternalFlow, type ExternalFlow } from './ai-external';
import { parseAiMotifs, type AiMotif } from './ai-motifs';
import { EMPTY_CONTACT, type Contact } from './contact';
import { MEASUREMENT_KEYS, type MeasurementInputs } from './measurements';
import { isStepId, type StepId } from './steps';
import { isTemplateId } from './templates';

export const DRAFT_KEY = 'nexs-studio-draft';
export const MAX_NOTES = 1000;

/** An uploaded photo as the draft remembers it: the server's key, and what the shopper called it. */
export type StoredReference = { key: string; name: string; contentType: string; bytes: number };

/** Everything the studio keeps between visits. The design is in `toData()` form, the compact JSON. */
export type StudioDraft = {
  step: StepId;
  templateId: TemplateId | null;
  productId: string | null;
  baseYarn: string | null;
  measurements: MeasurementInputs;
  design: StitchDesign | null;
  notes: string;
  references: StoredReference[];
  contact: Contact;
  /** The last few motifs the AI designer made, so a reload does not lose them. */
  aiMotifs: AiMotif[];
  /** The external-AI flow: description, copied prompt and pasted reply, so a long reply survives a reload. */
  aiExternal: ExternalFlow;
};

const REFERENCE_KEY = /^references\/[\w-]+\.(jpg|png|webp)$/;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const string = (value: unknown, max = 200) => (typeof value === 'string' ? value.slice(0, max) : '');

function parseReferences(raw: unknown): StoredReference[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .filter((r) => typeof r.key === 'string' && REFERENCE_KEY.test(r.key))
    .slice(0, MAX_REFERENCES)
    .map((r) => ({
      key: r.key as string,
      name: string(r.name, 120),
      contentType: string(r.contentType, 40),
      bytes: typeof r.bytes === 'number' ? r.bytes : 0,
    }));
}

/**
 * Reads a saved draft back. Local storage is the shopper's to edit and may come from an older
 * version, so every field is checked and anything unusable is dropped rather than trusted.
 */
export function parseDraft(raw: unknown): StudioDraft | null {
  if (!isRecord(raw)) return null;

  let design: StitchDesign | null = null;
  if (raw.design) {
    try {
      design = StitchDesign.fromData(raw.design);
    } catch {
      design = null;
    }
  }
  const templateId = isTemplateId(raw.templateId) ? raw.templateId : (design?.templateId ?? null);
  if (!templateId) return null;

  const measurements: MeasurementInputs = {};
  if (isRecord(raw.measurements)) {
    for (const key of MEASUREMENT_KEYS) {
      const value = raw.measurements[key];
      if (typeof value === 'string') measurements[key] = value.slice(0, 12);
    }
  }
  const contact = isRecord(raw.contact) ? raw.contact : {};

  return {
    step: isStepId(raw.step) ? raw.step : 'start',
    templateId,
    productId: typeof raw.productId === 'string' ? raw.productId : null,
    baseYarn: typeof raw.baseYarn === 'string' ? raw.baseYarn : null,
    measurements,
    design,
    notes: string(raw.notes, MAX_NOTES),
    references: parseReferences(raw.references),
    contact: { ...EMPTY_CONTACT, name: string(contact.name, 80), phone: string(contact.phone, 30), email: string(contact.email, 120) },
    aiMotifs: parseAiMotifs(raw.aiMotifs),
    aiExternal: parseExternalFlow(raw.aiExternal),
  };
}

export function readDraft(): StudioDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? parseDraft(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeDraft(draft: StudioDraft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, design: draft.design?.toData() ?? null }));
  } catch {
    // Private mode or full storage: the draft simply will not survive a reload.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear.
  }
}
