export const produce = ["小麦", "ニンジン", "ジャガイモ", "トマト"];
export const crop = (b: number) => b >= 224 && b <= 235;
export const stage = (b: number) => (b - 224) % 3;
export const variety = (b: number) => Math.floor((b - 224) / 3);
export const seed = (b: number) => crop(b) && stage(b) === 0;
export const bed = (b: number) => b >= 144 && b <= 219 && (b - 144) % 8 === 0;
export function climate(mode: string, time: number, cold: boolean) {
  if (mode !== "auto") return mode;
  return [2, 5].includes(Math.floor(time / 90000) % 7)
    ? cold
      ? "snow"
      : "rain"
    : "clear";
}
export function irrigated(cells: Uint8Array, i: number, w: number) {
  const x = i % w,
    z = Math.floor(i / w) % w;
  for (let a = -4; a <= 4; a++)
    for (let b = -4; b <= 4; b++) {
      if (x + a < 0 || x + a >= w || z + b < 0 || z + b >= w) continue;
      const n = cells[i + a + b * w];
      if (n === 8 || n === 130 || n === 220) return true;
    }
  return false;
}
export function tree(cells: Uint8Array, i: number, w: number) {
  const l = w * w,
    x = i % w,
    z = Math.floor(i / w) % w;
  if (
    x < 1 ||
    z < 1 ||
    x >= w - 1 ||
    z >= w - 1 ||
    i >= 44 * l ||
    ![1, 2, 223].includes(cells[i - l])
  )
    return [];
  const plan: [number, number][] = [
    [i, 4],
    [i + l, 4],
    [i + 2 * l, 4],
  ];
  for (let h = 2; h <= 4; h++)
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        if ((h === 2 && !a && !b) || (h === 4 && (a || b))) continue;
        plan.push([i + h * l + a + w * b, 6]);
      }
  return plan.some(
    ([j]) =>
      (j !== i && cells[j]) ||
      [29, 30, 31, 32, 33, 34, 35, 36, 125, 126].includes(cells[j - l]),
  )
    ? []
    : plan;
}
