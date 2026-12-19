import * as T from "three";
export function weather(scene: T.Scene, w: number) {
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
  });
  const drops = new T.InstancedMesh(new T.BoxGeometry(), material, 320);
  drops.frustumCulled = false;
  drops.visible = false;
  scene.add(drops);
  const m = new T.Matrix4();
  return (
    type: string,
    t: number,
    pos: T.Vector3,
    low: boolean,
    roof: Uint8Array,
  ) => {
    drops.visible = type !== "clear";
    if (!drops.visible) return;
    const snow = type === "snow";
    material.color.set(snow ? "#f6ffff" : "#96d9ff");
    material.opacity = snow ? 0.92 : 0.54;
    let n = 0;
    for (let i = 0; i < (low ? 110 : 320); i++) {
      const x =
        Math.floor(pos.x) +
        ((i * 43.79) % 16) -
        8 +
        (snow ? 0.48 * Math.sin(t + i) : 0);
      const z = Math.floor(pos.z) + ((i * 17.23) % 16) - 8;
      const y =
        Math.floor(pos.y) + 9 - ((t * (snow ? 1.25 : 13) + i * 2.918) % 13);
      if (
        x < 0 ||
        z < 0 ||
        x >= w ||
        z >= w ||
        y < roof[Math.floor(x) + Math.floor(z) * w] + 1.1
      )
        continue;
      const r = snow ? 0.055 : 0.018;
      m.makeScale(r, snow ? r : 0.38, r);
      m.setPosition(x, y, z);
      drops.setMatrixAt(n++, m);
    }
    drops.count = n;
    drops.instanceMatrix.needsUpdate = true;
  };
}
