import { localize, DomainError } from '../domain';
import { motifFromText, type TextMotif } from '@nexs/stitch';
import type { CatalogRepository, PatternGenerator } from '../ports';

export const PATTERN_PROMPT_MAX = 300;

/** The prompt with whitespace collapsed, or null when it is too short or too long to send. */
export function normalizePatternPrompt(prompt: string): string | null {
  const p = prompt.trim().replace(/\s+/g, ' ');
  return p.length >= 3 && p.length <= PATTERN_PROMPT_MAX ? p : null;
}

export type PatternDesign = { kind: 'motif'; motif: TextMotif } | { kind: 'declined' } | { kind: 'failed' } | { kind: 'disabled' };

/**
 * The AI pattern designer behind its feature flag. It only offers the shop's yarns, and re-checks
 * whatever the generator returns against them before the editor can use it.
 */
export class PatternDesignService {
  constructor(
    private readonly deps: { generator: PatternGenerator | null; catalog: CatalogRepository; enabled: boolean },
  ) {}

  get isEnabled(): boolean {
    return this.deps.enabled && this.deps.generator !== null;
  }

  async design(input: { prompt: string; yarnIds: readonly string[] }): Promise<PatternDesign> {
    const { generator, catalog } = this.deps;
    if (!this.isEnabled || !generator) return { kind: 'disabled' };

    const prompt = normalizePatternPrompt(input.prompt);
    if (!prompt) throw new DomainError('prompt_invalid', `Describe the pattern in 3 to ${PATTERN_PROMPT_MAX} characters`);

    const yarns = (await catalog.listYarns()).map((y) => ({ id: y.id, name: localize(y.name, 'en'), hex: y.hex }));
    const known = new Set(yarns.map((y) => y.id));
    const preferredYarnIds = [...new Set(input.yarnIds)].filter((id) => known.has(id));

    const outcome = await generator.generate({ prompt, yarns, preferredYarnIds });
    if (outcome.kind !== 'motif') return outcome;
    try {
      motifFromText(outcome.motif, [...known]);
      return outcome;
    } catch {
      return { kind: 'failed' };
    }
  }
}
