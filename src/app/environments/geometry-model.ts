export function rawGeometry(
  surface: string,
  p: number,
  q: number,
  rotation: number,
  tilt: number,
): string[] {
  const a = (rotation * Math.PI) / 180,
    b = tilt,
    scale = 1;
  const project = (x: number, y: number, z: number) => {
    const X = x * Math.cos(a) + z * Math.sin(a),
      Z = -x * Math.sin(a) + z * Math.cos(a);
    return `${scale * X},${scale * (y * Math.cos(b) - Z * Math.sin(b))}`;
  };
  const curve = (n: number, f: (t: number) => number[]) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const [x, y, z] = f((i / n) * Math.PI * 2);
      return (i ? "L" : "M") + project(x, y, z);
    }).join(" ");
  if (surface === "Torus knot") {
    return [
      curve(900, (t) => [
        (1 + 0.38 * Math.cos(q * t)) * Math.cos(p * t),
        (1 + 0.38 * Math.cos(q * t)) * Math.sin(p * t),
        0.65 * Math.sin(q * t),
      ]),
    ];
  }
  if (surface === "Lorenz attractor") {
    let x = 0.1,
      y = 0,
      z = 0;
    return [
      Array.from({ length: 4000 }, (_, i) => {
        const dx = 10 * (y - x),
          dy = x * (28 - z) - y,
          dz = x * y - (8 / 3) * z;
        x += dx * 0.005;
        y += dy * 0.005;
        z += dz * 0.005;
        return (i ? "L" : "M") + project(x / 20, y / 20, (z - 25) / 20);
      }).join(" "),
    ];
  }
  const point = (u: number, v: number) => {
    if (surface === "Möbius strip") {
      const w = v / Math.PI - 1;
      return [
        (1 + 0.45 * w * Math.cos(u / 2)) * Math.cos(u),
        (1 + 0.45 * w * Math.cos(u / 2)) * Math.sin(u),
        0.45 * w * Math.sin(u / 2),
      ];
    }
    const r = 0.65;
    return [
      (1 + r * Math.cos(v)) * Math.cos(u),
      (1 + r * Math.cos(v)) * Math.sin(u),
      r * Math.sin(v),
    ];
  };
  return [
    ...Array.from({ length: 13 }, (_, i) =>
      curve(100, (u) => point(u, (i / 12) * 2 * Math.PI)),
    ),
    ...Array.from({ length: 24 }, (_, i) =>
      curve(50, (v) => point((i / 24) * 2 * Math.PI, v)),
    ),
  ];
}

export function fitGeometry(lines: string[], zoom: number): string[] {
  const points = lines.map((line) =>
    Array.from(line.matchAll(/([ML])([^ ,]+),([^ ]+)/g), (m) => ({
      command: m[1],
      x: Number(m[2]),
      y: Number(m[3]),
    })),
  );
  const all = points.flat();
  if (!all.length) return [];
  const xs = all.map((p) => p.x),
    ys = all.map((p) => p.y);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const scale =
    (Math.min(
      416 / Math.max(maxX - minX, 1e-9),
      326 / Math.max(maxY - minY, 1e-9),
    ) *
      Math.min(1.5, Math.max(0.5, zoom))) /
    1.5;
  return points.map((line) =>
    line
      .map(
        (p) =>
          `${p.command}${220 + (p.x - (minX + maxX) / 2) * scale},${175 + (p.y - (minY + maxY) / 2) * scale}`,
      )
      .join(" "),
  );
}
