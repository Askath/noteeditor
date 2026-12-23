import {
  _electron as electron,
  test as base,
  type ElectronApplication,
  type Page,
} from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EditorPage } from './pages/editor-page';

type ElectronFixtures = {
  dataDir: string;
  app: ElectronApplication;
  window: Page;
  editorPage: EditorPage;
};

export const test = base.extend<ElectronFixtures>({
  dataDir: async ({}, use) => {
    const directory = await mkdtemp(join(tmpdir(), 'noteeditor-e2e-'));
    try {
      await use(directory);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
  app: async ({ dataDir }, use) => {
    const app = await electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
    try {
      await use(app);
    } finally {
      await app.close();
    }
  },
  window: async ({ app }, use) => {
    await use(await app.firstWindow());
  },
  editorPage: async ({ window }, use) => {
    await use(new EditorPage(window));
  },
});

export { expect } from '@playwright/test';
