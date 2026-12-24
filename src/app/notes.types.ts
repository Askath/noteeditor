export interface Project {
  id: string;
  name: string;
}

export interface NoteSummary {
  id: string;
  projectId: string;
  title: string;
  revision: number;
  updatedAt: number;
}

export interface Note extends NoteSummary {
  markdown: string;
}

export type SaveNote = { projectId: string; markdown: string } & (
  { title: string } | { noteId: string; expectedRevision: number }
);

declare global {
  interface Window {
    electronAPI?: {
      readonly isMac: boolean;
      getProjects: () => Promise<{ projects: Project[]; lastProjectId: string }>;
      listNotes: (projectId: string) => Promise<NoteSummary[]>;
      readNote: (projectId: string, id: string) => Promise<Note>;
      saveNote: (request: SaveNote) => Promise<NoteSummary>;
      peekImport: () => Promise<string | null>;
      finishImport: (projectId?: string) => Promise<Note | null>;
      onImportAvailable: (callback: () => void) => () => void;
    };
  }
}
