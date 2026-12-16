import { phase } from "./light.ts";

// Sample a small neighbourhood, not the entire island. Ignore constructed
// roofs when looking for rock overhead, and give flooded caves a water theme.
export function landscape(
  cells: Uint8Array,
  w: number,
  x: number,
  y: number,
  z: number,
) {
  const layer = w * w;
  let trees = 0,
    snow = 0,
    water = 0,
    sand = 0,
    stone = 0;
  for (let u = x - 3; u <= x + 3; u += 3)
    for (let v = z - 3; v <= z + 3; v += 3) {
      if (u < 0 || v < 0 || u >= w || v >= w) continue;
      for (let h = 47; h >= 1; h--) {
        const b = cells[u + w * v + layer * h];
        if (b === 6 || b === 9) trees++;
        if (b === 3 && h >= y + 2 && u === x && v === z) stone++;
        if (b === 8 || b === 130 || b === 220) {
          water++;
          break;
        }
        if (b === 10) {
          snow++;
          continue;
        }
        if (b === 5) {
          sand++;
          break;
        }
        if (h < y && (b === 1 || b === 2 || b === 3)) break;
      }
    }
  if (water >= 2) return "水辺";
  if (stone >= 2) return "洞窟";
  if (snow >= 3) return "雪山";
  if (w === 192 && x - 96 > 35 + 6 * Math.sin((z - 96) * 0.11) && z > 66)
    return "砂漠";
  if (sand >= 3) return "水辺";
  if (trees >= 3 || (w === 192 && (x < 76 || z < 78))) return "森";
  return "草原";
}
export function daylight(mode: string, time: number) {
  const { height, angle } = phase(mode, time);
  return Math.abs(height) < 0.23
    ? Math.cos(angle) > 0
      ? "朝"
      : "夕方"
    : height > 0
      ? "昼"
      : "夜";
}
// Each motif is written in eighth notes. Dots are rests. The upper voice
// answers the first four bars with a second phrase over the same scale.
const themes = {
  草原: {
    name: "風のゆりかご",
    voice: [1, 0.38, 0.1, 0.05],
    bpm: 76,
    attack: 0.018,
    notes: [
      "2..4.5..",
      "7...5.4.",
      "2.1..0..",
      "1.......",
      "4..5.7..",
      "9...7..5",
      "4.2..1..",
      "0.......",
    ],
  },
  森: {
    name: "木漏れ日の小径",
    voice: [1, 0.08, 0.32, 0.04, 0.09],
    bpm: 84,
    attack: 0.07,
    notes: [
      "0.2.4..5",
      "..4.2...",
      "1..2..4.",
      "5....4..",
      "7..5.4..",
      "2.4..1..",
      "0..1.2..",
      "4.......",
    ],
  },
  水辺: {
    name: "波紋のワルツ",
    voice: [1, 0.18, 0.06, 0.2],
    bpm: 72,
    attack: 0.035,
    notes: [
      "4.5.7.",
      "9...7.",
      "5.4.2.",
      "1.....",
      "2.4.5.",
      "7..9..",
      "7.5.4.",
      "2.....",
    ],
  },
  砂漠: {
    name: "砂丘の向こう",
    voice: [1, 0.49, 0.29, 0.15, 0.1, 0.08],
    bpm: 88,
    attack: 0.009,
    notes: [
      "0..1.2.4",
      "..5.4..2",
      "1..0..1.",
      "2.......",
      "5..7.5.4",
      "..2.1..0",
      "1..2..4.",
      "0.......",
    ],
  },
  雪山: {
    name: "白銀の星座",
    voice: [1, 0.07, 0.15, 0, 0.09],
    bpm: 64,
    attack: 0.025,
    notes: [
      "9....7..",
      "5.......",
      "4...5..7",
      "2.......",
      "7....5..",
      "4...2...",
      "1..2..4.",
      "5.......",
    ],
  },
  洞窟: {
    name: "地底の灯",
    voice: [1, 0.12, 0.03, 0.13, 0, 0.07],
    bpm: 60,
    attack: 0.13,
    notes: [
      "0.....2.",
      "....4...",
      "5.......",
      "...4..1.",
      "2.....4.",
      "....7...",
      "5..4....",
      "0.......",
    ],
  },
};
export type Region = keyof typeof themes;
type Sky = ReturnType<typeof daylight>;
const harmony = {
  朝: [5, 0, 3, 4, 5, 0, 1, 4],
  昼: [0, 4, 5, 3, 0, 5, 3, 4],
  夕方: [3, 4, 2, 5, 3, 0, 1, 4],
  夜: [5, 3, 0, 4, 5, 2, 3, 4],
};
export function score(ctx: BaseAudioContext) {
  const out = ctx.createGain(),
    echo = ctx.createDelay(),
    wet = ctx.createGain();
  echo.delayTime.value = 0.41;
  wet.gain.value = 0.19;
  const bus = ctx.createGain();
  bus.connect(out);
  bus.connect(echo).connect(wet).connect(out);
  const waves = new Map<Region, PeriodicWave>();
  function tone(
    midi: number,
    t: number,
    len: number,
    volume: number,
    attack: number,
    wave?: PeriodicWave,
  ) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain();
    if (wave) osc.setPeriodicWave(wave);
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(volume, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(amp).connect(bus);
    osc.start(t);
    osc.stop(t + len + 0.01);
  }
  function step(region: Region, sky: Sky, bar: number, i: number, t: number) {
    const theme = themes[region],
      pattern = theme.notes[bar % 8];
    const beat =
      30 / (theme.bpm + (sky === "夜" ? -12 : sky === "夕方" ? -6 : 0));
    const scale =
      region === "砂漠"
        ? [0, 1, 4, 5, 7, 8, 10]
        : region === "洞窟"
          ? [0, 2, 3, 5, 7, 8, 10]
          : [0, 2, 4, 5, 7, 9, 11];
    const pitch = (n: number) => 50 + scale[n % 7] + 12 * Math.floor(n / 7);
    const root = harmony[sky][bar % 8];
    if (i === 0) {
      tone(pitch(root) - 12, t, beat * pattern.length * 1.48, 0.135, 0.26);
      tone(
        pitch(root + 4),
        t + 0.065,
        beat * pattern.length * 1.35,
        0.065,
        0.44,
      );
    }
    if (i === 2 || (sky !== "夜" && i === pattern.length - 2))
      tone(pitch(root + (i === 2 ? 2 : 4)), t, beat * 4, 0.061, 0.04);
    // Leave eight bars of space between paired melodic passages.
    const note = bar % 24 >= 16 ? "." : pattern[i];
    if (note !== "." && !(sky === "夜" && i % 2 === 1)) {
      if (!waves.has(region))
        waves.set(
          region,
          ctx.createPeriodicWave(
            new Float32Array(theme.voice.length + 1),
            new Float32Array([0, ...theme.voice]),
          ),
        );
      const answer = bar % 24 >= 8;
      const degree =
        Number(note) +
        (answer ? 2 : 0) +
        (sky === "夜" ? 5 : sky === "夕方" ? 3 : 0);
      const octave = sky === "夜" || region === "洞窟" ? 0 : 12;
      tone(
        pitch(degree) + octave,
        t,
        beat * (region === "砂漠" ? 3 : 6),
        sky === "夜" ? 0.075 : 0.103,
        theme.attack,
        waves.get(region),
      );
      if (sky === "朝" && i === 0)
        tone(
          pitch(degree) + octave + 12,
          t + beat * 1.5,
          beat * 4,
          0.024,
          0.07,
        );
    }
    return { beat, end: i === pattern.length - 1 };
  }
  return { out, step };
}

// Schedule on the audio clock, independently of rendering frame rate.
export function soundtrack(ctx: AudioContext) {
  const { out, step } = score(ctx);
  out.gain.value = 0;
  out.connect(ctx.destination);
  let timer: number | undefined,
    next = 0,
    bar = 0,
    i = 0,
    region: Region = "草原",
    sky: Sky = "昼";
  function tick() {
    if (ctx.state !== "running") return;
    next = Math.max(next, ctx.currentTime + 0.025);
    while (next < ctx.currentTime + 0.32) {
      const { beat, end } = step(region, sky, bar, i, next);
      next += beat;
      if (end) {
        bar++;
        i = 0;
      } else i++;
    }
  }
  return (area: Region, light: Sky, level: number) => {
    // Finish ringing notes across changes. All regions share the same tonic.
    if (area !== region || light !== sky) {
      region = area;
      sky = light;
      i = bar = 0;
    }
    out.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
    if (level > 0 && timer === undefined) {
      tick();
      timer = window.setInterval(tick, 100);
    }
    if (level === 0 && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
export const trackTitle = (area: Region, sky: Sky) =>
  themes[area].name + " ・ " + area + " / " + sky;
