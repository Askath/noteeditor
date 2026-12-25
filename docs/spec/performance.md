# Open Note performance

Run from the repository root with pnpm, Node.js with built-in SQLite, and a desktop session for Electron.

```sh
pnpm benchmark:search
pnpm benchmark:search --notes 10000
pnpm benchmark:search --notes 50000 --runs 20
pnpm benchmark:search --notes 10000 --json > search-results.json
```

The [runner](https://github.com/Askath/noteeditor/blob/main/scripts/benchmark-search.mjs) builds once, then creates a temporary Electron library for each size. The default run covers 100, 1,000 and 10,000 notes with 11 measurements per query. Each project contains only generated notes. The three sample notes stay in a different project. No user library is needed. The regular test suite skips benchmarks.

The [workload](https://github.com/Askath/noteeditor/blob/main/scripts/search-workload.mjs) repeats 32 lines per note. Every 99th note contains “quartz” and every other note has the Bench tag. The runner checks database and UI counts before reporting results. For another adapter, reuse the generator and query cases, and replace the library setup and Angular provider.

## Measurement boundaries

- Cold open measures one shortcut until the search input is visible. Startup, build and seeding are excluded.
- Database time covers the direct storage call, including result construction. The old call read every body on a cache miss. The new call searches FTS5. The old renderer reused its cache between queries.
- Input-to-render measures from the input event to the animation frame with settled results. It includes the 75 ms debounce, worker, IPC, Angular and CDK. Each run starts with a nonmatching input. The first broad query includes worker startup.
- Payloads use UTF-8 JSON estimates. Initial body bytes exclude summaries and the separately restored editor document. Query payloads contain ranked IDs before Angular applies exact tags. Memory is the Electron working set after all queries.
- The median and p95 use nearest ranks. With 11 samples, p95 is the slowest sample. Treat single cold opens and memory snapshots as local observations.

## Results on December 25, 2026

Noteeditor 0.0.0 on macOS ARM64, Node 26.15.1 and Electron 45.8.2. Both runs used 11 samples per query. The baseline used the same generated project and prefix inputs with the original fuzzy renderer. The optimized run also waited for the restored note heading before starting the cold timer.

| 10,000 notes                     |                      Before |             After |  Target |
| -------------------------------- | --------------------------: | ----------------: | ------: |
| Cold open                        |                   237.53 ms |          57.68 ms | <100 ms |
| Initial body payload             |                21,735,195 B |               0 B |     0 B |
| Options rendered on open         |                      10,000 |                 9 |     ≤50 |
| Selective storage median         | 46.15 ms to read all bodies | 0.89 ms to search |  <50 ms |
| Selective input-to-render median |                    135.3 ms |           87.1 ms | <150 ms |
| Renderer working set             |               1,218,944 KiB |       402,912 KiB |       — |

The storage columns represent different operations. Use input-to-render for the user-visible comparison. The earlier `mtng mls` fuzzy scan in [the plan](https://github.com/Askath/noteeditor/blob/main/plan.md) is not comparable because skipped letters now match only titles.

### Query results at 10,000 notes

Latency cells give median / p95 in milliseconds. Each query produced the same visible result count in both runs.

| Query         | Matches | Before, input to render | After, input to render | After, database | ID payload |
| ------------- | ------: | ----------------------: | ---------------------: | --------------: | ---------: |
| `ledg`        |  10,000 |           256.3 / 295.9 |          132.9 / 154.5 |   38.41 / 43.20 |  500,001 B |
| `quar`        |     102 |           135.3 / 137.3 |           87.1 / 100.0 |     0.89 / 1.40 |    5,101 B |
| `quar mile`   |     102 |           126.0 / 128.4 |           88.3 / 101.8 |     2.12 / 3.57 |    5,101 B |
| `#Bench quar` |      51 |             65.7 / 67.1 |            87.0 / 89.1 |     0.92 / 2.14 |    5,101 B |
| `zzzzzz`      |       0 |           121.6 / 123.4 |            85.7 / 86.8 |     0.62 / 0.74 |        2 B |

Broad searches still return every matching ID. Electron runs the query on a read-only worker to keep those 38–44 ms of database work off the main thread. The tag-filtered median increased by 21.3 ms because the previous cached scan finished within the new debounce interval. Tag-only and title results appear without waiting for body search.

### Optimized runs by project size

| Notes  | Cold open | Rendered rows | `quar` storage median / p95 | `quar` input-to-render median / p95 | Renderer working set |
| ------ | --------: | ------------: | --------------------------: | ----------------------------------: | -------------------: |
| 100    |  29.10 ms |             9 |              0.76 / 1.53 ms |                      83.7 / 87.2 ms |          169,488 KiB |
| 1,000  |  29.32 ms |             9 |              0.56 / 1.37 ms |                      83.5 / 84.5 ms |          198,864 KiB |
| 10,000 |  57.68 ms |             9 |              0.89 / 1.40 ms |                     87.1 / 100.0 ms |          402,912 KiB |
