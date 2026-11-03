/**
 * How the studio offers the AI pattern designer, decided on the server: not at all, through
 * the shopper's own AI chat (copy a prompt, paste the reply), or through the shop's Claude API.
 */
export type PatternMode = 'off' | 'external' | 'api';
