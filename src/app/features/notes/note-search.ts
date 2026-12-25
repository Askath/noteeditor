import type { BodyMatch, NoteSummary } from '../../notes.types';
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

export function rankNotes(
  notes: readonly NoteSummary[],
  hits: readonly BodyMatch[],
  queryText: string,
): NoteSummary[] {
  const { tags, text } = parseTagQuery(queryText);
  const query = text.normalize('NFC').toLowerCase();
  const eligible = tags.length ? notes.filter((note) => noteHasTags(note.tags, tags)) : notes;
  if (!query) return [...eligible];
  const ranks: NoteSummary[][] = [[], [], [], []];
  const remaining = new Map<string, NoteSummary>();
  for (const note of eligible) {
    const rank = matchRank(note.title.normalize('NFC').toLowerCase(), query);
    if (rank >= 0) ranks[rank].push(note);
    else if (hits.length) remaining.set(note.id, note);
  }
  const results = ranks.flat();
  for (const { noteId } of hits) {
    const note = remaining.get(noteId);
    if (note) {
      results.push(note);
      remaining.delete(noteId);
    }
  }
  return results;
}
