import { TestBed } from '@angular/core/testing';
import { Preview } from './preview';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn((_id: string, source: string) =>
      source.startsWith('flowchart')
        ? Promise.resolve({ svg: '<svg aria-label="Test diagram"></svg>' })
        : Promise.reject(new Error('Invalid diagram')),
    ),
  },
}));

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

  it('renders Mermaid diagrams with accessible source details', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput('markdown', '```mermaid\nflowchart TD\n  A --> B\n```');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      expect(host.querySelector('svg')).not.toBeNull();
    });
    expect(host.querySelector('pre code.language-mermaid')).toBeNull();
    expect(host.querySelector('details summary')?.textContent).toBe('Diagram source');
    expect(host.querySelector('[data-source-line="1"] svg')).not.toBeNull();
    fixture.destroy();
  });

  it('keeps Mermaid source visible when a diagram cannot render', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput('markdown', '```mermaid\nnot a diagram\n```');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      expect(host.textContent).toContain('Could not render Mermaid diagram.');
    });
    expect(host.querySelector('pre code.language-mermaid')?.textContent).toContain('not a diagram');
    fixture.destroy();
  });

  it('highlights code and styles task states', async () => {
    const fixture = TestBed.createComponent(Preview);
    fixture.componentRef.setInput(
      'markdown',
      '```javascript\nconst answer = 42;\n```\n\n- [x] Done\n- [ ] Pending',
    );
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      expect(host.querySelector('.hljs-keyword')).not.toBeNull();
    });
    fixture.detectChanges();
    expect(host.querySelector('pre')?.classList.contains('code-block')).toBe(true);
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(2);
    expect(host.querySelector<HTMLInputElement>('input:checked')?.disabled).toBe(true);
    expect(host.querySelector<HTMLInputElement>('input:not(:checked)')?.disabled).toBe(true);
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

it('keeps opening YAML literal and preserves Markdown source lines', async () => {
  const fixture = TestBed.createComponent(Preview);
  const yaml = "test: 'test'\nitems:\n  - '<img src=x>'";
  fixture.componentRef.setInput('markdown', ['---', yaml, '---', '# Body', '', '---'].join('\n'));
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(host.querySelector('.front-matter code')?.textContent).toBe(yaml);
  });
  expect(host.querySelector('.front-matter')?.getAttribute('data-source-line')).toBe('1');
  expect(host.querySelector('h1')?.getAttribute('data-source-line')).toBe('6');
  expect(host.querySelector('img, h2')).toBeNull();
  expect(host.querySelectorAll('hr')).toHaveLength(1);
});

it.each(['\n', '\r\n'])('preserves source lines with a byte order mark and %j', async (newline) => {
  const fixture = TestBed.createComponent(Preview);
  fixture.componentRef.setInput(
    'markdown',
    ['\uFEFF---', 'title: Hello', '---', '# Body'].join(newline),
  );
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(host.querySelector('h1')).toBeTruthy();
  });
  expect(host.querySelector('.front-matter code')?.textContent).toBe('title: Hello');
  expect(host.querySelector('h1')?.dataset['sourceLine']).toBe('4');
});

it('ignores a diagram that finishes after newer Markdown', async () => {
  const mermaid = (await import('mermaid')).default;
  let finish!: () => void;
  vi.mocked(mermaid.render).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => {
          resolve({ svg: '<svg></svg>', diagramType: 'flowchart' });
        };
      }),
  );
  const fixture = TestBed.createComponent(Preview);
  fixture.componentRef.setInput('markdown', '```mermaid\nflowchart TD\n A --> B\n```');
  fixture.detectChanges();
  await vi.waitFor(() => {
    expect(finish).toBeTypeOf('function');
  });
  fixture.componentRef.setInput('markdown', '# New');
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(host.querySelector('h1')?.textContent).toBe('New');
  });
  finish();
  await new Promise((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
  expect(host.querySelector('h1')?.textContent).toBe('New');
  expect(host.querySelector('svg')).toBeNull();
});

it('only consumes Command-wheel and clamps zoom to a readable range', () => {
  const fixture = TestBed.createComponent(Preview);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  function wheel(metaKey: boolean, deltaY: number) {
    return host.dispatchEvent(new WheelEvent('wheel', { metaKey, deltaY, cancelable: true }));
  }
  expect(wheel(false, 10)).toBe(true);
  expect(wheel(true, -10)).toBe(false);
  expect(fixture.componentInstance.zoom.value()).toBe(110);
  for (let i = 0; i < 20; i++) wheel(true, -10);
  expect(fixture.componentInstance.zoom.value()).toBe(200);
  for (let i = 0; i < 20; i++) wheel(true, 10);
  expect(fixture.componentInstance.zoom.value()).toBe(50);
  fixture.destroy();
});
