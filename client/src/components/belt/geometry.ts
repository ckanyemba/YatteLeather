import * as THREE from "three";

// The belt stands on its edge: a coil in the XZ plane whose outer end runs off to the buckle.
export const STRAP_WIDTH = 0.72;
export const STRAP_THICKNESS = 0.085;

const UP = new THREE.Vector3(0, 1, 0);

/** Centre line of the strap, from the inside of the coil to the buckle. */
export function strapCurve() {
  const points: THREE.Vector3[] = [];
  const turns = 3.25;
  const inner = 0.5;
  const spacing = 0.155;
  const steps = 90;
  const end = turns * Math.PI * 2;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * end;
    // Slightly uneven, so it reads as rolled by hand.
    const r = inner + (spacing * a) / (Math.PI * 2) + 0.012 * Math.sin(a * 1.7);
    points.push(new THREE.Vector3(Math.cos(a) * r, 0, -Math.sin(a) * r));
  }
  // Carry on from the coil in its own direction, straightening out towards the buckle.
  const last = points[points.length - 1];
  const dir = last.clone().sub(points[points.length - 2]).normalize();
  let heading = Math.atan2(dir.z, dir.x);
  const p = last.clone();
  const tail = 26;
  const step = 0.1;
  for (let i = 1; i <= tail; i++) {
    const t = i / tail;
    heading -= step * (0.95 * (1 - t) ** 2 - 0.55 * Math.sin(t * Math.PI));
    p.add(new THREE.Vector3(Math.cos(heading) * step, 0, Math.sin(heading) * step));
    points.push(p.clone());
  }
  return new THREE.CatmullRomCurve3(points, false, "centripetal");
}

export type Frame = { p: THREE.Vector3; t: THREE.Vector3; n: THREE.Vector3 };

export function frameAt(curve: THREE.Curve<THREE.Vector3>, u: number): Frame {
  const p = curve.getPointAt(u);
  const t = curve.getTangentAt(u);
  // Points away from the centre of the coil: the finished side of the leather.
  const n = new THREE.Vector3().crossVectors(t, UP).normalize();
  return { p, t, n };
}

/** Rounded, slightly padded strap cross-section as [across thickness, across width] pairs. */
function profile() {
  const w = STRAP_WIDTH / 2;
  const h = STRAP_THICKNESS / 2;
  const r = h * 0.8;
  const pts: [number, number][] = [];
  const side = 14;
  const corner = 5;
  const pad = (y: number) => h * (0.82 + 0.18 * Math.cos((y / w) * Math.PI * 0.5) ** 0.6);
  for (let i = 0; i <= side; i++) {
    const y = -w + r + ((2 * (w - r)) * i) / side;
    pts.push([pad(y), y]);
  }
  const edge = pad(w - r);
  for (let i = 1; i < corner * 2; i++) {
    const a = (i / (corner * 2)) * Math.PI;
    pts.push([Math.cos(a) * edge, w - r + Math.sin(a) * r]);
  }
  for (let i = 0; i <= side; i++) {
    const y = w - r - ((2 * (w - r)) * i) / side;
    pts.push([-pad(y), y]);
  }
  for (let i = 1; i < corner * 2; i++) {
    const a = (i / (corner * 2)) * Math.PI;
    pts.push([-Math.cos(a) * edge, -(w - r) - Math.sin(a) * r]);
  }
  return pts;
}

