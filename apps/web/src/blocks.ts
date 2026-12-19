import { crop, seed, stage, variety, produce } from "./farm.ts";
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
labels.push(
  "収納箱",
  "引き戸",
  "引き戸（開）",
  "庭の門",
  "庭の門（開）",
  "はしご",
  "水源",
  "溶岩",
  "竹",
  "サボテン",
  "苗木",
  "白百合",
  "紫陽花",
  "ひまわり",
  "チューリップ",
  "すみれ",
);
palette.push(
  "#bf7843",
  "#e6c689",
  "#e6c689",
  "#88492e",
  "#88492e",
  "#ce9656",
  "#42d7fc",
  "#ff5e1e",
  "#86be45",
  "#37885a",
  "#52b957",
  "#fffcea",
  "#b784eb",
  "#ffbf19",
  "#fb5382",
  "#8042e6",
);
const species = "樫 白樺 杉 桜 胡桃 黒檀 楓 松 マホガニー アカシア".split(" ");
const woods =
  "bb8348 edd6a9 a05c38 edafa2 864d35 493639 e6ad66 d7b776 903538 cd6b38".split(
    " ",
  );
const designs = [
  "原木",
  "板材",
  "机",
  "椅子",
  "ベッド",
  "本棚",
  "ベンチ",
  "飾り棚",
];
species.forEach((wood, i) =>
  designs.forEach((kind) => {
    labels.push(wood + "の" + kind);
    palette.push("#" + woods[i]);
  }),
);
labels.push("流水", "流れる溶岩", "クワ", "耕地");
palette.push("#3196c7", "#fb7930", "#999ca4", "#77412a");
for (const [j, name] of produce.entries()) {
  labels.push(name + "の種", name + "の芽", name);
  palette.push(
    "#7eaf44",
    "#509844",
    ["#f7c346", "#ff802b", "#e4b056", "#ed4434"][j],
  );
}
labels.push("餌かご");
palette.push("#ba7138");
export const waterBlock = (b: number) => b === 8 || b === 130 || b === 220;
export const liquid = (b: number) => waterBlock(b) || b === 131 || b === 221;
export const source = (b: number) => b === 130 || b === 131;
export const transient = (b: number) => b === 220 || b === 221;
export const tile = (b: number) => (b === 220 ? 8 : b === 221 ? 131 : b);
export const catalog = labels
  .map((name, id) => ({
    name,
    id,
    group:
      id >= 222
        ? "農業"
        : id >= 140
          ? (id - 140) % 8 < 2
            ? "木材"
            : "家具"
          : id >= 132
            ? "庭園"
            : id >= 130
              ? "液体"
              : id >= 125
                ? "建具"
                : id === 124
                  ? "家具"
                  : id >= 120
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
    ({ id }) =>
      (id < 220 || id === 222 || seed(id) || id === 236) &&
      id > 0 &&
      id !== 126 &&
      id !== 128 &&
      (id <= 23 || (id >= 27 && id <= 29) || id >= 37),
  );
export const door = (b: number) =>
  (b >= 29 && b <= 36) || b === 125 || b === 126;
export const flower = (b: number) =>
  crop(b) || b === 21 || b === 22 || (b >= 134 && b <= 139);
export const glass = (b: number) => b >= 37 && b <= 52;
// Local box origin and dimensions, shared by geometry and collision tests.
type Box = [number, number, number, number, number, number, number?];
const unit: Box[] = [[0, 0, 0, 1, 1, 1]];
export function parts(
  b: number,
  cells: Uint8Array,
  i: number,
  width = 96,
): Box[] {
  if (b === 222)
    return [
      [0.43, 0.02, 0.43, 0.13, 0.94, 0.13, 4],
      [0.15, 0.78, 0.18, 0.7, 0.14, 0.39],
      [0.15, 0.6, 0.18, 0.7, 0.22, 0.1],
    ];
  if (b === 236)
    return [
      [0.09, 0.1, 0.09, 0.82, 0.44, 0.82],
      [0.16, 0.54, 0.21, 0.31, 0.23, 0.32, 235],
      [0.45, 0.54, 0.48, 0.33, 0.26, 0.28, 229],
      [0.41, 0.55, 0.17, 0.33, 0.31, 0.26, 226],
    ];
  if (crop(b)) {
    const age = stage(b),
      kind = variety(b),
      h = [0.19, 0.4, 0.62][age];
    const plant: Box[] = [];
    for (const [x, z] of [
      [0.18, 0.2],
      [0.58, 0.55],
      [0.21, 0.65],
      [0.68, 0.17],
    ]) {
      plant.push(
        [x, 0, z, 0.09, h, 0.09, 134],
        [x - 0.08, h * 0.55, z, 0.26, 0.085, 0.12, 6],
      );
      if (age === 2)
        plant.push([
          x - 0.04,
          kind === 0 ? h : kind === 3 ? 0.38 : 0,
          z - 0.04,
          0.19,
          kind === 0 ? 0.27 : 0.19,
          0.19,
          b,
        ]);
    }
    return plant;
  }
  if (b === 124)
    return [
      [0.04, 0, 0.06, 0.92, 0.56, 0.88],
      [0.02, 0.57, 0.04, 0.96, 0.24, 0.92],
      [0.42, 0.46, 0.01, 0.16, 0.19, 0.07, 13],
    ];
  if (b === 125 || b === 126)
    return [[0, 0, 0.43, b === 125 ? 1 : 0.14, 2, 0.14]];
  if (b === 127 || b === 128) {
    const frame: Box[] = [
      [0, 0, 0.39, 0.15, 1, 0.22],
      [0.85, 0, 0.39, 0.15, 1, 0.22],
    ];
    if (b === 127)
      for (const y of [0.29, 0.69])
        frame.push([0.15, y, 0.44, 0.7, 0.14, 0.12]);
    return frame;
  }
  if (b === 129) {
    const steps: Box[] = [
      [0.09, 0, 0.04, 0.1, 1, 0.1],
      [0.81, 0, 0.04, 0.1, 1, 0.1],
    ];
    for (const y of [0.1, 0.4, 0.7])
      steps.push([0.18, y, 0.07, 0.64, 0.07, 0.09]);
    return steps;
  }
  if (b === 132)
    return [
      [0.34, 0, 0.4, 0.22, 1, 0.22],
      [0.31, 0.68, 0.37, 0.28, 0.09, 0.28, 6],
      [0.54, 0.77, 0.45, 0.3, 0.09, 0.18, 6],
    ];
  if (b === 133)
    return [
      [0.32, 0, 0.33, 0.36, 1, 0.34],
      [0.1, 0.35, 0.42, 0.76, 0.15, 0.16],
      [0.1, 0.5, 0.42, 0.15, 0.24, 0.16],
      [0.71, 0.5, 0.42, 0.15, 0.36, 0.16],
    ];
  if (b === 134)
    return [
      [0.44, 0, 0.44, 0.12, 0.56, 0.12, 4],
      [0.19, 0.4, 0.19, 0.62, 0.35, 0.62],
      [0.32, 0.75, 0.32, 0.36, 0.2, 0.36],
    ];
  if (b >= 135 && b <= 139)
    return [
      [0.465, 0, 0.465, 0.07, 0.64, 0.07, 6],
      [0.25, 0.25, 0.42, 0.28, 0.09, 0.16, 6],
      [0.47, 0.36, 0.42, 0.29, 0.09, 0.16, 6],
      [0.26, 0.6, 0.37, 0.48, 0.24, 0.26],
      [0.37, 0.49, 0.37, 0.26, 0.46, 0.26],
      [0.43, 0.65, 0.33, 0.14, 0.14, 0.34, 13],
    ];
  if (b >= 140 && b <= 219) {
    const style = (b - 140) % 8;
    if (style < 2) return unit;
    const boxes: Box[] = [];
    if (style === 5 || style === 7) {
      boxes.push([0, 0, 0.05, 0.1, 1, 0.9], [0.9, 0, 0.05, 0.1, 1, 0.9]);
      for (const y of [0, 0.46, 0.92]) {
        boxes.push([0.1, y, 0.06, 0.8, 0.08, 0.88]);
        if (style === 5 && y < 0.9)
          for (let j = 0; j < 6; j++)
            boxes.push([
              0.12 + j * 0.13,
              y + 0.08,
              0.25,
              0.113,
              0.31 + (j % 3) * 0.03,
              0.61,
              [11, 15, 14, 13, 18, 19][j],
            ]);
      }
      return boxes;
    }
    const top = style === 2 ? 0.76 : style === 4 ? 0.26 : 0.4;
    const inset = style === 3 ? 0.17 : 0.035;
    for (const x of [inset, 0.87 - inset])
      for (const z of [inset, 0.87 - inset])
        boxes.push([x, 0, z, 0.13, top, 0.13]);
    boxes.push([inset, top, inset, 1 - 2 * inset, 0.12, 1 - 2 * inset]);
    if (style === 3 || style === 6)
      boxes.push([inset, top + 0.12, inset, 1 - 2 * inset, 0.46, 0.1]);
    if (style === 4)
      boxes.push(
        [0.05, 0.38, 0.05, 0.9, 0.17, 0.9, 69 + Math.floor((b - 140) / 8)],
        [0.12, 0.55, 0.1, 0.76, 0.12, 0.28, 10],
      );
    return boxes;
  }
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
