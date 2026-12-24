export interface ScrollAnchor {
  source: number;
  target: number;
}

export function mapScrollPosition(
  anchors: readonly ScrollAnchor[],
  position: number,
  sourceMax = 0,
  targetMax = 0,
): number {
  if (!anchors.length) {
    return sourceMax > 0 ? (position / sourceMax) * targetMax : 0;
  }

  if (position <= anchors[0].source) return anchors[0].target;
  const last = anchors[anchors.length - 1];
  if (position >= last.source) return last.target;

  for (let index = 1; index < anchors.length; index++) {
    const right = anchors[index];
    if (position > right.source) continue;
    const left = anchors[index - 1];
    const sourceSpan = right.source - left.source;
    if (sourceSpan <= 0) return right.target;
    const progress = (position - left.source) / sourceSpan;
    return left.target + progress * (right.target - left.target);
  }

  return last.target;
}
