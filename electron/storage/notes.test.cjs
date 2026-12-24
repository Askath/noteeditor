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
  assert.equal(library.listNotes('default').length, 1);
  library.close();
  library = openLibrary(root);
  const [note] = library.listNotes('default');
  assert.equal(library.listNotes('default').length, 1);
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
  assert.equal(library.listNotes('default').length, 2);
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
  const search = db.prepare('SELECT note_id FROM notes_fts WHERE notes_fts MATCH ?');
  assert.equal(search.get('oldword'), undefined);
  assert.equal(search.get('newword').note_id, note.id);
  const imported = library.importNote('work', 'Copy', 'Imported');
  assert.equal(imported.projectId, 'work');
  assert.equal(library.getProjects().lastProjectId, 'work');
});
