## Goal

This Project will be a note taking editor using Markdown. The goal is to have a Markdown editor, that features a note explorer, an edit view and a rendered markdown view.
Notes are supposed to be stored in a database and accessable both trhough the application and an MCP Server

The Architecture is located in the architecture.md

Project is supposed to be build on Angular with electron, sqlite and remark

## Scope

- Tagging system
- Note explorer
- sort Notes into folders
- edit view
- preview/rendered view
- preview and edit switchable by a button.
  - side by side
  - edit view
  - reading view (preview)
- down the line vim mode

## Out of scope

- User Managment
- mobile support (But will come later so architecture should be expandable)

## User behavior

Describe the main interaction and important failure cases.

## Acceptance criteria

### 0.1

- [x] App should open in a basic markdown editor (no preview render yet)
  - remove example code from angular
  - set up codemirror
- [x] I should be able to type into it
- [x] above the editor shoudl be a header with the app name in it. it shuold be an h1 to fix the axe test error
- [x] I should be able to cmd+s for save to save the file
  - Save should open our own modal not the mac os native one
  - save modal should be centered
- [x] if file is not saved yet, show modal to save

## Constraints

- focus on performance as electron is already pretty slow
- eventually build into mobile app but out of scope for now
- eventually cloud storage and accounts but out of scope for now
- Use bun instead of node if possible

## Open questions

- Base Code Architecture: DDD or no
- Design has to be created
