import { describe, expect, it } from 'vitest';
import { mapScrollPosition } from './scroll-sync';

describe('mapScrollPosition', () => {
  it('maps positions between matching content anchors', () => {
    expect(
      mapScrollPosition(
        [
          { source: 0, target: 0 },
          { source: 100, target: 160 },
          { source: 300, target: 400 },
        ],
        200,
      ),
    ).toBe(280);
  });

  it('clamps positions outside the anchor range', () => {
    const anchors = [
      { source: 20, target: 40 },
      { source: 120, target: 240 },
    ];

    expect(mapScrollPosition(anchors, -10)).toBe(40);
    expect(mapScrollPosition(anchors, 500)).toBe(240);
  });

  it('uses proportional scrolling when no anchors exist', () => {
    expect(mapScrollPosition([], 120, 300, 600)).toBe(240);
  });

  it('handles a source pane with no scroll range', () => {
    expect(mapScrollPosition([], 0, 0, 600)).toBe(0);
  });
});
