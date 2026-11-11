/**
 * How the studio shows the AI pattern designer, decided on the server:
 * - `api`: live Claude API (or the e2e test fake) is ready to generate patterns.
 * - `unavailable`: shown in the studio with a warning while no Claude API key is configured.
 * - `off`: hidden completely.
 */
export type PatternMode = 'unavailable' | 'api' | 'off';
