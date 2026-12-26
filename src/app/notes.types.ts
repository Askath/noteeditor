export interface EditorPreferences {
  fontFamily: 'default' | 'menlo' | 'consolas' | 'courier-new' | `local:${string}`;
  fontSize: number;
  theme?: string;
}

export interface Project {
  id: string;
  name: string;
}

export type ProjectCommand = 'new' | 'open';

export type ProjectAction =
  { kind: 'create-project'; name: string } | { kind: 'open-project'; projectId: string };

export type ExplorerSort = 'recent' | 'name';

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface Explorer {
  notes: NoteSummary[];
  folders: Folder[];
  sort: ExplorerSort;
}

export interface NoteSummary {
  id: string;
  projectId: string;
  notebookId: string;
  title: string;
  revision: number;
  excerpt?: string;
  updatedAt: number;
  tags: readonly string[];
}

export interface Note extends NoteSummary {
  markdown: string;
}

export interface BodyMatch {
  noteId: string;
}

export type SaveNote = { projectId: string; markdown: string } & (
  { title: string } | { noteId: string; expectedRevision: number }
);

export interface NoteLibrary {
  getProjects: () => Promise<{
    projects: Project[];
    lastProjectId: string;
    lastNoteId: string | null;
  }>;
  createProject: (name: string) => Promise<Project>;
  openProject: (projectId: string) => Promise<Explorer>;
  getExplorer: (projectId: string) => Promise<Explorer>;
  searchNoteBodies: (request: { projectId: string; query: string }) => Promise<BodyMatch[]>;
  createFolder: (projectId: string, name: string, parentId: string | null) => Promise<Folder>;
  moveNote: (projectId: string, noteId: string, folderId: string | null) => Promise<void>;
  setExplorerSort: (projectId: string, sort: ExplorerSort) => Promise<void>;
  openNote: (projectId: string, id: string) => Promise<Note>;
  saveNote: (request: SaveNote) => Promise<NoteSummary>;
}

declare global {
  interface Window {
    electronAPI?: NoteLibrary & {
      readonly isMac: boolean;
      exportUserCSS?: (css: string) => Promise<void>;
      onDisableUserStyles?: (callback: () => void) => () => void;
      getEditorPreferences: () => Promise<EditorPreferences>;
      saveEditorPreferences: (preferences: EditorPreferences) => Promise<void>;
      takeProjectMenu: () => Promise<ProjectCommand | null>;
      onProjectMenuAvailable: (callback: () => void) => () => void;
      onOpenNoteRequested: (callback: () => void) => () => void;
      peekImport: () => Promise<string | null>;
      pickMarkdown: () => Promise<void>;
      finishImport: (projectId?: string) => Promise<Note | null>;
      onImportAvailable: (callback: () => void) => () => void;
      showNoteContextMenu: (noteId: string) => Promise<void>;
      setMoveNoteEnabled: (enabled: boolean) => Promise<void>;
      onMoveNoteRequested: (callback: (noteId?: string) => void) => () => void;
    };
  }
}
