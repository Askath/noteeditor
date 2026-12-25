export interface TagQuery {
  tags: string[];
  text: string;
}

const tagPattern = /#(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^\s#]+))/g;

export function parseTagQuery(query: string): TagQuery {
  const tags: string[] = [];
  const text = query.replace(
    tagPattern,
    (
      _match: string,
      doubleQuoted: string | undefined,
      singleQuoted: string | undefined,
      plain: string | undefined,
    ) => {
      const tag = (doubleQuoted ?? singleQuoted ?? plain ?? '').replace(/\\(["'\\])/g, '$1');
      tags.push(tag.trim().normalize('NFC').toLowerCase());
      return ' ';
    },
  );
  return { tags: [...new Set(tags.filter(Boolean))], text: text.trim().replace(/\s+/g, ' ') };
}

export function formatTagQuery(tag: string): string {
  const name = tag.trim();
  return /[\s"']/.test(name) ? `#"${name.replace(/[\\"]/g, '\\$&')}"` : `#${name}`;
}

export function noteHasTags(noteTags: readonly string[], queryTags: readonly string[]): boolean {
  const tags = new Set(noteTags.map((tag) => tag.normalize('NFC').toLowerCase()));
  return queryTags.every((tag) => tags.has(tag));
}
