# Electron results for Notebooks

**63 passed, 0 failed, 0 skipped.** The [tested revision](https://github.com/Askath/noteeditor/commit/fd87fb93b42195b76e7ddcfb738b6f3732f47474) ran in Electron on Linux with one worker, no retries and fresh profiles. The suite includes every scenario from the [previous run](https://github.com/Askath/noteeditor/blob/877146eb21f45a07eb62eeb12de3d77cd9490afb/docs/design/ELECTRON-RESULTS.md) and a new command picker regression check.

The previous run recorded 23 failures exclusively from axe and an intermittent window restoration failure. No accessibility rules were excluded. The [issue log](UI-ISSUES.md) explains the changes, separate restart checks and remaining exploratory findings.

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
| 23 | [searches and inserts a Markdown command with keyboard and undo](../../e2e/notes/autocomplete/autocomplete.spec.ts#L4) | Pass |
| 24 | [shows a search placeholder and highlights matching command text](../../e2e/notes/autocomplete/autocomplete.spec.ts#L24) | Pass |
| 25 | [keeps the insert hint on the empty current line and styles the slash menu](../../e2e/notes/autocomplete/autocomplete.spec.ts#L48) | Pass |
| 26 | [creates separate notes and protects unsaved changes](../../e2e/notes/create/create.spec.ts#L6) | Pass |
| 27 | [keeps the current note when creating a note is canceled or saving fails](../../e2e/notes/create/create.spec.ts#L49) | Pass |
| 28 | [keeps newer edits when saving before a new note](../../e2e/notes/create/create.spec.ts#L79) | Pass |
| 29 | [shows five recently saved notes and keeps order when opening one](../../e2e/notes/explorer/explorer.spec.ts#L35) | Pass |
| 30 | [filters the explorer from sidebar tags, including notes in closed folders](../../e2e/notes/explorer/explorer.spec.ts#L59) | Pass |
| 31 | [creates nested folders and moves a dirty note by drag and context menu](../../e2e/notes/explorer/explorer.spec.ts#L142) | Pass |
| 32 | [remembers Name sort and nested folders after restarting](../../e2e/notes/explorer/explorer.spec.ts#L192) | Pass |
| 33 | [moves the open note from the File menu with the explorer closed](../../e2e/notes/explorer/explorer.spec.ts#L230) | Pass |
| 34 | [shows sample tags below the explorer note name and editor title](../../e2e/notes/explorer/explorer.spec.ts#L265) | Pass |
| 35 | [uses consistent colored tag pills across locations and themes](../../e2e/notes/explorer/explorer.spec.ts#L286) | Pass |
| 36 | [imports into a selected project and defaults to it on the next import](../../e2e/notes/import/import.spec.ts#L8) | Pass |
| 37 | [uses the native picker and handles queued imports one at a time](../../e2e/notes/import/import.spec.ts#L76) | Pass |
| 38 | [restores the last project and reopens its notes after restart](../../e2e/notes/import/import.spec.ts#L110) | Pass |
| 39 | [canceling the save title releases only the current import](../../e2e/notes/import/import.spec.ts#L152) | Pass |
| 40 | [opens external links in the default browser without navigating the app](../../e2e/notes/links/links.spec.ts#L3) | Pass |
| 41 | [opens notes with Enter or click while the explorer is closed](../../e2e/notes/open/open-note.spec.ts#L17) | Pass |
| 42 | [filters Open Note by exact tags and body prefixes](../../e2e/notes/open/open-note.spec.ts#L54) | Pass |
| 43 | [handles Cancel before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass |
| 44 | [handles Discard before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass |
| 45 | [handles Save before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass |
| 46 | [restores the last viewed note on launch](../../e2e/notes/open/open-note.spec.ts#L110) | Pass |
| 47 | [restores editing and the dirty draft after a failed open](../../e2e/notes/open/open-note.spec.ts#L138) | Pass |
| 48 | [keeps the active option visible across virtual pages in both themes](../../e2e/notes/open/open-note.spec.ts#L162) | Pass |
| 49 | [keeps arrow selection while waiting for body matches](../../e2e/notes/open/open-note.spec.ts#L206) | Pass |
| 50 | [updates the side-by-side preview and clears it for a new note](../../e2e/notes/preview/preview.spec.ts#L4) | Pass |
| 51 | [renders Mermaid diagrams and styled Markdown blocks](../../e2e/notes/preview/preview.spec.ts#L31) | Pass |
| 52 | [switches views with shortcuts from editor and preview](../../e2e/notes/preview/preview.spec.ts#L69) | Pass |
| 53 | [synchronizes scrolling by matching Markdown blocks in both directions](../../e2e/notes/preview/preview.spec.ts#L107) | Pass |
| 54 | [selects editor, side-by-side, and preview views from the centered control](../../e2e/notes/preview/preview.spec.ts#L222) | Pass |
| 55 | [previews YAML front matter in both themes](../../e2e/notes/preview/preview.spec.ts#L286) | Pass |
| 56 | [zooms only the preview with buttons and Command-wheel](../../e2e/notes/preview/preview.spec.ts#L300) | Pass |
| 57 | [creates and opens a project after saving the current draft](../../e2e/notes/projects/projects.spec.ts#L15) | Pass |
| 58 | [preserves the current project on cancel and restores the last opened project on restart](../../e2e/notes/projects/projects.spec.ts#L54) | Pass |
| 59 | [requires confirmation before resetting the development library](../../e2e/notes/projects/projects.spec.ts#L108) | Pass |
| 60 | [saves Markdown on first and subsequent shortcuts](../../e2e/notes/save/save.spec.ts#L6) | Pass |
| 61 | [preserves edits when saving is canceled or fails](../../e2e/notes/save/save.spec.ts#L39) | Pass |
| 62 | [keeps edits made during a save unsaved](../../e2e/notes/save/save.spec.ts#L72) | Pass |
| 63 | [preserves Markdown through view and theme changes, save and reopen](../../e2e/notes/save/save.spec.ts#L107) | Pass |
