/** World coordinates: x runs left to right, z runs from the back to the front. */
export type GroundPoint = { x: number; z: number };
export const campusBounds = { left: -.8, right: 32, back: -4.3, front: 4.2 };
// Expanded footprints include the player's radius and each building's steps.
export const campusObstacles = [
  { left: .55, right: 4.85, back: -3.15, front: .85 },
  { left: 27.05, right: 31.35, back: -3.15, front: .85 },
  { left: 12.35, right: 20.65, back: -3.35, front: 1.38 },
  { left: 19.6, right: 24.4, back: -2.35, front: -.6 },
  { left: 7.3, right: 9.9, back: -.8, front: .85 },
  { left: 24, right: 26.6, back: -.65, front: 1.1 },
];
export const distance = (a: GroundPoint, b: GroundPoint) => Math.hypot(a.x - b.x, a.z - b.z);
export function walkable(p: GroundPoint) {
  return p.x >= campusBounds.left && p.x <= campusBounds.right && p.z >= campusBounds.back && p.z <= campusBounds.front &&
    !campusObstacles.some(o => p.x > o.left && p.x < o.right && p.z > o.back && p.z < o.front);
}
/** Fixed maximum step prevents tunnelling; separate axes let K slide along walls. */
export function moveOnCampus(from: GroundPoint, direction: GroundPoint, seconds: number) {
  const length = Math.hypot(direction.x, direction.z);
  if (!length) return { ...from };
  const travel = Math.min(seconds, .05) * 3.5;
  const dx = direction.x / length * Math.min(length, travel), dz = direction.z / length * Math.min(length, travel);
  const next = { ...from };
  if (walkable({ x: next.x + dx, z: next.z })) next.x += dx;
  if (walkable({ x: next.x, z: next.z + dz })) next.z += dz;
  return next;
}
/** Station cards depend on physical distance, including depth, never x alone. */
export function nearbyStop(p: GroundPoint): number | null {
  const stops = [{ x: 5.6, z: 2.25 }, { x: 16.5, z: 2.25 }, { x: 22, z: 2.25 }, { x: 29.2, z: 2.25 }];
  const index = stops.findIndex(stop => distance(p, stop) < 2.65);
  return index === -1 ? null : index;
}
