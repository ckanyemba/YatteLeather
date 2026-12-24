import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buckle, frameAt, strapCurve, strapGeometry, stitches } from "./geometry";
import { leatherTextures } from "./textures";

export type BeltScene = {
  setTone: (leather: string, thread: string) => void;
  rotateBy: (radians: number) => void;
  dispose: () => void;
};

const REST_ANGLE = -0.35;

/** Builds the belt in `canvas`. Renders only while something moves and the canvas is on screen. */
export function createBeltScene(
  canvas: HTMLCanvasElement,
  tone: { leather: string; thread: string },
  { reducedMotion, onReady }: { reducedMotion: boolean; onReady: () => void }
): BeltScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);

  const key = new THREE.DirectionalLight("#fff1dd", 3.1);
  key.position.set(-2.1, 6.4, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 7;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 1, far: 14 });
  const rim = new THREE.DirectionalLight("#ffd9ae", 1.1);
  rim.position.set(4, 2.4, -3.5);
  scene.add(key, rim);

  const maps = leatherTextures();
  const leather = new THREE.MeshPhysicalMaterial({
    ...maps,
    vertexColors: true,
    roughness: 0.72,
    normalScale: new THREE.Vector2(0.85, 0.85),
    clearcoat: 0.16,
    clearcoatRoughness: 0.5,
    side: THREE.DoubleSide,
  });
  const thread = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const brass = new THREE.MeshStandardMaterial({ color: "#c9984a", metalness: 1, roughness: 0.24, envMapIntensity: 1.7 });

  const belt = new THREE.Group();
  const curve = strapCurve();
  belt.add(new THREE.Mesh(strapGeometry(curve, 520), leather));
  belt.add(stitches(curve, thread));
  // Keeper loop.
  belt.add(new THREE.Mesh(strapGeometry(curve, 16, 1.95, 0.925, 0.939), leather));

  const end = frameAt(curve, 1);
  const hardware = buckle(brass);
  hardware.position.copy(end.p).addScaledVector(end.t, 0.02);
  hardware.setRotationFromMatrix(new THREE.Matrix4().makeBasis(end.t, new THREE.Vector3(0, 1, 0), end.n));
  belt.add(hardware);

  belt.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
  });
  // Turn around the middle of the whole piece, not the middle of the coil.
  const box = new THREE.Box3().setFromObject(belt);
  const centre = box.getCenter(new THREE.Vector3());
  belt.position.set(-centre.x, 0, -centre.z);
  const turntable = new THREE.Group();
  turntable.add(belt);
  scene.add(turntable);
  const radius = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(6, 48),
    new THREE.ShadowMaterial({ color: "#3a1f0c", opacity: 0.28 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = box.min.y;
  floor.receiveShadow = true;
  scene.add(floor);

  const setTone = (l: string, t: string) => {
    leather.color.set(l);
    thread.color.set(t);
    invalidate();
  };

  // --- Interaction: drag to turn, with a little momentum; a slow drift until first touched.
  let angle = REST_ANGLE;
  let velocity = 0;
  let touched = reducedMotion;
  let dragging = false;
  let lastX = 0;
  let visible = false;
  let frame = 0;
  let last = 0;
  let ready = false;

  const render = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (!touched) angle = REST_ANGLE + Math.sin(now / 4200) * 0.38;
    else if (!dragging) {
      angle += velocity * dt;
      velocity *= Math.exp(-3.2 * dt);
      if (Math.abs(velocity) < 0.01) velocity = 0;
    }
    turntable.rotation.y = angle;
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
    if (!touched || velocity || dragging) invalidate();
    else last = 0;
  };
  function invalidate() {
    if (!frame && visible) frame = requestAnimationFrame(render);
  }

  const down = (e: PointerEvent) => {
    touched = dragging = true;
    velocity = 0;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
    invalidate();
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const delta = (e.clientX - lastX) * 0.0085;
    lastX = e.clientX;
    angle += delta;
    velocity = reducedMotion ? 0 : THREE.MathUtils.clamp(delta * 45, -5, 5);
  };
  const up = () => {
    dragging = false;
    invalidate();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole turning circle in view, whatever the canvas shape.
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const fit = Math.max((radius * 1.12) / (Math.tan(half) * camera.aspect), (radius * 0.8) / Math.tan(half));
    camera.position.set(0, 0.56, 0.83).multiplyScalar(fit);
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
    invalidate();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    invalidate();
  });
  visibility.observe(canvas);

  setTone(tone.leather, tone.thread);

  return {
    setTone,
    rotateBy(radians) {
      touched = true;
      if (reducedMotion) angle += radians;
      else velocity = radians * 3.2;
      invalidate();
    },
    dispose() {
      cancelAnimationFrame(frame);
      visible = false;
      resizeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      [leather, thread, brass, floor.material, maps.normalMap, maps.roughnessMap, environment].forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
