import { describe, expect, it } from 'vitest';
import { externalPatternPrompt, patternFixMessage, readPatternReply } from './pattern-prompt';

const yarns = [
  { id: 'rose', name: 'Rose', hex: '#f43f5e' },
  { id: 'gold', name: 'Gold', hex: '#f59e0b' },
];
const allowed = yarns.map((y) => y.id);
const zigzag = { name: 'Gold zig-zag', rows: ['AA....AA', '.AA..AA.', '..AAAA..'], legend: [{ symbol: 'A', yarn: 'gold', stitch: 'sc' }], tile: 'row' };

describe('externalPatternPrompt', () => {
  it('carries the rules, the exact reply format, the yarns and the shopper request', () => {
    const prompt = externalPatternPrompt({ prompt: 'zikzak kenar, altın', yarns, preferredYarnIds: ['gold'] });
    expect(prompt).toContain('At most 3 yarns in any one row');
    expect(prompt).toContain('Reply with only one JSON object');
    expect(prompt).toContain('"yarn" must be one of: rose, gold.');
    expect(prompt).toContain('Use these yarns: gold.');
    expect(prompt).toContain('<request>\nzikzak kenar, altın\n</request>');
  });
});

describe('readPatternReply', () => {
  it('reads bare JSON, JSON in a code fence, and JSON wrapped in chat text', () => {
    const json = JSON.stringify(zigzag);
    for (const reply of [json, `\`\`\`json\n${json}\n\`\`\``, `Here is your pattern!\n\n${json}\n\nEnjoy crocheting it.`]) {
      expect(readPatternReply(reply, allowed)).toEqual({ ok: true, motif: zigzag });
    }
  });

  it('says exactly what is wrong so the shopper can ask for a fix', () => {
    const problem = (reply: unknown) => {
      const r = readPatternReply(typeof reply === 'string' ? reply : JSON.stringify(reply), allowed);
      return r.ok ? 'ok' : `${r.problem}: ${r.detail}`;
    };
    expect(problem('Sorry, I cannot help with that.')).toMatch(/^no_json/);
    expect(problem({ name: 'x' })).toMatch(/^bad_format/);
    expect(problem({ ...zigzag, rows: Array(30).fill('AA') })).toMatch(/^too_big/);
    expect(problem({ ...zigzag, rows: ['AA..', 'A..'] })).toBe('ragged_rows: All rows must have the same length: row 2 has 3 characters, row 1 has 4.');
    expect(problem({ ...zigzag, legend: [...zigzag.legend, { symbol: 'A', yarn: 'rose', stitch: 'sc' }] })).toMatch(/^duplicate_symbol/);
    expect(problem({ ...zigzag, legend: [{ symbol: 'A', yarn: 'teal', stitch: 'sc' }] })).toMatch(/^unknown_yarn: "teal"/);
    expect(problem({ ...zigzag, rows: ['AB'] })).toMatch(/^unknown_symbol: .*"B"/);
    expect(problem({ ...zigzag, rows: ['....'] })).toMatch(/^empty/);
  });

  it('builds a correction message for the AI chat', () => {
    expect(patternFixMessage('Row 2 is short.')).toBe('Your reply could not be used: Row 2 is short. Please send the corrected motif again, as only the JSON object.');
  });
});
