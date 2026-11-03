import 'server-only';
import type { PatternGenerator, PatternOutcome, PatternRequest } from '@nexs/core';

const DELAY_MS = 400;

/**
 * Stand-in for the Claude generator so end-to-end tests (and demos) never reach the real API or
 * need credentials. Switched on only by NEXS_AI_PATTERNS=fake; it is not a production setting.
 * The delay is long enough for the loading state to be seen and tested.
 */
export class FakePatternGenerator implements PatternGenerator {
  async generate(request: PatternRequest): Promise<PatternOutcome> {
    await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
    if (/\blogo\b/i.test(request.prompt)) return { kind: 'declined' };
    return {
      kind: 'motif',
      motif: {
        name: 'Small hearts',
        rows: ['.A.A.', 'AAAAA', '.AAA.', '..A..'],
        legend: [{ symbol: 'A', yarn: 'rose', stitch: 'sc' }],
        tile: 'row',
      },
    };
  }
}
