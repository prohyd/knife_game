import { test, expect } from "vitest";
import { Game, step, distance, flight, threshold } from "../src/core";
import { defaults, choose, decode } from "../src/platform";
function advance(g: Game, n = 1) {
  for (let i = 0; i < n; i++) g.tick();
}
test("wrap, bonus once and collision priorities", () => {
  expect(distance(359, 1)).toBe(2);
  const g = new Game();
  g.start("test");
  g.angle = 90 - g.level.center - g.speed * flight;
  g.fire();
  advance(g, 20);
  expect([g.earned, g.score]).toEqual([2, 3]);
  g.angle = 90 - g.level.center - g.speed * flight;
  g.fire();
  advance(g, 20);
  expect(g.mode).toBe("lost");
  expect(g.score).toBe(3);
});
test("repeat and pause freeze flight", () => {
  const g = new Game();
  g.fire();
  advance(g, 5);
  const before = g.shot;
  g.fire();
  g.paused = true;
  advance(g, 120);
  expect(g.shot).toBe(before);
  g.paused = false;
  advance(g, 15);
  expect(g.hits).toBe(1);
});
test("reachable full cycle including boss reward", () => {
  const names: string[] = [];
  let rewards = 0;
  const g = new Game((e) => {
    names.push(e.name);
    if (e.name === "bonus_hit") rewards += e.detail === "perfect" ? 2 : 1;
  });
  g.start("test");
  for (let i = 0; i < 120 * 180 && g.stage < 6; i++) {
    if (
      !g.shot &&
      g.mode === "playing" &&
      g.pins.every((a) => distance(a, 90 - g.angle - g.speed * flight) > 28)
    )
      g.fire();
    g.tick();
  }
  expect(g.stage).toBe(6);
  expect(g.earned).toBe(rewards + 2);
  expect(names.filter((n) => n === "first_hit")).toHaveLength(1);
});
test("phase warning, reversal and no idle timeout", () => {
  const g = new Game();
  g.start("test");
  advance(g, Math.round(14.15 / step));
  expect(g.warning).toBe(true);
  advance(g, 180);
  expect(g.speed).toBeLessThan(0);
});
test("invalid saves and one-time purchases", () => {
  expect(decode("{")).toEqual(defaults);
  expect(choose(defaults, 1)).toBe(defaults);
  const next = choose({ ...defaults, stars: 5 }, 1);
  expect(choose(next, 1).stars).toBe(2);
  expect(decode(JSON.stringify(next))).toEqual(next);
});

