# Search optimization and modular storage

**Status** — Planned. Make Open Note responsive with 10,000 notes and keep database-specific code behind a shared API. The completed refactoring plan follows this section.

## Architecture

Separate note library operations from native Electron features such as menus and file pickers. Use Angular dependency injection to supply an asynchronous note library API. Keep SQL, indexing and migrations inside the storage implementation. Preserve project isolation and revision checks.

```mermaid
flowchart TD
    UI["Angular UI"] --> Service["Note library API"]
    Service --> Electron["Electron IPC"]
    Electron --> SQLite["SQLite and FTS5"]
    Service -.-> HTTP["Future HTTP adapter"]
    HTTP -.-> Backend["Backend service"]
    Backend -.-> PostgreSQL["PostgreSQL"]
    Benchmark["Performance benchmarks"] --> Service
```

Solid lines show the planned local implementation. Dashed lines show a possible future cloud backend. Keep PostgreSQL dependencies and cloud infrastructure out of this implementation.

## Search behavior

- Open the dialog immediately using existing note summaries. Keep fuzzy title matching and exact tag filtering.
- Search saved bodies using SQLite FTS5 word prefixes. Require every term to match. For example, `meet` matches `meeting` in a body. The abbreviation `mtng` still matches a title containing `meeting` but no longer matches that word in a body.
- Rebuild the derived index once in a transaction, excluding YAML front matter. Preserve original Markdown, timestamps and revisions. Update the index on creation, import and save.
- Replace `getSearchableNotes` and the renderer body cache with `searchNoteBodies({ projectId, query })`. Return a promise of ranked `{ noteId }` entries. Keep database-specific scores internal.
- Debounce body queries by 75 ms. Skip empty and tag-only queries. Ignore stale responses after typing, closing the dialog or switching projects.
- Show title matches first, then append matching body results without duplicates. Preserve selection when results arrive.
- Use Angular CDK virtual scrolling for two-line result rows. Keep full labels accessible, preserve keyboard navigation and ensure the active option exists before updating `aria-activedescendant`.

## Reusable performance benchmarks

Add `scripts/benchmark-search.mjs` and expose it through pnpm.

```bash
pnpm benchmark:search
pnpm benchmark:search --notes 10000
pnpm benchmark:search --notes 50000 --runs 20
pnpm benchmark:search --notes 10000 --json
```

Build once per invocation. Use deterministic synthetic notes in isolated temporary libraries. Clean up the database and Electron processes even on failure. Keep dataset generation separate from measurements so future storage adapters can reuse the workload.

Default to 100, 1,000 and 10,000 generated notes with 11 measured runs per query. Test broad, selective, multiword, tag-filtered and unsuccessful searches. Validate results before reporting timings. Exclude dataset creation from search latency.

Report median and p95 latency, result counts, memory usage, payload sizes, rendered rows and application version. Keep benchmarks separate from the regular test suite.

| Metric at 10,000 notes                         |                Baseline |                              Target |
| ---------------------------------------------- | ----------------------: | ----------------------------------: |
| Cold dialog opening                            |                  260 ms |                             <100 ms |
| Body search                                    | 263 ms for a fuzzy scan | <50 ms for selective prefix queries |
| Initial body transfer                          |                22.17 MB |                             0 bytes |
| Rendered rows                                  |                  10,003 |                                 ≤50 |
| End-to-end selective search including debounce |              Unmeasured |                             <150 ms |

The original benchmark used 10,000 generated notes plus three samples. Its body query, `mtng mls`, relied on skipped letters. Record a fresh baseline with equivalent prefix queries before changing the search implementation. Report database time separately from input-to-render latency.

## Implementation and verification

Write focused tests before each implementation step. Preserve existing uncommitted changes and leave `docs/spec.md` untouched.

