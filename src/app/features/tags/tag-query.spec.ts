import { formatTagQuery, noteHasTags, parseTagQuery } from './tag-query';

describe('tag query', () => {
  it('extracts multiple tags and leaves fuzzy text', () => {
    expect(parseTagQuery('#Work #"Getting started" body text')).toEqual({
      tags: ['work', 'getting started'],
      text: 'body text',
    });
  });

  it('escapes quotes when formatting tags', () => {
    const query = formatTagQuery('Getting "started"');
    expect(parseTagQuery(query).tags).toEqual(['getting "started"']);
  });

  it('requires every exact tag and ignores case', () => {
    expect(noteHasTags(['Work', 'Ideas'], ['work', 'ideas'])).toBe(true);
    expect(noteHasTags(['Work'], ['work', 'ideas'])).toBe(false);
    expect(noteHasTags(['Workshop'], ['work'])).toBe(false);
  });
});