test("bonus precision, collision and reset", () => {
  for (const [offset, reward] of [
    [0, 2],
    [5, 2],
    [7, 1],
    [32, 1],
    [33, 0],
  ]) {
    const g = new Game();
    g.start("test");
    g.angle = 90 - g.level.center - g.speed * flight - offset;
    g.fire();
    advance(g, 20);
    expect(g.earned).toBe(reward);
    expect(g.perfects).toBe(Number(reward === 2));
    g.angle -= 2;
    g.fire();
    advance(g, 20);
    expect(g.collisionPin).toBe(0);
    expect(g.earned).toBe(reward);
    g.start("retry");
    expect([g.collisionPin, g.reward, g.perfects]).toEqual([-1, 0, 0]);
  }
});
test("a 15 degree gap is safe, a narrower gap still collides", () => {
  for (const gap of [14.9, 15, 15.5]) {
    const g = new Game();
    g.start("test");
    g.pins = [90 - g.speed * flight + gap];
    g.fire();
    advance(g, 20);
    expect(g.mode).toBe(gap < 15 ? "lost" : "playing");
  }
});
test("requested reversal completes as soon as the flight ends", () => {
  const g = new Game();
  g.start("test");
  g.nextChange = 0.1;
  g.fire();
  advance(g, 19);
  expect(g.phase).toBe(0);
  advance(g);
  expect(g.phase).toBe(1);
});
import { levels, skins, bosses, chapterSize } from "../src/content";
import { dailyHit, readDaily, task, localDay, dailyPrize } from "../src/daily";
test("all 25 stages and the fastest repeat cycle can be completed", () => {
  expect(levels).toHaveLength(25);
  expect(bosses).toHaveLength(5);
  expect(new Set(levels.map((l) => JSON.stringify(l))).size).toBe(25);
  for (const l of levels) {
    expect(
      l.obstacles.every(
        (pin) => distance(pin, l.center) > l.arc / 2 + threshold,
      ),
    ).toBe(true);
  }
  for (const start of [1, 101]) {
    const g = new Game();
    g.start("test");
    g.stage = start;
    let defeated = 0;
    for (let i = 0; i < 120 * 1200 && g.stage < start + 25; i++) {
      if (!g.shot && g.mode === "playing") {
        const trial = Object.assign(new Game(), g, { pins: [...g.pins] });
        trial.fire();
        advance(trial, 20);
        if (trial.mode !== "lost") g.fire();
      }
      const mode = g.mode;
      if (g.boss) expect(g.stage % chapterSize).toBe(0);
      g.tick();
      if (mode === "playing" && g.mode === "clear" && g.boss) defeated++;
    }
    expect(g.stage).toBe(start + 25);
    expect(defeated).toBe(5);
  }
});
test("combo reward, pause and expiration", () => {
  const g = new Game();
  g.start("test");
  for (let i = 0; i < 3; i++) {
    g.fire();
    advance(g, 45);
  }
  expect([g.combo, g.multiplier, g.score]).toEqual([3, 2, 4]);
  g.paused = true;
  advance(g, 200);
  expect(g.combo).toBe(3);
  g.paused = false;
  advance(g, 180);
  expect([g.combo, g.bestCombo]).toEqual([0, 3]);
});
test("each daily task pays exactly once, survives reload and rolls over", () => {
  const game = new Game();
  game.mode = "clear";
  game.combo = 3;
  game.reward = 2;
  game.lastBonus = true;
  for (let day = 0; day < 7; day++) {
    let d = readDaily(null, day),
      earned = 0;
    for (let n = 0; n < task(day).goal + 4; n++) {
      const value = dailyHit(d, game, day);
      earned += value.prize;
      d = readDaily(JSON.parse(JSON.stringify(value.daily)), day);
    }
    expect(earned).toBe(dailyPrize);
    expect(d.progress).toBe(task(day).goal);
    expect(readDaily(d, day + 1).progress).toBe(0);
  }
  expect(
    localDay(new Date(2026, 11, 14, 0)) -
      localDay(new Date(2026, 11, 13, 23, 59)),
  ).toBe(1);
});
test("old collections are preserved and skins remain cosmetic", () => {
  const s = decode(
    JSON.stringify({ best: 33, skin: 2, owned: [0, 1, 2], stars: 55 }),
  );
  expect(s.skin).toBe(2);
  expect(s.owned).toEqual([0, 1, 2]);
  expect(s.daily.progress).toBe(0);
  expect(skins.length).toBe(18);
  expect(choose(s, 17).stars).toBe(15);
});

test.each([
  [21, 4],
  [25, 5],
  [21, 3],
])("stage %i changes at hit %i and resets after loss", (stage, phaseAt) => {
  const g = new Game();
  g.start("test");
  g.stage = stage - 1;
  g.mode = "clear";
  while (g.mode === "clear") g.tick();
  const level = g.level;
  expect(level.phaseAt).toBe(stage === 21 ? 4 : 5);
  if (phaseAt !== level.phaseAt)
    Object.defineProperty(g, "level", {
      configurable: true,
      value: { ...level, phaseAt },
    });
  function pause() {
    g.paused = true;
    const before = JSON.stringify(g);
    advance(g, 240);
    expect(JSON.stringify(g)).toBe(before);
    g.paused = false;
  }
  function shoot(collision = false) {
    for (let i = 0; i < 600; i++) {
      const gap = Math.min(
        ...g.pins.map((pin) => distance(pin, 90 - g.angle - g.speed * flight)),
      );
      if (collision ? gap < 5 : gap > 22) {
        g.fire();
        advance(g, 20);
        return;
      }
      g.tick();
    }
    throw Error("No suitable angle");
  }
  while (g.hits < phaseAt - 1) {
    shoot();
    expect(g.mode).toBe("playing");
  }
  expect([g.secondHalf, g.warning]).toEqual([false, false]);
  pause();
  shoot();
  expect([g.hits, g.secondHalf, g.warning]).toEqual([phaseAt, true, true]);
  advance(g, 160);
  expect(g.speed).toBeLessThan(0);
  pause();
  const score = g.score;
  shoot(true);
  advance(g, 60);
  expect([g.mode, g.score]).toEqual(["result", score]);
  Reflect.deleteProperty(g, "level");
  g.start("retry");
  expect([g.stage, g.phase, g.secondHalf, g.score, g.pins, g.speed]).toEqual([
    1,
    0,
    false,
    0,
    [],
    90,
  ]);
});
