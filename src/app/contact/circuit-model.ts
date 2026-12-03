export function snapConnection(
  point: { x: number; y: number },
  targetX: number,
): boolean {
  return Math.hypot(point.x - targetX, point.y - 159) < 22;
}
