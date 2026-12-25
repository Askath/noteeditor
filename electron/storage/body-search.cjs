const { Worker, parentPort, workerData } = require('node:worker_threads');
const { DatabaseSync } = require('node:sqlite');

function searchBodies(db, projectId, query) {
  const terms = query.normalize('NFC').match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu);
  if (!terms) return [];
  const match = terms.map((term) => `"${term}"*`).join(' AND ');
  return db
    .prepare(
      `
        SELECT note_id AS noteId FROM notes_fts JOIN notes ON notes.id = note_id
        WHERE notes_fts.markdown MATCH ? AND notes.project_id = ?
        ORDER BY rank, note_id
      `,
    )
    .all(match, projectId)
    .map(({ noteId }) => ({ noteId }));
}

if (parentPort && workerData?.searchDatabase) {
  const db = new DatabaseSync(workerData.searchDatabase, { readOnly: true });
  parentPort.on('message', ({ projectId, query }) => {
    try {
      parentPort.postMessage(searchBodies(db, projectId, query));
    } catch {
      parentPort.postMessage(null);
    }
  });
}

function startSearchWorker(filename) {
  const worker = new Worker(__filename, { workerData: { searchDatabase: filename } });
  // The worker runs synchronous statements in message order.
  const pending = [];
  let stopped = false;
  worker.on('message', (rows) => {
    const { resolve, reject } = pending.shift();
    if (rows) resolve(rows);
    else reject(new Error('Body search failed'));
  });
  function stop() {
    stopped = true;
    for (const { reject } of pending.splice(0)) reject(new Error('Search worker stopped'));
  }
  worker.on('error', stop);
  worker.on('exit', stop);
  return {
    search(projectId, query) {
      return new Promise((resolve, reject) => {
        if (stopped) throw new Error('Search worker stopped');
        worker.postMessage({ projectId, query });
        pending.push({ resolve, reject });
      });
    },
    close() {
      return worker.terminate();
    },
  };
}

module.exports = { searchBodies, startSearchWorker };
