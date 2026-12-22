import { test, expect } from "vitest";
import { createTracker, metrika, type TrackedEvent } from "../src/analytics";
import { Game, flight } from "../src/core";

test("goal order, parameters and retry within one session", () => {
  const events: TrackedEvent[] = [];
  const g = new Game(
    createTracker(
      metrika(123, (id, method, name, params) => {
        if (id === 123 && method === "reachGoal") events.push({ name, ...params });
      }),
    ),
  );
  g.event("game_ready");
  g.event("skin_unlock", "ignored");
  for (let i = 0; i < 2; i++) {
    g.angle = 90 - g.level.center - 90 * flight;
    g.fire("mouse");
    for (let j = 0; j < 20; j++) g.tick();
  }
  for (let j = 0; j < 60; j++) g.tick();
  g.start("retry");
  expect(events.map((e) => e.name)).toEqual([
    "game_ready",
    "run_start",
    "stage_start",
    "first_hit",
    "bonus_hit",
    "stage_end",
    "run_end",
    "run_start",
    "stage_start",
  ]);
  expect(events.map((e) => e.run)).toEqual([0, 1, 1, 1, 1, 1, 1, 2, 2]);
  expect(events.map((e) => e.sequence)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(new Set(events.map((e) => e.session)).size).toBe(1);
  expect(events[1].detail).toBe("mouse");
  expect(events[4]).toMatchObject({ detail: "perfect", score: 3 });
  expect(events[6].detail).toBe("collision");
  expect(events[7].detail).toBe("retry");
  expect(events[0].release).toBeTruthy();
});
