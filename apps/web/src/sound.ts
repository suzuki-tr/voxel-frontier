import { glass } from "./blocks";
let audio: AudioContext | undefined;
export function unlock() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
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
