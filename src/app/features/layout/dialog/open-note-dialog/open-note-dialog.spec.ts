import { NOTE_LIBRARY } from '../../../../electron-api';
import { TestBed } from '@angular/core/testing';
import type { NoteSummary } from '../../../../notes.types';
import { OpenNoteDialog } from './open-note-dialog';

function note(
  title: string,
  notebookId = 'work',
  projectId = 'work',
  tags: string[] = [],
): NoteSummary {
  return { id: title, title, notebookId, projectId, revision: 1, updatedAt: 1, tags };
}

describe('OpenNoteDialog', () => {
  async function setup() {
    const searchNoteBodies = vi
      .fn()
      .mockImplementation(({ query }: { query: string }) =>
        Promise.resolve(
          query === 'Outside' ? [] : [{ noteId: 'Tagged writing' }, { noteId: 'Other writing' }],
        ),
      );
    TestBed.overrideProvider(NOTE_LIBRARY, { useValue: { searchNoteBodies } });
    const fixture = TestBed.createComponent(OpenNoteDialog);
    fixture.componentRef.setInput('projectId', 'work');
    fixture.componentRef.setInput('explorer', {
      notes: [
        note('Alpha Bird Collection'),
        note('My ABC'),
        note('ABC Recent'),
        note('ABC Older'),
        note('ABC', 'child'),
        note('Tagged writing', 'work', 'work', ['Ideas', 'Reference']),
        note('Other writing', 'work', 'work', ['Ideas']),
        note('Outside', 'other', 'other'),
      ],
      folders: [
        { id: 'parent', name: 'Research', parentId: null },
        { id: 'child', name: 'Drafts', parentId: 'parent' },
      ],
      sort: 'name',
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    if (!dialog) throw new Error('Expected the open note dialog');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    await fixture.whenStable();
    const viewport = host.querySelector<HTMLElement>('cdk-virtual-scroll-viewport');
    if (!viewport) throw new Error('Missing viewport');
    Object.defineProperty(viewport, 'clientHeight', { value: 450 });
    viewport.scrollTo = vi.fn();
    fixture.componentInstance.show();
    fixture.detectChanges();
    await fixture.whenStable();
    const search = host.querySelector('input');
    if (!search) throw new Error('Expected the search input');
    const options = () => Array.from(host.querySelectorAll<HTMLElement>('[role=option]'));
    const searchFor = (query: string) => {
      search.value = query;
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const press = (key: string) => {
      search.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
      fixture.detectChanges();
    };
    return { searchNoteBodies, fixture, host, dialog, search, options, searchFor, press, selected };
  }

  it('orders fuzzy title matches and shows nested paths within the current project', async () => {
    const { options, searchFor } = await setup();
    await vi.waitFor(() => {
      expect(options()).toHaveLength(7);
    });
    expect(options()[0]?.textContent).toContain('Alpha Bird Collection');
    searchFor(' abc ');
    const labels = options().map((option) => option.firstElementChild?.textContent.trim());
    expect(labels).toEqual(['ABC', 'ABC Recent', 'ABC Older', 'My ABC', 'Alpha Bird Collection']);
    expect(options()[0]?.textContent).toContain('Research / Drafts');
  });

  it('distinguishes duplicate titles by folder', async () => {
    const { fixture, options, searchFor } = await setup();
    fixture.componentRef.setInput('explorer', {
      notes: [note('ABC'), { ...note('ABC', 'child'), id: 'nested' }],
      folders: [{ id: 'child', name: 'Drafts', parentId: null }],
      sort: 'recent',
    });
    searchFor('ABC');
    expect(options()[0]?.textContent).toContain('Project root');
    expect(options()[1]?.textContent).toContain('Drafts');
  });

  it('debounces typing, skips tags alone and filters body hits by every tag', async () => {
    const { options, searchFor, searchNoteBodies } = await setup();
    searchFor('#ideas');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(searchNoteBodies).not.toHaveBeenCalled();
    searchFor('w');
    searchFor('#ideas #reference wri');
    expect(searchNoteBodies).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(searchNoteBodies).toHaveBeenCalledOnce();
    });
    await vi.waitFor(() => {
      expect(options()).toHaveLength(1);
    });
    expect(searchNoteBodies.mock.calls).toEqual([[{ projectId: 'work', query: 'wri' }]]);
    expect(options()[0]?.textContent).toContain('Tagged writing');
  });

  it.each(['typing', 'closing', 'switching'])(
    'ignores stale responses after %s',
    async (action) => {
      const { fixture, host, options, searchFor, searchNoteBodies } = await setup();
      let resolve!: (rows: { noteId: string }[]) => void;
      const pending = new Promise<{ noteId: string }[]>((done) => (resolve = done));
      searchNoteBodies.mockReturnValueOnce(pending);
      searchFor('missing');
      await vi.waitFor(() => {
        expect(searchNoteBodies).toHaveBeenCalledOnce();
      });
      if (action === 'typing') searchFor('#missing');
      if (action === 'closing') host.querySelector<HTMLButtonElement>('button')?.click();
      if (action === 'switching') fixture.componentRef.setInput('projectId', 'other');
      fixture.detectChanges();
      resolve([{ noteId: 'ABC' }, { noteId: 'Outside' }]);
      await fixture.whenStable();
      fixture.detectChanges();
      expect(options()).toHaveLength(0);
    },
  );

  it('preserves keyboard selection when hits arrive and keeps titles on failure', async () => {
    const { host, options, searchFor, searchNoteBodies, press } = await setup();
    searchFor('abc');
    press('ArrowDown');
    await vi.waitFor(() => {
      expect(options()).toHaveLength(7);
    });
    expect(options()[1]?.getAttribute('aria-selected')).toBe('true');
    searchNoteBodies.mockRejectedValueOnce(new Error('offline'));
    searchFor('ABC Recent');
    await vi.waitFor(() => {
      expect(host.querySelector('[role=alert]')).toBeTruthy();
    });
    expect(options()[0]?.textContent).toContain('ABC Recent');
  });

  it('matches tag names with spaces and keeps plain fuzzy title search', async () => {
    const { fixture, options, searchFor } = await setup();
    fixture.componentRef.setInput('explorer', {
      notes: [note('Getting Started guide', 'work', 'work', ['Getting Started'])],
      folders: [],
      sort: 'recent',
    });
    searchFor('#"getting started" gting');
    expect(options()).toHaveLength(1);
    searchFor('gting guide');
    expect(options()).toHaveLength(1);
  });

  it('selects by keyboard and closes before emitting', async () => {
    const { dialog, search, options, searchFor, press, selected } = await setup();
    searchFor('abc');

    press('ArrowDown');
    expect(search.getAttribute('aria-activedescendant')).toBe(options()[1]?.id);
    selected.mockImplementation(() => {
      expect(dialog.open).toBe(false);
    });
    press('Enter');
    expect(selected).toHaveBeenCalledWith('ABC Recent');
  });

  it('keeps arrow navigation pending until body-only results arrive', async () => {
    const { search, options, searchFor, press, selected } = await setup();
    searchFor('missing');
    press('ArrowDown');
    press('Enter');
    expect(selected).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(options()).toHaveLength(2);
    });
    expect(options()[1]?.getAttribute('aria-selected')).toBe('true');
    expect(search.getAttribute('aria-activedescendant')).toBe(options()[1]?.id);
    press('Enter');
    expect(selected).toHaveBeenCalledWith('Other writing');
  });

  it('distinguishes no matches from an empty project', async () => {
    const { fixture, host, searchFor, press, selected } = await setup();
    searchFor('Outside');
    await vi.waitFor(() => {
      expect(host.querySelector('[role=status]')?.textContent).toContain('No matching notes');
    });
    press('Enter');
    expect(selected).not.toHaveBeenCalled();
    fixture.componentRef.setInput('projectId', 'empty');
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')?.textContent).toContain('No notes in this project');
  });
});
