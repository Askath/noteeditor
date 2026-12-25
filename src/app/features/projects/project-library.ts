import { computed, inject, linkedSignal, Service, signal } from '@angular/core';
import { ELECTRON_API } from '../../electron-api';
import type {
  Explorer,
  ExplorerSort,
  Folder,
  Project,
  ProjectAction,
  SearchableNote,
} from '../../notes.types';

@Service()
export class ProjectLibrary {
  private readonly api = inject(ELECTRON_API);
  private readonly selected = signal<string | undefined>(undefined);
  private readonly list = signal<Project[]>([]);
  private readonly data = linkedSignal({
    source: this.selected,
    computation: (): Explorer => ({ notes: [], folders: [], sort: 'recent' }),
  });
  private load = 0;
  readonly projects = this.list.asReadonly();
  readonly projectId = this.selected.asReadonly();
  readonly explorer = this.data.asReadonly();
  readonly error = signal('');
  readonly projectName = computed(
    () => this.projects().find(({ id }) => id === this.projectId())?.name ?? 'Project',
  );
  readonly searchableNotes = linkedSignal({
    source: this.selected,
    computation: (): SearchableNote[] | undefined => undefined,
  });

  private get bridge() {
    if (!this.api) throw new Error('Project library unavailable');
    return this.api;
  }

  async initialize(): Promise<string | null> {
    const { projects, lastProjectId, lastNoteId } = await this.bridge.getProjects();
    this.list.set(projects);
    this.selected.set(lastProjectId);
    return lastNoteId;
  }

  async importDestination(): Promise<string> {
    const { projects, lastProjectId } = await this.bridge.getProjects();
    this.list.set(projects);
    const current = this.projectId();
    return current && projects.some(({ id }) => id === current) ? current : lastProjectId;
  }

  async switchProject(action: ProjectAction): Promise<void> {
    if (action.kind === 'open-project') {
      const explorer = await this.bridge.openProject(action.projectId);
      this.selected.set(action.projectId);
      this.data.set(explorer);
    } else {
      const project = await this.bridge.createProject(action.name);
      this.list.update((projects) =>
        [...projects, project].sort((a, b) => a.name.localeCompare(b.name)),
      );
      this.selected.set(project.id);
    }
    this.error.set('');
    this.load++;
  }

  async refresh(): Promise<void> {
    const projectId = this.projectId();
    if (!projectId) return;
    const load = ++this.load;
    const current = () => load === this.load && projectId === this.projectId();
    try {
      const explorer = await this.bridge.getExplorer(projectId);
      if (current()) {
        this.data.set(explorer);
        this.error.set('');
      }
    } catch {
      if (current()) this.error.set('Could not load notes for this project.');
    }
  }

  async notesChanged(projectId?: string): Promise<void> {
    if (projectId) this.selected.set(projectId);
    this.searchableNotes.set(undefined);
    await this.refresh();
  }

  async loadSearch(projectId: string): Promise<void> {
    if (this.searchableNotes()) return;
    const notes = await this.bridge.getSearchableNotes(projectId);
    if (projectId === this.projectId()) this.searchableNotes.set(notes);
  }

  async sort(projectId: string, sort: ExplorerSort): Promise<void> {
    await this.bridge.setExplorerSort(projectId, sort);
    void this.refresh();
  }

  async createFolder(projectId: string, name: string, parentId: string | null): Promise<Folder> {
    const folder = await this.bridge.createFolder(projectId, name, parentId);
    void this.refresh();
    return folder;
  }

  async moveNote(projectId: string, noteId: string, folderId: string | null): Promise<void> {
    await this.bridge.moveNote(projectId, noteId, folderId);
    void this.refresh();
  }
}
