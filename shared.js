// Shared by client and server: deterministic map generation.
export const ARENA = 40; // half-size of the arena in metres

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Boxes are ground-based: {x, z, w, d, h} = centre x/z, width (x), depth (z), height.
export function makeMap(seed, opts = {}) {
  const r = rng(seed);
  const H = ARENA, T = 1;
  const boxes = [
    { x: 0, z: -H, w: 2 * H + 2, d: T, h: 7 },
    { x: 0, z: H, w: 2 * H + 2, d: T, h: 7 },
    { x: -H, z: 0, w: T, d: 2 * H + 2, h: 7 },
    { x: H, z: 0, w: T, d: 2 * H + 2, h: 7 },
  ];
  const border = boxes.length;
  const scrap = [];

  if (opts.tutorial) {
    boxes.push(
      { x: 12, z: -8, w: 4, d: 4, h: 1 },
      { x: 16, z: -8, w: 4, d: 4, h: 2 },
      { x: 20, z: -8, w: 4, d: 4, h: 3 },
    );
    scrap.push({ x: -8, y: 0.5, z: -10, v: 20 });
    return { boxes, scrap, border };
  }

  const heights = [1, 1.5, 2.5, 4, 6];
  const farFromSpawn = (x, z, half) => Math.hypot(x, z) - half > 9;

  for (let i = 0; i < 40; i++) {
    const w = 2 + r() * 4, d = 2 + r() * 4;
    const x = (r() * 2 - 1) * (H - 5), z = (r() * 2 - 1) * (H - 5);
    const h = heights[Math.floor(r() * heights.length)];
    if (farFromSpawn(x, z, Math.max(w, d))) boxes.push({ x, z, w, d, h });
  }
  // Stair clusters so non-VR players can reach higher ground (1m steps).
  for (let i = 0; i < 4; i++) {
    const x = (r() * 2 - 1) * (H - 14), z = (r() * 2 - 1) * (H - 8);
    if (!farFromSpawn(x, z, 8)) continue;
    for (let s = 0; s < 3; s++) boxes.push({ x: x + s * 3.5, z, w: 3.5, d: 4, h: s + 1 });
  }

  const insideAny = (x, z, m) => boxes.some(b => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);
  let guard = 0;
  while (scrap.length < 12 && guard++ < 500) {
    const x = (r() * 2 - 1) * (H - 3), z = (r() * 2 - 1) * (H - 3);
    if (Math.hypot(x, z) > 10 && !insideAny(x, z, 1)) scrap.push({ x, y: 0.5, z, v: 10 + Math.floor(r() * 31) });
  }
  const tall = boxes.slice(border).filter(b => b.h >= 2.5);
  for (let i = 0; i < 4 && tall.length; i++) {
    const b = tall[Math.floor(r() * tall.length)];
    scrap.push({ x: b.x, y: b.h + 0.5, z: b.z, v: 10 + Math.floor(r() * 31) });
  }
  return { boxes, scrap, border };
}
