import { defineConfig } from 'vitest/config';

// The Firestore tests share one emulator and clear it between tests, so files run one at a time.
export default defineConfig({ test: { include: ['src/**/*.test.ts'], fileParallelism: false } });
