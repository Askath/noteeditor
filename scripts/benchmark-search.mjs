import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { workload, queriesFor } from './search-workload.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { _electron } from '@playwright/test';
import { openLibrary } from '../electron/storage/notes.cjs';
import pkg from '../package.json' with { type: 'json' };

const { values } = parseArgs({
  options: {
    notes: { type: 'string' },
    runs: { type: 'string', default: '11' },
    json: { type: 'boolean' },
  },
});
const runs = Number(values.runs);
const sizes = values.notes === undefined ? [100, 1000, 10000] : [Number(values.notes)];
for (const n of [runs, ...sizes])
  assert(Number.isSafeInteger(n) && n > 0, 'Expected a positive integer');

function stats(times) {
  times.sort((a, b) => a - b);
  const percentile = (p) => Number(times[Math.ceil(times.length * p) - 1].toFixed(2));
  return { median: percentile(0.5), p95: percentile(0.95) };
}
const bytes = (rows) => Buffer.byteLength(JSON.stringify(rows));

async function benchmark(size) {
  const directory = mkdtempSync(join(tmpdir(), 'note-search-'));
  const cleanup = () => rmSync(directory, { recursive: true, force: true });
  process.once('exit', cleanup);
  let app, library;
  try {
    library = openLibrary(directory);
    const { id: projectId } = library.createProject('Benchmark');
    for (const { title, markdown } of workload(size))
      await library.importNote(projectId, title, markdown);
    const summaries = library.getExplorer(projectId).notes;
    assert.equal(summaries.length, size);
    const initialBodyBytes = summaries.reduce(
      (total, note) => total + Buffer.byteLength(note.markdown ?? note.body ?? ''),
      0,
    );
    assert.equal(initialBodyBytes, 0);
    app = await _electron.launch({ args: ['.', '--user-data-dir=' + directory] });
    const page = await app.firstWindow();
    await page
      .locator('#project-explorer h2', { hasText: 'Benchmark' })
      .waitFor({ state: 'attached' });
    await page
      .getByRole('heading', { name: 'Record ' + (size - 1), exact: true, level: 2 })
      .waitFor();
    const start = performance.now();
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+o' : 'Control+o');
    await page.locator('#open-note-search').waitFor();
    const coldMs = Number((performance.now() - start).toFixed(2));
    await page.getByRole('option').first().waitFor();
    const renderedRows = await page.getByRole('option').count();
    const queries = [];
    for (const { query, count, bodyCount = count } of queriesFor(size)) {
      const database = [],
        render = [];
      let payloadBytes = 0;
      for (let i = 0; i < runs; i++) {
        const before = performance.now();
        const hits = await library.searchNoteBodies({
          projectId,
          query: query.replace('#Bench ', ''),
        });
        database.push(performance.now() - before);
        assert.equal(hits.length, bodyCount);
        payloadBytes = bytes(hits);
        const result = await page.evaluate(async (query) => {
          const input = document.querySelector('#open-note-search');
          const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
          const set = (value) => {
            input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
          };
          set('xxxxxxxx');
          await frame();
          const start = performance.now();
          set(query);
          do {
            await frame();
            if (performance.now() - start > 10000) throw Error('Search timeout');
          } while (input.getAttribute('aria-busy') === 'true');
          if (document.querySelector('app-open-note-dialog [role=alert]'))
            throw Error('Body search failed');
          const rows = document.querySelectorAll('#open-note-results [role=option]');
          return {
            ms: performance.now() - start,
            count: Number(rows[0]?.getAttribute('aria-setsize') ?? rows.length),
          };
        }, query);
        assert.equal(result.count, count, query);
        render.push(result.ms);
      }
      queries.push({
        query,
        count,
        payloadBytes,
        databaseMs: stats(database),
        inputToRenderMs: stats(render),
      });
    }
    const memory = await app.evaluate(({ app }) =>
      app
        .getAppMetrics()
        .map(({ type, memory }) => ({ type, workingSetKiB: memory.workingSetSize })),
    );
    return {
      version: pkg.version,
      size,
      runs,
      coldMs,
      initialBodyBytes,
      renderedRows,
      memory,
      queries,
    };
  } finally {
    try {
      await app?.close();
    } finally {
      library?.close();
      cleanup();
      process.off('exit', cleanup);
    }
  }
}

execFileSync('pnpm', ['build'], { stdio: ['ignore', 2, 2] });
const reports = [];
for (const size of sizes) reports.push(await benchmark(size));
console.log(JSON.stringify(reports, null, values.json ? 0 : 2));
