const { searchBodies, startSearchWorker } = require('./body-search.cjs');
const { randomUUID } = require('node:crypto');
const { readdirSync, readFileSync } = require('node:fs');
const { extname, join, parse } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { isScalar, isSeq, parseDocument } = require('yaml');
const sampleNotes = require('./sample-notes.cjs');

function parseTags(markdown) {
  const frontMatter = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)(?<=\n)---[ \t]*(?=\r?\n|$)/.exec(markdown);
  if (!frontMatter) return [];
  const document = parseDocument(frontMatter[1]);
  if (document.errors.length) return [];
  const field = document.get('tags', true);
  const values = isSeq(field)
    ? field.items.filter(isScalar).map(({ value }) => value)
    : isScalar(field) && typeof field.value === 'string'
      ? field.value.split(',')
      : [];
  const tags = new Map();
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const name = value.trim().normalize('NFC');
    const key = name.toLowerCase();
    if (name && !tags.has(key)) tags.set(key, name);
  }
  return [...tags.values()];
}

const defaultProjectId = 'default';
const editorFontFamilies = new Set(['default', 'menlo', 'consolas', 'courier-new']);
const defaultEditorPreferences = Object.freeze({
  fontFamily: 'default',
  fontSize: 14,
  theme: 'dark',
});

function validEditorPreferences(preferences) {
  return (
    preferences &&
    (editorFontFamilies.has(preferences.fontFamily) ||
      (typeof preferences.fontFamily === 'string' &&
        /^local:[^\x00-\x1f\x7f]{1,256}$/u.test(preferences.fontFamily) &&
        preferences.fontFamily.slice(6).trim().length > 0)) &&
    Number.isInteger(preferences.fontSize) &&
    preferences.fontSize >= 10 &&
    preferences.fontSize <= 32 &&
    (preferences.theme === undefined ||
      (typeof preferences.theme === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(preferences.theme)))
  );
}
const noteColumns =
  'id, project_id AS projectId, notebook_id AS notebookId, title, revision, updated_at AS updatedAt';
const tagColumn = `(SELECT json_group_array(name ORDER BY position)
  FROM note_tags WHERE note_id = notes.id) AS tags`;

function decodeTags(note) {
  return { ...note, tags: JSON.parse(note.tags) };
}

function markdownBody(markdown) {
  const frontMatter = /^\uFEFF?---[ \t]*\r?\n[\s\S]*?(?<=\n)---[ \t]*(?:\r?\n|$)/.exec(markdown);
  return frontMatter ? markdown.slice(frontMatter[0].length).replace(/^\r?\n/, '') : markdown;
}

function isMarkdown(filename) {
  return ['.md', '.markdown'].includes(extname(filename).toLowerCase());
}

function readMarkdown(filename) {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(filename));
}

