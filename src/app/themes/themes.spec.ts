import { resolveTheme, themes } from './themes';

describe('theme registry', () => {
  it('resolves registered themes and falls back for missing themes', () => {
    for (const theme of themes) expect(resolveTheme(theme.id)).toBe(theme);
    expect(resolveTheme('removed-theme')).toBe(themes[0]);
    expect(resolveTheme()).toBe(themes[0]);
  });
});

it('uses yellow for Monokai headings', async () => {
  const { monokaiYellowDefinition } = await import('./themes');
  expect(monokaiYellowDefinition.syntax.heading.color).toBe('#ffd866');
});
