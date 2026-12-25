export function* workload(size) {
  for (let i = 0; i < size; i++) {
    const tags = i % 2 ? '' : '---\ntags: [Bench]\n---\n';
    const text = 'Weekly ledger entry for local research and project planning ' + i + '\n';
    yield {
      title: 'Record ' + i,
      markdown: tags + text.repeat(32) + (i % 99 === 0 ? 'quartz milestone' : 'milestone'),
    };
  }
}

export function queriesFor(size) {
  const selective = Math.ceil(size / 99);
  return [
    { query: 'ledg', count: size },
    { query: 'quar', count: selective },
    { query: 'quar mile', count: selective },
    { query: '#Bench quar', count: Math.ceil(size / 198), bodyCount: selective },
    { query: 'zzzzzz', count: 0 },
  ];
}
