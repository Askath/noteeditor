# Repository Guidelines

## Project Structure & Module Organization

- `src/main.ts` bootstraps the Angular application. Components, routes, and configuration live in `src/app/`.
- Group Angular feature components under `src/app/features/<feature>/`. Layout components live in `features/layout/`; composed save and unsaved dialogs live under `features/layout/dialog/`.
- Keep component templates and styles beside their TypeScript files. Global styles live in `src/styles.css`.
- Place static assets in `public/` and project specifications in `docs/spec/spec.md`. Electron's main process starts in `electron/main/index.js`.
- Keep unit tests beside their source files using the `*.spec.ts` suffix.
- Group Electron E2E tests by feature under `e2e/`, such as `layout/sidebar/` and `notes/save/`.
- Reuse `e2e/fixtures.ts` for isolated Electron setup and teardown, `e2e/pages/` for shared page locators, and `e2e/utils/` for shared test utilities. Use the accessibility helper for Electron axe scans.
- Check `docs/spec/` for current requirements when working on the project. Implement requirements only when the user explicitly identifies the work to do.
- Only user-facing guides belong in `docs/site/`. GitHub Pages publishes its docmd output, `guide-site/`.
- Put internal engineering notes, build documentation, plans and references in `docs/spec/`. Link them from `docs/spec/index.md`. Do not place pages directly under `docs/`.
- Run `pnpm build-docs` and `pnpm build-specs` after documentation changes. Check that internal pages appear only in `spec-site/`.
- NEVER edit the spec file

## Architecture

See `docs/spec/architecture.md` for the target architecture. The app is macOS-first and uses Angular in Electron. Planned features are not necessarily implemented yet.

- Use CodeMirror 6 for Markdown editing and the unified remark/rehype pipeline for sanitized previews. Save the original Markdown, not rendered HTML.
- SQLite is the authoritative store; FTS5 provides derived search. Store attachment metadata in SQLite and attachment files in the app library.
- Route note reads and writes through a shared note service. Angular uses a narrow Electron preload/IPC API; the MCP server uses the same service. Note operations include a project ID; updates check an expected revision.
- Keep typing responsive: avoid copying the editor document into Angular state on every keystroke, debounce saves and preview updates, virtualize long lists, and keep database work off the renderer's main thread.
- Mobile, cloud hosting, and synchronization are future work. MCP transport and its connection to the app remain undecided.
- use Tailwind for styling
- use tailwind material https://www.material-tailwind.com/

## Build, Test, and Development Commands

Use pnpm, as configured in `angular.json` and `pnpm-lock.yaml`.

- `pnpm install`: install dependencies.
- `pnpm start`: start the Angular development server.
- `pnpm build`: build the application into `dist/`.
- `pnpm test`: run Angular unit tests.
- `pnpm lint`: run Angular ESLint.
- `pnpm run electron`: build Angular and launch Electron. The Electron window loads `localhost:4200`, so start `pnpm start` separately.
- `pnpm run package`: package the Electron application for macOS ARM64.

## Coding Style & Naming Conventions

Use two spaces, UTF-8, and a final newline. Use single quotes in TypeScript. Prettier uses a 100-character print width; ESLint checks Angular and TypeScript files. Follow existing names such as `app.routes.ts` and `app.spec.ts`. Use descriptive component and service names.
Always wirite Tests before Code. Test driven development
However, only execute the tests related to the issue before work, and all to verity afterwards
try to take screenshots to verify your work

## Testing Guidelines

The Angular unit test builder uses Vitest. Add focused `*.spec.ts` tests for behavior changes and run `pnpm test`. No coverage threshold is configured. Check accessibility against WCAG AA and AXE requirements below.

Also add playwright and axe tests for new behaviour feature requirements. Not needed for smallest changes
do not execute all Tests, ONLY those directly related and impacted
run eslint and prettier after work

## Commit & Pull Request Guidelines

Follow the basic Commitizen convention: use `type(scope): subject`, with an optional scope and a short imperative subject. For example, `feat(editor): add note title` or `fix: correct startup path`. Pull requests should explain the change, list verification performed, link relevant issues, and include screenshots for visible UI changes.

## Project-Specific Development Rules

Write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.
- add tests for new components
- use composition over inheritance, but build small components
- Templates always in its own file

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection
