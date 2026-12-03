export function spanningTree(
  points: readonly (readonly number[])[],
): [number, number][] {
  const n = points.length,
    edges: [number, number][] = [];
  if (!n) return edges;
  const used = new Uint8Array(n),
    distance = new Float64Array(n).fill(Infinity),
    parent = new Int32Array(n).fill(-1);
  distance[0] = 0;
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let i = 0; i < n; i++)
      if (!used[i] && (u < 0 || distance[i] < distance[u])) u = i;
    used[u] = 1;
    if (parent[u] >= 0) edges.push([parent[u], u]);
    for (let v = 0; v < n; v++)
      if (!used[v]) {
        const d = points[u].reduce(
          (sum, x, i) => sum + (x - points[v][i]) ** 2,
          0,
        );
        if (d < distance[v]) {
          distance[v] = d;
          parent[v] = u;
        }
      }
  }
  return edges;
}
