# Minimal Markdown Editor

## Summary

Replace the Angular starter screen with a basic CodeMirror 6 editor. This first step supports typing; saving and preview remain for later.

## Changes

- Install `codemirror`, `@codemirror/view`, and `@codemirror/lang-markdown` with pnpm.
- Mount an empty `EditorView` after the root component view initializes. Use `basicSetup`, `markdown()`, line wrapping, and the accessible name “Markdown editor”.
- Destroy the editor when the component is destroyed. Keep document state inside CodeMirror while typing.
- Remove starter-screen content, unused router outlet and demo IPC method. Use minimal styling that fills the window.

## Verification

- Add a focused component test for editor creation and cleanup.
- Update the Electron Playwright test to type Markdown and verify it appears.
- The user will run tests. Provide commands and report that tests were not run.

## Scope

Persistence, Cmd+S handling, the save modal, preview, and note management are deferred.
