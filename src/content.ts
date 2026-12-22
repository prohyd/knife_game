export const chapterSize = 5;
export const bosses = [
  {
    name: "Страж",
    hint: "Разворот на середине",
    colors: ["#402657", "#ac5180", "#74355a"],
  },
  {
    name: "Пульс",
    hint: "Чередует рывки и замедления",
    colors: ["#04444d", "#19afa6", "#107776"],
  },
  {
    name: "Вихрь",
    hint: "Ускоряется с каждым ударом",
    colors: ["#24215e", "#7365cb", "#423882"],
  },
  {
    name: "Маятник",
    hint: "Разворот каждые 4 секунды",
    colors: ["#6a1e2b", "#f36342", "#ad3928"],
  },
  {
    name: "Затмение",
    hint: "После середины меняет ритм",
    colors: ["#211a40", "#57457e", "#382750"],
  },
];
type Motion =
  "steady" | "wave" | "reverse" | "burst" | "ramp" | "pendulum" | "eclipse";
function stage(
  throws: number,
  obstacles: number[],
  period: number,
  arc: number,
  center: number,
  motion: Motion = "steady",
  phaseAt = Math.ceil(throws / 2),
) {
  return { throws, obstacles, period, arc, center, motion, phaseAt };
}
export const levels = [
  stage(4, [], 4, 65, -105),
  stage(6, [-140], 3.6, 50, -45),
  stage(7, [-125], 3.8, 45, -30, "wave"),
  stage(7, [-145, 0], 4, 40, -70, "reverse"),
  stage(8, [-150, -15], 4.2, 40, -75, "wave"),

  stage(6, [-75, 168], 3.55, 48, -140),
  stage(7, [5, -165], 3.85, 42, -55, "burst"),
  stage(7, [-130, -25], 3.45, 42, 170, "wave"),
  stage(8, [-160, -55, 145], 3.9, 40, 0, "reverse"),
  stage(8, [-145, -25, 160], 3.65, 38, -80, "burst"),

  stage(7, [-175, -65], 3.6, 44, 135, "ramp"),
  stage(8, [10, -105, 155], 3.45, 42, -165, "wave"),
  stage(8, [-115, -50, 165], 3.8, 40, 5, "reverse"),
  stage(7, [-15, -155, 140], 3.25, 36, -95, "burst"),
  stage(9, [0, -140, 150], 3.65, 36, -70, "ramp"),

  stage(8, [-145, -50], 3.7, 40, 10, "pendulum"),
  stage(8, [-170, -70, 5], 3.2, 36, 140, "wave"),
  stage(9, [-115, -10], 3.3, 36, -165, "ramp"),
  stage(8, [-165, -90, 0], 3.45, 34, 155, "reverse"),
  stage(9, [-160, -55, 155], 3.35, 34, 0, "pendulum"),

  stage(8, [-105, 5, 170], 3.35, 36, -50, "eclipse", 4),
  stage(9, [-140, -30, 145], 3.15, 34, -85, "wave"),
  stage(9, [-155, -80, 10], 3.25, 32, 155, "burst"),
  stage(9, [-165, -55, 135], 3.05, 32, 5, "pendulum"),
  stage(9, [-155, -80, 0], 3.15, 32, 150, "eclipse", 5),
];
export const rarities = ["Обычный", "Редкий", "Эпический", "Легендарный"];
function skin(
  name: string,
  handle: string,
  guard: string,
  blade: string,
  price: number,
  tier: number,
) {
  return {
    name,
    handle: "#" + handle,
    guard: "#" + guard,
    blade: "#" + blade,
    price,
    tier,
  };
}
// IDs are persistent. Append new entries without reordering.
export const skins = [
  skin("Классика", "182e5d", "ff7055", "ffffff", 0, 0),
  skin("Мята", "005057", "52fbb0", "ccfff8", 3, 0),
  skin("Закат", "582476", "ff96df", "fff19d", 7, 1),
  skin("Коралл", "8d2846", "ffac81", "fff1ea", 4, 0),
  skin("Лимон", "385028", "ffed54", "f7ffba", 5, 0),
  skin("Океан", "002850", "28ceff", "adf2ff", 6, 0),
  skin("Вишня", "470c36", "f3446c", "ffddd9", 8, 1),
  skin("Иней", "173483", "89dfff", "f3fbff", 9, 1),
  skin("Янтарь", "732c12", "ffb22b", "fff3c8", 10, 1),
  skin("Лотос", "4c2b85", "ed94ff", "f9d2fb", 12, 1),
  skin("Плазма", "331756", "e559f6", "80ffff", 15, 2),
  skin("Малахит", "043f38", "22f6af", "98ffd1", 17, 2),
  skin("Лава", "3d1227", "ff4313", "ffbd48", 18, 2),
  skin("Сумерки", "180f47", "7564ff", "deb5ff", 20, 2),
  skin("Сакура", "662355", "ff769d", "fff1fa", 22, 2),
  skin("Феникс", "8e1613", "ffd843", "ff8758", 30, 3),
  skin("Полюс", "071d47", "fff795", "45eeff", 35, 3),
  skin("Корона", "29104d", "f6ac18", "ffe979", 40, 3),
];
export const themes = [
  ["#49c3fc", "#389fe0", "#308bc7"],
  ["#54d6ca", "#30b9bb", "#259ca9"],
  ["#a6a6ff", "#8785ea", "#736ad4"],
  ["#ffb08a", "#ff9277", "#ec7868"],
  ["#9f91e8", "#7866ca", "#6853ae"],
];
