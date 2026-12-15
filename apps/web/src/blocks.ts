export const labels =
  "空気 草地 土 岩 原木 砂 若葉 板材 水 桜 雪 レンガ 黒曜石 金 水晶 ラベンダー 桃色 白壁 青タイル 橙 苔 黄花 赤花".split(
    " ",
  );
export const palette =
  "000000 91cd50 986340 93959c 89542e f9dc94 4bad60 d59954 32bddb f991b3 f6faff c45b46 423959 f7ba34 55dfcc a099f2 ff9895 fff4db 397adc f78940 398568 ffd240 ff5355"
    .split(" ")
    .map((c) => "#" + c);
const colors = "白 銀 灰 黒 赤 橙 黄 黄緑 緑 青緑 水色 青 紺 紫 桃 茶".split(
  " ",
);
const tones =
  "fffbed d6dce1 848998 393540 eb5251 f9913c ffda48 a3de54 459455 1ab9a1 79d9f5 398aea 384489 9159bd ff86b8 95654c".split(
    " ",
  );
for (let i = 23; i <= 36; i++) {
  labels.push(
    i < 27
      ? "木の階段"
      : i === 27
        ? "ハーフブロック"
        : i === 28
          ? "木の柵"
          : "木のドア",
  );
  palette.push(i === 28 ? "#96522b" : "#d09a5f");
}
for (const kind of ["ガラス", "タイル", "織物", "レンガ", "塗装板"]) {
  colors.forEach((name, j) => {
    labels.push(kind === "ガラス" && !j ? "透明ガラス" : name + "の" + kind);
    palette.push("#" + tones[j]);
  });
}
labels.push("琥珀ランプ", "月光ランプ", "桜ランプ");
palette.push("#ffdb83", "#a5f4ff", "#ffafd6");
labels.push("銅鉱石", "鉄鉱石", "金鉱石", "蒼玉鉱石");
palette.push("#ec885b", "#ded8ce", "#ffca36", "#47eaff");
export const catalog = labels
  .map((name, id) => ({
    name,
    id,
    group:
      id >= 120
        ? "鉱石"
        : id >= 117
          ? "照明"
          : id >= 101
            ? "木材"
            : id >= 85
              ? "石材"
              : id >= 69
                ? "織物"
                : id >= 53
                  ? "タイル"
                  : id >= 37
                    ? "ガラス"
                    : id >= 23
                      ? "建具"
                      : [4, 7].includes(id)
                        ? "木材"
                        : [3, 11, 12, 13, 14].includes(id)
                          ? "石材"
                          : "自然",
  }))
  .filter(
    ({ id }) => id > 0 && (id <= 23 || (id >= 27 && id <= 29) || id >= 37),
  );
export const door = (b: number) => b >= 29 && b <= 36;
export const flower = (b: number) => b === 21 || b === 22;
export const glass = (b: number) => b >= 37 && b <= 52;
// Local box origin and dimensions, shared by geometry and collision tests.
type Box = [number, number, number, number, number, number];
const unit: Box[] = [[0, 0, 0, 1, 1, 1]];
export function parts(
  b: number,
  cells: Uint8Array,
  i: number,
  width = 96,
): Box[] {
  if (flower(b)) return [[0.32, 0, 0.32, 0.36, 0.36, 0.36]];
  if (b < 23 || b > 36) return unit;
  if (b === 27) return [[0, 0, 0, 1, 0.5, 1]];
  if (b === 28) {
    const boxes: Box[] = [[0.36, 0, 0.36, 0.28, 1, 0.28]];
    for (const d of [-width, width, -1, 1]) {
      if ((d === 1 && i % width === width - 1) || (d === -1 && i % width === 0))
        continue;
      const n = cells[i + d];
      if (!n || n === 8 || flower(n)) continue;
      for (const y of [0.26, 0.7])
        boxes.push(
          Math.abs(d) === 1
            ? [d < 0 ? 0 : 0.5, y, 0.43, 0.5, 0.14, 0.14]
            : [0.43, y, d < 0 ? 0 : 0.5, 0.14, 0.14, 0.5],
        );
    }
    return boxes;
  }
  const rotate = (box: Box, turns: number): Box => {
    let [x, y, z, w, h, l] = box;
    while (turns-- > 0) [x, z, w, l] = [z, 1 - x - w, l, w];
    return [x, y, z, w, h, l];
  };
  if (door(b))
    return [
      rotate(
        b >= 33 ? [0, 0, 0, 0.14, 2, 1] : [0, 0, 0, 1, 2, 0.14],
        (b - 29) % 4,
      ),
    ];
  return [[0, 0, 0, 1, 0.5, 1], rotate([0, 0.5, 0, 1, 0.5, 0.5], b - 23)];
}