1. [ ] Create the benchmark script and capture baseline measurements.
2. [ ] Separate the note library API from native Electron operations. Define shared behavioral tests for storage adapters.
3. [ ] Implement FTS5 search and index migration. Verify Unicode, punctuation, project isolation, front matter exclusion, revisions and index updates.
4. [ ] Integrate asynchronous Angular search. Test ranking, exact tags, rapid typing, stale responses, errors and unsaved drafts.
5. [ ] Add virtual scrolling. Test keyboard navigation beyond the viewport, focus and screen reader behavior. Review screenshots and axe results in both themes.
6. [ ] Run Angular, storage and Electron tests, ESLint, Prettier and the production build. Repeat benchmarks and investigate missed targets. If broad queries block Electron's main thread, move search to a read-only worker.
7. [ ] Document before-and-after results in `docs/performance.md`. After implementation, create the PostgreSQL checklist below using the actual API and module names.

## Future PostgreSQL migration checklist

Keep `docs/postgresql-todo.md` short and link to the implemented storage contract and benchmark instructions.

- [ ] Implement a backend API using the shared note library contract.
- [ ] Add PostgreSQL storage and schema migrations.
- [ ] Replace FTS5 with PostgreSQL full-text search while preserving prefix behavior.
- [ ] Implement authentication and project authorization.
- [ ] Preserve revision-based conflict detection.
- [ ] Build a SQLite data migration and verification tool.
- [ ] Decide whether to retain SQLite for offline functionality.
- [ ] Run shared behavioral tests against both storage implementations.
- [ ] Compare performance using the reusable benchmark workload.

---

# Noteeditor refactoring plan

Review baseline `133fb78`. Scope covers the Angular renderer, Electron bridge and SQLite operations used by the UI. Each step should preserve visible behavior and ship independently.

## Implementation summary

The six phases below are implemented. The Angular renderer owns one instance of each service per application window. Native listeners use the lifetime of the root component.

| Responsibility                         | Implementation                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Preload access and saved settings      | [Electron API token](src/app/electron-api.ts), [EditorSettings](src/app/features/editor/editor-preferences.ts)               |
| Draft state and switching              | [NoteSession and decideSwitch](src/app/features/notes/note-session.ts)                                                       |
| Native request ordering                | [NativeRequests](src/app/native-requests.ts)                                                                                 |
| Project data, folders and sorting      | [ProjectLibrary](src/app/features/projects/project-library.ts), [tree functions](src/app/features/projects/explorer-tree.ts) |
| Open Note ranking                      | [rankNotes](src/app/features/notes/note-search.ts)                                                                           |
| Markdown processing and DOM enrichment | [renderMarkdown](src/app/features/preview/render-markdown.ts)                                                                |

The explorer still owns its action dialog because focus returns to different controls after moves, folder creation and tag filtering. Editor still coordinates pane scrolling. Preview now recognizes an optional byte order mark before YAML, matching storage.

## Responsibilities before the refactor

```mermaid
flowchart TD
    App["App"] --> Editor["Editor and CodeMirror"]
    Editor --> Preview["Preview and Markdown rendering"]
    App --> Dialogs["Save, unsaved, project and import dialogs"]
    App --> Open["Open Note and fuzzy ranking"]
    App --> Settings["Settings dialog"]
    App --> Explorer["Project explorer and folder actions"]
    App <-->|"Notes, preferences and native events"| API["window.electronAPI"]
    Settings -->|"Save preferences"| API
    Explorer -->|"Sort, move and create folder"| API
    API --> IPC["Electron main handlers"]
    IPC --> DB["SQLite library"]
```

[App](src/app/app.ts) owns the active note, project data, preference loading, native subscriptions, dialog scheduling and save decisions. Its `busy` getter reads six dialogs and the explorer alongside operation flags. Adding a command requires understanding all of them.

Keep the existing standalone components, signal inputs and outputs, shared [Dialog](src/app/features/layout/dialog/dialog.ts), [tag parser](src/app/features/tags/tag-query.ts) and [scroll mapping](src/app/features/preview/scroll-sync.ts). Keep the live document in CodeMirror. Read Markdown on save and on the existing preview timer.

## Ownership after the refactor

