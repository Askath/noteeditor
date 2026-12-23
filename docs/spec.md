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
- font awesome icons

## Out of scope

- User Managment
- mobile support (But will come later so architecture should be expandable)

## User behavior

Describe the main interaction and important failure cases.

## Acceptance criteria

### 0.1 Project Setup and basics

- [x] App should open in a basic markdown editor (no preview render yet)
  - remove example code from angular
  - set up codemirror
- [x] I should be able to type into it
- [x] above the editor shoudl be a header with the app name in it. it shuold be an h1 to fix the axe test error
- [x] I should be able to cmd+s for save to save the file
  - Save should open our own modal not the mac os native one
  - save modal should be centered
- [x] if file is not saved yet, show modal to save

### 0.2 Sidebar

- [x] Sidebar should probably be its own component
- [x] App should have a basic side bar on the left https://www.material-tailwind.com/blocks/sidebars
- [x] header should be remove
- [x] H1 Title with app name should be at the top of the sidebar
- [x] sidebar is minimized and can be slid in by a hamburger menu
- [x] sidebar should have the following three headers inside
  - recent files
  - most common tags
  - create new note button
- [x] create new note button opens a new empty note
  - if current open file not saved, ask to save
  - plus icon
- [x] add dummy data for now for recent files and common tags
- [x] tags should be badges
- [x] when minimized, content is hidden

### 0.3 small footer

- [x] add a small footer - blackish , no content for now

### 0.3 Preview

- [ ] add the md previewer remark
- [ ] the previewer should live update
- [ ] by default preview window should be side by side with the editor on the right
- [ ] button to toggle between side by side, only editor and only previewer.
  - should be located bottom right in the footer
- [ ] use icon for the button. book for preview, pen for edit, file-pen for side-by-side

### 0.4 Editor

- [x] Note title above editor
- [x] below title in small subtext tags for the note
- [x] small text unsaved

### 0.4 open last file on open

### 0.5 open file on shortcut

## Constraints

- focus on performance as electron is already pretty slow
- eventually build into mobile app but out of scope for now
- eventually cloud storage and accounts but out of scope for now

## Open questions

- Base Code Architecture: DDD or no
- Design has to be created
