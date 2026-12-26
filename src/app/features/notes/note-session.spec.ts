import { TestBed } from '@angular/core/testing';
import { NOTE_LIBRARY } from '../../electron-api';
import { NoteSession, decideSwitch } from './note-session';

const action = { kind: 'import', projectId: 'work' } as const;
const note = {
  id: 'one',
  projectId: 'work',
  notebookId: 'work',
  title: 'Draft',
  tags: [],
  revision: 2,
  updatedAt: 2,
};

describe('note switching', () => {
  it('only replaces a dirty draft on explicit discard', () => {
    expect(decideSwitch(action, false, 'request')).toEqual({ kind: 'apply', action });
    expect(decideSwitch(action, true, 'request')).toEqual({ kind: 'prompt', action });
    expect(decideSwitch(action, true, 'discard')).toEqual({ kind: 'apply', action });
    expect(decideSwitch(action, true, 'cancel')).toEqual({ kind: 'cancel-import' });
    expect(decideSwitch(action, true, 'saved')).toEqual({ kind: 'cancel-import' });
    expect(decideSwitch(action, false, 'saved')).toEqual({ kind: 'apply', action });
    expect(decideSwitch({ kind: 'new' }, true, 'cancel')).toEqual({ kind: 'stay' });
    expect(decideSwitch(undefined, false, 'saved')).toEqual({ kind: 'stay' });
  });

  it('keeps later edits dirty while retaining the returned revision for the next save', async () => {
    const saveNote = vi
      .fn()
      .mockResolvedValueOnce(note)
      .mockRejectedValueOnce(new Error('Note revision conflict'));
    TestBed.overrideProvider(NOTE_LIBRARY, { useValue: { saveNote } });
    const session = TestBed.inject(NoteSession);
    session.edit();
    const saving = session.save('work', 'first', 'Draft');
    session.edit();
    await saving;
    expect(session.dirty()).toBe(true);
    expect(session.title()).toBe('Draft');
    await expect(session.save('work', 'second')).rejects.toThrow('Note revision conflict');
    expect(saveNote).toHaveBeenLastCalledWith({
      projectId: 'work',
      noteId: 'one',
      expectedRevision: 2,
      markdown: 'second',
    });
    expect(session.dirty()).toBe(true);
    session.load(undefined);
    expect(session.title()).toBe('Untitled');
    expect(session.dirty()).toBe(false);
  });
});

it('retains the original draft and revision if saving a conflict copy fails', async () => {
  const saveNote = vi
    .fn()
    .mockRejectedValueOnce(new Error('Disk full'))
    .mockResolvedValueOnce({ ...note, id: 'two' });
  TestBed.overrideProvider(NOTE_LIBRARY, { useValue: { saveNote } });
  const session = TestBed.inject(NoteSession);
  session.load(note);
  session.edit();
  await expect(session.save('work', 'local', 'Draft (copy)', true)).rejects.toThrow('Disk full');
  expect(session.id()).toBe('one');
  expect(session.dirty()).toBe(true);
  await session.save('work', 'local', 'Draft (copy)', true);
  expect(saveNote).toHaveBeenLastCalledWith({
    projectId: 'work',
    markdown: 'local',
    title: 'Draft (copy)',
  });
  expect(session.id()).toBe('two');
  expect(session.dirty()).toBe(false);
});
