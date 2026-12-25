# Electron results for Notebooks

[Issue log](UI-ISSUES.md) · [Original results before the test update](https://github.com/Askath/noteeditor/blob/aa33fee471a2e8cec3dab4fa04acfead76a8173b/docs/design/ELECTRON-RESULTS.md)

**38 passed and 24 failed** out of 62 scenarios on Linux. The [updated tests](https://github.com/Askath/noteeditor/commit/9ce183da13578e76052f4b53618a7daa298dda09) ran serially without retries against the same application code as the original review. The changes were confined to tests and documentation.

An **Axe only** result means all the functional assertions ran and passed. At least one accessibility scan failed, so Playwright still reports the scenario as failed. Each rule is listed once per scenario even if it recurred across multiple views or themes. See the [issue log](UI-ISSUES.md) for reproduction steps and rerun details.

| # | Scenario | Result | Axe rules |
| --- | --- | --- | --- |
| 1 | [focuses the editor without an outline when clicked](../../e2e/editor/focus/focus.spec.ts#L3) | Pass | — |
| 2 | [uses pointer cursors only on enabled buttons across the workspace](../../e2e/layout/button-cursor.spec.ts#L3) | Pass | — |
| 3 | [Settings resizes and keeps actions reachable by keyboard](../../e2e/layout/dialog/dialog.spec.ts#L9) | Pass | — |
| 4 | [Open note resizes and keeps actions reachable by keyboard](../../e2e/layout/dialog/dialog.spec.ts#L9) | Pass | — |
| 5 | [Save note resizes and keeps actions reachable by keyboard](../../e2e/layout/dialog/dialog.spec.ts#L9) | Pass | — |
| 6 | [opens the project explorer to the left of the editor from the toolbar](../../e2e/layout/footer/footer.spec.ts#L4) | Axe only | `page-has-heading-one`, `region` |
| 7 | [keeps the explorer toggle borderless with a visible keyboard focus ring in both themes](../../e2e/layout/footer/footer.spec.ts#L35) | Pass | — |
| 8 | [keeps focus on the explorer toggle and respects reduced motion](../../e2e/layout/footer/footer.spec.ts#L61) | Pass | — |
| 9 | [applies editor typography, keeps undo history, and restores preferences on launch](../../e2e/layout/settings/settings.spec.ts#L16) | Pass | — |
| 10 | [switches application themes and retains the draft](../../e2e/layout/settings/settings.spec.ts#L74) | Axe only | `label-content-name-mismatch`, `region` |
| 11 | [toolbar toggles theme and settings reflects the saved selection](../../e2e/layout/settings/settings.spec.ts#L94) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 12 | [distinguishes hovered, selected and focused Settings pages in both themes](../../e2e/layout/settings/settings.spec.ts#L115) | Pass | — |
| 13 | [launches the application without accessibility violations](../../e2e/layout/sidebar/sidebar.spec.ts#L4) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 14 | [keeps the sidebar toggle clear of the note title while animating](../../e2e/layout/sidebar/sidebar.spec.ts#L50) | Pass | — |
| 15 | [shows sidebar hover feedback distinct from keyboard focus in both themes](../../e2e/layout/sidebar/sidebar.spec.ts#L107) | Pass | — |
| 16 | [restores window size after restarting](../../e2e/layout/window/window.spec.ts#L6) | Window reopened at 1360 × 860 instead of 900 × 650 | — |
| 17 | [changes views from commands without replacing the draft](../../e2e/notebooks/notebooks.spec.ts#L4) | Pass | — |
| 18 | [formats only the selection and undoes in one step](../../e2e/notebooks/notebooks.spec.ts#L18) | Pass | — |
| 19 | [disables CSS from the native menu even when the workspace is hidden](../../e2e/notebooks/notebooks.spec.ts#L29) | Pass | — |
| 20 | [favorites a note, filters the list and keeps its ID after collapsing the panels](../../e2e/notebooks/notebooks.spec.ts#L51) | Axe only | `label-content-name-mismatch`, `region` |
| 21 | [resizes both navigation panes from the keyboard](../../e2e/notebooks/notebooks.spec.ts#L73) | Pass | — |
| 22 | [searches and inserts a Markdown command with keyboard and undo](../../e2e/notes/autocomplete/autocomplete.spec.ts#L4) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 23 | [shows a search placeholder and highlights matching command text](../../e2e/notes/autocomplete/autocomplete.spec.ts#L24) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 24 | [keeps the insert hint on the empty current line and styles the slash menu](../../e2e/notes/autocomplete/autocomplete.spec.ts#L48) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 25 | [creates separate notes and protects unsaved changes](../../e2e/notes/create/create.spec.ts#L6) | Pass | — |
| 26 | [keeps the current note when creating a note is canceled or saving fails](../../e2e/notes/create/create.spec.ts#L49) | Pass | — |
| 27 | [keeps newer edits when saving before a new note](../../e2e/notes/create/create.spec.ts#L79) | Pass | — |
| 28 | [shows five recently saved notes and keeps order when opening one](../../e2e/notes/explorer/explorer.spec.ts#L35) | Pass | — |
| 29 | [filters the explorer from sidebar tags, including notes in closed folders](../../e2e/notes/explorer/explorer.spec.ts#L59) | Axe only | `label-content-name-mismatch`, `region` |
| 30 | [creates nested folders and moves a dirty note by drag and context menu](../../e2e/notes/explorer/explorer.spec.ts#L142) | Axe only | `page-has-heading-one`, `region` |
| 31 | [remembers Name sort and nested folders after restarting](../../e2e/notes/explorer/explorer.spec.ts#L192) | Pass | — |
| 32 | [moves the open note from the File menu with the explorer closed](../../e2e/notes/explorer/explorer.spec.ts#L230) | Pass | — |
| 33 | [shows sample tags below the explorer note name and editor title](../../e2e/notes/explorer/explorer.spec.ts#L265) | Axe only | `region` |
| 34 | [uses consistent colored tag pills across locations and themes](../../e2e/notes/explorer/explorer.spec.ts#L286) | Axe only | `label-content-name-mismatch`, `region` |
| 35 | [imports into a selected project and defaults to it on the next import](../../e2e/notes/import/import.spec.ts#L8) | Axe only | `region` |
| 36 | [uses the native picker and handles queued imports one at a time](../../e2e/notes/import/import.spec.ts#L76) | Pass | — |
| 37 | [restores the last project and reopens its notes after restart](../../e2e/notes/import/import.spec.ts#L110) | Pass | — |
| 38 | [canceling the save title releases only the current import](../../e2e/notes/import/import.spec.ts#L152) | Pass | — |
| 39 | [opens external links in the default browser without navigating the app](../../e2e/notes/links/links.spec.ts#L3) | Pass | — |
| 40 | [opens notes with Enter or click while the explorer is closed](../../e2e/notes/open/open-note.spec.ts#L17) | Pass | — |
| 41 | [filters Open Note by exact tags and body prefixes](../../e2e/notes/open/open-note.spec.ts#L54) | Pass | — |
| 42 | [handles Cancel before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass | — |
| 43 | [handles Discard before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass | — |
| 44 | [handles Save before opening a note from a draft](../../e2e/notes/open/open-note.spec.ts#L78) | Pass | — |
| 45 | [restores the last viewed note on launch](../../e2e/notes/open/open-note.spec.ts#L110) | Pass | — |
| 46 | [restores editing and the dirty draft after a failed open](../../e2e/notes/open/open-note.spec.ts#L138) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 47 | [keeps the active option visible across virtual pages in both themes](../../e2e/notes/open/open-note.spec.ts#L162) | Pass | — |
| 48 | [keeps arrow selection while waiting for body matches](../../e2e/notes/open/open-note.spec.ts#L206) | Pass | — |
| 49 | [updates the side-by-side preview and clears it for a new note](../../e2e/notes/preview/preview.spec.ts#L4) | Axe only | `label-content-name-mismatch`, `region` |
| 50 | [renders Mermaid diagrams and styled Markdown blocks](../../e2e/notes/preview/preview.spec.ts#L31) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 51 | [switches views with shortcuts from editor and preview](../../e2e/notes/preview/preview.spec.ts#L69) | Axe only | `label-content-name-mismatch`, `region` |
| 52 | [synchronizes scrolling by matching Markdown blocks in both directions](../../e2e/notes/preview/preview.spec.ts#L107) | Axe only | `label-content-name-mismatch`, `page-has-heading-one`, `region` |
| 53 | [selects editor, side-by-side, and preview views from the centered control](../../e2e/notes/preview/preview.spec.ts#L222) | Axe only | `page-has-heading-one`, `region` |
| 54 | [previews YAML front matter in both themes](../../e2e/notes/preview/preview.spec.ts#L286) | Axe only | `label-content-name-mismatch`, `region` |
| 55 | [zooms only the preview with buttons and Command-wheel](../../e2e/notes/preview/preview.spec.ts#L300) | Axe only | `label-content-name-mismatch`, `region` |
| 56 | [creates and opens a project after saving the current draft](../../e2e/notes/projects/projects.spec.ts#L15) | Pass | — |
| 57 | [preserves the current project on cancel and restores the last opened project on restart](../../e2e/notes/projects/projects.spec.ts#L54) | Pass | — |
| 58 | [requires confirmation before resetting the development library](../../e2e/notes/projects/projects.spec.ts#L108) | Axe only | `label-content-name-mismatch`, `region` |
| 59 | [saves Markdown on first and subsequent shortcuts](../../e2e/notes/save/save.spec.ts#L6) | Pass | — |
| 60 | [preserves edits when saving is canceled or fails](../../e2e/notes/save/save.spec.ts#L39) | Axe only | `page-has-heading-one`, `region` |
| 61 | [keeps edits made during a save unsaved](../../e2e/notes/save/save.spec.ts#L72) | Pass | — |
| 62 | [preserves Markdown through view and theme changes, save and reopen](../../e2e/notes/save/save.spec.ts#L107) | Pass | — |
