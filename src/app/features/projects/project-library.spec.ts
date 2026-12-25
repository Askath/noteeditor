import { TestBed } from '@angular/core/testing';
import { ELECTRON_API } from '../../electron-api';
import type { Explorer } from '../../notes.types';
import { ProjectLibrary } from './project-library';

const recent: Explorer = { notes: [], folders: [], sort: 'recent' };
const byName: Explorer = { ...recent, sort: 'name' };

it('ignores stale explorer responses and failures when the project changes', async () => {
  let finish!: (value: Explorer) => void;
  let fail!: (error: Error) => void;
  const getExplorer = vi
    .fn()
    .mockReturnValueOnce(
      new Promise<Explorer>((resolve) => {
        finish = resolve;
      }),
    )
    .mockReturnValueOnce(
      new Promise<Explorer>((_, reject) => {
        fail = reject;
      }),
    );
  TestBed.overrideProvider(ELECTRON_API, {
    useValue: {
      getProjects: vi
        .fn()
        .mockResolvedValue({ projects: [], lastProjectId: 'old', lastNoteId: null }),
      openProject: vi.fn().mockResolvedValue(byName),
      getExplorer,
    },
  });
  const library = TestBed.inject(ProjectLibrary);
  await library.initialize();
  const first = library.refresh();
  const second = library.refresh();
  await library.switchProject({ kind: 'open-project', projectId: 'new' });
  finish(recent);
  fail(new Error('old'));
  await Promise.all([first, second]);
  expect(library.projectId()).toBe('new');
  expect(library.explorer()).toEqual(byName);
  expect(library.error()).toBe('');
});

it('reuses search bodies until a save, import or project change', async () => {
  const getSearchableNotes = vi.fn().mockResolvedValue([]);
  TestBed.overrideProvider(ELECTRON_API, {
    useValue: {
      getProjects: vi
        .fn()
        .mockResolvedValue({ projects: [], lastProjectId: 'old', lastNoteId: null }),
      openProject: vi.fn().mockResolvedValue(recent),
      getExplorer: vi.fn().mockResolvedValue(recent),
      getSearchableNotes,
    },
  });
  const library = TestBed.inject(ProjectLibrary);
  await library.initialize();
  await library.loadSearch('old');
  await library.loadSearch('old');
  expect(getSearchableNotes).toHaveBeenCalledOnce();
  await library.notesChanged();
  await library.loadSearch('old');
  await library.notesChanged('imported');
  await library.loadSearch('imported');
  await library.switchProject({ kind: 'open-project', projectId: 'new' });
  await library.loadSearch('new');
  expect(getSearchableNotes.mock.calls).toEqual([['old'], ['old'], ['imported'], ['new']]);
});
