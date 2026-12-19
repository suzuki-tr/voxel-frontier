import { produce, seed } from "./farm";
import { Explore } from "./explore";
import { Mini } from "./mini";
import { Undo2, Redo2, Star } from "lucide-react";
import { Community } from "./community";
import {
  skins,
  managed,
  type Social,
  type Command,
} from "../../../packages/protocol/social";
import { MessagesSquare, Camera } from "lucide-react";
import { catalog, glass } from "./blocks";
import { useSyncExternalStore } from "react";
import { unlock, musicVolume, subscribe, title as musicTitle } from "./sound";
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

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
const newId = () => "v7" + randomId();
const query = new URLSearchParams(location.search).get("island");
const room =
  query?.match(/^[a-z0-9]{8,32}$/)?.[0] || localStorage.island || newId();
const identity = (localStorage["identity:" + room] ??= randomId() + randomId());
history.replaceState(null, "", "?island=" + room);
localStorage.island = room;
const recent = Array.from(
  new Set<string>([room, ...JSON.parse(localStorage.recent || "[]")]),
).slice(0, 12);
localStorage.recent = JSON.stringify(recent);
function title(id: string) {
  if (localStorage["title:" + id]) return localStorage["title:" + id];
  if (id.startsWith("wild1")) return "探検の島";
  if (id.startsWith("flat")) return "平坦な島";
  return (
    ["こもれび", "朝凪", "しらかば", "星降り", "風待ち", "虹色"][
      id.charCodeAt(2) % 6
    ] + "島"
  );
}
function Block({ id }: { id: number }) {
  if (seed(id)) return <Mini id={id + 2} />;
  if (id >= 124) return <Mini id={id} />;
  const shape = (
    {
      23: "M2 38V22H14V12H25V3H38V38Z",
      27: "M1 20L20 12L39 20V32L20 40L1 32Z",
      28: "M4 3H11V11H29V3H36V39H29V30H11V39H4ZM11 17V24H29V17Z",
      29: "M7 2H33V40H7ZM12 7V17H28V7ZM24 22V26H28V22Z",
    } as Record<number, string>
  )[id];
  if (shape || glass(id))
    return (
      <svg className="block" viewBox="0 0 40 42">
        <path
          fillRule="evenodd"
          d={shape || "M3 4H37V38H3ZM7 8V34H33V8ZM12 20L22 10L24 12L14 22Z"}
          fill={palette[id]}
          stroke="#ffffff77"
        />
      </svg>
    );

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
  const [state, setState] = useState<Social>({
    members: [],
    messages: [],
    title: "",
  });
  const [me, setMe] = useState(""),
    [third, camera] = useState(localStorage.third === "1"),
    [seen, read] = useState(0);
  const [profile, save] = useState<Extract<Command, { action: "profile" }>>({
    action: "profile",
    key: identity,
    name: localStorage.nickname || "ゲスト" + identity.slice(-3),
    skin: Number(localStorage.skin || 0),
  });
  const viewer =
    managed(room) &&
    !state.members.some((m) => m.id === me && m.role !== "viewer");
  const latest = state.messages.at(-1)?.seq || 0;
  useEffect(() => {
    localStorage.nickname = profile.name;
    localStorage.skin = profile.skin;
    localStorage.third = third ? "1" : "0";
  }, [profile, third]);

  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<Engine | null>(null);
  const [message, status] = useState("接続中…"),
    [num, count] = useState(1),
    [modal, open] = useState(""),
    [slot, select] = useState(0),
    [blocks, setBlocks] = useState<number[]>(() =>
      JSON.parse(localStorage.bar9 || "[1,3,7,23,27,37,29,28,11]"),
    ),
    [fly, setFly] = useState(false),
    [copied, copy] = useState(false);
  const [low, power] = useState(false),
    [left, swap] = useState(false),
    [sensitivity, sens] = useState(1);
  const [category, setCategory] = useState("すべて"),
    [queryText, setQuery] = useState(""),
    [sprint, run] = useState(false),
    [crouch, sneak] = useState(false);
  const [auto, setAuto] = useState(localStorage.auto !== "false"),
    [direct, setDirect] = useState(localStorage.direct !== "false"),
    [sound, setSound] = useState(localStorage.sound !== "false");
  const [swimming, water] = useState(false),
    [distance, setDistance] = useState(
      [2, 3, 5].includes(+localStorage.distance) ? +localStorage.distance : 3,
    );
  useEffect(() => {
    localStorage.distance = distance;
  }, [distance]);
  const [bgm, setBgm] = useState(
    localStorage.bgm == null ? sound : localStorage.bgm !== "false",
  );
  const [volume, setVolume] = useState(Number(localStorage.musicVolume ?? 35));
  const track = useSyncExternalStore(subscribe, musicTitle);
  useEffect(() => {
    localStorage.bgm = String(bgm);
    localStorage.musicVolume = String(volume);
    musicVolume(bgm ? volume : 0);
  }, [bgm, volume]);
  useEffect(() => {
    const start = () => {
      if (sound || bgm) unlock();
    };
    window.addEventListener("keydown", start);
    window.addEventListener("pointerup", start);
    return () => {
      window.removeEventListener("keydown", start);
      window.removeEventListener("pointerup", start);
    };
  }, [sound, bgm]);
  const [weather, setWeather] = useState(localStorage.weather || "auto");
  const basketKey = "basket:" + room;
  const [basket, saveBasket] = useState<number[]>(() =>
    JSON.parse(localStorage[basketKey] || "[0,0,0,0]"),
  );
  const [tip, tell] = useState("");
  const dismiss = useRef(0);
  function notice(text: string) {
    tell(text);
    clearTimeout(dismiss.current);
    dismiss.current = window.setTimeout(() => tell(""), 2500);
  }
  useEffect(() => {
    localStorage[basketKey] = JSON.stringify(basket);
    localStorage.weather = weather;
  }, [weather, basket]);
  const [mode, setMode] = useState(localStorage.skyMode || "auto"),
    [showHand, setHand] = useState(localStorage.held !== "false");
  useEffect(() => {
    localStorage.skyMode = mode;
    localStorage.held = showHand;
  }, [mode, showHand]);
  const [favorites, favorite] = useState<number[]>(() =>
    JSON.parse(localStorage.favorites || "[]"),
  );
  const [chest, updateChest] = useState<number[] | null>(null);
  const [history, counts] = useState<[number, number]>([0, 0]);
  const [marking, mark] = useState(false);
  useEffect(() => {
    localStorage.favorites = JSON.stringify(favorites);
  }, [favorites]);
  useEffect(() => {
    if (modal !== "ブロック") {
      mark(false);
      setCategory("すべて");
      setQuery("");
    }
    if (modal !== "収納箱") engine.current?.closeChest();
  }, [modal]);
  const items = catalog.filter(
    (c) =>
      (category === "すべて" ||
        c.group === category ||
        (category === "★" && favorites.includes(c.id))) &&
      c.name.includes(queryText.trim()),
  );
  useEffect(() => {
    localStorage.bar9 = JSON.stringify(blocks);
    localStorage.auto = auto;
    localStorage.direct = direct;
    localStorage.sound = sound;
  }, [blocks, auto, direct, sound]);
  const [pad, setPad] = useState(localStorage.controller === "pad");
  const [direction, face] = useState("");
  const stick = useRef<HTMLSpanElement>(null),
    last = useRef(0);
  const active = useRef<number | null>(null);
  useEffect(() => {
    if (modal === "チャット") read(latest);
  }, [latest, modal]);
  const toggle = () => setFly((v) => !v);
  useEffect(() => {
    try {
      engine.current = game(
        canvas.current!,
        room,
        status,
        count,
        water,
        profile,
        (slots) => {
          updateChest(slots);
          if (slots) open("収納箱");
          else open((m) => (m === "収納箱" ? "" : m));
        },
        notice,
        [...basket],
        saveBasket,
        () => setMode("auto"),
        counts,
        (s, id) => {
          if (s.title) localStorage["title:" + room] = s.title;
          setState(s);
          setMe(id);
        },
      );
    } catch {
      status("WebGL2 対応のブラウザで開いてください");
    }
  }, []);
  useEffect(() => {
    const g = engine.current;
    if (!g) return;
    Object.assign(g.input, {
      mode,
      weather,
      left,
      showHand,
      third,
      paused: !!modal,
      auto,
      sprint,
      crouch,
      sound,
      block: blocks[slot],
      fly,
      low,
      distance,
      sensitivity,
    });
    g.resize();
    if (modal) {
      g.keys.clear();
      Object.assign(g.input, { x: 0, y: 0, up: false, down: false });
      face("");
      document.exitPointerLock?.();
    }
    function key(e: KeyboardEvent) {
      if (e.code === "Escape") open("");
      if (modal || e.repeat) return;
      if ((e.ctrlKey || e.metaKey) && ["KeyZ", "KeyY"].includes(e.code)) {
        e.preventDefault();
        g!.undo(e.shiftKey || e.code === "KeyY");
        return;
      }
      g!.keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        g!.jump();
      }
      if (e.code === "KeyV") camera((v) => !v);
      if (e.code === "KeyT") open("チャット");
      if (e.code === "KeyF") toggle();
      if (e.code === "KeyE") open("ブロック");
      if (+e.key >= 1 && +e.key <= 9) select(+e.key - 1);
    }
    const up = (e: KeyboardEvent) => g.keys.delete(e.code);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
    };
  }, [
    modal,
    blocks,
    slot,
    fly,
    low,
    distance,
    sensitivity,
    auto,
    sprint,
    crouch,
    sound,
    mode,
    weather,
    left,
    showHand,
    third,
  ]);
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    if (pad) {
      const axis = (v: number) =>
        Math.abs(v) < r.width / 7 ? 0 : Math.sign(v);
      const x = axis(dx),
        y = axis(dy);
      face((x < 0 ? "←" : x > 0 ? "→" : "") + (y < 0 ? "↑" : y > 0 ? "↓" : ""));
      Object.assign(engine.current!.input, { x, y });
      return;
    }
    const m = Math.max(32, Math.hypot(dx, dy));
    stick.current!.style.transform =
      "translate(" + (dx * 31) / m + "px," + (dy * 31) / m + "px)";
    Object.assign(engine.current!.input, { x: dx / m, y: dy / m });
  }
  function capture(e: PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  const prev = useRef([0, 0]);
  const gesture = useRef({ x: 0, y: 0, timer: 0, tap: false });
  function cancel() {
    const g = gesture.current;
    g.tap = false;
    clearTimeout(g.timer);
    clearInterval(g.timer);
  }
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (active.current !== null) return;
    if (e.pointerType === "mouse" && document.pointerLockElement) {
      engine.current?.edit(e.button === 2);
      return;
    }
    capture(e);
    active.current = e.pointerId;
    if (direct && e.pointerType !== "mouse") {
      const g = gesture.current;
      g.x = e.clientX;
      g.y = e.clientY;
      g.tap = true;
      const destroy = () => engine.current?.edit(false, g.x, g.y);
      g.timer = window.setTimeout(() => {
        g.tap = false;
        destroy();
        g.timer = window.setInterval(destroy, 240);
      }, 350);
    }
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
      onPointerDownCapture={() => {
        if (sound || bgm) unlock();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={(e) => {
          if (document.pointerLockElement)
            engine.current?.look(e.movementX, e.movementY);
          else if (active.current === e.pointerId) {
            const g = gesture.current;
            if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 9) cancel();
            if (g.tap) return;
            engine.current?.look(
              e.clientX - prev.current[0],
              e.clientY - prev.current[1],
            );
            prev.current = [e.clientX, e.clientY];
          }
        }}
        onLostPointerCapture={(e) => {
          if (active.current === e.pointerId) {
            cancel();
            active.current = null;
          }
        }}
        onPointerUp={(e) => {
          if (active.current !== e.pointerId) return;
          if (gesture.current.tap)
            engine.current?.edit(true, e.clientX, e.clientY);
          cancel();
          active.current = null;
        }}
        onWheel={(e) => select((slot + (e.deltaY > 0 ? 1 : 8)) % 9)}
      />
      {!modal && <Explore engine={engine} open={open} />}
      <header>
        <button className="world" onClick={() => open("ワールド")}>
          <Block id={1} />
          <span>
            Voxel Frontier
            <small>
              {title(room)} ・ {room.slice(-4)}
            </small>
          </span>
        </button>
        <div className="spacer" />
        <button
          aria-label="参加者"
          className="users"
          onClick={() => open("参加者")}
        >
          <Users size={18} />
          {num}/8
        </button>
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
      <div className="socialbar">
        <button aria-label="チャット" onClick={() => open("チャット")}>
          <MessagesSquare size={19} />
          {latest > seen && <i />}
        </button>
        <button
          aria-label="三人称視点"
          aria-pressed={third}
          onClick={() => camera(!third)}
        >
          <Camera size={19} />
        </button>
        {!viewer && (
          <>
            <button
              aria-label="元に戻す"
              disabled={!history[0]}
              onClick={() => engine.current?.undo()}
            >
              <Undo2 size={18} />
            </button>
            <button
              aria-label="やり直す"
              disabled={!history[1]}
              onClick={() => engine.current?.undo(true)}
            >
              <Redo2 size={18} />
            </button>
          </>
        )}
        {viewer && me && <span>見学中</span>}
      </div>
      <div className="cross">+</div>
      {tip && !modal && (
        <div role="status" className="farmtip">
          {tip}
        </div>
      )}
      {message && <aside>{message}</aside>}
      {touch && (
        <button
          className={pad ? "stick dpad" : "stick"}
          aria-label="移動"
          onPointerDown={(e) => {
            capture(e);
            move(e);
          }}
          onPointerMove={move}
          onLostPointerCapture={() => {
            Object.assign(engine.current!.input, { x: 0, y: 0 });
            face("");
            if (stick.current) stick.current.style.transform = "";
          }}
        >
          {pad ? (
            ["↑", "←", "→", "↓"].map((d) => (
              <span key={d} className={direction.includes(d) ? "lit" : ""}>
                {d}
              </span>
            ))
          ) : (
            <span ref={stick} />
          )}
        </button>
      )}
      <div className="modes">
        <button aria-pressed={sprint} onClick={() => run(!sprint)}>
          {fly ? "高速" : "走る"}
        </button>
        {!fly && !swimming && (
          <button aria-pressed={crouch} onClick={() => sneak(!crouch)}>
            しゃがむ
          </button>
        )}
      </div>
      <div className="actions">
        <button
          aria-label="飛行"
          className={fly ? "active" : ""}
          onClick={toggle}
        >
          <Feather size={20} />
        </button>
        {(fly || swimming) && (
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
            if (!swimming && performance.now() - last.current < 300) toggle();
            last.current = swimming ? 0 : performance.now();
          }}
          onLostPointerCapture={() => (engine.current!.input.up = false)}
        >
          <ArrowUp />
        </button>
        <button disabled={viewer} {...action(false)}>
          <Pickaxe />
          壊す
        </button>
        <button disabled={viewer} {...action(true)}>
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
          <section
            className={modal === "ブロック" ? "toolbox" : ""}
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>
              {modal === "ブロック" ? "道具箱" : modal}
              <button aria-label="閉じる" onClick={() => open("")}>
                <X />
              </button>
            </h2>
            {(modal === "参加者" || modal === "チャット") && (
              <Community
                state={state}
                id={me}
                profile={profile}
                save={save}
                send={(c) => engine.current?.send(c)}
                chat={modal === "チャット"}
              />
            )}
            {modal === "探検マップ" && (
              <Explore large engine={engine} open={open} />
            )}
            {modal === "収納箱" && chest && (
              <>
                <p>
                  仲間と共有する9枠です。空き枠を押すと手元の「
                  {labels[blocks[slot]]}
                  」を登録し、建材を押すと手元にコピーします。
                </p>
                <div className="chest">
                  {chest.map((id, i) => (
                    <div key={i}>
                      <button
                        disabled={!id && viewer}
                        aria-label={
                          id ? labels[id] + "を取り出す" : "空き枠" + (i + 1)
                        }
                        onClick={() => {
                          if (!id) engine.current?.storeSlot(i, blocks[slot]);
                          else {
                            setBlocks(
                              blocks.map((b, n) => (n === slot ? id : b)),
                            );
                            open("");
                          }
                        }}
                      >
                        {id ? (
                          <>
                            <Block id={id} />
                            {labels[id]}
                          </>
                        ) : (
                          <Plus />
                        )}
                      </button>
                      {!!id && !viewer && (
                        <button
                          aria-label={"枠" + (i + 1) + "を空にする"}
                          onClick={() => engine.current?.storeSlot(i, 0)}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <p>箱を壊しても同じ場所に置き直すと中身が戻ります。</p>
              </>
            )}
            {modal === "ブロック" && (
              <>
                <div className="tools">
                  <input
                    type="search"
                    value={queryText}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ブロックを検索"
                  />
                  <div className="tabs">
                    {[
                      "すべて",
                      "★",
                      "農業",
                      ...new Set(
                        catalog.map((c) => c.group).filter((g) => g !== "農業"),
                      ),
                    ].map((c) => (
                      <button
                        key={c}
                        className={category === c ? "chosen" : ""}
                        onClick={() => setCategory(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <button
                    className="mark"
                    aria-pressed={marking}
                    onClick={() => mark(!marking)}
                  >
                    <Star size={15} />
                    {marking ? "登録を終了" : "お気に入りを編集"}
                  </button>
                </div>
                <div className="grid" key={category + queryText}>
                  {category === "農業" && (
                    <div className="pantry">
                      <b>収穫かご</b>{" "}
                      {produce.map((name, j) => (
                        <span key={name}>
                          {name} ×{basket[j]}
                        </span>
                      ))}
                      <small>
                        クワで草地・土を耕し、種を植えます。実ったらタップで収穫。餌かごを持って動物の近くで「置く」を押すと、収穫物を1個使います。
                      </small>
                    </div>
                  )}
                  {!items.length && <p>該当するブロックがありません</p>}
                  {items.map(({ id, name }) => (
                    <button
                      key={id}
                      className={favorites.includes(id) ? "pinned" : ""}
                      onClick={() => {
                        if (marking) {
                          favorite(
                            favorites.includes(id)
                              ? favorites.filter((v) => v !== id)
                              : [...favorites, id],
                          );
                          return;
                        }
                        setBlocks(blocks.map((b, j) => (slot === j ? id : b)));
                        open("");
                      }}
                    >
                      <Block id={id} />
                      {name}
                    </button>
                  ))}
                </div>
                <div className="gear">
                  <strong>装備</strong>
                  <svg
                    viewBox="0 0 60 98"
                    aria-label="現在のスキン"
                    fill={skins[profile.skin]}
                  >
                    <path fill="#243953" d="M16 62h13v30H16zm15 0h13v30H31z" />
                    <path d="M16 31h28v34H16zM5 34h10v23H5zm40 0h10v23H45zM13 3h34v13H13z" />
                    <path
                      fill="#fc9"
                      d="M15 15h30v18H15zM5 57h10v9H5zm40 0h10v9H45z"
                    />
                    <path fill="#202037" d="M21 19h4v6h-4zm14 0h4v6h-4z" />
                    <path
                      fill={
                        [
                          "#ffdf6a",
                          "#ffe6c8",
                          "#ff9bae",
                          "#99ffcc",
                          "#ffe290",
                          "#594771",
                        ][profile.skin]
                      }
                      d="M12 11h36v5H12zm4 22h28v5H16zm0 55h13v7H16zm15 0h13v7H31z"
                    />
                  </svg>
                  <div>
                    <Block id={blocks[slot]} />
                    <span>
                      手元 {slot + 1}
                      <br />
                      {labels[blocks[slot]]}
                    </span>
                  </div>
                </div>
                <div className="belt">
                  {blocks.map((id, i) => (
                    <button
                      key={i}
                      aria-label={"スロット" + (i + 1) + " " + labels[id]}
                      aria-pressed={i === slot}
                      onClick={() => select(i)}
                    >
                      <Block id={id} />
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === "設定" && (
              <>
                <label>
                  移動コントローラ
                  <select
                    value={pad ? "pad" : "stick"}
                    onChange={(e) => {
                      localStorage.controller = e.target.value;
                      setPad(e.target.value === "pad");
                    }}
                  >
                    <option value="stick">スティック</option>
                    <option value="pad">十字キー</option>
                  </select>
                </label>
                <label>
                  描画距離
                  <select
                    style={{ font: "inherit", padding: 8 }}
                    value={distance}
                    onChange={(e) => setDistance(+e.target.value)}
                  >
                    <option value="2">近い（32）</option>
                    <option value="3">標準（48）</option>
                    <option value="5">遠い（80）</option>
                  </select>
                </label>
                <p>
                  省電力中は近距離固定。水中は ↑ で浮上、↓
                  で潜ります。水面では岸に向かって ↑ でジャンプ。
                </p>
                <label>
                  天候
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                  >
                    <option value="auto">自動</option>
                    <option value="clear">晴れ</option>
                    <option value="rain">雨</option>
                    <option value="snow">雪</option>
                  </select>
                </label>
                <label>
                  空の時間帯
                  <select
                    style={{ font: "inherit", padding: 8, borderRadius: 9 }}
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                  >
                    <option value="auto">自動（12分周期）</option>
                    <option value="day">昼</option>
                    <option value="sunset">夕方</option>
                    <option value="night">夜</option>
                  </select>
                </label>
                <label>
                  手元にブロックを表示
                  <input
                    type="checkbox"
                    checked={showHand}
                    onChange={() => setHand(!showHand)}
                  />
                </label>
                <label>
                  タップ設置・長押し破壊
                  <input
                    type="checkbox"
                    checked={direct}
                    onChange={() => setDirect(!direct)}
                  />
                </label>
                <label>
                  自動ジャンプ
                  <input
                    type="checkbox"
                    checked={auto}
                    onChange={() => setAuto(!auto)}
                  />
                </label>
                <label>
                  BGM
                  <input
                    type="checkbox"
                    checked={bgm}
                    onChange={() => {
                      if (!bgm) unlock();
                      setBgm(!bgm);
                    }}
                  />
                </label>
                {bgm && (
                  <>
                    <label>
                      BGM 音量{" "}
                      <input
                        type="range"
                        aria-label="BGM 音量"
                        min="0"
                        max="100"
                        step="5"
                        value={volume}
                        onChange={(e) => setVolume(+e.target.value)}
                      />
                      <output>{volume}%</output>
                    </label>
                    <p aria-live="polite">♫ {track}</p>
                  </>
                )}
                <label>
                  効果音・環境音
                  <input
                    type="checkbox"
                    checked={sound}
                    onChange={() => {
                      if (!sound) unlock();
                      setSound(!sound);
                    }}
                  />
                </label>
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
                  夕方や夜にベッドを押すと朝になります。雨や畑から4マス以内の水で成長が早まります。はしごは重なって上下の矢印で昇降。収納箱を押すと建材を共有できます。海や池は底や岸を掘ると穴に水が流れます。水以外を持つと水越しに掘れます。「水」と「水源」はどちらも水源を置きます。明るい水源から濃い青の流水が落ち、着地後は横に最大5マス広がります。水源を壊すと流れが止まります。ドアは設置操作で開閉。しゃがむと足場の端で止まります。画面をドラッグして見回し、中央の
                  ＋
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
                <p>
                  {managed(room)
                    ? "招待された人は見学者として参加します。オーナーが参加者一覧で編集を許可できます。"
                    : "この島の参加者は全員編集できます。"}
                </p>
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
                  通常の島を作る
                </button>
                <button
                  style={{ marginTop: 10 }}
                  onClick={() => (location.search = "?island=wild1" + newId())}
                >
                  <Plus />
                  探検の島を作る（面積4倍）
                </button>
                <button
                  style={{ marginTop: 10 }}
                  onClick={() => (location.search = "?island=flat" + newId())}
                >
                  <Plus />
                  平坦な島を作る
                </button>
                <p>最近の島 ・ 編集は自動保存されます</p>
                {recent.map((id) => (
                  <a href={"?island=" + id} key={id}>
                    <Globe2 size={18} />
                    {title(id)}　{id.slice(-8)} {id === room ? "・現在地" : ""}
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
