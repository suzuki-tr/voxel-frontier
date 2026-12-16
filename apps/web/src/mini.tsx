import { parts, palette } from "./blocks";
const cells = new Uint8Array(300);
const point = (x: number, y: number, z: number) =>
  [20 + 17 * (x - z), 21 + 9 * (x + z) - 19 * y].join(",");
export function Mini({ id }: { id: number }) {
  const boxes = parts(id, cells, 150).sort(
    (a, b) => a[0] + a[2] + a[1] - b[0] - b[2] - b[1],
  );
  return (
    <svg className="block" viewBox="0 0 40 42" aria-hidden="true">
      {boxes.map(([x, y, z, w, h, d, skin = id], i) => {
        const p = (a: number, b: number, c: number) =>
          point(x + a * w, (y + b * h) / (id === 125 ? 2 : 1), z + c * d);
        const top = [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)].join(" ");
        const l = [p(0, 1, 1), p(1, 1, 1), p(1, 0, 1), p(0, 0, 1)].join(" ");
        const r = [p(1, 1, 0), p(1, 1, 1), p(1, 0, 1), p(1, 0, 0)].join(" ");
        return (
          <g fill={palette[skin]} key={i}>
            <polygon points={l} />
            <polygon points={r} />
            <polygon points={r} fill="#15183250" />
            <polygon points={top} />
            <polygon points={top} fill="#ffffff35" />
          </g>
        );
      })}
    </svg>
  );
}
