import { describe, expect, it } from 'vitest';
import type { TextMotif } from '@nexs/stitch';
import { ClaudePatternGenerator, InMemoryCatalogRepository } from '../adapters';
import type { PatternGenerator } from '../ports';
import { seedCategories, seedProducts, seedYarns } from '../seed/catalog';
import { PatternDesignService } from './pattern-design-service';

const catalog = new InMemoryCatalogRepository({ categories: seedCategories, yarns: seedYarns, products: seedProducts });
const heart: TextMotif = { name: 'Heart', rows: ['.A.A.', 'AAAAA', '.AAA.', '..A..'], legend: [{ symbol: 'A', yarn: 'rose', stitch: 'sc' }], tile: 'row' };

/** Records the request and answers like the Messages API would. */
function fakeClient(reply: { stop_reason: string; text?: string } | Error) {
  const calls: Record<string, unknown>[] = [];
  const client = {
    beta: {
      messages: {
        create: async (params: Record<string, unknown>) => {
          calls.push(params);
          if (reply instanceof Error) throw reply;
          return { stop_reason: reply.stop_reason, content: [{ type: 'thinking', thinking: '' }, ...(reply.text ? [{ type: 'text', text: reply.text }] : [])] };
        },
      },
    },
  };
  return { client: client as unknown as ConstructorParameters<typeof ClaudePatternGenerator>[0], calls };
}

const request = { prompt: 'small rose hearts', yarns: seedYarns.map((y) => ({ id: y.id, name: y.name.en, hex: y.hex })), preferredYarnIds: ['rose'] };

describe('ClaudePatternGenerator', () => {
  it('asks for schema-constrained output with refusal fallbacks and returns a checked motif', async () => {
    const { client, calls } = fakeClient({ stop_reason: 'end_turn', text: JSON.stringify(heart) });
    const outcome = await new ClaudePatternGenerator(client).generate(request);
    expect(outcome).toEqual({ kind: 'motif', motif: heart });

    const params = calls[0]!;
    expect(params).toMatchObject({ model: 'claude-opus-5-5', fallbacks: 'default', betas: ['server-side-fallback-2026-07-01'] });
    expect(params.output_config).toMatchObject({ effort: 'medium', format: { type: 'json_schema' } });
    const [message] = params.messages as { content: string }[];
    expect(message!.content).toContain('<request>\nsmall rose hearts\n</request>');
  });

  it('reports a refusal as declined, and truncated or malformed output as failed', async () => {
    expect(await new ClaudePatternGenerator(fakeClient({ stop_reason: 'refusal' }).client).generate(request)).toEqual({ kind: 'declined' });
    expect(await new ClaudePatternGenerator(fakeClient({ stop_reason: 'max_tokens', text: '{"name":' }).client).generate(request)).toEqual({ kind: 'failed' });
    expect(await new ClaudePatternGenerator(fakeClient({ stop_reason: 'end_turn', text: 'not json' }).client).generate(request)).toEqual({ kind: 'failed' });
    const ragged = { ...heart, rows: ['AA', 'A'] };
    expect(await new ClaudePatternGenerator(fakeClient({ stop_reason: 'end_turn', text: JSON.stringify(ragged) }).client).generate(request)).toEqual({ kind: 'failed' });
  });

  it('turns API errors into failed instead of throwing', async () => {
    expect(await new ClaudePatternGenerator(fakeClient(new Error('network down')).client).generate(request)).toEqual({ kind: 'failed' });
  });

  it('fast-fails without calling the SDK when no client or API key is configured', async () => {
    const prev = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      expect(await new ClaudePatternGenerator().generate(request)).toEqual({ kind: 'failed' });
    } finally {
      if (prev !== undefined) process.env.ANTHROPIC_API_KEY = prev;
    }
  });
});

describe('PatternDesignService', () => {
  const generator = (motif: unknown): PatternGenerator => ({ generate: async () => ({ kind: 'motif', motif: motif as TextMotif }) });

  it('is off unless the flag is on and a generator exists', async () => {
    expect(await new PatternDesignService({ generator: generator(heart), catalog, enabled: false }).design({ prompt: 'hearts', yarnIds: [] })).toEqual({ kind: 'disabled' });
    expect(new PatternDesignService({ generator: null, catalog, enabled: true }).isEnabled).toBe(false);
  });

  it('checks the prompt and re-checks the motif against the shop yarns', async () => {
    const svc = new PatternDesignService({ generator: generator({ ...heart, legend: [{ symbol: 'A', yarn: 'neon-green', stitch: 'sc' }] }), catalog, enabled: true });
    await expect(svc.design({ prompt: 'x', yarnIds: [] })).rejects.toMatchObject({ code: 'prompt_invalid' });
    expect(await svc.design({ prompt: 'zig zags', yarnIds: [] })).toEqual({ kind: 'failed' });
    const ok = new PatternDesignService({ generator: generator(heart), catalog, enabled: true });
    expect(await ok.design({ prompt: 'hearts', yarnIds: ['rose', 'unknown'] })).toEqual({ kind: 'motif', motif: heart });
  });
});
