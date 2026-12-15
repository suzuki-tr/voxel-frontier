import * as T from "three";
import { skins, type Member } from "../../../packages/protocol/social";
const cube = new T.BoxGeometry();
export function avatar(scene: T.Scene, m: Member, local: boolean) {
  const model = new T.Group(),
    joints: T.Group[] = [];
  const cloth = skins[m.skin],
    accent = ["#ffdf6a", "#ffe6c8", "#ff9bae", "#99ffcc", "#ffe290", "#594771"][
      m.skin
    ];
  function box(
    parent: T.Group,
    color: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(cube, new T.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
  }
  box(model, cloth, 0.51, 0.65, 0.35, 0, 0.91, 0);
  box(model, accent, 0.56, 0.11, 0.4, 0, 1.19, 0);
  box(model, "#ffcc99", 0.57, 0.5, 0.55, 0, 1.51, 0);
  box(model, "#422c33", 0.6, 0.43, 0.13, 0, 1.56, 0.23);
  box(model, cloth, 0.64, 0.18, 0.62, 0, 1.76, 0);
  box(model, accent, 0.66, 0.06, 0.18, 0, 1.68, -0.3);
  for (const side of [-1, 1]) {
    box(model, "#202037", 0.072, 0.1, 0.03, side * 0.127, 1.5, -0.28);
    for (const arm of [false, true]) {
      const pivot = new T.Group();
      pivot.position.set(side * (arm ? 0.355 : 0.135), arm ? 1.17 : 0.62, 0);
      model.add(pivot);
      joints.push(pivot);
      box(
        pivot,
        arm ? cloth : "#243953",
        arm ? 0.19 : 0.23,
        0.46,
        0.28,
        0,
        -0.23,
        0,
      );
      box(
        pivot,
        arm ? "#ffcc99" : accent,
        arm ? 0.18 : 0.24,
        0.16,
        0.3,
        0,
        -0.54,
        arm ? 0 : -0.025,
      );
    }
  }
  let label: T.CanvasTexture | undefined;
  if (!local) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 80;
    const g = c.getContext("2d")!;
    g.fillStyle = "#12293ce0";
    g.beginPath();
    g.roundRect(0, 0, 512, 80, 26);
    g.fill();
    g.font = "bold 40px sans-serif";
    g.textAlign = "center";
    g.fillStyle = "white";
    g.fillText(m.name, 256, 55, 470);
    label = new T.CanvasTexture(c);
    label.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(
      new T.SpriteMaterial({ map: label, depthWrite: false }),
    );
    tag.position.y = 2.17;
    tag.scale.set(2.1, 0.33, 1);
    model.add(tag);
  }
  scene.add(model);
  const target = new T.Vector3();
  let stroke = -1000,
    lastY = 0,
    lastX = 0,
    lastZ = 0,
    pace = 0,
    placed = false;
  function move(pos: number[]) {
    target.fromArray(pos);
    model.rotation.y = pos[3];
    if (!placed || local) {
      model.position.copy(target);
      placed = true;
    }
  }
  function frame(now: number, camera: T.Camera) {
    model.position.lerp(target, 0.34);
    const { x, y, z } = model.position;
    const step = Math.hypot(x - lastX, z - lastZ);
    pace += step * 3.7;
    const walk = Math.sin(pace) * Math.min(0.75, step * 14);
    const leap = Math.abs(y - lastY) > 0.01 ? 0.46 : 0;
    lastX = x;
    lastY = y;
    lastZ = z;
    joints[0].rotation.x = walk + leap;
    joints[2].rotation.x = -walk - leap;
    joints[1].rotation.x = -walk + leap;
    joints[3].rotation.x =
      walk + leap + 1.6 * Math.sin(Math.min(1, (now - stroke) / 280) * Math.PI);
    model.visible =
      placed && model.position.distanceToSquared(camera.position) > 3.3;
  }
  function dispose() {
    scene.remove(model);
    label?.dispose();
    model.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Sprite) o.material.dispose();
    });
  }
  return {
    move,
    frame,
    dispose,
    swing: () => (stroke = performance.now()),
    name: m.name,
    skin: m.skin,
  };
}
