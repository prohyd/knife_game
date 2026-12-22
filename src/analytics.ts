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
export interface Analytics {
  track(event: GameEvent): void;
}
export const disabled: Analytics = { track() {} };
export function createTracker(adapter: Analytics = disabled) {
  let run = 0,
    sequence = 0;
  const session = crypto.randomUUID?.() ?? String(Date.now());
  return (event: GameEvent) => {
    if (event.name === "run_start") run++;
    const payload = {
      ...event,
      session,
      run,
      sequence: ++sequence,
      version: 1,
      balanceVersion: 4,
      layout:
        innerWidth >= 900 && innerWidth / innerHeight >= 1.3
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
