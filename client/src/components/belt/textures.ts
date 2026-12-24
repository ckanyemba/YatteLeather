import * as THREE from "three";

/** Small deterministic random generator, so the grain is the same on every visit. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable cellular noise (distance to the nearest cell borders), which looks like leather pebbling. */
function pebbles(size: number, cells: number, seed: number) {
  const rnd = random(seed);
  const pts = Float32Array.from({ length: cells * cells * 2 }, rnd);
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const cx = Math.floor(fx);
      const cy = Math.floor(fy);
      let a = 9;
      let b = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const k = (((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells)) * 2;
          const dx = cx + i + pts[k] - fx;
          const dy = cy + j + pts[k + 1] - fy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < a) {
            b = a;
            a = d;
          } else if (d < b) b = d;
        }
      out[y * size + x] = Math.min(1, (b - a) * 2.4);
    }
  return out;
}

/** Full-grain leather: a normal map for the pebbling and a roughness map that dulls the creases. */
export function leatherTextures(size = 512) {
  const fine = pebbles(size, 46, 7);
  const broad = pebbles(size, 17, 21);
  const height = fine.map((v, i) => Math.sqrt(v) * 0.7 + Math.sqrt(broad[i]) * 0.3);

  const normal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const h = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = (h(x - 1, y) - h(x + 1, y)) * 1.6;
      const dy = (h(x, y - 1) - h(x, y + 1)) * 1.6;
      const l = Math.hypot(dx, dy, 1);
      normal[i] = (dx / l) * 127 + 128;
      normal[i + 1] = (dy / l) * 127 + 128;
      normal[i + 2] = (1 / l) * 127 + 128;
      normal[i + 3] = 255;
      const r = 255 * (1 - 0.32 * h(x, y));
      rough[i] = rough[i + 1] = rough[i + 2] = r;
      rough[i + 3] = 255;
    }

  const texture = (data: Uint8Array<ArrayBuffer>) => {
    const t = new THREE.DataTexture(data, size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.repeat.set(1.15, 1.15);
    t.needsUpdate = true;
    return t;
  };
  return { normalMap: texture(normal), roughnessMap: texture(rough) };
}
