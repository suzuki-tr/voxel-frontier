import { glass } from "./blocks";
let audio: AudioContext | undefined;
import {
  daylight,
  landscape,
  soundtrack,
  trackTitle,
  type Region,
} from "./music";
let player: ReturnType<typeof soundtrack> | undefined,
  level = 0;
let region: Region | undefined,
  candidate: Region | undefined,
  since = 0,
  last = -Infinity;
let sky: ReturnType<typeof daylight> = daylight("auto", Date.now());
const listeners = new Set<() => void>();
export const title = () => (region ? trackTitle(region, sky) : "");
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function sync() {
  if (!audio || !region) return;
  if (level > 0 && !player) player = soundtrack(audio);
  player?.(region, sky, document.hidden ? 0 : level);
}
export function musicVolume(percent: number) {
  level = Math.max(0, Math.min(1, percent / 100));
  sync();
}
export function scenery(
  now: number,
  mode: string,
  cells: Uint8Array,
  width: number,
  x: number,
  y: number,
  z: number,
) {
  if (now - last < 400) return;
  last = now;
  const area = landscape(
    cells,
    width,
    Math.floor(x),
    Math.floor(y),
    Math.floor(z),
  );
  if (candidate !== area) {
    candidate = area;
    since = now;
  }
  const light = daylight(mode, Date.now());
  const next = !region || now - since >= 2200 ? area : region;
  if (next === region && light === sky) return;
  region = next;
  sky = light;
  sync();
  listeners.forEach((fn) => fn());
}
document.addEventListener("visibilitychange", sync);
export function unlock() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    sync();
  }
  if (audio.state !== "running" && audio.state !== "closed")
    void audio.resume().catch(() => {});
}
export function effect(b: number, place: boolean) {
  if (!audio) return;
  const t = audio.currentTime;
  const tone = audio.createOscillator(),
    gain = audio.createGain();
  const wood = b === 4 || b === 7 || (b >= 23 && b < 37) || b >= 101;
  const freq = glass(b)
    ? 1450
    : wood
      ? 260
      : b === 1 || b === 2 || b === 6
        ? 85
        : 150;
  tone.type = glass(b) ? "sine" : wood ? "triangle" : "square";
  tone.frequency.setValueAtTime(freq, t);
  tone.frequency.exponentialRampToValueAtTime(
    freq * (place ? 0.78 : 0.32),
    t + 0.09,
  );
  gain.gain.setValueAtTime(0.045, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  tone.connect(gain).connect(audio.destination);
  tone.start(t);
  tone.stop(t + 0.15);
}
