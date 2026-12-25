# Application themes

Each theme owns a CSS file in `src/app/themes/` defining the shared variables used by Tailwind, Markdown preview and application controls. Copy an existing theme file, change its data-theme selector to a unique ID, and define every variable in that file. Import the file in `src/styles.css`.

Register the same ID in `src/app/themes/themes.ts` with a label, dark flag and CodeMirror extension. Settings renders registered themes automatically. The saved ID persists through SQLite. Unknown IDs use the first registered theme.

CodeMirror extensions can come from the installed theme bundle or a local extension. Match editor colors to the CSS palette. The dark flag selects Mermaid's light or dark rendering.

Open Sans is bundled locally. Code uses native Menlo with Monaco and monospace fallbacks. Verify WCAG AA text contrast, focus visibility and axe checks when adding a palette.

Theme files are bundled at build time. This does not load arbitrary external CSS or execute downloaded theme code.

Tag pills use six color families. Each theme defines tag fill, border and text variables for rose, amber, teal, blue, violet and orange. Keep each text/fill pair at WCAG AA contrast. Tag names select colors automatically through a stable hash.
