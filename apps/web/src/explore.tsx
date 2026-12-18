import { useEffect, useRef, useState, type RefObject } from "react";
import { species, swatches } from "./wildlife";
import type { game } from "./game";
type Engine = ReturnType<typeof game>;
export function Explore({
  engine,
  large = false,
  open,
}: {
  engine: RefObject<Engine | null>;
  large?: boolean;
  open: (s: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [info, set] = useState<ReturnType<Engine["map"]>>();
  const [note, say] = useState("");
  useEffect(() => {
    const paint = () => {
      if (engine.current && canvas.current && !document.hidden)
        set(engine.current.map(canvas.current, large));
    };
    paint();
    const id = setInterval(paint, large ? 300 : 200);
    return () => clearInterval(id);
  }, [large, engine]);
  const size = large ? 768 : 180;
  const picture = (
    <canvas
      className="atlas"
      width={size}
      height={size}
      ref={canvas}
      onClick={
        large
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              engine.current?.atlas.mark(
                (e.clientX - r.left) / r.width,
                (e.clientY - r.top) / r.height,
              );
              say("");
            }
          : undefined
      }
    />
  );
  const coords = (
    <b>
      {info?.face} {info?.xyz}
      {info?.distance != null && <em> ⚑{info.distance}m</em>}
    </b>
  );
  if (!large)
    return (
      <button
        className="radar"
        aria-label="地図を開く"
        onClick={() => open("探検マップ")}
      >
        {picture}
        {coords}
      </button>
    );
  return (
    <div className="expedition">
      {picture}
      <div>
        {coords}
        <p>
          上が北 ・ 黄色の矢印が現在地
          <br />
          白い丸が復帰地点
        </p>
        <strong>動物を選んで最寄りの生息地へ</strong>
        <div className="legend">
          {info?.animals.map((k) => (
            <button
              key={k}
              onClick={() =>
                say(
                  engine.current?.atlas.locate(k)
                    ? species[k] + "の生息地を指定しました"
                    : "生息地が変わりました",
                )
              }
            >
              <i style={{ background: swatches[k] }} />
              {species[k]}
            </button>
          ))}
        </div>
        <p role="status">{note || "地図をタップして目的地を指定"}</p>
        {info?.distance != null && (
          <button
            onClick={() => {
              engine.current?.atlas.clear();
              say("");
            }}
          >
            目的地を消す
          </button>
        )}
        <button
          onClick={() =>
            say(
              engine.current?.camp()
                ? "この場所を保存しました"
                : "地面に立って設定してください",
            )
          }
        >
          ここを復帰地点にする
        </button>
        <button
          onClick={() => {
            if (engine.current?.respawn()) open("");
            else say("安全な復帰先がありません");
          }}
        >
          復帰地点に戻る
        </button>
      </div>
    </div>
  );
}
