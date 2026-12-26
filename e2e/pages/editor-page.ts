import type { Page } from '@playwright/test';

export class EditorPage {
  constructor(private readonly page: Page) {}

  get editor() {
    return this.page.getByRole('textbox', { name: 'Markdown editor' });
  }

  get library() {
    return this.page.getByRole('complementary', { name: 'Library' });
  }

  get project() {
    return this.library.getByTitle('Open project', { exact: true });
  }

  get settings() {
    return this.library.getByRole('button', { name: /^Settings\b/ });
  }

  get sidebarToggle() {
    return this.page.getByRole('button', { name: 'Toggle sidebar' });
  }

  get newNote() {
    return this.page
      .getByRole('toolbar', { name: 'Editor toolbar' })
      .getByRole('button', { name: 'New note', exact: true });
  }

  get saveDialog() {
    return this.page.getByRole('dialog', { name: 'Save note' });
  }

  get unsavedDialog() {
    return this.page.getByRole('dialog', { name: 'Unsaved changes' });
  }
}
