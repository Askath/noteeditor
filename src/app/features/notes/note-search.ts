import type { NoteSummary } from '../../notes.types';
import { noteHasTags, parseTagQuery } from '../tags/tag-query';

function matchRank(title: string, query: string): number {
  if (!query || title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (title.includes(query)) return 2;

  let position = 0;
  for (const character of query) {
    position = title.indexOf(character, position);
    if (position === -1) return -1;
    position += character.length;
  }
  return 3;
}

function matchBodyRank(body: string, query: string): number {
  const words = body.match(/[\p{L}\p{N}]+/gu) ?? [];
  let rank = 0;
  for (const term of query.split(' ')) {
    let best = Infinity;
    for (const word of words) {
      const match = matchRank(word, term);
      if (match >= 0 && match < best) best = match;
      if (best === 0) break;
    }
    if (best === Infinity) return -1;
    rank += best;
  }
  return rank;
}

export function rankNotes(
  notes: readonly NoteSummary[],
  searchableNotes: ReadonlyMap<string, string>,
  queryText: string,
): NoteSummary[] {
  const parsed = parseTagQuery(queryText);
  const query = parsed.text.normalize('NFC').toLowerCase();

  return notes
    .filter((note) => noteHasTags(note.tags, parsed.tags))
    .map((note) => {
      if (!query) return { note, rank: 0 };
      const titleRank = matchRank(note.title.normalize('NFC').toLowerCase(), query);
      if (titleRank >= 0) return { note, rank: titleRank };
      const body = (searchableNotes.get(note.id) ?? '').normalize('NFC').toLowerCase();
      const bodyRank = matchBodyRank(body, query);
      return { note, rank: bodyRank < 0 ? -1 : bodyRank + 4 };
    })
    .filter(({ rank }) => rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map(({ note }) => note);
}
