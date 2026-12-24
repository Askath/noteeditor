import { TestBed } from '@angular/core/testing';
import { ProjectDialog } from './project-dialog';

describe('ProjectDialog', () => {
  function setup() {
    const fixture = TestBed.createComponent(ProjectDialog);
    fixture.componentRef.setInput('projects', [
      { id: 'default', name: 'Default project' },
      { id: 'work', name: 'Work' },
    ]);
    fixture.componentRef.setInput('currentProjectId', 'work');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    if (!dialog) throw new Error('Expected project dialog');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    return { fixture, host, submitted };
  }

  it('preselects the current project and emits the chosen project', () => {
    const { fixture, host, submitted } = setup();
    fixture.componentInstance.show('open');
    fixture.detectChanges();
    const select = host.querySelector('select');
    if (!select) throw new Error('Expected project selector');
    expect(select.value).toBe('work');
    select.value = 'default';
    select.form?.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(submitted).toHaveBeenCalledWith({ kind: 'open-project', projectId: 'default' });
  });

  it('keeps duplicates in the dialog and submits a trimmed new name', () => {
    const { fixture, host, submitted } = setup();
    fixture.componentInstance.show('new');
    fixture.detectChanges();
    const name = host.querySelector('input');
    if (!name) throw new Error('Expected project name input');
    name.value = '  work ';
    name.form?.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')?.textContent).toContain('already exists');
    expect(submitted).not.toHaveBeenCalled();
    name.value = '  Research  ';
    name.form?.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(submitted).toHaveBeenCalledWith({ kind: 'create-project', name: 'Research' });
  });
});
