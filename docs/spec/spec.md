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

- [x] add the md previewer remark
- [x] the previewer should live update
- [x] by default preview window should be side by side with the editor on the right
- [x] use icon for the button. book for preview, pen for edit, file-pen for side-by-side
- [x] Toggle button is at the top, in a toolbar
- [x] move the view switcher compoienent into a component called tool bar, we will have more buttons horizontally from them
- [x] Side by side view should scroll syncronized
- [x] cmd+e should toggle between edit and preview
- [x] cmd+p should open split
- [x] update keybinding doc

### 0.4 Editor

- [x] Note title above editor
- [x] below title in small subtext tags for the note
- [x] small text unsaved

### 0.4 open last file on open

- [x] when the editor is openend, the last edited file should be opened

### 0.5 open file on shortcut

- [x] cmd+o should open a fuzzy find for filenames and open the file on enter or click

### 0.6 file browser

- [x] add a basic filebrowser right of the edit window
- [x] if the filebrowesr is openend, the sidebar pushes it
- [x] filebrowesr can be toggled in or out with a small button bottom left in the footer
  - not in the sidebar, still aligned with the edit or preview window
- [x] Displays files and subfolders
- [x] create folders
- [x] sort
- [x] files get a small file icon, folders a folder icon
- [x] Click on note will open it
- [x] as dummy data, add 1 or 2 Tags next to filenames to simulate how it would look
- [x] open and create folders

### 0.65 issues found

- [x] open architecture md in the editor, mermaid diagrams are not displayed
- [x] add some basic styling for the previewer that highlights codeblocks a bit better
- [x] add stying to checkboxes to make them a bit more modern

### 0.7 database integration like architecture

- [x] newly opened files should be imported/copied into the database
  - for example I open a file in a random folder in my pc

### 0.8 settings

- [x] a settings window, menu opens from a symbol in the sidebar next to the window title bar
  - [x] Theme settings
  - [x] empty, but create page for theme selection
  - [x] Font settings
    - size and font

### 0.9 tagging system

- [x] I should be able to give files one or more tags by adding them into front matter?
  - tags: tag1,tag2,tag3
- [x] most 6 used tags will be displayed in the sidebar
- [x] click on a tag in a sidebar will open the file explorer and show all files with that tag

### 1.0 the big one

Miscellanious stuff needed for the MCP to work properly with it

- [x] Auto complete for markdown
- [ ] way to open files from commandline
- [ ] MCP Server and Skills for AI to use this editor as help for dev
- [x] Create help and doc website with docmd and host on github pages
- [x] Github actions for relaese
- [ ] Switch back to native windows for file pick and save etc
- [ ] edit filename
- [ ] Error and warning messages as toasts in the bottom right
- [ ] open database folder (into applicatoin data)
- [x] make tags and recent files in sidebar work
- [x] better icon for add notes and move button to toolbar
- [ ] review window should be rezisable on the left border
- [ ] cmd+Scrollwheel should allow me to zoom in, also add a small controll on top of the previewer for zooming
- [ ] add image support for notes. Either per drag and drop into the app or a menu option place image..

### 1.1 Vim exteinsion

- [ ] https://github.com/replit/codemirror-vim

### 1.2 Keybinds

- [ ] add new keybinds and remove old one.
- [ ] add a command picker

### 2.0 Fancy shit

- [ ] add animations to explorer
- [ ] shortcut to open a formatting window
  - pressing the shortcut on selected text opens a small popup over the cursor with options like bold, italic .. etc the common ones. then add a shortcut to select those.
    Write the shortcut number for the formatting in the button
    see example-formatting.jpg [Screenthort](file:docs/example-formatting.png)
- [x] Styling for previewer and editor - style has to be discussed still
  - aleready done for editor

- [x] Darkmode toggle at the top right of the window
- [ ] every note and project should have its unique id.
- [ ] every note should have a frontmatter inserted by default with project_id and note_id
- [ ] existing notes shuld have some added afterwards. Since there are no users now feel free to just recreate notes and delete existing ones
- [ ] open external notes as temporary

### 2.1 templates

- [ ] add a way to add teplates
- [ ] templates should be available globbaly in the app
- [ ] add add template into the / autocomplte in notes and add a keybind
- [ ] templates shuld have template: yes as frontmatter

### Issues

- Settings button and hamburger menu dont have hover effects
- buttons dont have pointer cursor
- Tabs in settings dont have hover effect or pointer cursor
- open note dialog, results not selectable by arrow keys
- Add button is a different size then other toolbar icons
- explorer button does not have outine
- lots of ng build warning
- clear button for explorer search does not have a border/looks different
- modals not rezisable

## Constraints

- focus on performance as electron is already pretty slow
- eventually build into mobile app but out of scope for now
- eventually cloud storage and accounts but out of scope for now

## Open questions

- Base Code Architecture: DDD or no
- Design has to be created
