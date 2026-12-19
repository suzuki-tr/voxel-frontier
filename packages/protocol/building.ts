// Virtual addresses retain the shared palette at a chest's position across rebuilds.
export const chestBase = 2 ** 21;
export const slotAddress = (i: number, n: number) => chestBase + 9 * i + n;
export function validEdit(i: number, b: number, width: number) {
  const cell = i >= chestBase ? Math.floor((i - chestBase) / 9) : i;
  return (
    Number.isInteger(i) &&
    Number.isInteger(b) &&
    cell >= width * width &&
    cell < width * width * 48 &&
    b >= 0 &&
    (b <= 219 ||
      (b >= 223 && b <= 235) ||
      (i >= chestBase && (b === 222 || b === 236)))
  );
}
