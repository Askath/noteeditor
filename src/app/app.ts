import { AfterViewInit, Component, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView } from '@codemirror/view';
import { keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';

declare global {
  interface Window {
    electronAPI: { saveNote: (content: string, title?: string) => Promise<boolean> };
  }
}

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private readonly saveDialog = viewChild.required<ElementRef<HTMLDialogElement>>('saveDialog');
  private editor?: EditorView;
  private saved = false;
  private saving = false;
  private revision = 0;
  protected readonly dirty = signal(false);
  protected readonly error = signal('');

  ngAfterViewInit(): void {
    this.editor = new EditorView({
      parent: this.editorHost().nativeElement,
      extensions: [
        basicSetup,
        markdown(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown editor' }),
        keymap.of([{ key: 'Mod-s', run: () => { this.requestSave(); return true; } }]),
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
    if (this.saving || this.saveDialog().nativeElement.open) return;
    this.error.set('');
    if (!this.saved) {
      this.saveDialog().nativeElement.showModal();
      return;
    }
    void this.save();
  }

  protected submitSave(event: Event, title: string): void {
    event.preventDefault();
    if (!title.trim() || this.saving) return;
    this.saveDialog().nativeElement.close();
    void this.save(title.trim());
  }

  protected cancelSave(): void {
    this.saveDialog().nativeElement.close();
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
