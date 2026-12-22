import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  // Cache the UI runtime independently as the campaign content grows.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'runtime', test: /node_modules/ }] },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    restoreMocks: true,
  },
});
