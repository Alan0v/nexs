import { create } from 'zustand';
import { History, StitchDesign, type Edit, type Measurements, type TemplateId } from '@nexs/stitch';
import { EMPTY_EXTERNAL_FLOW, type ExternalFlow } from '@/lib/studio/ai-external';
import { MAX_AI_MOTIFS, type AiMotif } from '@/lib/studio/ai-motifs';
import { EMPTY_CONTACT, type Contact, type ContactField } from '@/lib/studio/contact';
import { clearDraft, MAX_NOTES, readDraft, type StoredReference, type StudioDraft } from '@/lib/studio/draft';
import { checkMeasurements, inputsFromPreset, type MeasurementInputs } from '@/lib/studio/measurements';
import { needsMeasurements, reachableStep, type StepId } from '@/lib/studio/steps';

/** Where a shopper's design starts. */
export type Start = { templateId: TemplateId; productId: string | null; baseYarn: string };

type StudioState = {
  /** The saved draft has been read (or there was none); nothing is shown or saved before that. */
  ready: boolean;
  /** The request went out; the draft is gone and must not be written again. */
  sent: boolean;
  step: StepId;
  templateId: TemplateId | null;
  productId: string | null;
  baseYarn: string | null;
  measurements: MeasurementInputs;
  design: StitchDesign | null;
  canUndo: boolean;
  canRedo: boolean;
  notes: string;
  references: StoredReference[];
  /** Object URLs of photos added in this tab, by reference key. Not saved: they die with the tab. */
  previews: Record<string, string>;
  contact: Contact;
  /** Motifs from the AI designer, newest first (at most MAX_AI_MOTIFS). */
  aiMotifs: AiMotif[];
  /** Where the shopper is in the external-AI flow (describe, copy the prompt, paste the reply). */
  aiExternal: ExternalFlow;

  hydrate: (options: { start: Start | null; step: StepId | null }) => void;
  setStep: (step: StepId) => void;
  begin: (start: Start) => void;
  setMeasurement: (key: keyof MeasurementInputs, value: string) => void;
  setMeasurements: (inputs: MeasurementInputs) => void;
  build: (measurements: Measurements) => void;
  commit: (design: StitchDesign, edit: Edit) => void;
  undo: () => void;
  redo: () => void;
  setNotes: (notes: string) => void;
  addReference: (reference: StoredReference, previewUrl: string) => void;
  removeReference: (key: string) => void;
  setContact: (field: ContactField, value: string) => void;
  addAiMotif: (motif: AiMotif) => void;
  removeAiMotif: (id: string) => void;
  markAiStamped: (id: string) => void;
  setAiExternal: (patch: Partial<ExternalFlow>) => void;
  markSent: () => void;
  reset: () => void;
};

// The undo history is a class with its own lifetime, so it lives beside the store, not in it.
let history = new History();
const flags = () => ({ canUndo: history.canUndo, canRedo: history.canRedo });

const blank = {
  step: 'start' as StepId,
  templateId: null,
  productId: null,
  baseYarn: null,
  measurements: {} as MeasurementInputs,
  design: null,
  notes: '',
  references: [] as StoredReference[],
  contact: EMPTY_CONTACT,
  aiMotifs: [] as AiMotif[],
  aiExternal: EMPTY_EXTERNAL_FLOW,
};

/** A piece with nothing to measure goes straight to a design; others wait for measurements. */
function startState(start: Start) {
  const base = {
    templateId: start.templateId,
    productId: start.productId,
    baseYarn: start.baseYarn,
    measurements: inputsFromPreset('M'),
    design: null as StitchDesign | null,
  };
  if (needsMeasurements(start.templateId)) return { ...base, step: 'measurements' as StepId };
  const { value } = checkMeasurements(start.templateId, base.measurements);
  const design = value ? StitchDesign.create({ templateId: start.templateId, measurements: value, baseYarn: start.baseYarn }) : null;
  return { ...base, design, step: 'design' as StepId };
}

function fromDraft(draft: StudioDraft) {
  return {
    step: draft.step,
    templateId: draft.templateId,
    productId: draft.productId,
    baseYarn: draft.baseYarn,
    measurements: draft.measurements,
    design: draft.design,
    notes: draft.notes,
    references: draft.references,
    contact: draft.contact,
    aiMotifs: draft.aiMotifs,
    aiExternal: draft.aiExternal,
  };
}

export const useStudioStore = create<StudioState>()((set, get) => ({
  ...blank,
  ready: false,
  sent: false,
  canUndo: false,
  canRedo: false,
  previews: {},

  hydrate: ({ start, step }) => {
    history = new History();
    const draft = readDraft();
    // A link that names a starting piece wins over an old draft, unless it is the same piece.
    const useDraft = draft && (!start || (draft.productId === start.productId && draft.templateId === start.templateId));
    const base = useDraft ? fromDraft(draft) : start ? { ...blank, ...startState(start) } : blank;
    const wanted = step ?? (useDraft ? draft.step : base.step);
    const hasDesign = base.design !== null;
    set({
      ...base,
      step: reachableStep(wanted, { templateId: base.templateId, hasDesign }),
      ready: true,
      sent: false,
      previews: {},
      ...flags(),
    });
  },

  setStep: (step) => set({ step: reachableStep(step, { templateId: get().templateId, hasDesign: get().design !== null }) }),

  begin: (start) => {
    history = new History();
    set({ ...startState(start), ...flags() });
  },

  setMeasurement: (key, value) => set((s) => ({ measurements: { ...s.measurements, [key]: value } })),
  setMeasurements: (measurements) => set({ measurements }),

  build: (measurements) => {
    const { templateId, baseYarn } = get();
    if (!templateId || !baseYarn) return;
    history = new History();
    set({ design: StitchDesign.create({ templateId, measurements, baseYarn }), ...flags() });
  },

  commit: (design, edit) => {
    history.record(edit);
    set({ design, ...flags() });
  },
  undo: () => {
    const { design } = get();
    if (design) set({ design: history.undo(design), ...flags() });
  },
  redo: () => {
    const { design } = get();
    if (design) set({ design: history.redo(design), ...flags() });
  },

  setNotes: (notes) => set({ notes: notes.slice(0, MAX_NOTES) }),
  addReference: (reference, previewUrl) =>
    set((s) => ({ references: [...s.references, reference], previews: { ...s.previews, [reference.key]: previewUrl } })),
  removeReference: (key) =>
    set((s) => {
      const url = s.previews[key];
      if (url) URL.revokeObjectURL(url);
      const previews = { ...s.previews };
      delete previews[key];
      return { references: s.references.filter((r) => r.key !== key), previews };
    }),
  setContact: (field, value) => set((s) => ({ contact: { ...s.contact, [field]: value } })),

  addAiMotif: (motif) => set((s) => ({ aiMotifs: [motif, ...s.aiMotifs].slice(0, MAX_AI_MOTIFS) })),
  removeAiMotif: (id) => set((s) => ({ aiMotifs: s.aiMotifs.filter((m) => m.id !== id) })),
  markAiStamped: (id) => set((s) => ({ aiMotifs: s.aiMotifs.map((m) => (m.id === id ? { ...m, stamped: true } : m)) })),
  setAiExternal: (patch) => set((s) => ({ aiExternal: { ...s.aiExternal, ...patch } })),

  markSent: () => {
    clearDraft();
    set({ sent: true });
  },
  reset: () => {
    for (const url of Object.values(get().previews)) URL.revokeObjectURL(url);
    history = new History();
    clearDraft();
    set({ ...blank, previews: {}, ...flags() });
  },
}));
