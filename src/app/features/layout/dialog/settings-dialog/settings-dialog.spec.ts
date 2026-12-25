import { ELECTRON_API } from '../../../../electron-api';
import { TestBed } from '@angular/core/testing';
import { SettingsDialog } from './settings-dialog';

describe('SettingsDialog', () => {
  function setup() {
    const save = vi.fn<(preferences: { fontFamily: string; fontSize: number }) => Promise<void>>();
    save.mockResolvedValue(undefined);
    TestBed.overrideProvider(ELECTRON_API, {
      useValue: { getEditorPreferences: vi.fn(), saveEditorPreferences: save },
    });
    const fixture = TestBed.createComponent(SettingsDialog);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    if (!dialog) throw new Error('Expected the settings dialog');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const component = fixture.componentInstance;
    const saved = vi.fn();
    component.saved.subscribe(saved);
    const show = () => {
      component.show({ fontFamily: 'default', fontSize: 14 });
      fixture.detectChanges();
    };
    function click(label: string) {
      const button = Array.from(host.querySelectorAll('button')).find(
        (element) => element.textContent.trim() === label,
      );
      if (!button) throw new Error(`Expected the ${label} button`);
      button.click();
      fixture.detectChanges();
    }
    function fontSize() {
      const field = host.querySelector<HTMLInputElement>('input[type=number]');
      if (!field) throw new Error('Expected the font size field');
      return field;
    }
    function setSize(size: string) {
      const field = fontSize();
      field.value = size;
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    show();
    return { fixture, host, dialog, show, click, fontSize, setSize, save, saved };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists each installed family once and restores a legacy choice', async () => {
    vi.stubGlobal('queryLocalFonts', () =>
      Promise.resolve([{ family: 'Menlo' }, { family: 'Arial' }, { family: 'Menlo' }]),
    );
    const { fixture, host } = setup();
    await fixture.whenStable();
    fixture.detectChanges();
    const select = host.querySelector('select');
    if (!select) throw new Error('Expected the font selector');
    expect(Array.from(select.options, (option) => option.label)).toEqual([
      'Default',
      'Arial',
      'Menlo',
    ]);
    fixture.componentInstance.show({ fontFamily: 'menlo', fontSize: 14 });
    fixture.detectChanges();
    expect(select.selectedOptions[0].label).toBe('Menlo');
  });

  it('keeps a missing family when saving other settings', async () => {
    const { fixture, host, click, save } = setup();
    fixture.componentInstance.show({ fontFamily: 'local:Missing', fontSize: 14 });
    fixture.detectChanges();
    expect(host.querySelector('option:checked')?.textContent).toContain('Missing (unavailable)');
    click('Save');
    await fixture.whenStable();
    expect(save).toHaveBeenCalledWith({ fontFamily: 'local:Missing', fontSize: 14, theme: 'dark' });
  });

  it('switches pages and discards a canceled draft', () => {
    const { click, show, fontSize, setSize, host, dialog, save } = setup();
    setSize('24');
    click('Theme');
    expect(host.querySelector('input[type=number]')).toBeNull();
    click('Font');
    expect(fontSize().value).toBe('24');
    click('Cancel');
    expect(dialog.open).toBe(false);
    expect(save).not.toHaveBeenCalled();
    show();
    expect(fontSize().value).toBe('14');
  });

  it('only submits valid editor preferences', async () => {
    const { click, dialog, setSize, save, saved } = setup();
    setSize('33');
    click('Save');
    expect(save).not.toHaveBeenCalled();
    setSize('24');
    click('Save');
    await vi.waitFor(() => {
      expect(saved).toHaveBeenCalledOnce();
    });
    expect(save).toHaveBeenCalledWith({ fontFamily: 'default', fontSize: 24, theme: 'dark' });
    expect(saved).toHaveBeenCalledWith({ fontFamily: 'default', fontSize: 24, theme: 'dark' });
    expect(dialog.open).toBe(false);
  });

  it('keeps the draft open when persistence fails', async () => {
    const { click, dialog, setSize, fontSize, fixture, host, save, saved } = setup();
    save.mockRejectedValueOnce(new Error('Write failed'));
    setSize('21');
    click('Save');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(host.querySelector('[role=alert]')).toBeTruthy();
    });
    fixture.detectChanges();
    expect(dialog.open).toBe(true);
    expect(fontSize().value).toBe('21');
    expect(host.querySelector('[role=alert]')?.textContent).toContain('Could not save');
    expect(saved).not.toHaveBeenCalled();
  });
});
