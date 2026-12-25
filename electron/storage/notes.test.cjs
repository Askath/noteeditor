const assert = require('node:assert/strict');
const { test } = require('node:test');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { openLibrary } = require('./notes.cjs');

function directory(t) {
  const root = mkdtempSync(join(tmpdir(), 'noteeditor-library-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  return root;
}

test('migrates legacy notes once and retains the original Markdown', (t) => {
  const root = directory(t);
  mkdirSync(join(root, 'notes'));
  const original = join(root, 'notes', 'First.md');
  writeFileSync(original, '# First');
  let library = openLibrary(root);
  assert.equal(library.listNotes('default').filter(({ title }) => title === 'First').length, 1);
  library.close();
  library = openLibrary(root);
  const note = library.listNotes('default').find(({ title }) => title === 'First');
  assert.equal(library.listNotes('default').filter(({ title }) => title === 'First').length, 1);
  assert.equal(library.readNote('default', note.id).markdown, '# First');
  assert.equal(readFileSync(original, 'utf8'), '# First');
  library.close();
});

test('retries migration without duplicates after a source read fails', (t) => {
  const root = directory(t);
  mkdirSync(join(root, 'notes'));
  const good = join(root, 'notes', 'Good.md');
  const bad = join(root, 'notes', 'Unreadable.md');
  writeFileSync(good, 'Good');
  writeFileSync(bad, Buffer.from([255]));
  assert.throws(() => openLibrary(root));
  writeFileSync(bad, 'Recovered');
  const library = openLibrary(root);
  const migrated = library
    .listNotes('default')
    .filter(({ title }) => ['Good', 'Unreadable'].includes(title));
  assert.equal(migrated.length, 2);
  library.close();
});

test('scopes notes to projects and updates revisions and FTS together', (t) => {
  const root = directory(t);
  const library = openLibrary(root);
  const db = new DatabaseSync(join(root, 'notes.sqlite'));
  t.after(() => {
    db.close();
    library.close();
  });
  db.prepare('INSERT INTO projects (id, name) VALUES (?, ?)').run('work', 'Work');
  assert.equal(library.getProjects().lastProjectId, 'default');
  const note = library.saveNote({ projectId: 'default', title: 'Title', markdown: 'oldword' });
  assert.throws(() => library.readNote('work', note.id));
  assert.deepEqual(library.listNotes('work'), []);
  assert.throws(() =>
    library.saveNote({
      projectId: 'work',
      ...{ noteId: note.id, expectedRevision: note.revision },
      markdown: 'wrong',
    }),
  );
  assert.throws(() =>
    library.saveNote({
      projectId: 'default',
      noteId: note.id,
      expectedRevision: 0,
      markdown: 'stale',
    }),
  );
  const saved = library.saveNote({
    projectId: 'default',
    noteId: note.id,
    expectedRevision: note.revision,
    markdown: 'newword',
  });
  assert.equal(saved.revision, note.revision + 1);
  assert.ok(saved.updatedAt > note.updatedAt);
  const same = library.saveNote({
    projectId: 'default',
    noteId: note.id,
    expectedRevision: saved.revision,
    markdown: 'newword',
  });
  assert.equal(same.revision, saved.revision + 1);
  assert.equal(same.updatedAt, saved.updatedAt);
  const search = db.prepare('SELECT note_id FROM notes_fts WHERE notes_fts MATCH ?');
  assert.equal(search.get('oldword'), undefined);
  assert.equal(search.get('newword').note_id, note.id);
  const imported = library.importNote('work', 'Copy', 'Imported');
  assert.equal(imported.projectId, 'work');
  assert.ok(imported.updatedAt > 0);
  assert.equal(library.getProjects().lastProjectId, 'work');
});

require('./library-contract.test.cjs')((t) => {
  const library = openLibrary(directory(t));
  t.after(() => library.close());
  return library;
});

test('rebuilds the legacy index once without changing imported notes', async (t) => {
  const root = directory(t);
  let library = openLibrary(root);
  const note = library.importNote(
    'default',
    'Example',
    '---\ntags: [Secretword]\n---\nVisibleword',
  );
  library.close();
  const db = new DatabaseSync(join(root, 'notes.sqlite'));
  db.exec("DELETE FROM settings WHERE key='body-index-v1'; DELETE FROM notes_fts");
  library = openLibrary(root);
  const search = (query) => library.searchNoteBodies({ projectId: 'default', query });
  assert.deepEqual(await search('secretword'), []);
  assert.deepEqual(await search('visibleword'), [{ noteId: note.id }]);
  assert.deepEqual(library.readNote('default', note.id), note);
  library.close();
  db.exec('DELETE FROM notes_fts');
  db.close();
  library = openLibrary(root);
  t.after(() => library.close());
  assert.deepEqual(await search('visibleword'), []);
});

test('returns searchable saved bodies without front matter and scoped to project', async (t) => {
  const library = openLibrary(directory(t));
  t.after(() => library.close());
  const work = library.createProject('Work').id;
  const other = library.createProject('Other').id;
  const note = library.importNote(work, 'Reference', '---\ntags: [Work]\n---\n\nUseful body');
  library.importNote(other, 'Private', 'Other project body');

  assert.deepEqual(await library.searchNoteBodies({ projectId: work, query: 'body' }), [
    { noteId: note.id },
  ]);
});

test('upgrades a flat notebook database and preserves existing root notes', (t) => {
  const root = directory(t);
  const old = new DatabaseSync(join(root, 'notes.sqlite'));
  old.exec(`
    CREATE TABLE projects (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL);
    CREATE TABLE notebooks (
      id TEXT NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL,
      PRIMARY KEY (project_id, id)
    );
    CREATE TABLE notes (
      id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL, notebook_id TEXT NOT NULL,
      title TEXT NOT NULL, markdown TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      FOREIGN KEY (project_id, notebook_id) REFERENCES notebooks(project_id, id)
    );
    INSERT INTO projects VALUES ('default', 'Default project');
    INSERT INTO notebooks VALUES ('default', 'default', 'Notes');
    INSERT INTO notes VALUES ('existing', 'default', 'default', 'Root note', 'Original', 2, 1, 2);
  `);
  old.close();

  let library = openLibrary(root);
  assert.deepEqual(library.getExplorer('default').folders, []);
  assert.equal(library.getExplorer('default').notes[0].notebookId, 'default');
  const folder = library.createFolder('default', 'Plans', null);
  library.moveNote('default', 'existing', folder.id);
  library.setExplorerSort('default', 'name');
  library.close();

  library = openLibrary(root);
  t.after(() => library.close());
  const explorer = library.getExplorer('default');
  assert.deepEqual(explorer.folders, [folder]);
  assert.equal(explorer.sort, 'name');
  assert.equal(explorer.notes[0].notebookId, folder.id);
  assert.equal(library.readNote('default', 'existing').markdown, 'Original');
});

test('scopes nested folders and note moves to the project', (t) => {
  const root = directory(t);
  const library = openLibrary(root);
  const db = new DatabaseSync(join(root, 'notes.sqlite'));
  t.after(() => {
    db.close();
    library.close();
  });
  db.prepare('INSERT INTO projects VALUES (?, ?)').run('work', 'Work');
  assert.equal(library.getExplorer('default').sort, 'recent');
  const plans = library.createFolder('default', '  Plans  ', null);
  const drafts = library.createFolder('default', 'Drafts', plans.id);
  assert.equal(plans.name, 'Plans');
  assert.equal(drafts.parentId, plans.id);
  assert.throws(() => library.createFolder('default', 'plans', null), /already exists/);
  assert.throws(() => library.createFolder('default', '   ', null), /name/);
  assert.throws(() => library.createFolder('work', 'Cross-project', plans.id));
  const other = library.createFolder('work', 'Plans', null);
  assert.doesNotThrow(() => library.createFolder('default', 'Plans', drafts.id));

  const note = library.saveNote({ projectId: 'default', title: 'Title', markdown: 'body' });
  assert.equal(note.notebookId, 'default');
  assert.throws(() => library.moveNote('default', note.id, other.id));
  assert.throws(() => library.moveNote('work', note.id, other.id));
  library.moveNote('default', note.id, drafts.id);
  assert.deepEqual({ ...library.readNote('default', note.id) }, { ...note, notebookId: drafts.id });
  library.moveNote('default', note.id, null);
  assert.deepEqual(library.readNote('default', note.id), note);
  library.setExplorerSort('work', 'name');
  assert.equal(library.getExplorer('default').sort, 'recent');
  assert.equal(library.getExplorer('work').sort, 'name');
  assert.throws(() => library.setExplorerSort('default', 'title'));

  assert.equal(library.importNote('work', 'Imported', 'body').notebookId, 'work');
});

test('creates an empty project and remembers which project was opened', (t) => {
  const root = directory(t);
  let library = openLibrary(root);
  const project = library.createProject('  Research  ');
  assert.equal(project.name, 'Research');
  assert.equal(library.getProjects().lastProjectId, project.id);
  assert.deepEqual(library.openProject(project.id), { notes: [], folders: [], sort: 'recent' });
  assert.throws(() => library.createProject('research'), /already exists/);
  assert.throws(() => library.createProject('   '), /required/);
  assert.throws(() => library.openProject('missing'), /not found/);
  assert.equal(library.getProjects().lastProjectId, project.id);
  const note = library.saveNote({ projectId: project.id, title: 'Source', markdown: 'body' });
  assert.equal(note.notebookId, project.id);
  assert.equal(
    library.openProject('default').notes.some(({ id }) => id === note.id),
    false,
  );
  library.close();

  library = openLibrary(root);
  t.after(() => library.close());
  assert.equal(library.getProjects().lastProjectId, 'default');
  assert.equal(library.openProject(project.id).notes[0].id, note.id);
  assert.equal(library.getProjects().lastProjectId, project.id);
});

test('adds tagged sample notes once alongside existing notes', (t) => {
  const root = directory(t);
  mkdirSync(join(root, 'notes'));
  writeFileSync(join(root, 'notes', 'My note.md'), 'My own content');
  let library = openLibrary(root);
  const notes = library.listNotes('default');
  const originals = notes.filter(({ title }) => title === 'My note');
  const samples = notes.filter(({ tags }) => tags?.length);
  assert.deepEqual(
    samples.map(({ title }) => title),
    ['Welcome to Noteeditor', 'Keyboard shortcuts', 'How to use Noteeditor'],
  );
  assert.equal(originals.length, 1);
  assert.deepEqual(originals[0].tags, []);
  assert.equal(notes[0].id, originals[0].id);
  const sample = samples.find(({ title }) => title === 'Welcome to Noteeditor');
  assert.deepEqual(sample.tags, ['Getting started', 'Ideas']);
  assert.match(library.readNote('default', sample.id).markdown, /# Welcome to Noteeditor/);

  const revised = library.saveNote({
    projectId: 'default',
    noteId: sample.id,
    expectedRevision: sample.revision,
    markdown: 'Updated sample',
  });
  assert.deepEqual(revised.tags, []);
  library.close();

  library = openLibrary(root);
  t.after(() => library.close());
  assert.equal(library.listNotes('default').length, notes.length);
  assert.equal(library.readNote('default', sample.id).markdown, 'Updated sample');
  assert.deepEqual(library.openProject(library.createProject('Clean project').id).notes, []);
});

test('derives tags on save and import without changing Markdown', (t) => {
  const library = openLibrary(directory(t));
  t.after(() => library.close());
  const projectId = library.createProject('Research').id;
  const markdown = '\uFEFF---\r\ntags: Café, Cafe\u0301, , IDEAS, ideas\r\n---\r\n# Source';
  const note = library.importNote(projectId, 'Source', markdown);
  assert.deepEqual(note.tags, ['Café', 'IDEAS']);
  assert.equal(library.readNote(projectId, note.id).markdown, markdown);
  assert.deepEqual(library.getExplorer(projectId).notes[0].tags, note.tags);

  const save = (next, expectedRevision = note.revision) =>
    library.saveNote({ projectId, noteId: note.id, expectedRevision, markdown: next });
  const updated = save('---\ntags:\n  - Research\n  - "Draft, first"\n---\n# Source');
  assert.deepEqual(updated.tags, ['Research', 'Draft, first']);
  assert.throws(() => save('---\ntags: stale\n---'), /revision conflict/);
  assert.deepEqual(library.readNote(projectId, note.id).tags, updated.tags);
  assert.deepEqual(save('---\ntags: [broken\n---\n# Source', updated.revision).tags, []);
  assert.deepEqual(
    library.saveNote({ projectId, title: 'Body only', markdown: '# Source\n\ntags: body' }).tags,
    [],
  );
});

test('backfills saved front matter without updating Markdown or revision', (t) => {
  const root = directory(t);
  let library = openLibrary(root);
  const note = library.saveNote({ projectId: 'default', title: 'Old note', markdown: '# Old' });
  library.close();

  const markdown = '---\ntags: [Work, Ideas]\n---\n# Old';
  const db = new DatabaseSync(join(root, 'notes.sqlite'));
  db.exec(
    "DROP TABLE IF EXISTS note_tags; DELETE FROM settings WHERE key = 'note-tags-backfilled'",
  );
  db.prepare('UPDATE notes SET markdown = ? WHERE id = ?').run(markdown, note.id);
  db.close();

  library = openLibrary(root);
  t.after(() => library.close());
  assert.deepEqual(library.readNote('default', note.id), {
    ...note,
    markdown,
    tags: ['Work', 'Ideas'],
  });
});

test('remembers the last opened note per project without changing note metadata', (t) => {
  const root = directory(t);
  let library = openLibrary(root);
  const original = library.saveNote({ projectId: 'default', title: 'Original', markdown: 'First' });
  const newer = library.saveNote({ projectId: 'default', title: 'Newer', markdown: 'Second' });
  assert.equal(library.getProjects().lastNoteId, newer.id);
  const viewed = library.openNote('default', original.id);
  assert.deepEqual(viewed, library.readNote('default', original.id));
  assert.equal(viewed.revision, original.revision);
  assert.equal(viewed.updatedAt, original.updatedAt);

  const other = library.createProject('Other');
  assert.equal(library.getProjects().lastNoteId, null);
  const imported = library.importNote(other.id, 'Import', 'Imported body');
  assert.throws(() => library.openNote(other.id, original.id));
  assert.equal(library.getProjects().lastNoteId, imported.id);
  library.openProject('default');
  library.close();

  library = openLibrary(root);
  assert.equal(library.getProjects().lastNoteId, original.id);
  library.close();
});

test('validates editor preferences and persists them across library sessions', (t) => {
  const root = directory(t);
  using db = new DatabaseSync(join(root, 'notes.sqlite'));
  let library = openLibrary(root);
  assert.deepEqual(library.getEditorPreferences(), {
    fontFamily: 'default',
    fontSize: 14,
    theme: 'dark',
  });
  const preferences = { fontFamily: 'local:Helvetica Neue', fontSize: 21, theme: 'dark' };
  library.saveEditorPreferences(preferences);
  for (const invalid of [
    null,
    { ...preferences, fontFamily: 'unknown' },
    { ...preferences, fontFamily: 'local:' },
    { ...preferences, fontFamily: 'local:Foo\nBar' },
    { ...preferences, fontFamily: 'local:' + 'A'.repeat(257) },
    { ...preferences, fontSize: 14.5 },
    { ...preferences, fontSize: 9 },
    { ...preferences, fontSize: 33 },
  ]) {
    assert.throws(() => library.saveEditorPreferences(invalid), /Invalid editor preferences/);
  }
  library.close();

  library = openLibrary(root);
  try {
    assert.deepEqual(library.getEditorPreferences(), preferences);
    db.prepare('UPDATE settings SET value = ? WHERE key = ?').run('corrupt', 'editor-preferences');
    assert.deepEqual(library.getEditorPreferences(), {
      fontFamily: 'default',
      fontSize: 14,
      theme: 'dark',
    });
  } finally {
    library.close();
  }
});

test('persists theme and upgrades legacy font preferences', (t) => {
  const root = directory(t);
  let library = openLibrary(root);
  library.saveEditorPreferences({ fontFamily: 'menlo', fontSize: 18 });
  assert.equal(library.getEditorPreferences().theme, 'dark');
  library.saveEditorPreferences({ fontFamily: 'menlo', fontSize: 18, theme: 'light' });
  library.close();
  library = openLibrary(root);
  t.after(() => library.close());
  assert.deepEqual(library.getEditorPreferences(), {
    fontFamily: 'menlo',
    fontSize: 18,
    theme: 'light',
  });
  assert.throws(() =>
    library.saveEditorPreferences({ fontFamily: 'menlo', fontSize: 18, theme: '../invalid' }),
  );
});

test('routes concurrent worker searches to the right caller and rejects invalid requests', async (t) => {
  const library = openLibrary(directory(t), { backgroundSearch: true });
  t.after(() => library.close());
  const search = (query) => library.searchNoteBodies({ projectId: 'default', query });
  const [first, second] = await Promise.all([search('undo'), search('recipe')]);
  assert.deepEqual(first, [{ noteId: 'sample-shortcuts' }]);
  assert.deepEqual(second, [{ noteId: 'sample-guide' }]);
  await assert.rejects(search(42));
});

test('resets the library to the three original guides across restarts', (t) => {
  const root = directory(t);
  let library = openLibrary(root);
  library.saveEditorPreferences({ fontFamily: 'menlo', fontSize: 18 });
  const project = library.createProject('Temporary').id;
  library.createFolder('default', 'Temporary', null);
  library.importNote(project, 'One', '---\ntags: [Temporary]\n---\nBody');
  library.saveNote({
    projectId: 'default',
    noteId: 'sample-welcome',
    expectedRevision: 1,
    markdown: 'Modified',
  });
  library.resetLibrary();
  library.close();

  library = openLibrary(root);
  t.after(() => library.close());
  const { projects, lastProjectId, lastNoteId } = library.getProjects();
  assert.deepEqual(
    projects.map(({ id }) => id),
    ['default'],
  );
  assert.equal(lastProjectId, 'default');
  assert.equal(lastNoteId, 'sample-welcome');
  assert.deepEqual(library.getExplorer('default').folders, []);
  const guides = require('./sample-notes.cjs');
  assert.deepEqual(
    library.listNotes('default').map(({ id }) => id),
    guides.map(({ id }) => id),
  );
  for (const guide of guides) {
    assert.equal(library.readNote('default', guide.id).markdown, guide.markdown);
  }
  assert.equal(library.getEditorPreferences().fontSize, 18);
  const db = new DatabaseSync(join(root, 'notes.sqlite'));
  t.after(() => db.close());
  assert.equal(db.prepare('SELECT count(*) AS n FROM notes_fts').get().n, 3);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM note_tags WHERE name = 'Temporary'").get().n,
    0,
  );
});
