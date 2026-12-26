import { DestroyRef, inject, Service, signal } from '@angular/core';
import { ELECTRON_API } from '../../electron-api';

const storageKey = 'notebooks.user-css.v1';
export const cssExample =
  '.preview h1 { color: var(--accent); }\n.source .cm-content { line-height: 1.8; }';
const invalid = 'Use plain CSS rules with no imports, nesting, escapes or external resources.';

// Only user-selected local styles are accepted. Note content never enters this parser.
export function compileStyles(text: string): CSSStyleSheet {
  if (text.length > 100000) throw new Error('Choose a stylesheet under 100,000 characters.');
  const source = text.replace(/\\?\/\*[\s\S]*?\*\//g, '');
  if (/[@\\]/.test(source) || /(?:url|image|image-set|src|paint|cross-fade)\s*\(/i.test(source))
    throw new Error(invalid);
  const input = new CSSStyleSheet();
  input.replaceSync(source);
  if (!input.cssRules.length) throw new Error('Enter at least one CSS rule.');
  const output = new CSSStyleSheet();
  output.replaceSync('@scope (app-root) to (app-dialog, dialog, .toast) {}');
  const scope = output.cssRules[0] as CSSGroupingRule;
  // Native nesting applies the same specificity boost to every selector in a list.
  // Keep the scope boundary around dialogs and recovery controls.
  scope.insertRule(':scope#workspace {}');
  const workspace = scope.cssRules[0] as CSSStyleRule;
  for (const rule of input.cssRules) {
    if (!(rule instanceof CSSStyleRule) || rule.cssRules.length || !rule.style.length)
      throw new Error(invalid);
    workspace.insertRule(rule.cssText, workspace.cssRules.length);
  }
  return output;
}

@Service()
export class UserStyles {
  readonly text = signal('');
  readonly enabled = signal(false);
  private sheet?: CSSStyleSheet;

  constructor() {
    const stop = inject(ELECTRON_API)?.onDisableUserStyles?.(() => {
      this.disable();
    });
    inject(DestroyRef).onDestroy(() => {
      stop?.();
      this.install();
    });
    try {
      const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (data && typeof data === 'object' && 'text' in data && typeof data.text === 'string') {
        this.text.set(data.text);
        if ('enabled' in data && data.enabled === true) this.install(compileStyles(data.text));
      }
    } catch {
      this.install();
    }
  }
  private install(sheet?: CSSStyleSheet): void {
    if (!this.sheet && !sheet) return;
    const sheets = document.adoptedStyleSheets.filter((s) => s !== this.sheet);
    document.adoptedStyleSheets = sheet ? [...sheets, sheet] : sheets;
    this.sheet = sheet;
    this.enabled.set(!!sheet);
  }
  save(text: string, enabled: boolean): void {
    const sheet = enabled ? compileStyles(text) : undefined;
    localStorage.setItem(storageKey, JSON.stringify({ text, enabled }));
    this.text.set(text);
    this.install(sheet);
  }
  disable(): void {
    this.install();
    this.save(this.text(), false);
  }
}
