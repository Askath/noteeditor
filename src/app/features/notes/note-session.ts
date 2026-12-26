import { computed, inject, Service, signal } from '@angular/core';
import { NOTE_LIBRARY } from '../../electron-api';
import type { NoteSummary, ProjectAction } from '../../notes.types';

export type EditorAction =
  | { kind: 'new' }
  | { kind: 'open'; noteId: string }
  | { kind: 'import'; projectId: string }
  | ProjectAction;

export type SwitchEvent = 'request' | 'discard' | 'cancel' | 'saved';
type SwitchDecision =
  { kind: 'prompt' | 'apply'; action: EditorAction } | { kind: 'stay' | 'cancel-import' };

export function decideSwitch(
  action: EditorAction | undefined,
  dirty: boolean,
  event: SwitchEvent,
): SwitchDecision {
  if (!action) return { kind: 'stay' };
  if (event === 'request' && dirty) return { kind: 'prompt', action };
  if (event === 'cancel' || (event === 'saved' && dirty))
    return { kind: action.kind === 'import' ? 'cancel-import' : 'stay' };
  return { kind: 'apply', action };
}

@Service()
export class NoteSession {
  private readonly api = inject(NOTE_LIBRARY);
  private readonly active = signal<NoteSummary | undefined>(undefined);
  private editVersion = 0;
  private readonly modified = signal(false);
  readonly dirty = this.modified.asReadonly();
  readonly id = computed(() => this.active()?.id);
  readonly tags = computed(() => this.active()?.tags ?? []);
  readonly title = computed(() => this.active()?.title ?? 'Untitled');

  edit(): void {
    this.editVersion++;
    this.modified.set(true);
  }

  load(note: NoteSummary | undefined): void {
    this.active.set(note);
    this.editVersion = 0;
    this.modified.set(false);
  }

  async save(
    projectId: string | undefined,
    markdown: string,
    title = '',
    copy = false,
  ): Promise<void> {
    if (!this.api || !projectId) throw new Error('Project not found');
    const version = this.editVersion;
    const note = copy ? undefined : this.active();
    const result = await this.api.saveNote(
      note
        ? { projectId: note.projectId, markdown, noteId: note.id, expectedRevision: note.revision }
        : { projectId, markdown, title },
    );
    this.active.set(result);
    this.modified.set(this.editVersion !== version);
  }
}
