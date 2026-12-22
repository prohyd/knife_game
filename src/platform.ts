import { skins } from "./content";
import { readDaily } from "./daily";
export const key = "arcade.save.v1";
export const defaults = {
  best: 0,
  stars: 0,
  daily: readDaily(null),
  owned: [0],
  skin: 0,
  sound: true,
  reduced:
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches,
};
export type Save = typeof defaults;
export function decode(raw: string | null): Save {
  try {
    const s = JSON.parse(raw || "{}");
    const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;
    const owned = skins
      .map((_, i) => i)
      .filter((i) => !i || (Array.isArray(s.owned) && s.owned.includes(i)));
    return {
      best: valid(s.best) ? s.best : 0,
      stars: valid(s.stars) ? s.stars : 0,
      daily: readDaily(s.daily),
      owned,
      skin: owned.includes(s.skin) ? s.skin : 0,
      sound: s.sound !== false,
      reduced: typeof s.reduced === "boolean" ? s.reduced : defaults.reduced,
    };
  } catch {
    return defaults;
  }
}
export function choose(s: Save, id: number) {
  if (!skins[id]) return s;
  if (s.owned.includes(id)) return { ...s, skin: id };
  if (s.stars < skins[id].price) return s;
  return {
    ...s,
    skin: id,
    owned: [...s.owned, id],
    stars: s.stars - skins[id].price,
  };
}
let audio: AudioContext | undefined;
export function enableAudio() {
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    /* optional */
  }
}
export function note(hz: number, duration = 0.11, delay = 0) {
  if (!audio || audio.state !== "running") return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay;
  osc.frequency.value = hz;
  osc.type = "triangle";
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t);
  osc.stop(t + duration);
}