function openLibrary(directory, { backgroundSearch = false } = {}) {
  const filename = join(directory, 'notes.sqlite');
  const db = new DatabaseSync(filename);
  let worker;
  const close = () => {
    db.close();
    return worker?.close();
  };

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
      .prepare(
        `SELECT ${noteColumns}, ${tagColumn}, markdown FROM notes WHERE project_id = ? AND id = ?`,
      )
      .get(projectId, id);
    if (!note) throw new Error('Note not found');
    return decodeTags(note);
  }

  function indexTags({ id, markdown }) {
    const tags = parseTags(markdown);
    db.prepare('DELETE FROM note_tags WHERE note_id = ?').run(id);
    if (tags.length) {
      const insert = db.prepare('INSERT INTO note_tags (note_id, position, name) VALUES (?, ?, ?)');
      tags.forEach((name, position) => insert.run(id, position, name));
    }
    return tags;
  }

  function indexNote(note) {
    db.prepare('INSERT INTO notes_fts (note_id, title, markdown) VALUES (?, ?, ?)').run(
      note.id,
      note.title,
      markdownBody(note.markdown).normalize('NFC'),
    );
  }

  function createNote(projectId, title, markdown, { id = randomUUID(), now = Date.now() } = {}) {
    requireProject(projectId);
    if (typeof title !== 'string' || !title.trim() || typeof markdown !== 'string') {
      throw new Error('Invalid note');
    }

    ensureRootNotebook(projectId);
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
    return { ...note, tags: indexTags(note) };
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
      SELECT ${noteColumns}, ${tagColumn}, substr(markdown, 1, 512) AS excerpt FROM notes
      WHERE project_id = ?
      ORDER BY updated_at DESC, title COLLATE NOCASE, id
    `,
      )
      .all(projectId)
      .map((row) => ({
        ...decodeTags(row),
        excerpt: row.excerpt
          .replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '')
          .replace(/^# .+?(?:\r?\n|$)/, '')
          .replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
          .replace(/[*#_`>]+/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 144),
      }));
  }

  function getSetting(key) {
    return db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value;
  }

  function setSetting(key, value) {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
  }

  function importLegacyNotes() {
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
  }

  function seedSampleNotes() {
    if (getSetting('sample-notes-seeded')) return;
    const { oldest } = db
      .prepare('SELECT MIN(updated_at) AS oldest FROM notes WHERE project_id = ?')
      .get(defaultProjectId);
    const firstSampleTime = (oldest ?? Date.now()) - 1;
    sampleNotes.forEach((note, index) => {
      createNote(defaultProjectId, note.title, note.markdown, {
        id: note.id,
        now: firstSampleTime - index,
      });
    });
    setSetting('sample-notes-seeded', 'true');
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
      CREATE TABLE IF NOT EXISTS note_tags (
        note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        name TEXT NOT NULL,
        PRIMARY KEY (note_id, position)
      );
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
      if (!getSetting('note-tags-backfilled')) {
        for (const note of db.prepare('SELECT id, markdown FROM notes').iterate()) indexTags(note);
        setSetting('note-tags-backfilled', 'true');
      }
      if (!getSetting('body-index-v1')) {
        db.exec('DELETE FROM notes_fts');
        for (const note of db.prepare('SELECT id, title, markdown FROM notes').iterate())
          indexNote(note);
        setSetting('body-index-v1', 'true');
      }
      importLegacyNotes();
      seedSampleNotes();
    });
  } catch (error) {
    close();
    throw error;
  }

  function getExplorer(projectId) {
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
  }

  return {
    close,
    resetLibrary() {
      transaction(() => {
        db.exec(`
          DELETE FROM notes_fts;
          DELETE FROM notes;
          DELETE FROM settings WHERE key GLOB 'last-note:*'
            OR key GLOB 'explorer-sort:*' OR key = 'sample-notes-seeded';
        `);
        db.prepare('DELETE FROM notebooks WHERE project_id != ? OR id != ?').run(
          defaultProjectId,
          defaultProjectId,
        );
        db.prepare('DELETE FROM projects WHERE id != ?').run(defaultProjectId);
        seedSampleNotes();
        setSetting('last-project', defaultProjectId);
        setSetting(`last-note:${defaultProjectId}`, 'sample-welcome');
      });
    },
    getEditorPreferences() {
      const value = getSetting('editor-preferences');
      if (!value) return defaultEditorPreferences;
      try {
        const preferences = JSON.parse(value);
        return validEditorPreferences(preferences)
          ? {
              fontFamily: preferences.fontFamily,
              fontSize: preferences.fontSize,
              theme: preferences.theme ?? 'dark',
            }
          : defaultEditorPreferences;
      } catch {
        return defaultEditorPreferences;
      }
    },
    saveEditorPreferences(preferences) {
      if (!validEditorPreferences(preferences)) throw new Error('Invalid editor preferences');
      const { fontFamily, fontSize, theme = 'dark' } = preferences;
      setSetting('editor-preferences', JSON.stringify({ fontFamily, fontSize, theme }));
    },
    getProjects() {
      const projects = db.prepare('SELECT id, name FROM projects ORDER BY name, id').all();
      const last = getSetting('last-project');
      const lastProjectId = projects.some(({ id }) => id === last) ? last : defaultProjectId;
      return {
        projects,
        lastProjectId,
        lastNoteId: getSetting(`last-note:${lastProjectId}`) ?? null,
      };
    },
    listNotes,
    createProject(name) {
      if (typeof name !== 'string' || !name.trim()) throw new Error('Project name is required');
      const trimmed = name.trim().normalize('NFC');
      return transaction(() => {
        const projects = db.prepare('SELECT name FROM projects').all();
        if (
          projects.some(
            (project) => project.name.normalize('NFC').toLowerCase() === trimmed.toLowerCase(),
          )
        ) {
          throw new Error('A project with that name already exists');
        }
        const id = randomUUID();
        db.prepare('INSERT INTO projects (id, name) VALUES (?, ?)').run(id, trimmed);
        ensureRootNotebook(id);
        setSetting('last-project', id);
        return { id, name: trimmed };
      });
    },
    openProject(projectId) {
      return transaction(() => {
        const explorer = getExplorer(projectId);
        setSetting('last-project', projectId);
        return explorer;
      });
    },
    getExplorer,
    async searchNoteBodies({ projectId, query }) {
      requireProject(projectId);
      if (typeof query !== 'string') throw new Error('Invalid search');
      if (!backgroundSearch) return searchBodies(db, projectId, query);
      worker ??= startSearchWorker(filename);
      return worker.search(projectId, query);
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
    openNote(projectId, id) {
      const note = readNote(projectId, id);
      setSetting(`last-note:${projectId}`, note.id);
      return note;
    },
    saveNote({ projectId, title, markdown, noteId, expectedRevision }) {
      return transaction(() => {
        if (noteId === undefined) {
          const note = createNote(projectId, title, markdown);
          setSetting(`last-note:${projectId}`, note.id);
          return note;
        }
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
          UPDATE notes SET markdown = ?, revision = revision + 1,
            updated_at = CASE WHEN markdown <> ? THEN MAX(updated_at + 1, ?) ELSE updated_at END
          WHERE id = ? AND project_id = ? AND revision = ?
          RETURNING ${noteColumns}, markdown
        `,
          )
          .get(markdown, markdown, Date.now(), noteId, projectId, expectedRevision);
        if (!note) throw new Error('Note revision conflict');
        db.prepare('DELETE FROM notes_fts WHERE note_id = ?').run(note.id);
        indexNote(note);
        return { ...note, tags: indexTags(note) };
      });
    },
    importNote(projectId, title, markdown) {
      return transaction(() => {
        const note = createNote(projectId, title, markdown);
        setSetting('last-project', projectId);
        setSetting(`last-note:${projectId}`, note.id);
        return note;
      });
    },
  };
}

module.exports = { openLibrary, isMarkdown, readMarkdown };
