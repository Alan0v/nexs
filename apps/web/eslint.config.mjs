import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Logical properties only: block physical left/right Tailwind utilities.
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Literal[value=/(^|\\s)(\\S+:)?-?(ml|mr|pl|pr|left|right)-\\S+|(^|\\s)(\\S+:)?(text-(left|right)|rounded-[lr]|border-[lr])(-\\S+)?(\\s|$)/]',
          message:
            'Use logical utilities (ms/me/ps/pe, start/end, text-start/end) for RTL support.',
        },
      ],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**']),
]);
