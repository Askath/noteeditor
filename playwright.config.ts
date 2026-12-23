import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  retries: process.env['CI'] ? 2 : 0,
  reporter: 'list',
});
