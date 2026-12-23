import { AfterViewInit, Component, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView } from '@codemirror/view';
import { keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { Sidebar } from './sidebar';
import { SaveDialog } from './save-dialog';

declare global {
  interface Window {
    electronAPI: {
      readonly isMac: boolean;
      saveNote: (content: string, title?: string) => Promise<boolean>;
    };
  }
}

@Component({
  selector: 'app-root',
  imports: [Sidebar, SaveDialog],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private readonly saveDialog = viewChild.required(SaveDialog);
  private editor?: EditorView;
  private saved = false;
  private saving = false;
  private revision = 0;
  protected readonly dirty = signal(false);
  protected readonly error = signal('');
  protected readonly isMac =
    (Reflect.get(window, 'electronAPI') as { isMac: boolean } | undefined)?.isMac ?? false;

  ngAfterViewInit(): void {
    this.editor = new EditorView({
      parent: this.editorHost().nativeElement,
      extensions: [
        basicSetup,
        markdown(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown editor' }),
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              this.requestSave();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            this.revision++;
            this.dirty.set(true);
          }
        }),
      ],
    });
  }

  protected requestSave(): void {
    if (this.saving || this.saveDialog().open) return;
    this.error.set('');
    if (!this.saved) {
      this.saveDialog().show();
      return;
    }
    void this.save();
  }

  protected submitSave(title: string): void {
    void this.save(title);
  }

  protected cancelSave(): void {
    this.editor?.focus();
  }

  private async save(title?: string): Promise<void> {
    if (!this.editor || this.saving) return;
    this.saving = true;
    const revision = this.revision;
    const content = this.editor.state.doc.toString();
    try {
      if (await window.electronAPI.saveNote(content, title)) {
        this.saved = true;
        this.dirty.set(this.revision !== revision);
      }
    } catch {
      this.error.set('Could not save the note. Please try again.');
    } finally {
      this.saving = false;
      this.editor.focus();
    }
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }
}
