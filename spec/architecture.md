We’ve chosen a **macOS-first, centrally managed Markdown notes app**, inspired by Inkdrop, with iOS and cloud hosting possible later.

| Layer            | Decision                                       |
| ---------------- | ---------------------------------------------- |
| Language         | TypeScript                                     |
| Desktop shell    | Electron                                       |
| Interface        | Angular                                        |
| Markdown editor  | CodeMirror 6                                   |
| Preview          | unified with remark and rehype                 |
| Editing modes    | Source only, preview only, side-by-side        |
| Storage          | SQLite, including Markdown bodies and metadata |
| Search           | SQLite FTS5                                    |
| AI integration   | TypeScript MCP server                          |
| Future platforms | iOS later; hosted web/cloud version later      |

The main components connect like this:

```mermaid
flowchart TD
    UI["Angular interface"] --> IPC["Electron preload / IPC"]
    IPC --> Service["Note service"]
    MCP["MCP server"] --> Service
    Service --> DB["SQLite database"]
    Service --> Files["Attachment files"]
    UI --> Editor["CodeMirror editor"]
    Editor --> Preview["unified preview pipeline"]
```

**The interface**

An Inkdrop-inspired layout with a project/notebook sidebar, a note list, and an editor area. The explorer represents your centrally stored projects and notebooks rather than folders in a source-code repository.

CodeMirror edits the original Markdown text. The preview pipeline generates rendered HTML:

```text
remark-parse → remark-gfm → remark-rehype
→ rehype-sanitize → rehype-stringify
```

Preview output is never converted back into Markdown for saving. Lexical is outside the chosen architecture.

**Storage and organization**

SQLite is the authoritative store:

| Entity         | Purpose                                                  |
| -------------- | -------------------------------------------------------- |
| Projects       | Top-level workspaces with stable IDs                     |
| Notebooks      | Nested organization within projects                      |
| Notes          | Title, Markdown body, notebook, revision, timestamps     |
| Tags           | Labels, optionally with colors                           |
| Note–tag links | Allow multiple tags per note                             |
| Note versions  | Recover previous content                                 |
| Attachments    | Metadata in SQLite; files in the app’s library directory |

Markdown import/export keeps your notes portable. Search uses a derived FTS5 index.

**Shared note service and MCP**

All reads and writes go through one note service. Angular accesses it through a narrow Electron preload API; MCP exposes the same operations through tools.

The MCP tools cover project discovery, listing/searching notes, reading, creating, updating, and listing tags. Every note operation includes a `projectId`; updates include an `expectedRevision` to detect conflicting edits.

Each code repository can point to its documentation through `AGENTS.md`:

```markdown
## Project documentation

Use the notes app's MCP server.
Project ID: proj_markdown_editor
```

The MCP transport and how its process connects to the running app remain implementation decisions.

**Performance**

Keep typing inside CodeMirror without copying the document into Angular state on every keystroke. Debounce saves and preview updates, virtualize long lists, and perform database work and indexing outside the renderer’s main thread.

**Future expansion**

Start with local SQLite. For a hosted web-only version, you can migrate to PostgreSQL behind a backend API. For offline desktop/mobile apps, retain local SQLite and add a cloud database with synchronization.

An iOS version can reuse Angular, CodeMirror, and the preview pipeline through a mobile shell such as Capacitor, with native adapters for storage and platform features. That mobile shell is a future choice, not a dependency for the first version.
