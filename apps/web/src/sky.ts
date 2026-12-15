import * as T from "three";
import { phase } from "./light";
export function sky(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
) {
  const skyGroup = new T.Group();
  scene.add(skyGroup);
  const body = (size: number, color: string) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(size, size, size),
      new T.MeshBasicMaterial({ color, fog: false }),
    );
    skyGroup.add(mesh);
    return mesh;
  };
  const sun = body(7, "#fffab3"),
    moon = body(5, "#ddfaff");
  const positions = [];
  for (let i = 0; i < 620; i++) {
    const a = i * 2.39996,
      y = (i + 0.5) / 620,
      r = Math.sqrt(1 - y * y);
    positions.push(99 * r * Math.cos(a), 99 * y, 99 * r * Math.sin(a));
  }
  const stars = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(positions, 3),
    ),
    new T.PointsMaterial({
      color: "#f1f7ff",
      fog: false,
      transparent: true,
      size: 0.35,
      depthWrite: false,
    }),
  );
  skyGroup.add(stars);
  const tint = new T.Color(),
    top = new T.Color(),
    edge = scene.fog!.color;
  let last = -Infinity,
    setting = "";
  function update(mode: string, now: number, low: boolean) {
    skyGroup.position.copy(camera.position);
    if (setting === mode && now - last < (low ? 900 : 200)) return;
    last = now;
    setting = mode;
    const { angle, height, day, dusk } = phase(mode, Date.now());
    sun.position.set(45 * Math.cos(angle), 69 * height, -52 * Math.cos(angle));
    moon.position.copy(sun.position).negate();
    sun.visible = height > -0.04;
    moon.visible = height < 0.04;
    stars.material.opacity = 1 - day;
    stars.visible = day < 0.99;
    tint.setRGB(
      0.16 + 0.84 * day,
      0.21 + 0.79 * day - 0.13 * dusk,
      0.37 + 0.63 * day - 0.23 * dusk,
    );
    top
      .set("#101836")
      .lerp(new T.Color("#58b9fd"), day)
      .lerp(new T.Color("#785194"), dusk);
    edge
      .set("#283e68")
      .lerp(new T.Color("#d2f6ff"), day)
      .lerp(new T.Color("#ffac79"), dusk);
    canvas.style.background =
      "linear-gradient(" + top.getStyle() + "," + edge.getStyle() + " 56%)";
  }
  return { tint, update };
}
