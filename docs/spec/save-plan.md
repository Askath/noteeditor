# Save Markdown Files

- Use Cmd+S to save the editor contents as UTF-8 Markdown.
- Ask for a title and destination on first save; reuse the selected path for later saves in the same session.
- Keep file access in Electron behind a narrow preload API. Report failures and retain unsaved edits.
- Test cancellation, repeated saves, failures, and edits during saving. Check modal accessibility in Electron.
- Defer SQLite, opening files, autosave, and the note explorer.
