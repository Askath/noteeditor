# Production build

Run `pnpm build` to check Angular diagnostics. Use `pnpm build --stats-json` to inspect bundle inputs.

The editor loads Angular and CodeMirror at startup. Removing the unused router reduced the initial
bundle from 1,048.82 kB to 964.62 kB. The 980 kB warning threshold leaves about 15 kB for growth
before review. The 1.05 MB error limit and 4 kB component style warning remain unchanged.

The preview loads on demand. Its dependencies import CommonJS modules that Angular cannot fully
optimize. The production build allows these specific dependencies in `angular.json`.

- Mermaid imports `@braintree/sanitize-url`, `dayjs` and its plugins, `cytoscape-cose-bilkent`,
  `cytoscape-fcose` and `elkjs/lib/elk.bundled.js`.
- Unified imports `extend`.

Recheck the exceptions when upgrading Mermaid or Unified. Remove entries when upstream imports
switch to ES modules. Other CommonJS dependencies still trigger warnings.
