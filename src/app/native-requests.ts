import { DestroyRef, inject, Injectable } from '@angular/core';
import { ELECTRON_API } from './electron-api';
import type { ProjectCommand } from './notes.types';

@Injectable()
export class NativeRequests {
  private readonly api = inject(ELECTRON_API);
  private readonly lifetime = inject(DestroyRef);
  private projectPending = true;
  private changed = false;
  private openPending = false;
  checking = false;

  listen(check: () => void, open: () => void, move: (id?: string) => void): void {
    const api = this.api;
    if (!api) return;
    const notify = () => {
      this.changed = true;
      check();
    };
    this.lifetime.onDestroy(
      api.onProjectMenuAvailable(() => {
        this.projectPending = true;
        notify();
      }),
    );
    this.lifetime.onDestroy(api.onImportAvailable(notify));
    this.lifetime.onDestroy(api.onOpenNoteRequested(open));
    this.lifetime.onDestroy(api.onMoveNoteRequested(move));
  }

  deferOpen(): boolean {
    if (this.checking) this.openPending = true;
    return this.checking;
  }

  async discardImport(): Promise<boolean> {
    try {
      await this.api?.finishImport();
      return true;
    } catch {
      return false;
    }
  }

  async check(ui: {
    busy: () => boolean;
    project: (command: ProjectCommand) => void;
    importFile: (filename: string) => Promise<void>;
    open: () => void;
    error: (message: string) => void;
  }): Promise<void> {
    if (!this.api || ui.busy()) return;
    this.checking = true;
    this.changed = false;
    let filename: string | null = null;
    try {
      if (this.projectPending) {
        this.projectPending = false;
        const command = await this.api.takeProjectMenu().catch(() => {
          ui.error('Could not open the project menu.');
          return null;
        });
        if (this.lifetime.destroyed) return;
        if (command) {
          ui.project(command);
          return;
        }
      }
      filename = await this.api.peekImport();
      if (filename && !this.lifetime.destroyed) await ui.importFile(filename);
    } catch {
      ui.error('Could not prepare the Markdown import.');
      if (filename) {
        if (await this.discardImport()) this.changed = true;
        else ui.error('Could not cancel the Markdown import.');
      }
    } finally {
      this.checking = false;
      if (!this.lifetime.destroyed && !ui.busy()) {
        if (this.changed) void this.check(ui);
        else if (this.openPending) {
          this.openPending = false;
          ui.open();
        }
      }
    }
  }
}
