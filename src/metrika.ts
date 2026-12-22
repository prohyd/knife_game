import { disabled, metrika, type Analytics } from "./analytics";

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

export function enableMetrika(): Analytics {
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
