export const RADIUS = 11;
export const FORK = 15.5;

export function openings(node) {
  if (!node.wind) return [{ ...node, kind: 'gate' }];
  return [
    { ...node, x: node.x - FORK, kind: 'calm' },
    { ...node, x: node.x + FORK, kind: 'gale' },
  ];
}

// Swept plane test. A single crossing consumes the whole fork, even on a boost.
export function crossing(from, to, node) {
  if (!(from.s < node.s && to.s >= node.s)) return null;
  const t = (node.s - from.s) / (to.s - from.s);
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  return openings(node).find(o => Math.hypot(x - o.x, y - o.y) <= RADIUS) || 'miss';
}
