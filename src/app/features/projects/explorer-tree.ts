import type { Explorer, Folder, NoteSummary } from '../../notes.types';
import { noteHasTags, type TagQuery } from '../tags/tag-query';

const alphabetic = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function groupFolders(folders: readonly Folder[]) {
  const groups = new Map<string | null, Folder[]>();
  const ordered = [...folders].sort((a, b) => alphabetic.compare(a.name, b.name));
  for (const folder of ordered) {
    const siblings = groups.get(folder.parentId);
    if (siblings) siblings.push(folder);
    else groups.set(folder.parentId, [folder]);
  }
  return groups;
}

export function groupNotes(
  { notes, sort }: Explorer,
  projectId: string | undefined,
  { tags, text }: TagQuery,
  flat: boolean,
) {
  const title = text.toLowerCase();
  const visibleNotes =
    title || tags.length
      ? notes.filter(
          (note) =>
            (!title || note.title.toLowerCase().includes(title)) &&
            (!tags.length || noteHasTags(note.tags, tags)),
        )
      : notes;
  const groups = new Map<string | null, NoteSummary[]>();
  const byName = (a: NoteSummary, b: NoteSummary) =>
    alphabetic.compare(a.title, b.title) || a.id.localeCompare(b.id);
  for (const note of [...visibleNotes].sort(
    (a, b) => (sort === 'recent' ? b.updatedAt - a.updatedAt : 0) || byName(a, b),
  )) {
    const folder = flat || note.notebookId === projectId ? null : note.notebookId;
    const siblings = groups.get(folder);
    if (siblings) siblings.push(note);
    else groups.set(folder, [note]);
  }
  return groups;
}

export function folderPaths(children: Map<string | null, Folder[]>) {
  const paths = new Map<string, string>();

  function visit(parent: string | null, prefix: string) {
    for (const child of children.get(parent) ?? []) {
      const path = prefix ? `${prefix} / ${child.name}` : child.name;
      paths.set(child.id, path);
      visit(child.id, path);
    }
  }
  visit(null, '');
  return paths;
}
