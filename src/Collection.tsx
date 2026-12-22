import { useEffect, useRef, useState } from "react";
import { skins, rarities } from "./content";
import { knife } from "./render";
import type { Save } from "./platform";
import { task, dailyPrize, readDaily, type Daily } from "./daily";

export function DailyStatus({ value }: { value: Daily }) {
  const { day, progress } = readDaily(value);
  const { title, goal } = task(day);
  return (
    <div className="daily">
      {progress === goal
        ? "Сегодня выполнено ✓"
        : title + " · " + progress + "/" + goal}{" "}
      <em>+{dailyPrize} ★</em>
    </div>
  );
}

function Preview({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 160, 160);
    ctx.translate(80, 80);
    ctx.rotate(Math.PI / 4);
    ctx.scale(148, 148);
    ctx.translate(0, -0.5);
    knife(ctx, id);
  }, [id]);
  return <canvas aria-hidden="true" ref={ref} width={160} height={160} />;
}
type GalleryProps = {
  save: Save;
  close: () => void;
  select: (id: number) => void;
};
export function Collection({ save, close, select }: GalleryProps) {
  const [id, preview] = useState(save.skin);
  const item = skins[id],
    owned = save.owned.includes(id),
    equipped = save.skin === id;
  return (
    <section
      className="overlay gallery"
      data-shop
      role="dialog"
      aria-label="Коллекция"
    >
      <header>
        <button onClick={close}>Назад</button>
        <h1>Коллекция</h1>
        <span>✦ {save.stars}</span>
      </header>
      <DailyStatus value={save.daily} />
      <div className="catalog">
        {skins.map((s, i) => (
          <button
            key={i}
            className={"tier" + s.tier}
            aria-pressed={i === id}
            onClick={() => preview(i)}
          >
            <Preview id={i} />
            {s.name}
            <small>
              {save.skin === i
                ? "✓ Выбран"
                : save.owned.includes(i)
                  ? "Открыт"
                  : s.price + " ★"}
            </small>
          </button>
        ))}
      </div>
      <footer>
        <div>
          {item.name}
          <small>
            {rarities[item.tier]} · {save.owned.length}/{skins.length}
          </small>
        </div>
        <button
          className="primary"
          disabled={equipped || (!owned && item.price > save.stars)}
          onClick={() => select(id)}
        >
          {equipped
            ? "Выбран"
            : owned
              ? "Выбрать"
              : item.price > save.stars
                ? "Нужно " + item.price + " ★"
                : "Купить за " + item.price + " ★"}
        </button>
      </footer>
    </section>
  );
}
