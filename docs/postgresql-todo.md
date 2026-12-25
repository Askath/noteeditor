# PostgreSQL migration checklist

- [ ] Implement the asynchronous [NoteLibrary contract](../src/app/notes.types.ts) on a backend and provide an HTTP adapter through [NOTE_LIBRARY](../src/app/electron-api.ts). Keep menus and file pickers in Electron.
- [ ] Add PostgreSQL storage, schema migrations and indexes.
- [ ] Replace [SQLite FTS5](../electron/storage/body-search.cjs) with PostgreSQL full-text search. Keep every-term prefix matching, front matter exclusion and ranked `{ noteId }` results for `searchNoteBodies({ projectId, query })`.
- [ ] Authenticate callers and authorize each project operation.
- [ ] Check `expectedRevision` atomically on updates.
- [ ] Migrate SQLite data and verify IDs, original Markdown, timestamps, revisions, folders and tags.
- [ ] Decide whether to retain SQLite for offline use.
- [ ] Run [libraryContract](../electron/storage/library-contract.test.cjs) against both adapters.
- [ ] Compare both adapters with the [shared workload](../scripts/search-workload.mjs) and [benchmark procedure](performance.md).
