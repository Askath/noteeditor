const { randomUUID } = require('node:crypto');
const { readdirSync, readFileSync } = require('node:fs');
const { extname, join, parse } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const defaultProjectId = 'default';
const noteColumns =
  'id, project_id AS projectId, notebook_id AS notebookId, title, revision, updated_at AS updatedAt';

function isMarkdown(filename) {
  return ['.md', '.markdown'].includes(extname(filename).toLowerCase());
}

function readMarkdown(filename) {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(filename));
}

function openLibrary(directory) {
  const db = new DatabaseSync(join(directory, 'notes.sqlite'));
  const close = () => db.close();

  function transaction(operation) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function requireProject(projectId) {
    if (
      typeof projectId !== 'string' ||
      !db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId)
    ) {
      throw new Error('Project not found');
    }
  }

  function readNote(projectId, id) {
    requireProject(projectId);
    if (typeof id !== 'string') throw new Error('Invalid note ID');
    const note = db
      .prepare(`SELECT ${noteColumns}, markdown FROM notes WHERE project_id = ? AND id = ?`)
      .get(projectId, id);
    if (!note) throw new Error('Note not found');
    return note;
  }

  function indexNote(note) {
    db.prepare('DELETE FROM notes_fts WHERE note_id = ?').run(note.id);
    db.prepare('INSERT INTO notes_fts (note_id, title, markdown) VALUES (?, ?, ?)').run(
      note.id,
      note.title,
      note.markdown,
    );
  }

  function createNote(projectId, title, markdown) {
    requireProject(projectId);
    if (typeof title !== 'string' || !title.trim() || typeof markdown !== 'string') {
      throw new Error('Invalid note');
    }

    const id = randomUUID();
    ensureRootNotebook(projectId);
    const now = Date.now();
    const note = db
      .prepare(
        `
      INSERT INTO notes (id, project_id, notebook_id, title, markdown, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      RETURNING ${noteColumns}, markdown
    `,
      )
      .get(id, projectId, projectId, title.trim(), markdown, now, now);
    indexNote(note);
    return note;
  }

  function ensureRootNotebook(projectId) {
    db.prepare('INSERT OR IGNORE INTO notebooks (id, project_id, name) VALUES (?, ?, ?)').run(
      projectId,
      projectId,
      'Notes',
    );
  }

  function requireFolder(projectId, folderId) {
    if (
      typeof folderId !== 'string' ||
      folderId === projectId ||
      !db
        .prepare('SELECT id FROM notebooks WHERE project_id = ? AND id = ?')
        .get(projectId, folderId)
    ) {
      throw new Error('Folder not found');
    }
  }

  function listNotes(projectId) {
    requireProject(projectId);
    return db
      .prepare(
        `
      SELECT ${noteColumns} FROM notes
      WHERE project_id = ?
      ORDER BY updated_at DESC, title COLLATE NOCASE, id
    `,
      )
      .all(projectId);
  }

  function getSetting(key) {
    return db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value;
  }

  function setSetting(key, value) {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
  }

  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS notebooks (
        id TEXT NOT NULL,
        project_id TEXT NOT NULL REFERENCES projects(id),
        name TEXT NOT NULL,
        parent_id TEXT,
        PRIMARY KEY (project_id, id)
      );
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY NOT NULL,
        project_id TEXT NOT NULL,
        notebook_id TEXT NOT NULL,
        title TEXT NOT NULL,
        markdown TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (project_id, notebook_id) REFERENCES notebooks(project_id, id)
      );
      CREATE INDEX IF NOT EXISTS notes_by_project ON notes (project_id, updated_at DESC);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(note_id UNINDEXED, title, markdown);
    `);
    transaction(() => {
      if (
        !db
          .prepare('PRAGMA table_info(notebooks)')
          .all()
          .some(({ name }) => name === 'parent_id')
      ) {
        db.exec('ALTER TABLE notebooks ADD COLUMN parent_id TEXT');
      }
      db.prepare('INSERT OR IGNORE INTO projects (id, name) VALUES (?, ?)').run(
        defaultProjectId,
        'Default project',
      );
      ensureRootNotebook(defaultProjectId);
      if (getSetting('legacy-notes-imported')) return;

      const legacy = join(directory, 'notes');
      let entries;
      try {
        entries = readdirSync(legacy, { withFileTypes: true });
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        entries = [];
      }
      for (const entry of entries) {
        if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') {
          createNote(
            defaultProjectId,
            parse(entry.name).name,
            readMarkdown(join(legacy, entry.name)),
          );
        }
      }
      setSetting('legacy-notes-imported', 'true');
    });
  } catch (error) {
    close();
    throw error;
  }

  return {
    close,
    getProjects() {
      const projects = db.prepare('SELECT id, name FROM projects ORDER BY name, id').all();
      const last = getSetting('last-project');
      return {
        projects,
        lastProjectId: projects.some(({ id }) => id === last) ? last : defaultProjectId,
      };
    },
    listNotes,
    getExplorer(projectId) {
      const notes = listNotes(projectId);
      const folders = db
        .prepare(
          `
        SELECT id, name, parent_id AS parentId FROM notebooks
        WHERE project_id = ? AND id != ?
      `,
        )
        .all(projectId, projectId);
      const sort = getSetting(`explorer-sort:${projectId}`) === 'name' ? 'name' : 'recent';
      return { notes, folders, sort };
    },
    createFolder(projectId, name, parentId) {
      requireProject(projectId);
      if (typeof name !== 'string' || !name.trim()) throw new Error('Folder name is required');
      const trimmed = name.trim().normalize('NFC');
      return transaction(() => {
        if (parentId !== null) requireFolder(projectId, parentId);
        const siblings = db
          .prepare(
            `
          SELECT name FROM notebooks WHERE project_id = ? AND id != ? AND parent_id IS ?
        `,
          )
          .all(projectId, projectId, parentId);
        if (siblings.some((folder) => folder.name.toLowerCase() === trimmed.toLowerCase())) {
          throw new Error('A folder with that name already exists');
        }
        return db
          .prepare(
            `
          INSERT INTO notebooks (id, project_id, name, parent_id) VALUES (?, ?, ?, ?)
          RETURNING id, name, parent_id AS parentId
        `,
          )
          .get(randomUUID(), projectId, trimmed, parentId);
      });
    },
    moveNote(projectId, noteId, folderId) {
      requireProject(projectId);
      if (typeof noteId !== 'string') throw new Error('Invalid note ID');
      return transaction(() => {
        if (folderId === null) ensureRootNotebook(projectId);
        else requireFolder(projectId, folderId);
        const result = db
          .prepare(
            `
          UPDATE notes SET notebook_id = ? WHERE project_id = ? AND id = ?
        `,
          )
          .run(folderId ?? projectId, projectId, noteId);
        if (!result.changes) throw new Error('Note not found');
      });
    },
    setExplorerSort(projectId, sort) {
      requireProject(projectId);
      if (sort !== 'recent' && sort !== 'name') throw new Error('Invalid sort order');
      setSetting(`explorer-sort:${projectId}`, sort);
    },
    readNote,
    saveNote({ projectId, title, markdown, noteId, expectedRevision }) {
      return transaction(() => {
        if (noteId === undefined) return createNote(projectId, title, markdown);
        requireProject(projectId);
        if (
          typeof noteId !== 'string' ||
          typeof markdown !== 'string' ||
          !Number.isSafeInteger(expectedRevision)
        ) {
          throw new Error('Invalid update');
        }

        const note = db
          .prepare(
            `
          UPDATE notes SET markdown = ?, revision = revision + 1, updated_at = ?
          WHERE id = ? AND project_id = ? AND revision = ?
          RETURNING ${noteColumns}, markdown
        `,
          )
          .get(markdown, Date.now(), noteId, projectId, expectedRevision);
        if (!note) throw new Error('Note revision conflict');
        indexNote(note);
        return note;
      });
    },
    importNote(projectId, title, markdown) {
      return transaction(() => {
        const note = createNote(projectId, title, markdown);
        setSetting('last-project', projectId);
        return note;
      });
    },
  };
}

module.exports = { openLibrary, isMarkdown, readMarkdown };
