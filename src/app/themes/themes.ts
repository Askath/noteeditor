import type { ThemeDefinition } from '@fsegurai/codemirror-theme-bundle';
import { defineTheme, materialLight, monokaiDefinition } from '@fsegurai/codemirror-theme-bundle';

export const monokaiYellowDefinition: ThemeDefinition = {
  ...monokaiDefinition,
  syntax: {
    ...monokaiDefinition.syntax,
    property: { ...monokaiDefinition.syntax.property, color: '#ffd866' },
    className: { ...monokaiDefinition.syntax.className, color: '#ffd866' },
    attribute: { ...monokaiDefinition.syntax.attribute, color: '#ffd866' },
    processingInstruction: { ...monokaiDefinition.syntax.processingInstruction, color: '#ffd866' },
    heading: { ...monokaiDefinition.syntax.heading, color: '#ffd866' },
    headingLevel: { ...monokaiDefinition.syntax.headingLevel, color: '#ffd866' },
    list: { ...monokaiDefinition.syntax.list, color: '#ffd866' },
  },
};
const monokaiYellow = defineTheme(monokaiYellowDefinition).extension;

// Add a CSS token file and register its matching data-theme selector here.
export const themes = [
  { id: 'dark', label: 'Notebooks Dark', dark: true, editor: monokaiYellow },
  { id: 'light', label: 'Notebooks Light', dark: false, editor: materialLight },
];

export function resolveTheme(id?: string) {
  return themes.find((theme) => theme.id === id) ?? themes[0];
}
