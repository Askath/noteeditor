import { TestBed } from '@angular/core/testing';
import { Preview } from './preview';

describe('Preview', () => {
  it('renders Markdown and GitHub-flavored Markdown', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput(
      'markdown',
      '# Heading\n\n~~removed~~\n\n| A | B |\n| - | - |\n| 1 | 2 |',
    );
    fixture.detectChanges();
    await vi.waitFor(() => {
      expect(fixture.componentInstance.html()).not.toBeNull();
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent).toBe('Heading');
    expect(host.querySelector('del')?.textContent).toBe('removed');
    expect(host.querySelector('table td')?.textContent).toBe('1');
    fixture.destroy();
  });

  it('adds source line anchors to rendered Markdown blocks', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput('markdown', '# Heading\n\nParagraph');
    fixture.detectChanges();
    await vi.waitFor(() => {
      expect(fixture.componentInstance.html()).not.toBeNull();
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-source-line="1"]')?.tagName).toBe('H1');
    expect(host.querySelector('[data-source-line="3"]')?.tagName).toBe('P');
    fixture.destroy();
  });

  it('renders disabled task list checkboxes', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput('markdown', '- [x] Done\n- [ ] Pending');
    fixture.detectChanges();
    await vi.waitFor(() => {
      expect(fixture.componentInstance.html()).not.toBeNull();
    });
    fixture.detectChanges();
    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll('input');
    expect(inputs).toHaveLength(2);
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);
    expect(inputs[0].disabled).toBe(true);
    expect(inputs[0].getAttribute('aria-label')).toBe('Task');
    fixture.destroy();
  });

  it('removes unsafe markup and handles empty content', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput(
      'markdown',
      '<script>alert(1)</script>\n\n[bad](javascript:alert(1))',
    );
    fixture.detectChanges();
    await vi.waitFor(() => {
      expect(fixture.componentInstance.html()).not.toBeNull();
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('script')).toBeNull();
    expect(host.querySelector('a')?.getAttribute('href')).toBeFalsy();
    fixture.componentRef.setInput('markdown', '');
    fixture.detectChanges();
    expect(host.textContent.trim()).toBe('');
    fixture.destroy();
  });
});
