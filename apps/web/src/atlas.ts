import { flower, palette, waterBlock } from "./blocks";
import { routes, swatches, type Route } from "./wildlife";
import type { Vector3 } from "three";
export function atlas(w: number, room: string, pos: Vector3) {
  const chart = document.createElement("canvas");
  chart.width = chart.height = w;
  const ctx = chart.getContext("2d")!;
  const deep = new Uint8Array(w * w);
  const top = new Uint8Array(w * w),
    height = new Uint8Array(w * w);
  const changed = new Set<number>();
  let paths: Route[] = [],
    dirty = true,
    last = -Infinity;
  const key = "camp:" + room;
  type Point = { x: number; y: number; z: number };
  const start = { x: w / 2 + 0.5, y: 16, z: w / 2 + 19.5 };
  let home: Point = JSON.parse(localStorage.getItem(key) || "null") ?? start;
  let pin: { x: number; z: number } | null = null;
  function update(data: Uint8Array, now: number) {
    if (dirty || (changed.size && now - last > 500)) {
      last = now;
      const layer = w * w;
      // Repaint edited columns and the neighbour shaded by their height.
      const columns = dirty
        ? top.keys()
        : Array.from(changed).sort((a, b) => a - b);
      let reroute = dirty;
      for (const i of columns) {
        let y = 47;
        while (y > 0 && (!data[i + layer * y] || flower(data[i + layer * y])))
          y--;
        const b = data[i + layer * y];
        const submerged = Number(
          (b === 8 || b === 130) && waterBlock(data[i + layer * (y - 1)]),
        );
        if (height[i] !== y || top[i] !== b || deep[i] !== submerged)
          reroute = true;
        deep[i] = submerged;
        top[i] = b;
        height[i] = y;
        ctx.fillStyle = waterBlock(b)
          ? "#3985ab"
          : b === 1
            ? "#85b970"
            : b === 6
              ? "#387757"
              : palette[b] || "#755f51";
        const x = i % w,
          z = Math.floor(i / w);
        ctx.fillRect(x, z, 1, 1);
        if (i >= w && height[i - w] !== y) {
          ctx.fillStyle = height[i - w] < y ? "#ffffff24" : "#10253d35";
          ctx.fillRect(x, z, 1, 1);
        }
      }
      dirty = false;
      changed.clear();
      if (reroute) paths = routes(top, height, w, deep);
    }
    return paths;
  }
  function draw(canvas: HTMLCanvasElement, yaw: number, large: boolean) {
    const g = canvas.getContext("2d")!,
      s = canvas.width,
      scale = s / (large ? w : 48);
    const ox = large ? 0 : s / 2 - pos.x * scale,
      oz = large ? 0 : s / 2 - pos.z * scale;
    g.fillStyle = "#143d54";
    g.fillRect(0, 0, s, s);
    g.imageSmoothingEnabled = false;
    g.drawImage(chart, ox, oz, w * scale, w * scale);
    function mark(x: number, z: number, color: string, r: number) {
      g.beginPath();
      g.arc(ox + x * scale, oz + z * scale, r, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
      g.lineWidth = large ? 3 : 2;
      g.strokeStyle = "#153541";
      g.stroke();
    }
    for (const a of paths)
      mark(
        a.x + (a.dx * a.length) / 2,
        a.z + (a.dz * a.length) / 2,
        swatches[a.kind],
        large ? 8 : 5,
      );
    mark(home.x, home.z, "#fff", large ? 10 : 7);
    if (pin) {
      const dx = pin.x - pos.x,
        dz = pin.z - pos.z;
      const reach = Math.max(Math.abs(dx), Math.abs(dz));
      if (!large && reach > 20) {
        g.save();
        g.translate(
          s / 2 + (dx * 20 * scale) / reach,
          s / 2 + (dz * 20 * scale) / reach,
        );
        g.rotate(Math.atan2(dz, dx));
        g.beginPath();
        g.moveTo(11, 0);
        g.lineTo(-8, -9);
        g.lineTo(-8, 9);
        g.closePath();
        g.fillStyle = "#ff5274";
        g.strokeStyle = "#fff";
        g.lineWidth = 3;
        g.fill();
        g.stroke();
        g.restore();
      } else mark(pin.x, pin.z, "#ff5274", large ? 11 : 7);
    }
    g.save();
    g.translate(ox + pos.x * scale, oz + pos.z * scale);
    g.rotate(-yaw);
    const r = large ? 17 : 12;
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r * 0.78, r);
    g.lineTo(0, r * 0.65);
    g.lineTo(-r * 0.78, r);
    g.closePath();
    g.lineWidth = large ? 5 : 3;
    g.strokeStyle = "#102638";
    g.stroke();
    g.fillStyle = "#fff685";
    g.fill();
    g.restore();
    const face = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"][
      (Math.round((-yaw * 4) / Math.PI) + 8) % 8
    ];
    return {
      face,
      xyz: [pos.x, pos.y, pos.z].map(Math.floor).join(" "),
      distance: pin
        ? Math.round(Math.hypot(pos.x - pin.x, pos.z - pin.z))
        : null,
      animals: [...new Set(paths.map((a) => a.kind))],
    };
  }
  return {
    height,
    top,
    draw,
    update,
    invalidate: (index?: number) => {
      if (index === undefined) dirty = true;
      else {
        const i = index % (w * w);
        changed.add(i);
        if (i + w < w * w) changed.add(i + w);
      }
    },
    locate: (kind: number) => {
      let nearest = Infinity;
      for (const a of paths) {
        if (a.kind !== kind) continue;
        const x = a.x + (a.dx * a.length) / 2,
          z = a.z + (a.dz * a.length) / 2;
        const distance = Math.hypot(pos.x - x, pos.z - z);
        if (distance < nearest) {
          nearest = distance;
          pin = { x, z };
        }
      }
      return Number.isFinite(nearest);
    },
    mark: (x: number, z: number) => (pin = { x: x * w, z: z * w }),
    clear: () => (pin = null),
    save: () => {
      home = { x: pos.x, y: pos.y, z: pos.z };
      localStorage.setItem(key, JSON.stringify(home));
    },
    home: () => home,
    start,
  };
}
