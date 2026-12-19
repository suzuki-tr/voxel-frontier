import * as T from "three";
import { waterBlock } from "./blocks.ts";
export const species = [
  "ライオン",
  "ワニ",
  "ヘビ",
  "魚",
  "ゾウ",
  "キリン",
  "パンダ",
  "ペンギン",
  "サメ",
] as const;
export const swatches = [
  "#ffb332",
  "#84e190",
  "#e099fd",
  "#81ebff",
  "#babfdb",
  "#f47839",
  "#fff3a6",
  "#ed90b3",
  "#2876cf",
];
export type Route = {
  kind: number;
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  phase: number;
};
export function routes(
  top: Uint8Array,
  height: Uint8Array,
  w: number,
  deep?: Uint8Array,
) {
  const list: Route[] = [];
  const forest = new Uint8Array(top.length);
  for (let i = 0; i < top.length; i++)
    if (top[i] === 6 || top[i] === 9 || top[i] === 132) {
      for (
        let z = Math.max(0, Math.floor(i / w) - 4);
        z <= Math.min(w - 1, Math.floor(i / w) + 4);
        z++
      ) {
        forest.fill(
          1,
          z * w + Math.max(0, (i % w) - 4),
          z * w + Math.min(w, (i % w) + 5),
        );
      }
    }
  // Search both directions for level, continuous habitat. Keep a margin for tails.
  for (let k = 0; k < species.length; k++) {
    const water = k === 1 || k === 3 || k === 8;
    const valid = (i: number) => {
      switch (k) {
        case 4:
        case 5:
          return top[i] === 1;
        case 6:
          return top[i] === 1 && forest[i] === 1;
        case 7:
          return top[i] === 10;
        case 8:
          return !!deep?.[i];
        default:
          return water ? waterBlock(top[i]) : top[i] === 1 || top[i] === 5;
      }
    };
    const candidates: number[] = [];
    for (let i = 0; i < top.length; i++) if (valid(i)) candidates.push(i);
    for (let n = 0; n < (k < 4 ? w / 32 : w / 48); n++) {
      const tx =
        n === 0 && !water && k < 4
          ? w / 2 + (k === 0 ? -2 : 3)
          : w * (0.1 + 0.8 * ((0.73 * n + 0.27 * k + 0.19) % 1));
      const tz =
        n === 0 && !water && k < 4
          ? w / 2 + (k === 0 ? 14 : 16)
          : w * (0.1 + 0.8 * ((0.47 * n + 0.31 * k + 0.15) % 1));
      let best: Route | undefined,
        cost = Infinity;
      for (const i of candidates) {
        const x = i % w,
          z = Math.floor(i / w);
        const dist = (x - tx) ** 2 + (z - tz) ** 2;
        if (dist >= cost || x < 3 || z < 3 || x >= w - 3 || z >= w - 3)
          continue;
        for (const d of [1, w]) {
          let r = 0;
          for (; r < 6; r++) {
            const j = i + r * d,
              f = d === 1 ? w : 1;
            if (
              j % w >= w - 2 ||
              Math.floor(j / w) >= w - 2 ||
              !valid(j) ||
              height[j] !== height[i]
            )
              break;
            if (
              (k < 2 || k >= 4) &&
              (height[j - f] > height[i] || height[j + f] > height[i])
            )
              break;
          }
          if (r < ([4, 5, 8].includes(k) ? 4 : 3)) continue;
          const c =
            dist + (6 - r) * 3 + (n && k === 2 && top[i] !== 5 ? 80 : 0);
          if (
            c >= cost ||
            list.some((a) => (a.x - x) ** 2 + (a.z - z) ** 2 < 36)
          )
            continue;
          cost = c;
          best = {
            kind: k,
            x: x + 0.5,
            y: height[i] + 1,
            z: z + 0.5,
            dx: d === 1 ? 1 : 0,
            dz: d === 1 ? 0 : 1,
            length: r - 1,
            phase: i % 71,
          };
        }
      }
      if (best) list.push(best);
    }
  }
  return list;
}
export function wildlife(scene: T.Scene) {
  const light = new T.DirectionalLight("#fff4d6", 2.1);
  light.position.set(5, 9, 3);
  scene.add(light, new T.HemisphereLight("#eff8ff", "#dbc29a", 1.85));
  const material = new T.MeshLambertMaterial();
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, 2048);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const part = new T.Object3D(),
    body = new T.Object3D(),
    color = new T.Color();
  let count = 0;
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.x = tilt;
    part.updateMatrix();
    part.matrix.premultiply(body.matrix);
    mesh.setMatrixAt(count, part.matrix);
    mesh.setColorAt(count++, color.set(c));
  }
  const ink = "#271e29",
    cream = "#ffe8ae";
  function model(k: number, t: number, stride: number) {
    const wave = Math.sin(t);
    if (k === 0) {
      const gold = "#e99c34",
        mane = "#873e23";
      box(gold, 0, 0.69, 0, 0.61, 0.57, 1.22);
      box("#ffc469", 0, 0.54, 0.19, 0.52, 0.27, 0.88);
      for (const s of [-1, 1]) {
        for (const end of [-1, 1]) {
          const a = end * s * stride * 0.14;
          box(gold, s * 0.205, 0.32, end * 0.41 + a, 0.19, 0.54, 0.23, a);
          box(
            cream,
            s * 0.205,
            0.09,
            end * 0.41 + a * 1.6 + 0.04,
            0.21,
            0.16,
            0.29,
          );
        }
        box(mane, s * 0.33, 1.31, 0.55, 0.18, 0.19, 0.21);
        box("#b75521", s * 0.36, 0.91, 0.66, 0.24, 0.62, 0.45);
      }
      box(mane, 0, 0.98, 0.57, 0.85, 0.84, 0.54);
      box("#ffb847", 0, 1.03, 0.854, 0.6, 0.51, 0.36);
      box(cream, 0, 0.925, 1.07, 0.39, 0.19, 0.16);
      box(ink, 0, 1, 1.16, 0.15, 0.085, 0.07);
      for (const s of [-1, 1]) box(ink, 0.17 * s, 1.12, 1.04, 0.072, 0.1, 0.04);
      for (let j = 0; j < 5; j++)
        box(
          j === 4 ? mane : gold,
          0.055 * j * wave,
          0.78 - 0.08 * j,
          -0.63 - j * 0.1,
          j === 4 ? 0.15 : 0.08,
          0.15,
          0.16,
        );
    } else if (k === 1) {
      const moss = "#427550",
        lime = "#86aa50";
      box(moss, 0, 0.09, 0, 0.68, 0.38, 1.45);
      for (let j = 0; j < 7; j++) {
        const size = 0.57 - 0.07 * j;
        box(
          moss,
          wave * j * 0.046,
          0.07,
          -0.75 - j * 0.18,
          size,
          0.24 - j * 0.023,
          0.24,
        );
        for (const s of [-1, 1])
          box(lime, s * 0.17, 0.3, 0.53 - j * 0.18, 0.13, 0.12, 0.11);
      }
      box(lime, 0, 0.14, 0.83, 0.61, 0.34, 0.51);
      box("#d6ca83", 0, 0.02, 1.23, 0.49, 0.12, 0.69);
      box(moss, 0, 0.175, 1.23, 0.52, 0.15, 0.73);
      for (const s of [-1, 1]) {
        box(moss, s * 0.21, 0.32, 0.93, 0.15, 0.16, 0.21);
        box("#ffcc4c", s * 0.21, 0.34, 1.04, 0.09, 0.08, 0.04);
        box(ink, s * 0.16, 0.255, 1.49, 0.06, 0.06, 0.06);
        for (let j = 0; j < 4; j++)
          box("#fff7dc", s * 0.238, 0.1, 1.15 + 0.12 * j, 0.05, 0.095, 0.055);
        for (const e of [-1, 1])
          box(
            moss,
            s * 0.41,
            -0.02,
            e * 0.46 + stride * s * e * 0.11,
            0.32,
            0.13,
            0.19,
          );
      }
    } else if (k === 2) {
      for (let j = 0; j < 14; j++) {
        const size = 0.2 - 0.008 * j;
        box(
          j % 3 === 0 ? "#ffcd55" : "#684884",
          Math.sin(t - j * 0.73) * 0.22,
          0.12 + 0.22 * Math.max(0, 1 - j / 3),
          0.64 - j * 0.108,
          size,
          size,
          0.16,
        );
      }
      box("#9653a1", wave * 0.22, 0.38, 0.73, 0.31, 0.25, 0.35);
      for (const s of [-1, 1])
        box(
          "#ffea62",
          wave * 0.22 + s * 0.115,
          0.42,
          0.905,
          0.055,
          0.055,
          0.045,
        );
      if (wave > 0.1)
        box("#ec4660", wave * 0.22, 0.335, 0.98, 0.035, 0.025, 0.2);
    } else if (k === 4) {
      const grey = "#8695a8",
        ear = "#64748a";
      box(grey, 0, 1.25, 0, 1.26, 1.14, 1.78);
      box(grey, 0, 1.45, 0.99, 1.04, 0.96, 0.85);
      box(ear, 0.14 * wave, 1, -0.96, 0.08, 0.77, 0.08);
      for (const s of [-1, 1]) {
        box(ear, s * 0.65, 1.46, 0.9 + 0.09 * wave, 0.5, 0.91, 0.21);
        box("#bd9299", s * 0.66, 1.48, 1.02 + 0.09 * wave, 0.34, 0.59, 0.07);
        box(ink, s * 0.33, 1.56, 1.43, 0.105, 0.105, 0.04);
        box(cream, s * 0.3, 1.12, 1.6, 0.105, 0.105, 0.55, 0.26);
        for (const end of [-1, 1]) {
          const a = s * end * stride * 0.17;
          box(grey, s * 0.394, 0.51, end * 0.59 + a, 0.38, 0.91, 0.4, -a);
          box(ear, s * 0.394, 0.112, end * 0.59 + 2 * a, 0.41, 0.21, 0.44);
        }
      }
      for (let j = 0; j < 8; j++) {
        const size = 0.28 - 0.014 * j;
        box(
          grey,
          Math.sin(t - j * 0.16) * 0.032 * j,
          1.43 - 0.159 * j + 0.022 * j * (1 + wave),
          1.5 + 0.012 * j * j,
          size,
          0.22,
          size,
        );
      }
    } else if (k === 5) {
      const gold = "#f0ab41",
        spot = "#924723";
      box(gold, 0, 1.54, 0, 0.71, 0.75, 1.36);
      box(gold, 0, 2.51, 0.71, 0.42, 1.82, 0.44, 0.2);
      box(spot, 0, 2.55, 0.48, 0.14, 1.67, 0.12, 0.2);
      box(gold, 0, 3.48, 0.99, 0.55, 0.52, 0.75);
      box(cream, 0, 3.37, 1.41, 0.47, 0.29, 0.38);
      for (const s of [-1, 1]) {
        box(spot, s * 0.14, 3.84, 0.87, 0.075, 0.32, 0.075);
        box(spot, s * 0.14, 4, 0.87, 0.13, 0.11, 0.13);
        box(gold, s * 0.34, 3.64, 0.85, 0.22, 0.12, 0.18);
        box(ink, s * 0.26, 3.55, 1.27, 0.068, 0.105, 0.113);
        box(spot, s * 0.12, 3.41, 1.604, 0.06, 0.05, 0.03);
        for (let j = 0; j < 4; j++) {
          box(
            spot,
            s * 0.211,
            1.98 + j * 0.36,
            0.6 + j * 0.073,
            0.033,
            0.19,
            0.23,
            0.2,
          );
          box(
            spot,
            s * 0.36,
            1.48 + 0.19 * (j % 2),
            -0.5 + j * 0.33,
            0.038,
            0.27,
            0.23,
          );
        }
        for (const end of [-1, 1]) {
          const a = s * end * stride * 0.2;
          box(gold, s * 0.235, 0.72, end * 0.46 + a, 0.175, 1.33, 0.2, -a);
          box(spot, s * 0.235, 0.1, end * 0.46 + 1.66 * a, 0.2, 0.18, 0.23);
        }
      }
      box(spot, wave * 0.09, 1.22, -0.73, 0.07, 0.85, 0.09);
    } else if (k === 6) {
      const fur = "#faf7e7",
        black = "#292b39";
      box(fur, 0, 0.6, -0.15, 0.84, 0.76, 1.04);
      box(black, 0, 0.63, 0.27, 0.87, 0.79, 0.34);
      box(fur, 0, 0.86, 0.64, 0.86, 0.73, 0.67);
      box(fur, 0, 0.75, 1, 0.46, 0.24, 0.18);
      box(black, 0, 0.815, 1.105, 0.16, 0.09, 0.04);
      for (const s of [-1, 1]) {
        box(black, s * 0.34, 1.22, 0.57, 0.25, 0.24, 0.21);
        box(black, s * 0.236, 0.927, 0.993, 0.209, 0.218, 0.055);
        box("#fff", s * 0.21, 0.96, 1.026, 0.046, 0.046, 0.015);
        for (const end of [-1, 1])
          box(
            black,
            s * 0.278,
            0.244,
            end * 0.39 - 0.08 + s * end * stride * 0.1,
            0.286,
            0.49,
            0.34,
            -s * end * stride * 0.22,
          );
      }
    } else if (k === 7) {
      const navy = "#20314c",
        orange = "#ff9032";
      box(navy, 0, 0.53, 0, 0.56, 0.85, 0.45);
      box("#f9f3dc", 0, 0.51, 0.183, 0.46, 0.69, 0.17);
      box(navy, 0, 1, 0.025, 0.54, 0.47, 0.5);
      box(orange, 0, 0.945, 0.356, 0.21, 0.125, 0.214);
      for (const s of [-1, 1]) {
        box(cream, s * 0.17, 1.02, 0.276, 0.126, 0.154, 0.037);
        box(ink, s * 0.17, 1.026, 0.3, 0.065, 0.08, 0.02);
        box(navy, s * 0.33, 0.602, 0.02, 0.11, 0.51, 0.2, 0.36 + 0.27 * wave);
        box(
          orange,
          s * 0.145,
          0.071,
          0.096 + stride * s * 0.09,
          0.218,
          0.133,
          0.383,
        );
      }
    } else if (k === 8) {
      const blue = "#506f8d",
        grey = "#a1b8c7";
      box(blue, 0, 0, 0, 0.72, 0.65, 1.67);
      box(grey, 0, -0.202, 0.22, 0.73, 0.27, 1.42);
      box(blue, 0, 0.01, 1, 0.61, 0.32, 0.54);
      box(grey, 0, -0.225, 1, 0.5, 0.105, 0.43);
      box(blue, 0, 0.5, 0.05, 0.11, 0.48, 0.32, -0.4);
      box(blue, 0, 0.71, -0.06, 0.095, 0.22, 0.15, -0.4);
      for (const s of [-1, 1]) {
        box(ink, s * 0.305, 0.064, 0.966, 0.064, 0.09, 0.09);
        box(blue, s * 0.533, -0.075, 0.17, 0.47, 0.09, 0.35);
        for (let j = 0; j < 3; j++)
          box("#354967", s * 0.363, 0.02, 0.54 + 0.076 * j, 0.018, 0.23, 0.034);
        for (let j = 0; j < 5; j++)
          box(
            "#ffffff",
            s * 0.208,
            -0.166,
            0.86 + j * 0.08,
            0.045,
            0.084,
            0.045,
          );
      }
      for (let j = 0; j < 4; j++)
        box(
          blue,
          wave * j * 0.085,
          0,
          -0.86 - j * 0.176,
          0.48 - 0.104 * j,
          0.47 - 0.074 * j,
          0.29,
        );
      box(blue, wave * 0.28, 0.19, -1.57, 0.11, 0.64, 0.24, -0.43);
      box(blue, wave * 0.28, -0.15, -1.55, 0.11, 0.4, 0.21, 0.46);
    } else {
      box("#ff7145", 0, 0, 0, 0.19, 0.31, 0.56);
      box("#fff5ca", 0, 0, 0.08, 0.2, 0.32, 0.09);
      box("#fba323", wave * 0.09, 0, -0.34, 0.09, 0.33, 0.19);
      box("#ff9339", 0, 0.17, -0.04, 0.08, 0.11, 0.2);
      for (const s of [-1, 1])
        box(ink, 0.098 * s, 0.03, 0.19, 0.03, 0.065, 0.06);
    }
  }
  const nearby: { a: Route; x: number; y: number; z: number }[] = [];
  const fed = new WeakMap<Route, number>();
  function draw(
    paths: Route[],
    time: number,
    pos: T.Vector3,
    low: boolean,
    tint: T.Color,
  ) {
    nearby.length = 0;
    count = 0;
    for (const a of paths) {
      const { x, z, kind: k, length } = a;
      if ((x - pos.x) ** 2 + (z - pos.z) ** 2 > (low ? 22 : 36) ** 2) continue;
      // Shared clock keeps patrols independent of frame rate. Pause to look
      // around at the ends of each route before turning back.
      const t = time + a.phase,
        p =
          (t / (length + 2)) *
          (k === 8 ? 2.25 : k === 4 ? 0.74 : k === 3 ? 1.65 : 1.18);
      const travel =
        ((1 - Math.max(-1, Math.min(1, 1.09 * Math.cos(p)))) * length) / 2;
      const speed = Math.sin(p),
        stride =
          Math.sin(t * 5) * speed * (travel > 0 && travel < length ? 1 : 0);
      const angle =
        Math.atan2(a.dx, a.dz) +
        Math.acos(Math.min(1, Math.max(-1, speed * 4)));
      body.position.set(
        x + travel * a.dx,
        a.y +
          (k === 8
            ? -0.86 + 0.13 * Math.sin(t)
            : k === 3
              ? -0.46 + 0.1 * Math.sin(t)
              : k === 1
                ? -0.1
                : k === 0
                  ? 0.035 * Math.abs(stride)
                  : 0),
        z + travel * a.dz,
      );
      body.rotation.set(
        k === 5 ? 0.018 * stride : 0,
        angle,
        k === 7 ? 0.13 * stride : 0,
        "YXZ",
      );
      body.updateMatrix();
      nearby.push({
        a,
        x: body.position.x,
        y: body.position.y,
        z: body.position.z,
      });
      const until = fed.get(a) ?? 0;
      if (until > time) {
        const h =
          (k === 5 ? 4.25 : k === 4 ? 2.35 : 1.92) + 0.24 * Math.sin(time * 5);
        box("#fc486c", 0, h, 0, 0.29, 0.21, 0.12);
        for (const s of [-1, 1])
          box("#fc486c", s * 0.12, h + 0.1, 0, 0.16, 0.16, 0.12);
        box("#fc486c", 0, h - 0.14, 0, 0.13, 0.12, 0.12);
      }
      model(k, t * (k === 4 ? 1.8 : k === 0 ? 2 : 4), stride);
    }
    material.color.copy(tint);
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return Object.assign(draw, {
    feed: (pos: T.Vector3) => {
      let nearest = 5,
        chosen: Route | undefined;
      const now = Date.now() / 1000;
      for (const { a, x, y, z } of nearby) {
        const d = Math.hypot(x - pos.x, y - pos.y, z - pos.z);
        if (d < nearest && (fed.get(a) ?? 0) < now) {
          nearest = d;
          chosen = a;
        }
      }
      if (!chosen) return "";
      fed.set(chosen, now + 5);
      return species[chosen.kind];
    },
  });
}
