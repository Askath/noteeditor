import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page }).setLegacyMode().analyze();
  // Report every violating element and still exercise the rest of the workflow.
  expect
    .soft(
      results.violations.map(({ id, impact, helpUrl, nodes }) => ({
        id,
        impact,
        helpUrl,
        targets: nodes.map((node) => node.target),
      })),
      'Accessibility violations',
    )
    .toEqual([]);
}
