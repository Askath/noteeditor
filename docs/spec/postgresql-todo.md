# PostgreSQL migration checklist

- [ ] Implement the asynchronous [NoteLibrary contract](https://github.com/Askath/noteeditor/blob/main/src/app/notes.types.ts) on a backend and provide an HTTP adapter through [NOTE_LIBRARY](https://github.com/Askath/noteeditor/blob/main/src/app/electron-api.ts). Keep menus and file pickers in Electron.
- [ ] Add PostgreSQL storage, schema migrations and indexes.
- [ ] Replace [SQLite FTS5](https://github.com/Askath/noteeditor/blob/main/electron/storage/body-search.cjs) with PostgreSQL full-text search. Keep every-term prefix matching, front matter exclusion and ranked `{ noteId }` results for `searchNoteBodies({ projectId, query })`.
- [ ] Authenticate callers and authorize each project operation.
- [ ] Check `expectedRevision` atomically on updates.
- [ ] Migrate SQLite data and verify IDs, original Markdown, timestamps, revisions, folders and tags.
- [ ] Decide whether to retain SQLite for offline use.
- [ ] Run [libraryContract](https://github.com/Askath/noteeditor/blob/main/electron/storage/library-contract.test.cjs) against both adapters.
- [ ] Compare both adapters with the [shared workload](https://github.com/Askath/noteeditor/blob/main/scripts/search-workload.mjs) and [benchmark procedure](performance.md).
