import * as T from "three";
export const labels =
  "空気 草地 土 岩 原木 砂 若葉 板材 水 桜 雪 レンガ 黒曜石 金 水晶 ラベンダー 桃色 白壁 青タイル 橙 苔 黄花 赤花".split(
    " ",
  );
export const palette =
  "000000 91cd50 986340 93959c 89542e f9dc94 4bad60 d59954 32bddb f991b3 f6faff c45b46 423959 f7ba34 55dfcc a099f2 ff9895 fff4db 397adc f78940 398568 ffd240 ff5355"
    .split(" ")
    .map((c) => "#" + c);
function texture() {
  const canvas = document.createElement("canvas");
  canvas.width = 16 * 24;
  canvas.height = 48;
  const c = canvas.getContext("2d")!;
  let rand = 91;
  const random = () =>
    (rand = (Math.imul(1664525, rand) + 1013904223) >>> 0) / 4294967296;
  for (let b = 1; b <= 22; b++)
    for (let side = 0; side < 3; side++) {
      c.save();
      c.translate(16 * b, side * 16);
      c.fillStyle = palette[b === 1 && side ? 2 : b];
      c.fillRect(0, 0, 16, 16);
      if (b === 1 && side === 1) {
        c.fillStyle = palette[1];
        for (let i = 0; i < 16; i++)
          c.fillRect(i, 0, 1, 4 + Math.floor(random() * 3));
      }
      if (b === 4 && !side) {
        c.fillStyle = "#efbf7a";
        c.fillRect(2, 2, 12, 12);
        c.strokeStyle = "#be864b";
        c.strokeRect(5, 5, 6, 6);
      }
      for (let i = 0; i < 75; i++) {
        c.fillStyle = random() > 0.53 ? "#ffffff20" : "#25132e18";
        c.fillRect(
          Math.floor(random() * 16),
          Math.floor(random() * 16),
          b === 8 ? 5 : 1 + Math.floor(random() * 3),
          b === 4 && side ? 7 : 1 + Math.floor(random() * 2),
        );
      }
      if (b === 7 || b === 11) {
        c.fillStyle = b === 7 ? "#754726" : "#f5cca1";
        for (let y = 0; y < 16; y += 4) {
          c.fillRect(0, y, 16, 1);
          c.fillRect((y * 2) % 16, y, 1, 4);
        }
      }
      c.restore();
    }
  const map = new T.CanvasTexture(canvas);
  map.magFilter = T.NearestFilter;
  map.minFilter = T.NearestMipmapLinearFilter;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const cube = new T.BoxGeometry();
const corners = cube.attributes.position,
  uv = cube.attributes.uv;
export function renderer(canvas: HTMLCanvasElement) {
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(71, 1, 0.04, 170);
  scene.fog = new T.Fog("#d2f6ff", 31, 85);
  const map = texture(),
    material = new T.MeshBasicMaterial({ map, vertexColors: true });
  const chunks = new Map<number, T.Mesh>();
  function draw(chunk: number, faces: Uint32Array, cells: Uint8Array) {
    const old = chunks.get(chunk);
    if (old) {
      scene.remove(old);
      old.geometry.dispose();
    }
    const positions: number[] = [],
      colors: number[] = [],
      coords: number[] = [],
      index: number[] = [];
    for (const packed of faces) {
      const b = packed >>> 24,
        f = (packed >> 20) & 7,
        i = packed & 0xfffff;
      const x = i % 96,
        z = Math.floor(i / 96) % 96,
        y = Math.floor(i / 9216);
      const side = f === 2 ? 0 : f === 3 ? 2 : 1;
      let shade =
        [0.74, 0.56, 1, 0.4, 0.84, 0.65][f] * (0.94 + ((i * 37) % 17) / 170);
      if (b !== 8 && b < 21)
        for (let h = 1; h <= 7; h++) {
          const above = cells[i + h * 9216 + Math.floor(h * 0.4)];
          if (above && above < 21) {
            shade *= 0.68;
            break;
          }
        }
      const start = positions.length / 3;
      for (let j = 0; j < 4; j++) {
        const k = 4 * f + j;
        const size = b >= 21 ? 0.36 : 1;
        positions.push(
          x + 0.5 + corners.getX(k) * size,
          y + (b >= 21 ? 0.19 : 0.5) + corners.getY(k) * size,
          z + 0.5 + corners.getZ(k) * size,
        );
        colors.push(shade, shade, shade);
        coords.push(
          (b + 0.02 + uv.getX(k) * 0.96) / 24,
          1 - (side + 0.98 - uv.getY(k) * 0.96) / 3,
        );
      }
      index.push(start, start + 2, start + 1, start + 2, start + 3, start + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
    geo.setIndex(index);
    const mesh = new T.Mesh(geo, material);
    chunks.set(chunk, mesh);
    scene.add(mesh);
  }
  const outline = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1.01, 1.01, 1.01)),
    new T.LineBasicMaterial({ color: 0x243143 }),
  );
  scene.add(outline);
  function box(
    color: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = scene,
  ) {
    const m = new T.Mesh(cube, new T.MeshBasicMaterial({ color }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
  }
  box("#43bedc", 300, 0.1, 300, 48, 8.92, 48);
  for (let i = 0; i < 42; i++) {
    const x = 48 + Math.cos(i * 23) * (35 + (i % 6) * 6),
      z = 48 + Math.sin(i * 23) * (35 + (i % 6) * 6);
    box("#ffffff", 9 + (i % 7), 1.5, 5, x, 28 + (i % 5), z);
    box("#ffffff", 6, 2, 4, x + 1, 29 + (i % 5), z);
  }
  const guests = new Map<string, { model: T.Group; target: T.Vector3 }>();
  function player(id: string, pos?: number[]) {
    if (!pos) return;
    if (!guests.has(id)) {
      const group = new T.Group();
      box(
        palette[13 + (parseInt(id[0], 16) % 7)],
        0.64,
        0.72,
        0.36,
        0,
        0.86,
        0,
        group,
      );
      box("#ffcc94", 0.58, 0.55, 0.55, 0, 1.49, 0, group);
      box("#4b3541", 0.61, 0.18, 0.6, 0, 1.75, 0, group);
      for (const s of [-1, 1]) {
        box("#272743", 0.09, 0.1, 0.04, s * 0.13, 1.48, -0.28, group);
        box("#25425f", 0.23, 0.5, 0.27, s * 0.16, 0.25, 0, group);
      }
      scene.add(group);
      group.position.fromArray(pos);
      guests.set(id, { model: group, target: new T.Vector3() });
    }
    const g = guests.get(id)!;
    g.target.fromArray(pos);
    g.model.rotation.y = pos[3];
  }
  function remove(id: string) {
    const g = guests.get(id);
    if (g) {
      scene.remove(g.model);
      g.model.children.forEach((m) =>
        ((m as T.Mesh).material as T.Material).dispose(),
      );
      guests.delete(id);
    }
  }
  function resize(scale: number) {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.6) * scale);
    gl.setSize(innerWidth, innerHeight, false);
  }
  function frame() {
    guests.forEach((g) => {
      g.model.position.lerp(g.target, 0.32);
      g.model.visible =
        g.model.position.distanceToSquared(camera.position) > 3.2;
    });
    gl.render(scene, camera);
  }
  return { draw, camera, outline, player, remove, guests, resize, frame };
}