```mermaid
flowchart TB
    Shell["App • layout, focus and dialog display"]
    Shell --> Editor["Editor • document and pane lifecycle"]
    Editor --> Preview["Preview • display and cancellation"]
    Preview --> Render["Markdown rendering"]
    Shell --> Rules["Pure note transition rules"]
    Shell --> Session["Note session • draft and revision"]
    Shell --> Project["Project library • selection and explorer data"]
    Shell --> Prefs["Editor preferences"]
    Shell --> Native["Native menu and import events"]
    Explorer["Project explorer"] --> Project
    Settings["Settings dialog"] --> Prefs
    Session --> Bridge["Injected preload API"]
    Project --> Bridge
    Prefs --> Bridge
    Explorer -->|"Context menu"| Bridge
    Shell -->|"Open note and finish import"| Bridge
    Native --> Bridge
    Bridge --> Main["Existing Electron handlers and SQLite"]
```

Arrows show dependencies. App connects feature results to the UI. Keep state local to one window. Use component providers for shared window state, plain functions for deterministic transformations and `computed` for derived values. Reserve effects for external work such as updating the document theme. No new runtime dependencies.

## Implementation order

### 1. Give editor preferences one owner

- [x] Provide the existing optional preload API through a typed Angular injection token. Derive its type from [Window](src/app/notes.types.ts). Keep the browser fallback. Test with provider overrides instead of replacing global state.
- [x] Move `loadEditorPreferences`, `toggleTheme` and the write in [SettingsDialog](src/app/features/layout/dialog/settings-dialog/settings-dialog.ts) into one preferences service. Move font definitions and defaults from the dialog folder to `features/editor/` so Editor no longer imports dialog internals.
- [x] Keep form drafts, validation and focus in the dialog. Publish saved preferences only after persistence succeeds. Bind the toolbar and editor to the same committed value.

**Verify** with a delayed initial load, failed writes from both entry points, restart, missing Electron API and undo after a theme change. Keep the dialog open on failure.

### 2. Separate note transitions from dialog display

First add tests around `requestEditorAction`, `save` and `applyEditorAction` in [App](src/app/app.ts). Then move the decisions into a pure function under `features/notes/`. Model pending actions with the existing `EditorAction` union. Represent mutually exclusive stages with a discriminated union. Keep the edit counter independent because typing during a save is valid.

```mermaid
flowchart TD
    Request["New, open, import or switch project"] --> Dirty{"Draft dirty?"}
    Dirty -->|No| Apply["Attempt requested action"]
    Dirty -->|Yes| Prompt{"Unsaved dialog"}
    Prompt -->|Discard| Apply
    Prompt -->|Cancel| Stay["Keep current draft"]
    Prompt -->|Save| Save["Capture Markdown, edit counter and revision"]
    Save --> Success{"Save succeeded?"}
    Success -->|No| Stay
    Success -->|Yes| Same{"Edit counter unchanged?"}
    Same -->|No| Stay
    Same -->|Yes| Apply
    Apply -->|Success| Load["Load document and reset dirty state"]
    Apply -->|Failure| Stay
```

- [x] Let a note session own the active summary, revision, edit counter and dirty state. Derive the title from the summary with the existing Untitled fallback. Keep CodeMirror, dialog references and focus calls in components.
- [x] Preserve the title prompt for first save. On cancellation, release any pending import exactly once. On failed open, restore editability. On successful save with later edits, retain the returned revision and keep the draft dirty.

**Verify** every branch above, including a revision conflict, canceled title prompt and edits during save. Reuse [save tests](e2e/notes/save/save.spec.ts) and [import tests](e2e/notes/import/import.spec.ts).

### 3. Isolate native request ordering

- [x] Separate the subscriptions in `initializeLibrary` from project loading. Register callbacks before awaiting explorer refresh. Bind unsubscribe functions to Angular destruction with `DestroyRef`.
- [x] Extract the scheduling decisions in `offerFileRequest` and `showOpenNote`. Preserve the existing project menu check, import check and deferred Open Note request. Keep the import queue in Electron. App still opens dialogs and restores focus.
- [x] Retain distinct Move Note targets for the File menu and the clicked explorer row. Avoid replacing all native commands with one queue, since their behavior while busy differs.

**Verify** the existing [startup race test](src/app/app.spec.ts), an import arriving during a dialog, duplicate notifications, listener teardown and only one modal at a time.

### 4. Separate project data from explorer interaction

