import Anthropic from '@anthropic-ai/sdk';
import { motifFromText, textMotifJsonSchema, textMotifSchema } from '@nexs/stitch';
import type { PatternGenerator, PatternOutcome, PatternRequest } from '../ports';
import { PATTERN_INSTRUCTIONS, patternRequestMessage } from '../services/pattern-prompt';

declare const process: { env?: Record<string, string | undefined> } | undefined;

/** The SDK surface this adapter uses, so tests can pass a stand-in. */
type MessagesClient = Pick<Anthropic, 'beta'>;

/**
 * Pattern generator on the Claude API. Output is constrained to the motif JSON schema and then
 * checked again strictly, so nothing the model writes reaches the editor unvalidated.
 */
export class ClaudePatternGenerator implements PatternGenerator {
  private client: MessagesClient | null;

  constructor(
    client?: MessagesClient,
    private readonly model = 'claude-opus-5-5',
  ) {
    this.client = client ?? null;
  }

  async generate(request: PatternRequest): Promise<PatternOutcome> {
    if (!this.client && !(typeof process !== 'undefined' && process.env?.ANTHROPIC_API_KEY?.trim())) {
      return { kind: 'failed' };
    }
    const yarnIds = request.yarns.map((y) => y.id);

    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await this.messages().beta.messages.create({
        model: this.model,
        max_tokens: 16000,
        // A declined request is re-run server-side on the recommended fallback model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: textMotifJsonSchema(yarnIds) } },
        system: [{ type: 'text', text: PATTERN_INSTRUCTIONS, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: patternRequestMessage(request) }],
      });
    } catch (error) {
      // Typed API errors (rate limit, overload, timeout, missing credentials) all mean "try again later" here.
      console.error('[nexs] pattern generation request failed:', error instanceof Anthropic.APIError ? `${error.status ?? ''} ${error.name}` : error instanceof Error ? error.name : 'unknown');
      return { kind: 'failed' };
    }

    if (response.stop_reason === 'refusal') return { kind: 'declined' };
    if (response.stop_reason !== 'end_turn') return { kind: 'failed' };

    const text = response.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')?.text;
    if (!text) return { kind: 'failed' };
    try {
      const motif = textMotifSchema.parse(JSON.parse(text));
      motifFromText(motif, yarnIds);
      return { kind: 'motif', motif };
    } catch {
      return { kind: 'failed' };
    }
  }

  /** Built on first use so a server without credentials still starts; the call then fails cleanly. */
  private messages(): MessagesClient {
    this.client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
    return this.client;
  }
}
