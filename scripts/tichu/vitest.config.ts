import { defineConfig } from 'vitest/config';

// Separate from `npm test` because these need Java and the Firestore emulator.
export default defineConfig({
  test: { include: ['scripts/tichu/firestore-rules.ts'] },
});
