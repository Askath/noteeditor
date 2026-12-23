import type { Page } from '@playwright/test';

export class EditorPage {
  constructor(private readonly page: Page) {}

  get editor() {
    return this.page.getByRole('textbox', { name: 'Markdown editor' });
  }

  get sidebarToggle() {
    return this.page.getByRole('button', { name: 'Toggle sidebar' });
  }

  get newNote() {
    return this.page.getByRole('button', { name: 'New note' });
  }

  get saveDialog() {
    return this.page.getByRole('dialog', { name: 'Save note' });
  }

  get unsavedDialog() {
    return this.page.getByRole('dialog', { name: 'Unsaved changes' });
  }
}
