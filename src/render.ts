import {
  Game,
  flight,
  perfectRadius,
  transitionTime,
  comboWindow,
} from "./core";
import { skins } from "./content";
type C = CanvasRenderingContext2D;
const rad = Math.PI / 180;
function circle(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
export function knife(c: C, skin: number) {
  const s = skins[skin];
  c.fillStyle = s.handle;
  c.beginPath();
  c.roundRect(-0.078, 0.46, 0.156, 0.54, 0.078);
  c.fill();
  c.fillStyle = s.blade;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0.091, 0.18);
  c.lineTo(0.091, 0.56);
  c.lineTo(-0.091, 0.56);
  c.lineTo(-0.091, 0.18);
  c.fill();
  c.fillStyle = "#192e5926";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0.091, 0.18);
  c.lineTo(0.091, 0.56);
  c.lineTo(0, 0.56);
  c.fill();
  c.fillStyle = s.guard;
  c.beginPath();
  c.roundRect(-0.2, 0.51, 0.4, 0.095, 0.044);
  c.fill();
  if (s.tier) {
    c.fillStyle = s.guard;
    for (let i = 0; i < s.tier; i++)
      c.fillRect(-0.078, 0.68 + i * 0.092, 0.156, 0.033);
    circle(c, 0, 0.555, 0.057, s.handle);
    circle(c, 0, 0.555, 0.033, s.blade);
  }
  if (s.tier >= 2) {
    c.fillStyle = s.guard;
    c.beginPath();
    c.moveTo(0, 0.15);
    c.lineTo(0.04, 0.38);
    c.lineTo(0, 0.47);
    c.lineTo(-0.04, 0.38);
    c.fill();
  }
  if (s.tier === 3) {
    for (const side of [-1, 1]) {
      c.fillStyle = s.guard;
      c.beginPath();
      c.moveTo(side * 0.19, 0.55);
      c.lineTo(side * 0.19, 0.4);
      c.lineTo(side * 0.08, 0.54);
      c.fill();
    }
    circle(c, 0, 0.94, 0.068, s.guard);
  }
}
function disk(c: C, g: Game) {
  const colors = g.boss ? g.opponent.colors : ["#8e491b", "#e89a40", "#b56425"];
  circle(c, 0, 0, 1, colors[0]);
  circle(c, 0, 0, 0.932, colors[1]);
  for (const r of [0.69, 0.4]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.strokeStyle = colors[2];
    c.lineWidth = 0.029;
    c.stroke();
  }
  circle(c, 0, 0, 0.069, colors[2]);
  if (g.boss) {
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      if (g.chapter % 2) {
        c.fillStyle = g.opponent.colors[0];
        c.fillRect(-0.055, 0.758, 0.11, 0.13);
      } else circle(c, 0, 0.858, 0.045, "#ffb298");
    }
  }
  if (g.bonus) {
    c.beginPath();
    c.arc(
      0,
      0,
      0.968,
      (g.level.center - g.level.arc / 2) * rad,
      (g.level.center + g.level.arc / 2) * rad,
    );
    c.lineWidth = 0.096;
    c.lineCap = "butt";
    c.strokeStyle = "#ffeb37";
    c.stroke();
    c.beginPath();
    c.arc(
      0,
      0,
      0.968,
      (g.level.center - perfectRadius) * rad,
      (g.level.center + perfectRadius) * rad,
    );
    c.strokeStyle = "#fff";
    c.stroke();
    c.save();
    c.rotate(g.level.center * rad);
    c.translate(0.968, 0);
    c.rotate(Math.PI / 4);
    c.fillStyle = "#995316";
    c.fillRect(-0.084, -0.084, 0.168, 0.168);
    c.fillStyle = "#ffef56";
    c.fillRect(-0.058, -0.058, 0.116, 0.116);
    c.restore();
  }
}
function bossFace(c: C, g: Game) {
  circle(c, 0, 0, 0.39, g.opponent.colors[0]);
  if (g.chapter === 4) {
    circle(c, 0, 0, 0.265, "#ffc944");
    circle(c, 0, 0, 0.215, "#211a40");
    circle(
      c,
      0,
      0,
      g.secondHalf ? 0.145 : 0.1,
      g.warning ? "white" : "#ff7055",
    );
    return;
  }
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    c.translate(0.165, -0.04);
    c.rotate([-0.38, 0, -0.7, 0.32][g.chapter]);
    c.fillStyle = g.warning ? "#fff" : g.secondHalf ? "#ff7565" : "#ffe870";
    c.beginPath();
    if (g.chapter === 1) c.arc(0, 0, 0.085, 0, Math.PI * 2);
    else c.roundRect(-0.104, -0.055, 0.208, 0.115, 0.04);
    c.fill();
    c.restore();
  }
  c.strokeStyle = "#ffbaa0";
  c.lineWidth = 0.033;
  c.beginPath();
  c.moveTo(-0.11, 0.165);
  c.lineTo(0, 0.12);
  c.lineTo(0.11, 0.165);
  c.stroke();
}
function impact(c: C, g: Game, skin: number, reduced: boolean) {
  const t = reduced ? 0 : g.transition / transitionTime;
  const a = (g.pins[g.collisionPin] + g.angle) * rad;
  c.save();
  c.translate(Math.cos(a) * 1.23, Math.sin(a) * 1.23);
  c.strokeStyle = "#fff";
  c.lineWidth = 0.075;
  c.beginPath();
  c.arc(0, 0, 0.32 + t * 0.09, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = "#e84239";
  c.lineWidth = 0.045;
  c.stroke();
  c.restore();
  if (!reduced) {
    c.save();
    c.translate(0.72 * t, 1.42 - 0.56 * t + 1.86 * t * t);
    c.rotate(-4 * t);
    c.scale(0.62, 0.62);
    knife(c, skin);
    c.restore();
  }
}
function mounted(c: C, angle: number, skin: number) {
  c.save();
  c.rotate((angle - 90) * rad);
  c.translate(0, 0.916);
  c.scale(0.62, 0.62);
  knife(c, skin);
  c.restore();
}
export function render(c: C, g: Game, skin: number, reduced: boolean) {
  const { width: w, height: h } = c.canvas;
  c.clearRect(0, 0, w, h);
  const result = g.mode === "result",
    wide = w >= 900 * (w / c.canvas.clientWidth) && w / h >= 1.3;
  const short = c.canvas.clientHeight < 500 && w > h;
  const r = result
    ? wide
      ? Math.min(w * 0.156, h * 0.25)
      : Math.min(w * 0.21, h * 0.12)
    : Math.min(w * 0.288, h * (short ? 0.184 : wide ? 0.174 : 0.155));
  const x = result && wide ? w * 0.275 : w / 2,
    y = result
      ? wide
        ? h * 0.5
        : h * 0.2
      : h * (short ? 0.394 : wide ? 0.444 : 0.46);
  if (result && !wide && c.canvas.clientHeight < 600) return;
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  const split = g.mode === "clear" || result;
  const progress = result ? 1 : g.transition / transitionTime;
  if (split) {
    for (const sign of [-1, 1]) {
      c.save();
      c.rotate(-0.43);
      if (result || reduced) c.translate(0, sign * progress * 0.145);
      else {
        c.globalAlpha = Math.min(1, 3 * (1 - progress));
        c.translate(
          -sign * progress * 0.3,
          sign * progress * 0.9 + progress * progress * 0.66,
        );
        c.rotate(sign * progress * 0.48);
      }
      c.beginPath();
      c.rect(-1.3, sign < 0 ? -1.3 : 0, 2.6, 1.3);
      c.clip();
      if (!result) c.rotate(0.43 + g.angle * rad);
      disk(c, g);
      c.restore();
    }
    if (!reduced)
      for (let i = 0; i < 12; i++) {
        c.save();
        const a = i * 2.4;
        const d = result
          ? 1.16 + (i % 3) * 0.105
          : 0.78 + progress * (0.75 + (i % 3) * 0.24);
        if (!result) c.globalAlpha = 1 - progress * progress;
        c.translate(
          Math.cos(a) * d,
          Math.sin(a) * d + (result ? 0 : progress * progress * 0.62),
        );
        c.rotate(i + progress * 5);
        c.fillStyle = i % 2 ? "#ffbf57" : "#b56620";
        c.fillRect(-0.05, -0.036, 0.1, 0.072);
        c.restore();
      }
    if (result) {
      mounted(c, -130, skin);
      mounted(c, 52, skin);
    }
  } else {
    circle(c, 0, 0.045, 1, "#153f6733");
    c.save();
    c.rotate(g.angle * rad);
    const pulse = reduced ? 0 : Math.max(0, 1 - g.hitAge * 6) * 0.035;
    c.scale(1 + pulse, 1 + pulse);
    disk(c, g);
    for (const a of g.pins) mounted(c, a, skin);
    c.restore();
    if (g.boss) bossFace(c, g);
    if (g.mode === "playing" && g.combo >= 2) {
      c.beginPath();
      c.arc(
        0,
        0,
        0.51,
        -Math.PI / 2,
        Math.PI * 2 * (1 - Math.min(g.hitAge / comboWindow, 1)) - Math.PI / 2,
      );
      c.lineWidth = 0.04;
      c.strokeStyle = g.multiplier > 1 ? "#ffed56" : "#ffffffaa";
      c.stroke();
    }
    if (g.mode === "lost") {
      impact(c, g, skin, reduced);
    } else {
      const t = g.shot ? 1 - g.shot / flight : 0;
      const start = ((short ? 0.7 : wide ? 0.727 : 0.71) * h - y) / r;
      c.save();
      c.translate(0, start + (1 - start) * t);
      if (t > 0 && !reduced) {
        const trail = c.createLinearGradient(0, 0.52, 0, 1.52);
        trail.addColorStop(0, skins[skin].blade + "aa");
        trail.addColorStop(1, "#ffffff00");
        c.fillStyle = trail;
        c.fillRect(-0.072, 0.52, 0.144, 1);
      }
      const size = 0.86 - 0.24 * t;
      c.scale(size, size);
      knife(c, skin);
      c.restore();
    }
    if (g.mode !== "lost" && g.hitAge < 0.42 && !reduced) {
      const t = g.hitAge / 0.42;
      c.globalAlpha = 1 - t;
      for (let i = 0; i < 8; i++) {
        const a = i * 0.83;
        circle(
          c,
          Math.cos(a) * t * 0.55,
          1 + Math.sin(a) * t * 0.45,
          0.032,
          g.lastBonus ? "#ffe849" : "white",
        );
      }
      c.scale(0.01, 0.01);
      c.font = "900 24px system-ui";
      c.fillStyle = g.lastBonus ? "#fff04b" : "white";
      c.fillText("+" + g.points, 28, 112 - t * 42);
    }
  }
  c.restore();
  if (!reduced && g.bonusAge < 0.42 && !result) {
    const t = g.bonusAge / 0.42;
    c.save();
    c.translate(
      x + (w * 0.94 - x) * t,
      (y + r) * (1 - t) + h * 0.06 * t - r * Math.sin(t * Math.PI),
    );
    c.font = "900 " + Math.round(r * 0.32) + "px Arial";
    c.textAlign = "center";
    c.fillStyle = "#ffe849";
    c.strokeStyle = "#955918";
    c.lineWidth = r * 0.025;
    const label = g.reward === 2 ? "✦✦" : "✦";
    c.strokeText(label, 0, 0);
    c.fillText(label, 0, 0);
    c.restore();
  }
}
