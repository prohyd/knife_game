import type { Game } from "./core";
export const dailyPrize = 5;
const tasks = [
  { title: "Сделай 24 попадания", goal: 24, count: () => 1 },
  {
    title: "Пройди 4 этапа",
    goal: 4,
    count: (g: Game) => Number(g.mode === "clear"),
  },
  { title: "Собери 3 дуги", goal: 3, count: (g: Game) => Number(g.lastBonus) },
  {
    title: "Начни 5 комбо",
    goal: 5,
    count: (g: Game) => Number(g.combo === 3),
  },
  {
    title: "Попади в ромб 2 раза",
    goal: 2,
    count: (g: Game) => Number(g.lastBonus && g.reward === 2),
  },
  { title: "Сделай 36 попаданий", goal: 36, count: () => 1 },
  {
    title: "Пройди 6 этапов",
    goal: 6,
    count: (g: Game) => Number(g.mode === "clear"),
  },
];
export type Daily = { day: number; progress: number };
// Use the local calendar date, independent of DST and elapsed hours.
export function localDay(date = new Date()) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}
export function task(day: number) {
  return tasks[((day % tasks.length) + tasks.length) % tasks.length];
}
export function readDaily(
  value: Partial<Daily> | null,
  day = localDay(),
): Daily {
  const progress = value?.day === day ? value.progress : 0;
  return {
    day,
    progress:
      typeof progress === "number" && Number.isSafeInteger(progress)
        ? Math.min(task(day).goal, Math.max(0, progress))
        : 0,
  };
}
export function dailyHit(value: Daily, game: Game, day = localDay()) {
  const old = readDaily(value, day);
  const { goal, count } = task(day);
  const progress = Math.min(goal, old.progress + count(game));
  return {
    daily: { day, progress },
    prize: progress === goal && old.progress < goal ? dailyPrize : 0,
  };
}
