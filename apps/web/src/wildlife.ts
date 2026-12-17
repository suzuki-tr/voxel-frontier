import * as T from "three";
import { waterBlock } from "./blocks.ts";
export const species = ["ライオン", "ワニ", "ヘビ", "魚"] as const;
export const swatches = ["#ffb332", "#84e190", "#e099fd", "#81ebff"];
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
export function routes(top: Uint8Array, height: Uint8Array, w: number) {
  const list: Route[] = [];
  // Search both directions for level, continuous habitat. Keep a margin for tails.
  for (let k = 0; k < 4; k++) {
    const water = k === 1 || k === 3;
    const valid = (i: number) =>
      water ? waterBlock(top[i]) : top[i] === 1 || top[i] === 5;
    for (let n = 0; n < w / 32; n++) {
      const tx =
        n === 0 && !water
          ? w / 2 + (k === 0 ? -2 : 3)
          : w * (0.1 + 0.8 * ((0.73 * n + 0.27 * k + 0.19) % 1));
      const tz =
        n === 0 && !water
          ? w / 2 + (k === 0 ? 14 : 16)
          : w * (0.1 + 0.8 * ((0.47 * n + 0.31 * k + 0.15) % 1));
      let best: Route | undefined,
        cost = Infinity;
      for (let i = 0; i < top.length; i++) {
        if (!valid(i)) continue;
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
            if (k < 2 && [j - f, j + f].some((a) => height[a] > height[i]))
              break;
          }
          if (r < 3) continue;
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
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, 1024);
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
    } else {
      box("#ff7145", 0, 0, 0, 0.19, 0.31, 0.56);
      box("#fff5ca", 0, 0, 0.08, 0.2, 0.32, 0.09);
      box("#fba323", wave * 0.09, 0, -0.34, 0.09, 0.33, 0.19);
      box("#ff9339", 0, 0.17, -0.04, 0.08, 0.11, 0.2);
      for (const s of [-1, 1])
        box(ink, 0.098 * s, 0.03, 0.19, 0.03, 0.065, 0.06);
    }
  }
  return (
    paths: Route[],
    time: number,
    pos: T.Vector3,
    low: boolean,
    tint: T.Color,
  ) => {
    count = 0;
    for (const a of paths) {
      const { x, z, kind: k, length } = a;
      if ((x - pos.x) ** 2 + (z - pos.z) ** 2 > (low ? 22 : 36) ** 2) continue;
      // Shared clock keeps patrols independent of frame rate. Pause to look
      // around at the ends of each route before turning back.
      const t = time + a.phase,
        p = (t / (length + 2)) * (k === 3 ? 1.65 : 1.18);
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
          (k === 3
            ? -0.46 + 0.1 * Math.sin(t)
            : k === 1
              ? -0.1
              : k === 0
                ? 0.035 * Math.abs(stride)
                : 0),
        z + travel * a.dz,
      );
      body.rotation.y = angle;
      body.updateMatrix();
      model(k, t * (k === 0 ? 2 : 4), stride);
    }
    material.color.copy(tint);
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
}
