import { Game, step } from "./core";
import { note, type Save } from "./platform";
import { render } from "./render";
import { dailyHit } from "./daily";
interface Session {
  game: Game;
  el: HTMLCanvasElement;
  profile: { current: Save };
  persist: (change: Partial<Save>) => void;
  refresh: () => void;
  pause: () => void;
  play: (input: string) => void;
  setTouch: (touch: boolean) => void;
  shopOpen: () => boolean;
  setCollection: (open: boolean) => void;
}
export function attach({
  game,
  el,
  profile,
  persist,
  refresh,
  pause,
  play,
  setTouch,
  shopOpen,
  setCollection,
}: Session) {
  const ctx = el.getContext("2d")!;
  let drawnSkin = -1;
  let frame = 0,
    last = performance.now(),
    carry = 0,
    dirty = true;
  function resize() {
    const d = Math.min(devicePixelRatio, 2);
    el.width = Math.round(el.clientWidth * d);
    el.height = Math.round(el.clientHeight * d);
    dirty = true;
  }
  function blur() {
    if (!game.paused && (game.mode === "playing" || game.mode === "clear"))
      pause();
    carry = 0;
    last = performance.now();
  }
  function visibility() {
    if (document.hidden) blur();
    last = performance.now();
  }
  function loop(now: number) {
    const delta = Math.max(0, (now - last) / 1000);
    last = now;
    if (delta > 0.5) blur();
    if (!game.paused && game.mode !== "result" && !shopOpen()) {
      carry += Math.min(0.5, delta);
      while (carry >= step) {
        const mode: string = game.mode;
        const { score, earned, warning, stage, bonusAge, combo } = game;
        game.tick();
        carry -= step;
        if (game.score !== score) {
          const { daily, prize } = dailyHit(profile.current.daily, game);
          persist({
            daily,
            best: Math.max(profile.current.best, game.score),
            stars: profile.current.stars + game.earned - earned + prize,
          });
          if (profile.current.sound)
            note(
              game.mode === "clear"
                ? 1046
                : game.lastBonus
                  ? 880
                  : 330 + game.hits * 38 + game.multiplier * 45,
              0.18,
            );
          if (profile.current.sound && game.mode === "clear") {
            note(1318, 0.14, 0.08);
            if (game.boss) note(1568, 0.22, 0.17);
          } else if (
            profile.current.sound &&
            game.lastBonus &&
            game.reward === 2
          )
            note(1320, 0.16, 0.075);
        }
        if (mode !== game.mode && game.mode === "lost" && profile.current.sound)
          note(120, 0.34);
        if (
          mode !== game.mode ||
          combo !== game.combo ||
          score !== game.score ||
          warning !== game.warning ||
          (bonusAge < 0.85 && game.bonusAge >= 0.85) ||
          stage !== game.stage
        )
          refresh();
      }
      dirty = true;
    }
    if (dirty || drawnSkin !== profile.current.skin) {
      render(ctx, game, profile.current.skin, profile.current.reduced);
      drawnSkin = profile.current.skin;
      dirty = false;
    }
    frame = requestAnimationFrame(loop);
  }
  function keyboard(e: KeyboardEvent) {
    if (e.code !== "Space" && e.code !== "Escape") return;
    if (e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.code === "Escape") {
      if (shopOpen()) setCollection(false);
      else pause();
      return;
    }
    if (e.target instanceof HTMLButtonElement || shopOpen()) return;
    e.preventDefault();
    setTouch(false);
    play("keyboard");
  }
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  game.event("game_ready");
  frame = requestAnimationFrame(loop);
  window.addEventListener("keydown", keyboard);
  window.addEventListener("blur", blur);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("keydown", keyboard);
    window.removeEventListener("blur", blur);
    document.removeEventListener("visibilitychange", visibility);
  };
}
