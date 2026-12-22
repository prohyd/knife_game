import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Game } from "./core";
import { themes, skins, chapterSize } from "./content";
import { createTracker, disabled, type Analytics } from "./analytics";
import { enableMetrika, onGameSite } from "./metrika";
import { attach } from "./session";
import {
  key,
  defaults,
  choose,
  decode,
  enableAudio,
  note,
  type Save,
} from "./platform";
import "./style.css";
import { Collection, DailyStatus } from "./Collection";
import { dailyPrize, task } from "./daily";

function load() {
  try {
    return decode(localStorage.getItem(key));
  } catch {
    return defaults;
  }
}
function Start() {
  const [adapter, setAdapter] = useState<Analytics | null>(
    onGameSite ? null : disabled,
  );
  if (adapter) return <App adapter={adapter} />;
  return (
    <main className="consent">
      <section>
        <h1>Поможешь улучшить игру?</h1>
        <p>
          С твоего разрешения Яндекс Метрика соберёт данные о визите,
          устройстве, бросках, счёте и времени игры. Так мы узнаем, где игрокам
          сложно.
        </p>
        <p>
          Выбор действует до перезагрузки страницы. Все режимы доступны и без
          статистики.
        </p>
        <button onClick={() => setAdapter(enableMetrika())}>
          Разрешить статистику
        </button>
        <button onClick={() => setAdapter(disabled)}>
          Играть без статистики
        </button>
      </section>
    </main>
  );
}
function App({ adapter }: { adapter: Analytics }) {
  const [game] = useState(() => new Game(createTracker(adapter)));
  const canvas = useRef<HTMLCanvasElement>(null);
  const [save, setSave] = useState(load);
  const profile = useRef(save);
  const previousBest = useRef(save.best);
  const [offline, setOffline] = useState(false);
  const [dailyWon, setDailyWon] = useState(false);
  const [collection, showCollection] = useState(false);
  const shop = useRef(false);
  function setCollection(open: boolean) {
    shop.current = open;
    showCollection(open);
  }
  const [touch, setTouch] = useState(matchMedia("(pointer:coarse)").matches);
  const [, update] = useState(0);
  const refresh = () => update((v) => v + 1);
  function persist(data: Partial<Save>) {
    if (
      data.daily &&
      data.daily.progress === task(data.daily.day).goal &&
      (data.daily.day !== profile.current.daily.day ||
        data.daily.progress !== profile.current.daily.progress)
    )
      setDailyWon(true);
    const next = { ...profile.current, ...data };
    profile.current = next;
    setSave(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setOffline(true);
    }
  }
  function play(input: string) {
    if (game.paused) return;
    if (game.mode === "ready" || game.mode === "result") {
      setDailyWon(false);
      previousBest.current = profile.current.best;
    }
    if (profile.current.sound) enableAudio();
    if (game.mode === "result") game.start("retry");
    game.fire(input);
    refresh();
  }
  function pause() {
    if (game.mode === "result" || game.mode === "lost") return;
    game.paused = !game.paused;
    refresh();
  }
  useEffect(() => {
    return attach({
      game,
      el: canvas.current!,
      profile,
      persist,
      refresh,
      pause,
      play,
      setTouch,
      shopOpen: () => shop.current,
      setCollection,
    });
  }, [game]);
  useEffect(() => {
    const timer = setInterval(() => {
      refresh();
    }, 60000);
    return () => clearInterval(timer);
  }, []);
  const result = game.mode === "result";
  const [sky, hill, near] =
    themes[game.boss ? (game.chapter + 4) % 5 : game.chapter];
  const hint = touch ? "Коснись экрана" : "Клик или пробел";
  return (
    <main
      style={{ backgroundColor: sky }}
      className={save.reduced ? "quiet" : ""}
      onClick={(e) => {
        if (e.target instanceof Element) e.target.closest("button")?.blur();
      }}
    >
      <svg
        className="sky"
        viewBox="0 0 1000 500"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill={hill}
          d="M0 430 Q65 391 220 432 T510 447 T778 427 T1000 431 V500 H0Z"
        />
        <path
          fill={near}
          d="M0 450 Q84 473 202 447 T470 463 T750 455 T1000 459 V500 H0Z"
        />
      </svg>
      <i className="cloud" />
      <i className="cloud second" />
      <i className="cloud third" />
      <canvas
        ref={canvas}
        aria-label="Игровое поле. Для броска нажмите пробел"
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0 && !result && !game.paused) {
            setTouch(e.pointerType !== "mouse");
            play(e.pointerType);
          }
        }}
      />
      {!collection && !game.paused && (
        <>
          <div className="tools">
            {!result && (
              <button aria-label="Пауза" onClick={pause}>
                <svg viewBox="0 0 32 32">
                  <rect width="32" height="32" rx="8" />
                  <path
                    stroke="white"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    d="M11 10V22 M21 10V22"
                  />
                </svg>
              </button>
            )}
            <button
              aria-label="Звук"
              aria-pressed={save.sound}
              onClick={() => {
                if (!save.sound) {
                  enableAudio();
                  note(600);
                }
                persist({ sound: !save.sound });
              }}
            >
              <svg viewBox="0 0 32 32">
                <path d="M2 12H8L17 4V28L8 20H2Z" />
                <path
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                  d={
                    save.sound
                      ? "M21 11Q26 16 21 21M26 7Q34 16 26 25"
                      : "M22 12L30 20M22 20L30 12"
                  }
                />
              </svg>
            </button>
          </div>
          {game.mode === "ready" ? (
            <button
              className="bank open"
              aria-label="Коллекция"
              onClick={() => setCollection(true)}
            >
              <span>✦</span>
              {save.stars} <small>＋</small>
            </button>
          ) : (
            <div className="bank">
              <span>✦</span>
              {save.stars}
            </div>
          )}
          {!result ? (
            <div className={game.mode === "ready" ? "hud ready" : "hud"}>
              {game.mode === "ready" && <DailyStatus value={save.daily} />}
              <div className="score">
                <strong>
                  {game.boss
                    ? game.opponent.name.toUpperCase() + " · "
                    : "ЭТАП "}
                  {game.stage}
                </strong>
                <b key={game.score} className={game.score ? "bump" : ""}>
                  {game.score}
                </b>
              </div>
              <div
                className="route"
                aria-label={
                  "Этапов до босса: " + (chapterSize - 1 - game.position)
                }
              >
                {Array.from({ length: chapterSize }, (_, i) => (
                  <span key={i} className={i <= game.position ? "active" : ""}>
                    {i === chapterSize - 1 ? "♛" : ""}
                  </span>
                ))}
              </div>
              <div
                className="dots"
                aria-label={"Осталось бросков: " + game.left}
              >
                {Array.from({ length: game.level.throws }, (_, i) => (
                  <i key={i} className={i < game.left ? "full" : ""} />
                ))}
              </div>
              {dailyWon && (
                <div className="daily-toast" role="status">
                  Задание дня +{dailyPrize} ★
                </div>
              )}
              {(game.mode === "playing" || game.mode === "clear") &&
                game.combo >= 3 && (
                  <div key={game.combo} className="combo bump">
                    ×{game.multiplier} <small>Комбо {game.combo}</small>
                  </div>
                )}
              <div className="hint" aria-live="polite">
                {game.mode === "lost"
                  ? "Столкновение!"
                  : game.mode === "clear"
                    ? game.boss
                      ? "Босс побеждён! +2 ★"
                      : game.position === chapterSize - 2
                        ? "Дальше босс!"
                        : "Отлично!"
                    : game.warning
                      ? game.phase % 2
                        ? "↻ Разворот"
                        : "↺ Разворот"
                      : game.mode === "ready"
                        ? hint
                        : game.bonusAge < 0.85
                          ? game.reward === 2
                            ? "Точно! +2 ★"
                            : "+1 ★"
                          : game.boss
                            ? game.opponent.hint
                            : game.stage === 1 && game.bonus
                              ? "Дуга +1 ★ · Ромб +2 ★"
                              : ""}
              </div>
            </div>
          ) : (
            <section className="result">
              <strong>ЭТАП {game.stage}</strong>
              <b>{game.score}</b>
              <div>
                {game.score > previousBest.current
                  ? "Новый рекорд!"
                  : "Рекорд " + save.best}{" "}
                · +{game.earned + (dailyWon ? dailyPrize : 0)} ★
              </div>
              {game.perfects > 0 && (
                <small>Точных попаданий: {game.perfects}</small>
              )}
              {game.bestCombo >= 3 && (
                <small>Лучшая серия · {game.bestCombo}</small>
              )}
              <DailyStatus value={save.daily} />
              <button className="primary" onClick={() => play("retry")}>
                ↻ Ещё раз
              </button>
              <button className="text" onClick={() => setCollection(true)}>
                Коллекция
              </button>
              {!touch && <small>Пробел для повтора</small>}
            </section>
          )}
        </>
      )}
      {game.paused && (
        <section className="overlay">
          <h1>Пауза</h1>
          <DailyStatus value={save.daily} />
          <small>Комбо ×2 с третьего попадания. Интервал до 1,35 с.</small>
          <button className="primary" onClick={pause}>
            Продолжить
          </button>
          <button
            className="text"
            onClick={() => persist({ reduced: !save.reduced })}
          >
            Эффекты · {save.reduced ? "минимум" : "все"}
          </button>
          <button
            className="text"
            onClick={() => {
              if (game.mode === "ready") {
                pause();
                return;
              }
              if (confirm("Завершить забег?")) {
                game.quit();
                refresh();
              }
            }}
          >
            {game.mode === "ready" ? "Назад" : "Выйти"}
          </button>
        </section>
      )}
      {collection && (
        <Collection
          save={save}
          close={() => setCollection(false)}
          select={(i) => {
            const next = choose(save, i);
            if (next.owned.length !== save.owned.length)
              game.event("skin_unlock", skins[i].name);
            persist(next);
          }}
        />
      )}{" "}
      {offline && (
        <small className="error">
          Прогресс сохранится только до закрытия страницы
        </small>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Start />);
