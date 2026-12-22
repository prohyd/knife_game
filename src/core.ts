import { levels, bosses, chapterSize } from "./content";
export const comboWindow = 1.35;
import type { GameEvent } from "./analytics";
export const step = 1 / 120,
  flight = 0.16,
  transitionTime = 0.45,
  perfectRadius = 6,
  threshold = 15,
  warningTime = 0.9;
export const distance = (a: number, b: number) =>
  Math.abs(((((a - b) % 360) + 540) % 360) - 180);
export type Mode = "ready" | "playing" | "clear" | "lost" | "result";
export class Game {
  mode: Mode = "ready";
  paused = false;
  stage = 1;
  score = 0;
  combo = 0;
  bestCombo = 0;
  points = 0;
  earned = 0;
  elapsed = 0;
  time = 0;
  angle = 0;
  speed = 90;
  phase = 0;
  nextChange = 15;
  hitAge = 10;
  lastBonus = false;
  reward = 0;
  bonusAge = 10;
  perfects = 0;
  collisionPin = -1;
  transition = 0;
  shot = 0;
  hits = 0;
  bonus = true;
  pins: number[] = [];
  constructor(private track: (event: GameEvent) => void = () => {}) {}
  get index() {
    return (this.stage - 1) % levels.length;
  }
  get level() {
    return levels[this.index];
  }
  get boss() {
    return this.position === chapterSize - 1;
  }
  get chapter() {
    return Math.floor(this.index / chapterSize);
  }
  get position() {
    return this.index % chapterSize;
  }
  get opponent() {
    return bosses[this.chapter];
  }
  get secondHalf() {
    return this.hits >= Math.ceil(this.level.throws / 2);
  }
  get multiplier() {
    return Math.min(4, 1 + Math.floor(this.combo / 3));
  }
  get left() {
    return this.level.throws - this.hits;
  }
  get warning() {
    return (
      this.mode === "playing" &&
      this.nextChange - this.time <= warningTime + 1e-8
    );
  }
  get velocity() {
    return (
      (360 / this.level.period) *
      Math.min(1.2, 1 + 0.05 * Math.floor((this.stage - 1) / levels.length))
    );
  }
  event(name: GameEvent["name"], detail?: string) {
    this.track({
      name,
      detail,
      stage: this.stage,
      score: this.score,
      activeMs: Math.round(this.elapsed * 1000),
      stageMs: Math.round(this.time * 1000),
      hits: this.hits,
    });
  }
  private prepare() {
    this.hits = this.phase = this.time = this.angle = this.transition = 0;
    this.nextChange =
      this.level.motion === "pendulum"
        ? 4
        : this.level.motion === "reverse"
          ? 5
          : 15;
    this.combo = this.points = 0;
    this.speed = this.velocity;
    this.hitAge = 10;
    this.bonusAge = 10;
    this.reward = 0;
    this.lastBonus = false;
    this.collisionPin = -1;
    this.pins = [...this.level.obstacles];
    this.bonus = true;
    this.mode = "playing";
    this.event("stage_start");
  }
  quit() {
    if (this.mode === "playing") this.event("stage_end", "quit");
    this.event("run_end", "quit");
    Object.assign(this, new Game(this.track));
  }
  start(source: string) {
    this.score = this.elapsed = this.earned = this.perfects = 0;
    this.bestCombo = 0;
    this.stage = 1;
    this.hits = this.time = this.shot = 0;
    this.paused = false;
    this.event("run_start", source);
    this.prepare();
  }
  fire(source = "pointer") {
    if (this.paused || this.shot) return;
    if (this.mode === "ready") {
      const angle = this.angle;
      this.start(source);
      this.angle = angle;
    }
    if (this.mode === "playing") this.shot = flight;
  }
  tick() {
    if (this.paused || this.mode === "result") return;
    if (this.mode === "ready") {
      this.angle = (this.angle + 90 * step) % 360;
      return;
    }
    this.elapsed += step;
    this.hitAge += step;
    this.bonusAge += step;
    if (this.mode !== "playing") {
      this.transition += step;
      if (this.transition >= transitionTime) {
        if (this.mode === "lost") this.mode = "result";
        else {
          this.stage++;
          this.prepare();
        }
      }
      return;
    }
    this.time += step;
    if (!this.shot) this.changePhaseIfDue();
    if (this.hitAge > comboWindow + 1e-8) this.combo = 0;
    const target = this.velocity * this.rhythm() * (this.phase % 2 ? -1 : 1);
    this.speed += (target - this.speed) * step * 6;
    this.angle = (this.angle + this.speed * step) % 360;
    if (!this.shot) return;
    const before = this.shot;
    this.shot = Math.max(0, before - step);
    if (!this.shot) {
      this.contact(90 - this.angle + this.speed * (step - before));
      // Resolve a pending reversal before another input can start a flight.
      if (this.mode === "playing") this.changePhaseIfDue();
    }
  }
  private rhythm() {
    switch (this.level.motion) {
      case "wave":
        return 1 + 0.28 * Math.sin(this.time * 2);
      case "burst":
        return this.time % 2.6 < 1.6 ? 0.66 : 1.42;
      case "ramp":
        return 0.76 + (0.62 * this.hits) / this.level.throws;
      case "eclipse":
        return this.secondHalf ? 1.08 + 0.36 * Math.sin(this.time * 3.4) : 0.88;
      default:
        return 1;
    }
  }
  private changePhaseIfDue() {
    if (this.time < this.nextChange) return;
    this.phase++;
    this.nextChange = this.time + (this.level.motion === "pendulum" ? 4 : 15);
    this.event("phase_change");
  }
  private contact(local: number) {
    this.collisionPin = this.pins.findIndex(
      (pin) => distance(pin, local) + 1e-8 < threshold,
    );
    if (this.collisionPin !== -1) {
      this.mode = "lost";
      this.event("stage_end", "collision");
      this.event("run_end", "collision");
      return;
    }
    this.pins.push(local);
    this.hits++;
    this.combo++;
    this.bestCombo = Math.max(this.combo, this.bestCombo);
    this.hitAge = 0;
    const offset = distance(local, this.level.center);
    this.lastBonus = this.bonus && offset <= this.level.arc / 2;
    this.points = this.multiplier + (this.lastBonus ? 2 : 0);
    this.score += this.points;
    if (this.stage === 1 && this.hits === 1) this.event("first_hit");
    if (this.lastBonus) {
      this.bonus = false;
      this.bonusAge = 0;
      this.reward = offset <= perfectRadius ? 2 : 1;
      if (this.reward === 2) this.perfects++;
      this.earned += this.reward;
      this.event("bonus_hit", this.reward === 2 ? "perfect" : "regular");
    }
    if (
      ((this.boss && this.chapter === 0) || this.level.motion === "eclipse") &&
      this.hits === Math.ceil(this.level.throws / 2)
    )
      this.nextChange = Math.min(this.nextChange, this.time + warningTime);
    if (!this.left) {
      if (this.boss) this.earned += 2;
      this.mode = "clear";
      this.event("stage_end", "clear");
    }
  }
}
