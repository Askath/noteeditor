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

## Out of scope

- User Managment
- mobile support (But will come later so architecture should be expandable)

## User behavior

Describe the main interaction and important failure cases.

## Acceptance criteria

- [ ] Given <starting state>, when <action>, then <observable result>.
- [ ] ...

## Constraints

- focus on performance as electron is already pretty slow
- eventually build into mobile app but out of scope for now
- eventually cloud storage and accounts but out of scope for now
- Use bun instead of node if possible
- if possible, all acceptance criteria should be covered by tests. Playwright, axe and vitest

## Open questions

- Base Code Architecture: DDD or no
- Design has to be created
