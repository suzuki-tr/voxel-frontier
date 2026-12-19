import { tile, waterBlock, liquid } from "./blocks";
import * as T from "three";
import { parts } from "./blocks";
export function held(map: T.Texture) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
  camera.position.z = 6;
  const model = new T.Group();
  scene.add(model);
  const neighbor = new Uint8Array(300);
  neighbor[149] = neighbor[151] = 28;
  const mat = new T.MeshBasicMaterial({
    map,
    alphaTest: 0.5,
    vertexColors: true,
  });
  let size = 1;
  let id = 0,
    changed = 0,
    start = -500,
    place = false;
  function swing(build: boolean) {
    start = performance.now();
    place = build;
  }
  function equip(b: number, now: number) {
    for (const m of model.children) (m as T.Mesh).geometry.dispose();
    model.clear();
    id = b;
    changed = now;
    const boxes = parts(b, neighbor, 150);
    const center = new T.Vector3();
    for (const [x, y, z, w, h, d, skin = tile(b)] of boxes) {
      const geo = new T.BoxGeometry(w, h, d),
        uv = geo.attributes.uv;
      const shades: number[] = [];
      for (let j = 0; j < uv.count; j++) {
        const face = Math.floor(j / 4),
          side = face === 2 ? 0 : face === 3 ? 2 : 1;
        uv.setXY(
          j,
          ((skin % 110) + 0.02 + uv.getX(j) * 0.96) / 110,
          1 -
            (3 * Math.floor(skin / 110) + side + 0.98 - uv.getY(j) * 0.96) / 9,
        );
        const shade = [0.75, 0.51, 1, 0.42, 0.85, 0.66][face];
        shades.push(shade, shade, shade);
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x + w / 2, y + h / 2, z + d / 2);
      model.add(mesh);
    }
    model.rotation.set(0, 0, 0);
    model.position.set(0, 0, 0);
    model.scale.setScalar(1);
    const bounds = new T.Box3().setFromObject(model);
    bounds.getCenter(center);
    model.children.forEach((m) => m.position.sub(center));
    size = Math.max(...bounds.getSize(new T.Vector3()).toArray());
  }
  function draw(gl: T.WebGLRenderer, now: number, b: number, left: boolean) {
    if (id !== b) equip(b, now);
    const aspect = innerWidth / innerHeight,
      sign = left ? -1 : 1;
    camera.left = -aspect;
    camera.right = aspect;
    camera.updateProjectionMatrix();
    const hit = Math.sin(
      Math.PI * T.MathUtils.clamp((now - start) / 245, 0, 1),
    );
    const scale = Math.min(1, aspect);
    const compact = innerHeight <= 530;
    const x = compact ? 0.51 : aspect < 1 ? 0.71 : 0.55;
    model.position.set(
      sign * (aspect * x - hit * 0.17 * scale),
      -(compact
        ? 0.39
        : Math.min(0.5, Math.max(0.05, 1 - 590 / innerHeight - 0.22 * scale))) +
        hit * (place ? 0.16 : 0.22) -
        Math.max(0, 1 - (now - changed) / 200) * 0.04,
      0,
    );
    model.rotation.set(
      0.39 - hit * (place ? 0.38 : 1),
      -0.59 * sign,
      sign * (0.08 + hit * 0.25),
    );

    // Keep the held item proportional to the shorter viewport dimension.
    model.scale.setScalar((0.26 * scale) / size);
    gl.autoClear = false;
    gl.clearDepth();
    gl.render(scene, camera);
    gl.autoClear = true;
  }
  return { draw, swing };
}
