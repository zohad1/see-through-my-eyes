import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['{packages,apps}/*/tests/**/*.test.ts'], hookTimeout: 90_000 },
});
