type Stats = {
  stage: number;
  score: number;
  activeMs: number;
  stageMs: number;
  hits: number;
};
export type GameEvent = Stats & {
  name:
    | "game_ready"
    | "run_start"
    | "stage_start"
    | "first_hit"
    | "bonus_hit"
    | "phase_change"
    | "stage_end"
    | "run_end"
    | "skin_unlock";
  detail?: string;
};
export type TrackedEvent = Stats & {
  name: Exclude<GameEvent["name"], "skin_unlock">;
  detail?: string;
  session: string;
  run: number;
  sequence: number;
  release: string;
  version: number;
  balanceVersion: number;
  layout: string;
  timeMs: number;
};
export interface Analytics {
  track(event: TrackedEvent): void;
}
export function metrika(
  counter: number,
  ym: (
    id: number,
    method: "reachGoal",
    goal: TrackedEvent["name"],
    params: Omit<TrackedEvent, "name">,
  ) => void,
): Analytics {
  return {
    track({ name, ...params }) {
      ym(counter, "reachGoal", name, params);
    },
  };
}
export const disabled: Analytics = { track() {} };
export function createTracker(adapter: Analytics = disabled) {
  let run = 0,
    sequence = 0;
  const session = crypto.randomUUID?.() ?? String(Date.now());
  return (event: GameEvent) => {
    const { name, stage, score, activeMs, stageMs, hits, detail } = event;
    if (name === "skin_unlock") return;
    if (name === "run_start") run++;
    const payload: TrackedEvent = {
      name,
      stage,
      score,
      activeMs,
      stageMs,
      hits,
      ...(detail &&
      [
        "keyboard",
        "mouse",
        "pen",
        "pointer",
        "touch",
        "retry",
        "perfect",
        "regular",
        "collision",
        "clear",
        "quit",
      ].includes(detail)
        ? { detail }
        : {}),
      release: import.meta.env.VITE_RELEASE?.slice(0, 7) || "local",
      session,
      run,
      sequence: ++sequence,
      version: 1,
      balanceVersion: 4,
      layout:
        globalThis.innerWidth >= 900 &&
        globalThis.innerWidth / globalThis.innerHeight >= 1.3
          ? "wide"
          : "compact",
      timeMs: Math.round(performance.now()),
    };
    try {
      adapter.track(payload);
    } catch {
      /* A provider must never interrupt play. */
    }
  };
}
