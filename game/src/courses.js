// Metres, with s measured down-course. The renderer maps s to world -Z.
const routes = [
  {
    name: 'Cloudspire', base: 328, bearing: 18, winds: [1, -1],
    path: [[0, 0, 0], [120, 0, 0], [240, 0, 2], [402, -4, 11],
      [552, -21, 3], [708, 11, -7], [848, 18, -12], [958, 18, -15]],
  },
  {
    name: 'Jade Gorge', base: 186, bearing: 72, winds: [1, -1],
    path: [[0, 0, 0], [126, -7, -5], [260, 6, 3], [406, -23, -5],
      [557, -6, -11], [706, 27, 6], [854, -8, 1], [970, -15, -6]],
  },
  {
    name: 'Penglai', base: 64, bearing: 312, winds: [-1, 1],
    path: [[0, 0, 0], [130, 10, 12], [275, 22, 24], [428, -9, -3],
      [575, -22, 15], [734, 14, 28], [879, 3, -3], [995, 3, -17]],
  },
];

export const courses = routes.map(({ path, ...course }, id) => {
  const nodes = path.map(([s, x, height], i) => ({
    s, x, y: height + course.base, i,
    wind: i === 2 ? course.winds[0] : i === 4 ? course.winds[1] : 0,
  }));
  return { ...course, id, nodes, gates: nodes.slice(1, -1), pad: nodes.at(-1) };
});

export function valleyCenter(course, s) {
  const end = course.nodes.find(n => n.s >= s);
  if (!end) return course.pad;
  if (!end.i) return end;
  const start = course.nodes[end.i - 1];
  const mix = (s - start.s) / (end.s - start.s);
  return { x: start.x + mix * (end.x - start.x), y: start.y + mix * (end.y - start.y) };
}