/** Sweeps the cross-section along the curve. Vertex colours darken the painted edges. */
export function strapGeometry(curve: THREE.Curve<THREE.Vector3>, segments: number, scale = 1, from = 0, to = 1) {
  const pts = profile();
  const ring = pts.length;
  const length = curve.getLength();
  const position: number[] = [];
  const uv: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const v = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = from + ((to - from) * i) / segments;
    const { p, n } = frameAt(curve, u);
    for (let j = 0; j <= ring; j++) {
      const [x, y] = pts[j % ring];
      v.copy(p).addScaledVector(n, x * scale).addScaledVector(UP, y * (scale > 1 ? 1.04 : 1));
      position.push(v.x, v.y, v.z);
      uv.push(u * length, (y / STRAP_WIDTH + 0.5) * STRAP_WIDTH + (x < 0 ? 0.4 : 0));
      const edge = THREE.MathUtils.smoothstep(Math.abs(y), STRAP_WIDTH * 0.43, STRAP_WIDTH * 0.49);
      const c = 1 - 0.62 * edge;
      color.push(c, c, c);
    }
  }
  const row = ring + 1;
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < ring; j++) {
      const a = i * row + j;
      const b = a + row;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  // Close both ends.
  for (const [at, flip] of [[0, false], [segments, true]] as const) {
    const base = at * row;
    for (let j = 1; j < ring - 1; j++)
      index.push(...(flip ? [base, base + j, base + j + 1] : [base, base + j + 1, base + j]));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Saddle stitching: one small thread capsule per stitch, along both edges on both faces. */
export function stitches(curve: THREE.Curve<THREE.Vector3>, material: THREE.Material) {
  const pitch = 0.078;
  const length = curve.getLength();
  const n = Math.floor((length - 0.12) / pitch);
  const mesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0085, 0.036, 3, 6), material, n * 4);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const f = frameAt(curve, (0.06 + i * pitch) / length);
    for (const face of [1, -1])
      for (const edge of [1, -1]) {
        pos
          .copy(f.p)
          .addScaledVector(f.n, face * STRAP_THICKNESS * 0.455)
          .addScaledVector(UP, edge * STRAP_WIDTH * 0.395);
        // A slight slant, as hand saddle stitching has.
        dir.copy(f.t).addScaledVector(UP, 0.16).normalize();
        q.setFromUnitVectors(UP, dir);
        mesh.setMatrixAt(k++, m.compose(pos, q, one));
      }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** Brass buckle: rounded frame and prong. Local axes: x along the strap, y up, z out of the face. */
export function buckle(material: THREE.Material) {
  const group = new THREE.Group();
  const w = 0.62;
  const h = STRAP_WIDTH + 0.24;
  const r = 0.14;

  const path = new THREE.CurvePath<THREE.Vector3>();
  const x = w / 2;
  const y = h / 2;
  const at = (a: number, b: number) => new THREE.Vector3(a, b, 0);
  const corner = (sx: number, sy: number, toY: boolean) =>
    new THREE.QuadraticBezierCurve3(
      toY ? at(sx * (x - r), sy * y) : at(sx * x, sy * (y - r)),
      at(sx * x, sy * y),
      toY ? at(sx * x, sy * (y - r)) : at(sx * (x - r), sy * y)
    );
  path.add(new THREE.LineCurve3(at(-x + r, y), at(x - r, y)));
  path.add(corner(1, 1, true));
  path.add(new THREE.LineCurve3(at(x, y - r), at(x, -y + r)));
  path.add(corner(1, -1, false));
  path.add(new THREE.LineCurve3(at(x - r, -y), at(-x + r, -y)));
  path.add(corner(-1, -1, true));
  path.add(new THREE.LineCurve3(at(-x, -y + r), at(-x, y - r)));
  path.add(corner(-1, 1, false));

  const frame = new THREE.Mesh(new THREE.TubeGeometry(path, 160, 0.052, 16, true), material);
  frame.position.x = w / 2;
  group.add(frame);

  // The prong pivots on the bar and rests on the far side of the frame.
  const prong = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.01, 0, 0.055),
    new THREE.Vector3(0.16, 0, 0.085),
    new THREE.Vector3(0.44, 0, 0.082),
    new THREE.Vector3(w + 0.035, 0, 0.062),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(prong, 32, 0.034, 12, false), material));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), material);
  tip.position.set(w + 0.035, 0, 0.062);
  group.add(tip);
  const knuckle = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.03, 10, 24), material);
  knuckle.rotation.x = Math.PI / 2;
  group.add(knuckle);
  return group;
}
