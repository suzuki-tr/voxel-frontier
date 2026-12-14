import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  Plus,
  Settings2,
  Users,
  UserPlus,
  ArrowUp,
  ArrowDown,
  Pickaxe,
  Box,
  Grid2X2,
  X,
  Copy,
  Feather,
  Share2,
  Globe2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { game } from "./game";
import { labels, palette } from "./render";
import "./style.css";

function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
const query = new URLSearchParams(location.search).get("island");
const room =
  query?.match(/^[a-z0-9]{8,32}$/)?.[0] || localStorage.island || newId();
history.replaceState(null, "", "?island=" + room);
localStorage.island = room;
const recent = Array.from(
  new Set<string>([room, ...JSON.parse(localStorage.recent || "[]")]),
).slice(0, 12);
localStorage.recent = JSON.stringify(recent);
function title(id: string) {
  return (
    ["こもれび", "朝凪", "しらかば", "星降り", "風待ち", "虹色"][
      id.charCodeAt(2) % 6
    ] + "島"
  );
}
function Block({ id }: { id: number }) {
  return (
    <svg viewBox="0 0 40 42" className="block">
      <path fill={palette[id]} d="M20 1 39 11V31L20 41 1 31V11Z" />
      {id === 1 && <path fill="#a97049" d="M1 17 20 27 39 17V31L20 41 1 31Z" />}
      <path fill="#fff4" d="M20 1 39 11 20 21 1 11Z" />
      <path fill="#14133044" d="M39 11 20 21V41L39 31Z" />
      <path
        fill="#35214230"
        d="M5 19l5 3v4l-5-3zM26 23l6-3v5l-6 3zM12 29l4 2v4l-4-2z"
      />
      <path fill="#fff5" d="M12 10l6-3 5 3-6 3z" />
    </svg>
  );
}
type Engine = ReturnType<typeof game>;
const touch = matchMedia("(any-pointer:coarse)").matches;
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<Engine | null>(null);
  const [message, status] = useState("接続中…"),
    [num, count] = useState(1),
    [modal, open] = useState(""),
    [slot, select] = useState(0),
    [blocks, setBlocks] = useState([1, 3, 4, 7, 5, 6, 11, 14]),
    [fly, setFly] = useState(false),
    [copied, copy] = useState(false);
  const [low, power] = useState(false),
    [left, swap] = useState(false),
    [sensitivity, sens] = useState(1);
  const stick = useRef<HTMLSpanElement>(null),
    last = useRef(0);
  const active = useRef<number | null>(null);
  const toggle = () => setFly((v) => !v);
  useEffect(() => {
    try {
      engine.current = game(canvas.current!, room, status, count);
    } catch {
      status("WebGL2 対応のブラウザで開いてください");
    }
  }, []);
  useEffect(() => {
    const g = engine.current;
    if (!g) return;
    Object.assign(g.input, {
      paused: !!modal,
      block: blocks[slot],
      fly,
      low,
      sensitivity,
    });
    g.resize();
    if (modal) {
      g.keys.clear();
      document.exitPointerLock?.();
    }
    function key(e: KeyboardEvent) {
      if (e.code === "Escape") open("");
      if (modal || e.repeat) return;
      g!.keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        g!.jump();
      }
      if (e.code === "KeyF") toggle();
      if (e.code === "KeyE") open("ブロック");
      if (+e.key >= 1 && +e.key <= 8) select(+e.key - 1);
    }
    const up = (e: KeyboardEvent) => g.keys.delete(e.code);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
    };
  }, [modal, blocks, slot, fly, low, sensitivity]);
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const m = Math.max(32, Math.hypot(dx, dy));
    stick.current!.style.transform =
      "translate(" + (dx * 31) / m + "px," + (dy * 31) / m + "px)";
    Object.assign(engine.current!.input, { x: dx / m, y: dy / m });
  }
  function capture(e: PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  const prev = useRef([0, 0]);
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (active.current !== null) return;
    if (e.pointerType === "mouse" && document.pointerLockElement) {
      engine.current?.edit(e.button === 2);
      return;
    }
    capture(e);
    active.current = e.pointerId;
    prev.current = [e.clientX, e.clientY];
    if (e.pointerType === "mouse" && !touch)
      canvas.current?.requestPointerLock?.()?.catch(() => {});
  }
  const repeat = useRef(0);
  function action(place: boolean) {
    return {
      onPointerDown: (e: PointerEvent) => {
        capture(e);
        engine.current?.edit(place);
        clearInterval(repeat.current);
        repeat.current = window.setInterval(
          () => engine.current?.edit(place),
          280,
        );
      },
      onLostPointerCapture: () => clearInterval(repeat.current),
    };
  }
  const share = location.href;
  return (
    <div
      className={left ? "left" : ""}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={(e) => {
          if (document.pointerLockElement)
            engine.current?.look(e.movementX, e.movementY);
          else if (active.current === e.pointerId) {
            engine.current?.look(
              e.clientX - prev.current[0],
              e.clientY - prev.current[1],
            );
            prev.current = [e.clientX, e.clientY];
          }
        }}
        onLostPointerCapture={() => (active.current = null)}
        onPointerUp={() => (active.current = null)}
        onWheel={(e) => select((slot + (e.deltaY > 0 ? 1 : 7)) % 8)}
      />
      <header>
        <button className="world" onClick={() => open("ワールド")}>
          <Block id={1} />
          <span>
            Voxel Frontier
            <small>
              {title(room)} ・ {room.slice(0, 4)}
            </small>
          </span>
        </button>
        <div className="spacer" />
        <div className="users">
          <Users size={18} />
          {num}/8
        </div>
        <button
          className="invite"
          onClick={() => {
            open("友達を招待");
            copy(false);
          }}
        >
          <UserPlus size={19} />
          招待
        </button>
        <button aria-label="設定" onClick={() => open("設定")}>
          <Settings2 />
        </button>
      </header>
      <div className="cross">+</div>
      {message && <aside>{message}</aside>}
      {touch && (
        <button
          className="stick"
          aria-label="移動"
          onPointerDown={(e) => {
            capture(e);
            move(e);
          }}
          onPointerMove={move}
          onLostPointerCapture={() => {
            Object.assign(engine.current!.input, { x: 0, y: 0 });
            stick.current!.style.transform = "";
          }}
        >
          <span ref={stick} />
        </button>
      )}
      <div className="actions">
        <button
          aria-label="飛行"
          className={fly ? "active" : ""}
          onClick={toggle}
        >
          <Feather size={20} />
        </button>
        {fly && (
          <button
            aria-label="下降"
            onPointerDown={(e) => {
              capture(e);
              engine.current!.input.down = true;
            }}
            onLostPointerCapture={() => (engine.current!.input.down = false)}
          >
            <ArrowDown />
          </button>
        )}
        <button
          aria-label="ジャンプ"
          onPointerDown={(e) => {
            capture(e);
            const g = engine.current!;
            g.jump();
            g.input.up = true;
            if (performance.now() - last.current < 300) toggle();
            last.current = performance.now();
          }}
          onLostPointerCapture={() => (engine.current!.input.up = false)}
        >
          <ArrowUp />
        </button>
        <button {...action(false)}>
          <Pickaxe />
          壊す
        </button>
        <button {...action(true)}>
          <Box />
          置く
        </button>
      </div>
      <footer>
        <b>{labels[blocks[slot]]}</b>
        {blocks.map((id, i) => (
          <button
            key={i}
            aria-label={labels[id]}
            className={i === slot ? "active" : ""}
            onClick={() => select(i)}
          >
            <Block id={id} />
            <small>{i + 1}</small>
          </button>
        ))}
        <button aria-label="ブロック一覧" onClick={() => open("ブロック")}>
          <Grid2X2 />
        </button>
      </footer>
      {!touch && (
        <div className="hint">
          WASD 移動　 Space ジャンプ　 F 飛行　 E ブロック
        </div>
      )}
      {modal && (
        <div className="overlay" onClick={() => open("")}>
          <section role="dialog" onClick={(e) => e.stopPropagation()}>
            <h2>
              {modal}
              <button aria-label="閉じる" onClick={() => open("")}>
                <X />
              </button>
            </h2>
            {modal === "ブロック" && (
              <div className="grid">
                {labels.slice(1).map((name, i) => (
                  <button
                    key={name}
                    onClick={() => {
                      setBlocks(blocks.map((b, j) => (slot === j ? i + 1 : b)));
                      open("");
                    }}
                  >
                    <Block id={i + 1} />
                    {name}
                  </button>
                ))}
              </div>
            )}
            {modal === "設定" && (
              <>
                <label>
                  省電力モード
                  <input
                    type="checkbox"
                    checked={low}
                    onChange={() => power(!low)}
                  />
                </label>
                <label>
                  左右の操作を入れ替え
                  <input
                    type="checkbox"
                    checked={left}
                    onChange={() => swap(!left)}
                  />
                </label>
                <label>
                  視点感度
                  <input
                    type="range"
                    min=".3"
                    max="2"
                    step=".1"
                    value={sensitivity}
                    onChange={(e) => sens(+e.target.value)}
                  />
                </label>
                <p>
                  画面をドラッグして見回し、中央の ＋
                  で狙います。羽根で飛行、矢印で上下、壊す・置くは長押しで連続操作できます。
                </p>
                <p>
                  PC
                  は画面クリックで視点を固定し、左クリックで破壊、右クリックで設置。Esc
                  で解除、飛行中は Shift で下降します。
                </p>
                <button onClick={() => location.reload()}>
                  出発地点に戻る
                </button>
              </>
            )}
            {modal === "友達を招待" && (
              <>
                <QRCodeSVG value={share} size={154} marginSize={2} />
                <p>リンクを知っている人は誰でもこの島を編集できます。</p>
                <input
                  readOnly
                  value={share}
                  onFocus={(e) => e.target.select()}
                />
                <nav>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(share);
                        copy(true);
                      } catch {
                        document.querySelector("input")?.select();
                      }
                    }}
                  >
                    <Copy />
                    {copied ? "コピーしました" : "コピー"}
                  </button>
                  {typeof navigator.share === "function" && (
                    <button
                      onClick={() =>
                        navigator.share({ url: share }).catch(() => {})
                      }
                    >
                      <Share2 />
                      共有
                    </button>
                  )}
                </nav>
              </>
            )}
            {modal === "ワールド" && (
              <>
                <button
                  onClick={() => (location.search = "?island=" + newId())}
                >
                  <Plus />
                  新しい島を作る
                </button>
                <p>最近の島 ・ 編集は自動保存されます</p>
                {recent.map((id) => (
                  <a href={"?island=" + id} key={id}>
                    <Globe2 size={18} />
                    {title(id)}　{id.slice(0, 8)}{" "}
                    {id === room ? "・現在地" : ""}
                  </a>
                ))}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
