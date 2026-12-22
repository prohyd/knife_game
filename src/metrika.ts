import {
  createTracker,
  disabled,
  metrika,
  type Analytics,
  type GameEvent,
} from "./analytics";

const counter = 115273501;
const src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
type Ym = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global {
  interface Window {
    ym?: Ym;
  }
}

export const onGameSite =
  location.origin === "https://prohyd.github.io" &&
  location.pathname.startsWith("/knife_game/");

function enableMetrika(): Analytics {
  if (!onGameSite) return disabled;
  try {
    // Queue early goals until the asynchronous tag replaces window.ym.
    const queue: Ym = (...args) => (queue.a ??= []).push(args);
    queue.l = Date.now();
    window.ym ??= queue;
    if (!Array.from(document.scripts).some((script) => script.src === src)) {
      const script = document.createElement("script");
      script.async = true;
      script.src = src;
      script.onerror = () => {
        if (window.ym === queue) delete window.ym;
      };
      document.head.append(script);
    }
    window.ym(counter, "init", {
      webvisor: false,
      clickmap: false,
      trackLinks: false,
      accurateTrackBounce: true,
      url: location.origin + location.pathname,
      referrer: "",
    });
    return metrika(counter, (...args) => window.ym?.(...args));
  } catch {
    return disabled;
  }
}

const preference = "arcade.metrika.off";

export function createMetrics() {
  let enabled = false;
  try {
    enabled = onGameSite && localStorage.getItem(preference) !== "1";
  } catch {
    // Keep tracking off if a previous opt-out cannot be read.
  }
  let send: ReturnType<typeof createTracker> | undefined;
  let ready: GameEvent | undefined;

  function start() {
    if (!enabled || send || !ready) return;
    send = createTracker(enableMetrika());
    send(ready);
    ready = undefined;
  }
  function track(event: GameEvent) {
    if (!enabled) return;
    if (event.name === "game_ready") {
      if (!send) ready = event;
      return;
    }
    if (event.name === "run_start") start();
    send?.(event);
  }
  function setEnabled(value: boolean) {
    enabled = onGameSite && value;
    try {
      if (enabled) localStorage.removeItem(preference);
      else localStorage.setItem(preference, "1");
    } catch {
      // The preference still applies to the current page.
    }
    if (!enabled) {
      ready = undefined;
      send = undefined;
      try {
        window.ym?.(counter, "destruct");
      } catch {
        // A blocked tag must not interrupt the game.
      }
    }
  }
  return {
    track,
    start,
    setEnabled,
    get enabled() {
      return enabled;
    },
  };
}
