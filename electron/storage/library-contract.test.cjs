const assert = require('node:assert/strict');
const { test } = require('node:test');

module.exports = function libraryContract(createLibrary) {
  test('searches saved body prefixes across Unicode and punctuation within one project', async (t) => {
    const library = await createLibrary(t);
    const { id: projectId } = await library.createProject('Work');
    const other = await library.createProject('Other');
    const search = (query) => library.searchNoteBodies({ projectId, query });
    const note = await library.saveNote({
      projectId,
      title: 'Onlytitle',
      markdown: '\uFEFF---\r\ntags: [Hidden]\r\n---\r\nCafé meeting 東京',
    });
    await library.saveNote({
      projectId: other.id,
      title: 'Private',
      markdown: 'Café meeting 東京',
    });
    assert.deepEqual(await search('MEET-"Cafe\u0301" 東'), [{ noteId: note.id }]);
    for (const query of ['mtng', 'meet missing', 'Onlytitle', 'Hidden', '*"()', ''])
      assert.deepEqual(await search(query), []);
    const update = {
      projectId,
      noteId: note.id,
      expectedRevision: note.revision,
      markdown: 'replaced',
    };
    await library.saveNote(update);
    await assert.rejects(async () => library.saveNote({ ...update, markdown: 'stale' }));
    assert.deepEqual(await search('meet'), []);
    assert.deepEqual(await search('repl'), [{ noteId: note.id }]);
  });
};
