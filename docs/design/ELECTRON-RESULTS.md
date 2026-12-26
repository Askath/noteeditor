# Electron results for Notebooks

**71 passed, 0 failed, 0 skipped.** The [production build](https://github.com/Askath/noteeditor/commit/cbf084466766c87cef784d51ba1c501e03fdee02) ran on Linux with one worker, zero retries and fresh profiles. This run covers the [previous 64 scenarios](https://github.com/Askath/noteeditor/blob/5d70bdedbff054ead0d1195cef4a395321d87ff0/docs/design/ELECTRON-RESULTS.md) and seven new [review scenarios](../../e2e/notebooks/review.spec.ts).

Both conflict scenarios passed again after [clarifying the renderer window reference](https://github.com/Askath/noteeditor/commit/2b257bb9ca68b672c383d2ab03b32b1a2aff9cf3) for TypeScript. See the [review log](UI-ISSUES.md) for fixes, screenshots and verification limits.

| # | Scenario | Result |
| --- | --- | --- |
| 1 | [focuses the editor without an outline when clicked](../../e2e/editor/focus/focus.spec.ts#L3) | Pass |
| 2 | [uses pointer cursors only on enabled buttons across the workspace](../../e2e/layout/button-cursor.spec.ts#L3) | Pass |
| 3 | [Settings resizes and keeps actions reachable by keyboard](../../e2e/layout/dialog/dialog.spec.ts#L9) | Pass |
| 4 | [Open note resizes and keeps actions reachable by keyboard](../../e2e/layout/dialog/dialog.spec.ts#L9) | Pass |
| 5 | [Save note resizes and keeps actions reachable by keyboard](../../e2e/layout/dialog/dialog.spec.ts#L9) | Pass |
| 6 | [opens the project explorer to the left of the editor from the toolbar](../../e2e/layout/footer/footer.spec.ts#L4) | Pass |
| 7 | [keeps the explorer toggle borderless with a visible keyboard focus ring in both themes](../../e2e/layout/footer/footer.spec.ts#L35) | Pass |
| 8 | [keeps focus on the explorer toggle and respects reduced motion](../../e2e/layout/footer/footer.spec.ts#L61) | Pass |
| 9 | [applies editor typography, keeps undo history, and restores preferences on launch](../../e2e/layout/settings/settings.spec.ts#L16) | Pass |
| 10 | [switches application themes and retains the draft](../../e2e/layout/settings/settings.spec.ts#L74) | Pass |
| 11 | [toolbar toggles theme and settings reflects the saved selection](../../e2e/layout/settings/settings.spec.ts#L94) | Pass |
| 12 | [distinguishes hovered, selected and focused Settings pages in both themes](../../e2e/layout/settings/settings.spec.ts#L115) | Pass |
| 13 | [launches the application without accessibility violations](../../e2e/layout/sidebar/sidebar.spec.ts#L4) | Pass |
| 14 | [keeps the sidebar toggle clear of the note title while animating](../../e2e/layout/sidebar/sidebar.spec.ts#L62) | Pass |
| 15 | [shows sidebar hover feedback distinct from keyboard focus in both themes](../../e2e/layout/sidebar/sidebar.spec.ts#L119) | Pass |
| 16 | [restores window size after restarting](../../e2e/layout/window/window.spec.ts#L7) | Pass |
| 17 | [changes views from commands without replacing the draft](../../e2e/notebooks/notebooks.spec.ts#L4) | Pass |
| 18 | [formats only the selection and undoes in one step](../../e2e/notebooks/notebooks.spec.ts#L18) | Pass |
| 19 | [disables CSS from the native menu even when the workspace is hidden](../../e2e/notebooks/notebooks.spec.ts#L29) | Pass |
| 20 | [favorites a note, filters the list and keeps its ID after collapsing the panels](../../e2e/notebooks/notebooks.spec.ts#L51) | Pass |
| 21 | [resizes both navigation panes from the keyboard](../../e2e/notebooks/notebooks.spec.ts#L73) | Pass |
| 22 | [filters commands, restores focus on Escape and runs keyboard and pointer choices](../../e2e/notebooks/notebooks.spec.ts#L82) | Pass |
| 23 | [opens formatting at the cursor and reopens it without losing a selection](../../e2e/notebooks/notebooks.spec.ts#L115) | Pass |
| 24 | [user heading styles override the theme and survive reload](../../e2e/notebooks/review.spec.ts#L4) | Pass |
| 25 | [small windows preserve desktop widths and expose accurate separator values](../../e2e/notebooks/review.spec.ts#L25) | Pass |
| 26 | [Favorites survives collapse and explains a saved note outside the filter](../../e2e/notebooks/review.spec.ts#L78) | Pass |
| 27 | [tag navigation clears the previous folder and uses the pill color](../../e2e/notebooks/review.spec.ts#L95) | Pass |
| 28 | [Settings and New note have unambiguous names and save works from preview](../../e2e/notebooks/review.spec.ts#L120) | Pass |
| 29 | [revision conflict supports Save a copy](../../e2e/notebooks/review.spec.ts#L134) | Pass |
| 30 | [revision conflict supports Reopen saved version](../../e2e/notebooks/review.spec.ts#L134) | Pass |
| 31 | [searches and inserts a Markdown command with keyboard and undo](../../e2e/notes/autocomplete/autocomplete.spec.ts#L4) | Pass |
| 32 | [shows a search placeholder and highlights matching command text](../../e2e/notes/autocomplete/autocomplete.spec.ts#L24) | Pass |
| 33 | [keeps the insert hint on the empty current line and styles the slash menu](../../e2e/notes/autocomplete/autocomplete.spec.ts#L48) | Pass |
| 34 | [creates separate notes and protects unsaved changes](../../e2e/notes/create/create.spec.ts#L6) | Pass |
| 35 | [keeps the current note when creating a note is canceled or saving fails](../../e2e/notes/create/create.spec.ts#L49) | Pass |
| 36 | [keeps newer edits when saving before a new note](../../e2e/notes/create/create.spec.ts#L79) | Pass |
| 37 | [shows five recently saved notes and keeps order when opening one](../../e2e/notes/explorer/explorer.spec.ts#L35) | Pass |
| 38 | [filters the explorer from sidebar tags, including notes in closed folders](../../e2e/notes/explorer/explorer.spec.ts#L58) | Pass |
| 39 | [creates nested folders and moves a dirty note by drag and context menu](../../e2e/notes/explorer/explorer.spec.ts#L141) | Pass |
| 40 | [remembers Name sort and nested folders after restarting](../../e2e/notes/explorer/explorer.spec.ts#L191) | Pass |
| 41 | [moves the open note from the File menu with the explorer closed](../../e2e/notes/explorer/explorer.spec.ts#L229) | Pass |
| 42 | [shows sample tags below the explorer note name and editor title](../../e2e/notes/explorer/explorer.spec.ts#L264) | Pass |
| 43 | [uses consistent colored tag pills across locations and themes](../../e2e/notes/explorer/explorer.spec.ts#L285) | Pass |
| 44 | [imports into a selected project and defaults to it on the next import](../../e2e/notes/import/import.spec.ts#L8) | Pass |
| 45 | [uses the native picker and handles queued imports one at a time](../../e2e/notes/import/import.spec.ts#L76) | Pass |
| 46 | [restores the last project and reopens its notes after restart](../../e2e/notes/import/import.spec.ts#L110) | Pass |
| 47 | [canceling the save title releases only the current import](../../e2e/notes/import/import.spec.ts#L152) | Pass |
| 48 | [opens external links in the default browser without navigating the app](../../e2e/notes/links/links.spec.ts#L3) | Pass |
| 49 | [opens notes with Enter or click while the explorer is closed](../../e2e/notes/open/open-note.spec.ts#L17) | Pass |
| 50 | [filters Open Note by exact tags and body prefixes](../../e2e/notes/open/open-note.spec.ts#L54) | Pass |
| 51 | [handles Cancel before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass |
| 52 | [handles Discard before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass |
| 53 | [handles Save before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass |
| 54 | [restores the last viewed note on launch](../../e2e/notes/open/open-note.spec.ts#L110) | Pass |
| 55 | [restores editing and the dirty draft after a failed open](../../e2e/notes/open/open-note.spec.ts#L138) | Pass |
| 56 | [keeps the active option visible across virtual pages in both themes](../../e2e/notes/open/open-note.spec.ts#L162) | Pass |
| 57 | [keeps arrow selection while waiting for body matches](../../e2e/notes/open/open-note.spec.ts#L206) | Pass |
| 58 | [updates the side-by-side preview and clears it for a new note](../../e2e/notes/preview/preview.spec.ts#L4) | Pass |
| 59 | [renders Mermaid diagrams and styled Markdown blocks](../../e2e/notes/preview/preview.spec.ts#L31) | Pass |
| 60 | [switches views with shortcuts from editor and preview](../../e2e/notes/preview/preview.spec.ts#L69) | Pass |
| 61 | [synchronizes scrolling by matching Markdown blocks in both directions](../../e2e/notes/preview/preview.spec.ts#L107) | Pass |
| 62 | [selects editor, side-by-side, and preview views from the centered control](../../e2e/notes/preview/preview.spec.ts#L222) | Pass |
| 63 | [previews YAML front matter in both themes](../../e2e/notes/preview/preview.spec.ts#L286) | Pass |
| 64 | [zooms only the preview with buttons and Command-wheel](../../e2e/notes/preview/preview.spec.ts#L300) | Pass |
| 65 | [creates and opens a project after saving the current draft](../../e2e/notes/projects/projects.spec.ts#L15) | Pass |
| 66 | [preserves the current project on cancel and restores the last opened project on restart](../../e2e/notes/projects/projects.spec.ts#L65) | Pass |
| 67 | [requires confirmation before resetting the development library](../../e2e/notes/projects/projects.spec.ts#L119) | Pass |
| 68 | [saves Markdown on first and subsequent shortcuts](../../e2e/notes/save/save.spec.ts#L6) | Pass |
| 69 | [preserves edits when saving is canceled or fails](../../e2e/notes/save/save.spec.ts#L39) | Pass |
| 70 | [keeps edits made during a save unsaved](../../e2e/notes/save/save.spec.ts#L72) | Pass |
| 71 | [preserves Markdown through view and theme changes, save and reopen](../../e2e/notes/save/save.spec.ts#L107) | Pass |
