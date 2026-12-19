import { weather } from "./weather";
import { wildlife } from "./wildlife";
import { tile, waterBlock, liquid } from "./blocks";
import { avatar } from "./avatar";
import type { Member } from "../../../packages/protocol/social";
import { sky } from "./sky";
import { held } from "./held";
import { emitters, radius } from "./light";
import * as T from "three";
import { palette, labels, parts, glass, door } from "./blocks";
export { labels, palette };
function texture() {
  const canvas = document.createElement("canvas");
  canvas.width = 16 * 110;
  canvas.height = 144;
  const c = canvas.getContext("2d")!;
  let rand = 91;
  const random = () =>
    (rand = (Math.imul(1664525, rand) + 1013904223) >>> 0) / 4294967296;
  for (let b = 1; b < labels.length; b++)
    for (let side = 0; side < 3; side++) {
      c.save();
      c.translate(16 * (b % 110), side * 16 + 48 * Math.floor(b / 110));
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
      if (b === 7 || b === 11 || (b >= 23 && b <= 28) || b >= 85) {
        c.fillStyle = b === 7 ? "#754726" : "#f5cca1";
        for (let y = 0; y < 16; y += 4) {
          c.fillRect(0, y, 16, 1);
          c.fillRect((y * 2) % 16, y, 1, 4);
        }
      }
      if (glass(b)) {
        c.clearRect(1, 1, 14, 14);
        c.globalAlpha = 0.24;
        c.fillRect(1, 1, 14, 14);
        c.fillStyle = "#fff";
        c.globalAlpha = 0.8;
        c.fillRect(4, 3, 1, 5);
        c.fillRect(6, 3, 1, 3);
      }
      if (door(b)) {
        c.fillStyle = "#654123";
        c.fillRect(1, 1, 14, 14);
        c.fillStyle = "#b37745";
        c.fillRect(2, 2, 12, 12);
        c.clearRect(4, 3, 8, 4);
        c.fillStyle = "#ffe090";
        c.fillRect(11, 8, 2, 1);
      }
      if (b >= 53 && b < 69) {
        c.strokeStyle = "#0005";
        c.strokeRect(0.5, 0.5, 15, 15);
      }
      if (b >= 69 && b < 85) {
        c.fillStyle = "#fff3";
        for (let x = 0; x < 16; x += 2) c.fillRect(x, 0, 1, 16);
      }
      if (b >= 101) {
        c.fillStyle = "#3214";
        for (let x = 0; x < 16; x += 4) c.fillRect(x, 0, 1, 16);
      }
      if (b >= 117 && b <= 119) {
        c.fillStyle = "#563343";
        c.fillRect(0, 0, 16, 16);
        c.fillStyle = palette[b];
        c.fillRect(1, 1, 14, 14);
        c.fillStyle = "#ffffee";
        c.fillRect(4, 4, 8, 8);
        c.fillStyle = "#865535";
        for (const x of [1, 12])
          for (const y of [1, 12]) c.fillRect(x, y, 3, 3);
      }
      if (b >= 120 && b <= 123) {
        c.fillStyle = "#686474";
        c.fillRect(0, 0, 16, 16);
        for (let k = 0; k < 28; k++) {
          c.fillStyle =
            k % 4 === 0 ? palette[b] : k % 2 === 0 ? "#4c4a5c" : "#93919d";
          c.fillRect(
            Math.floor(random() * 14),
            Math.floor(random() * 14),
            3,
            2,
          );
        }
      }
      if (b >= 124) {
        c.fillStyle = palette[b];
        c.fillRect(0, 0, 16, 16);
        const log = b >= 140 && (b - 140) % 8 === 0;
        for (let n = 0; n < 48; n++) {
          c.fillStyle = n % 2 ? "#fff2" : "#21122822";
          c.fillRect(
            Math.floor(random() * 16),
            Math.floor(random() * 16),
            log ? 1 : 4,
            log ? 6 : 1,
          );
        }
        if ((b >= 140 && !log) || b === 124 || b === 125) {
          c.fillStyle = "#34202c55";
          for (let y = 0; y < 16; y += 4) c.fillRect(0, y, 16, 1);
        }
        if (b === 125) {
          c.fillStyle = "#fff5d7";
          for (let x = 2; x < 14; x += 5)
            for (let y = 2; y < 9; y += 3) c.fillRect(x, y, 4, 2);
        }
        if (b === 131) {
          c.fillStyle = "#ffd442";
          for (let j = 0; j < 9; j++)
            c.fillRect((j * 7) % 16, (j * 5) % 16, 3, 2);
        }
        if (b === 124) {
          c.strokeStyle = "#653822";
          c.strokeRect(0.5, 0.5, 15, 15);
        }
      }
      if (b === 223 && !side) {
        c.fillStyle = "#472619";
        for (let u = 0; u < 16; u += 4) c.fillRect(u, 0, 2, 16);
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
export function renderer(canvas: HTMLCanvasElement, width: number) {
  const layer = width * width;
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(71, 1, 0.04, 170);
  scene.fog = new T.Fog("#d2f6ff", 31, 85);
  const map = texture(),
    material = new T.MeshBasicMaterial({
      map,
      vertexColors: true,
      alphaTest: 0.5,
    });
  const cycle = sky(scene, camera, canvas),
    hand = held(map);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.skyTint = { value: cycle.tint };
    shader.vertexShader =
      "attribute vec3 lamp; uniform vec3 skyTint;\n" +
      shader.vertexShader.replace(
        "#include <color_vertex>",
        "#include <color_vertex>\n vColor.rgb = vColor.rgb * skyTint + lamp;",
      );
  };
  const waterMaterial = new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.67,
    side: T.DoubleSide,
    depthWrite: false,
    vertexColors: true,
  });
  const wave = { value: 0 };
  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.clock = wave;
    shader.vertexShader =
      "uniform float clock;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.y+=.045*sin(position.x*1.9+clock)*cos(position.z*1.4+clock*.65);",
      );
  };
  const chunks = new Map<number, T.Mesh>();
  function draw(
    chunk: number,
    faces: Uint32Array,
    cells: Uint8Array,
    light: Uint8Array,
  ) {
    const old = chunks.get(chunk);
    if (old) {
      scene.remove(old);
      old.geometry.dispose();
    }
    const positions: number[] = [],
      colors: number[] = [],
      glow: number[] = [],
      coords: number[] = [],
      water: number[] = [],
      index: number[] = [];
    let at = 0;
    for (const packed of faces) {
      const level = light[at++],
        rgb = emitters[level >> 4],
        intensity = (level & 15) / radius;
      const b = packed >>> 24,
        f = (packed >> 21) & 7,
        i = packed & 0x1fffff;
      const x = i % width,
        z = Math.floor(i / width) % width,
        y = Math.floor(i / layer);
      const side = f === 2 ? 0 : f === 3 ? 2 : 1;
      let shade =
        [0.74, 0.56, 1, 0.4, 0.84, 0.65][f] * (0.94 + ((i * 37) % 17) / 170);
      if (b !== 8 && b < 21)
        for (let h = 1; h <= 7; h++) {
          const above = cells[i + h * layer + Math.floor(h * 0.4)];
          if (above && above < 21) {
            shade *= 0.68;
            break;
          }
        }
      for (const [ox, oy, oz, w, h, l, skin = tile(b)] of parts(
        b,
        cells,
        i,
        width,
      )) {
        const start = positions.length / 3;
        for (let j = 0; j < 4; j++) {
          const k = 4 * f + j;
          positions.push(
            x + ox + (0.5 + corners.getX(k)) * w,
            y + oy + (0.5 + corners.getY(k)) * h,
            z + oz + (0.5 + corners.getZ(k)) * l,
          );
          if (b === 220) colors.push(shade * 0.68, shade * 0.88, shade * 1.12);
          else colors.push(shade, shade, shade);
          if ((b >= 117 && b <= 119) || b === 131 || b === 221)
            glow.push(1, 1, 1);
          else
            glow.push(
              rgb[0] * intensity,
              rgb[1] * intensity,
              rgb[2] * intensity,
            );
          coords.push(
            ((skin % 110) + 0.02 + uv.getX(k) * 0.96) / 110,
            1 -
              (3 * Math.floor(skin / 110) + side + 0.98 - uv.getY(k) * 0.96) /
                9,
          );
        }
        (waterBlock(b) ? water : index).push(
          start,
          start + 2,
          start + 1,
          start + 2,
          start + 3,
          start + 1,
        );
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
    geo.setAttribute("lamp", new T.Float32BufferAttribute(glow, 3));
    geo.setIndex(index.concat(water));
    if (index.length) geo.addGroup(0, index.length, 0);
    if (water.length) geo.addGroup(index.length, water.length, 1);
    const mesh = new T.Mesh(geo, [material, waterMaterial]);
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
    return m;
  }
  const sea = box("#43bedc", 500, 0.1, 500, width / 2, -1, width / 2);
  const clouds = new T.Group();
  scene.add(clouds);
  const cloudMaterial = new T.MeshBasicMaterial();
  for (let i = 0; i < 42; i++) {
    const x = 48 + Math.cos(i * 23) * (35 + (i % 6) * 6),
      z = 48 + Math.sin(i * 23) * (35 + (i % 6) * 6);
    box(
      "#ffffff",
      9 + (i % 7),
      1.5,
      5,
      x,
      (width === 192 ? 44 : 28) + (i % 5),
      z,
      clouds,
    ).material = cloudMaterial;
    box(
      "#ffffff",
      6,
      2,
      4,
      x + 1,
      (width === 192 ? 45 : 29) + (i % 5),
      z,
      clouds,
    ).material = cloudMaterial;
  }
  const guests = new Map<string, ReturnType<typeof avatar>>();
  let profiles: Member[] = [],
    self = "";
  const poses = new Map<string, number[]>();
  function player(id: string, pos?: number[]) {
    if (!pos) return;
    poses.set(id, pos);
    const m = profiles.find((p) => p.id === id) ?? {
      id,
      name: "ゲスト",
      skin: 0,
      role: "editor",
    };
    let model = guests.get(id);
    if (!model || model.name !== m.name || model.skin !== m.skin) {
      model?.dispose();
      model = avatar(scene, m, id === self);
      guests.set(id, model);
    }
    model.move(pos);
  }
  function members(list: Member[], id: string) {
    profiles = list;
    self = id;
    poses.forEach((p, key) => player(key, p));
  }
  function remove(id: string) {
    poses.delete(id);
    guests.get(id)?.dispose();
    guests.delete(id);
  }
  function resize(scale: number) {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.6) * scale);
    gl.setSize(innerWidth, innerHeight, false);
  }
  const debris: { mesh: T.Mesh; v: T.Vector3; life: number }[] = [];
  function burst(i: number, b: number) {
    for (let j = 0; j < 7; j++) {
      const mesh = new T.Mesh(
        cube,
        new T.MeshBasicMaterial({ color: palette[b] }),
      );
      mesh.scale.setScalar(0.065 + Math.random() * 0.09);
      mesh.position.set(
        (i % width) + 0.5,
        Math.floor(i / layer) + 0.5,
        (Math.floor(i / width) % width) + 0.5,
      );
      scene.add(mesh);
      debris.push({
        mesh,
        v: new T.Vector3(
          Math.random() - 0.5,
          Math.random(),
          Math.random() - 0.5,
        ).multiplyScalar(0.12),
        life: 20,
      });
    }
  }
  function frame(
    now: number,
    input: {
      distance: number;
      underwater: boolean;
      mode: string;
      low: boolean;
      third: boolean;
      showHand: boolean;
      left: boolean;
      block: number;
    },
  ) {
    cycle.update(input.mode, now, input.low);
    const fog = scene.fog as T.Fog;
    fog.near = input.underwater ? 1 : 12;
    fog.far = input.underwater ? 16 : (input.low ? 2 : input.distance) * 16;
    canvas.style.filter = input.underwater
      ? "brightness(.85) saturate(1.15)"
      : "";
    wave.value = input.low ? 0 : now * 0.0015;
    waterMaterial.color.copy(cycle.tint);
    clouds.position.z = camera.position.z - 48;

    cloudMaterial.color.copy(cycle.tint);
    sea.material.color.set("#43bedc").multiply(cycle.tint);
    if (!input.low)
      clouds.position.x = camera.position.x - 48 + 6 * Math.sin(now / 35000);

    for (let j = debris.length - 1; j >= 0; j--) {
      const p = debris[j];
      p.v.y -= 0.009;
      p.mesh.position.add(p.v);
      p.mesh.scale.multiplyScalar(0.95);
      if (!--p.life) {
        scene.remove(p.mesh);
        (p.mesh.material as T.Material).dispose();
        debris.splice(j, 1);
      }
    }

    guests.forEach((g) => g.frame(now, camera));
    const horizon = fog.color.getHex();
    if (input.underwater) {
      fog.color.set("#18849b");
      scene.background = fog.color;
    }
    gl.render(scene, camera);
    if (input.underwater) {
      fog.color.setHex(horizon);
      scene.background = null;
    }
    if (input.showHand && !input.third)
      hand.draw(gl, now, input.block, input.left);
  }
  return {
    trim(keep: Set<number>) {
      for (const [key, mesh] of chunks)
        if (!keep.has(key)) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          chunks.delete(key);
        }
    },
    weather: weather(scene, width),
    animals: wildlife(scene),
    tint: cycle.tint,
    swing: hand.swing,
    burst,
    draw,
    camera,
    outline,
    player,
    remove,
    members,
    guests,
    resize,
    frame,
  };
}
