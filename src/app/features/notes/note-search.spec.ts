import { rankNotes } from './note-search';

it('keeps normalized title matches ahead of tied body results and respects quoted tags', () => {
  const notes = ['one', 'two', 'Café draft', 'other'].map((title, index) => ({
    id: title,
    title,
    projectId: 'work',
    notebookId: 'work',
    tags: index === 3 ? [] : ['My ideas'],
    revision: 1,
    updatedAt: 0,
  }));
  const bodies = ['two', 'Café draft', 'other', 'one'].map((noteId) => ({ noteId }));
  const matches = rankNotes(notes, bodies, '#"my ideas" Cafe\u0301 drft');
  expect(matches.map((note) => note.id)).toEqual(['Café draft', 'two', 'one']);
  expect(rankNotes(notes, [], 'draft missing')).toEqual([]);
});