- [x] Move project selection, explorer refresh and sort, folder and move operations behind one window-scoped project library. Reuse the injected API. Keep the current load counter and project ID check for both successful and failed responses.
- [x] Extract folder grouping, note ordering and path construction from [ProjectExplorer](src/app/features/layout/project-explorer/project-explorer.ts) into pure functions. Reuse path lookup in Open Note where display rules agree.
- [x] Keep expansion, selection, drag targets and focus local. Continue sharing the same move operation between drag and dialog. Split the action dialog out of the [template](src/app/features/layout/project-explorer/project-explorer.html) only if it can own its form and focus lifecycle.

**Verify** out-of-order project responses, persisted sort, nested moves, hidden root, tag filters and keyboard focus. Moving a note must preserve its revision and edited date.

### 5. Separate search ranking from the dialog

[OpenNoteDialog](src/app/features/layout/dialog/open-note-dialog/open-note-dialog.ts) normalizes and tokenizes bodies while ranking results. [Storage](electron/storage/notes.cjs) reads every Markdown body for the selected project on a cache miss.

- [x] Extract ranking into pure functions. Keep the query, active result and keyboard handling in the dialog. Let the project library invalidate cached bodies after save, import and project changes.
- [x] Measure cold open time, IPC payload size and per-query latency on representative libraries. If tokenization dominates, prepare normalized words once per body version and measure memory cost.
- [x] Consider database search only if measurements justify it. The current FTS5 index includes raw front matter. Exact token matching can miss fuzzy subsequences. Require equivalent results before changing the query path.

**Verify** title-before-body order, multiword matches, Unicode, quoted tags, front matter exclusion, ties and project isolation against the same examples before and after extraction.

### 6. Keep preview rendering independently testable

- [x] Extract the unified processor and DOM enrichment from [Preview](src/app/features/preview/preview.ts) into the preview feature. Keep the asynchronous effect, cancellation and final Angular HTML trust call in Preview. Preserve lazy imports for highlighting and Mermaid.
- [x] Preserve sanitization before source decoration, Mermaid restrictions, task labels and source line offsets. Test front matter handling with LF, CRLF and a byte order mark. Preview needs line offsets while search needs body text.
- [x] Leave scroll coordination in [Editor](src/app/features/editor/editor.ts) unless observer setup and teardown need independent changes. Keep the existing pure scroll mapping tests.

**Verify** unsafe links, rapid edits with out-of-order renders, malformed diagrams, both themes, keyboard scrolling and bidirectional split-view sync.

## Search measurements

Synthetic projects used 100 and 1,000 generated notes plus the default samples. Each generated body contained 32 short lines. Cold open measured one Electron shortcut invocation until the search field became visible. Payload sizes use UTF-8 JSON as an estimate of transferred data. Body matching used a separate Node benchmark with the query `mtng mls` and the median of 11 runs. It excludes Angular rendering.

| Generated notes | Cold open | Estimated payload | Previous matching | New matching |
| --------------: | --------: | ----------------: | ----------------: | -----------: |
|             100 |   14.5 ms |     215,999 bytes |            3.4 ms |       2.7 ms |
|           1,000 |   37.7 ms |   2,185,199 bytes |           34.5 ms |      27.5 ms |

Normalization and tokenization took about 7.5 ms for 1,000 generated notes. The new loop tracks the best score per term and stops on an exact match. Keep the current body cache and fuzzy matching. Revisit indexing with measurements from larger, more varied projects.

## Delivery checks

Write focused tests before each extraction. Run the affected tests before changing production code. After each step run `pnpm test:all --workers=1`, `pnpm lint`, Prettier on changed files and `git diff --check`. The full suite includes the build and Electron tests. Review screenshots and axe results for affected UI.

Stop after each step if behavior changes. Keep API changes, schema migrations, new routing and visual redesign outside this plan. Revisit performance work only with measurements.

---

## Historical plan

### Basic sidebar

1. Write tests for a visible sidebar with the app title, recent files, and common tags.
2. Add the sidebar with display-only sample data. Keep the editor and unsaved indicator accessible.
3. Run unit and Playwright tests, axe, ESLint, and Prettier checks.

The sidebar stays open. Buttons, links, and interactive entries are out of scope.
