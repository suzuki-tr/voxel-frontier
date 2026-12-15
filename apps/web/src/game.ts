import { door, flower, parts } from "./blocks";
import { effect } from "./sound";
import { Vector3 } from "three";
import { renderer } from "./render";
import {
  decode,
  encode,
  type Event as Packet,
  type Edit,
} from "../../../packages/protocol/index.ts";
const index = (x: number, y: number, z: number) => x + y * 9216 + z * 96;
const chunk = (x: number, z: number) =>
  Math.floor(x / 16) + Math.floor(z / 16) * 6;
export function game(
  canvas: HTMLCanvasElement,
  room: string,
  status: (s: string) => void,
  count: (n: number) => void,
) {
  const view = renderer(canvas),
    pos = new Vector3(48.5, 16, 67.5),
    dir = new Vector3();
  let cells: Uint8Array | undefined, worker: Worker, ws: WebSocket;
  let yaw = -0.08,
    pitch = -0.39,
    vertical = 0,
    ground = false,
    ready = false,
    connected = false,
    full = false;
  const keys = new Set<string>(),
    players = new Set<string>();
  const input = {
    x: 0,
    y: 0,
    block: 1,
    fly: false,
    up: false,
    down: false,
    paused: false,
    sensitivity: 1,
    mode: "auto",
    showHand: true,
    left: false,
    low: false,
    auto: true,
    sound: true,
    sprint: false,
    crouch: false,
  };
  let scale = 1;
  const resize = () => view.resize(input.low ? 0.65 : scale);
  resize();
  window.addEventListener("resize", resize);
  function init(edits: Edit[]) {
    ready = false;
    cells = undefined;
    pending.length = 0;
    worker?.terminate();
    worker = new Worker(new URL("./island.worker.ts", import.meta.url), {
      type: "module",
    });
    let left = 36;
    worker.onerror = () => status("地形生成エラー");
    worker.onmessage = ({ data }) => {
      if (data.cells) {
        cells = data.cells;
        for (const [i, b] of pending) cells![i] = b;
        pending.length = 0;
        return;
      }
      view.draw(data.chunk, data.faces, cells!, data.light);
      if (--left === 0) {
        ready = true;
        if (connected) status("");
      }
    };
    let seed = 0;
    for (const c of room) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
    worker.postMessage({
      seed,
      flat: room.startsWith("flat"),
      edits,
      chunks: Array.from({ length: 36 }, (_, i) => i),
    });
  }
  function apply(edit: Edit) {
    const [i, b] = edit,
      x = i % 96,
      z = Math.floor(i / 96) % 96;
    if (cells) cells[i] = b;
    else pending.push(edit);
    const chunks = new Set([chunk(x, z)]);
    for (const d of [-1, 1]) {
      if (x + d >= 0 && x + d < 96) chunks.add(chunk(x + d, z));
      if (z + d >= 0 && z + d < 96) chunks.add(chunk(x, z + d));
    }
    worker.postMessage({ chunks: [...chunks], edits: [edit] });
  }
  let lastPos = "";
  const pending: Edit[] = [];
  function connect() {
    ws = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/ws/" +
        room,
    );
    ws.binaryType = "arraybuffer";
    ws.onmessage = ({ data }) => {
      const event = decode(new Uint8Array(data)) as Packet;
      switch (event.type) {
        case "full":
          full = true;
          status("満員です。新しい島を作成してください");
          break;
        case "hello":
          connected = true;
          lastPos = "";
          status("島を生成中…");
          players.clear();
          view.guests.forEach((_, id) => view.remove(id));
          for (const p of event.players) {
            players.add(p.id);
            view.player(p.id, p.pos);
          }
          init(event.edits);
          break;
        case "player":
          players.add(event.player.id);
          view.player(event.player.id, event.player.pos);
          break;
        case "leave":
          players.delete(event.id);
          view.remove(event.id);
          break;
        case "edit":
          if (!cells || cells[event.edit[0]] !== event.edit[1])
            apply(event.edit);
          break;
      }
      count(players.size + 1);
    };
    ws.onclose = () => {
      connected = false;
      if (!full) {
        status("再接続中…");
        setTimeout(connect, 1800);
      }
    };
  }
  connect();
  function collides() {
    const a = pos.x - 0.27,
      c = pos.z - 0.27;
    if (a < 0 || a + 0.54 >= 96 || c < 0 || c + 0.54 >= 96 || pos.y < 0)
      return true;
    for (
      let y = Math.max(0, Math.floor(pos.y) - 1);
      y <= Math.floor(pos.y + 1.74);
      y++
    )
      for (let z = Math.floor(c); z <= Math.floor(c + 0.54); z++)
        for (let x = Math.floor(a); x <= Math.floor(a + 0.54); x++) {
          const i = index(x, y, z),
            b = cells![i];
          if (!b || b === 8 || flower(b)) continue;
          for (const [ox, oy, oz, w, h, l] of parts(b, cells!, i))
            if (
              a < x + ox + w &&
              a + 0.54 > x + ox &&
              c < z + oz + l &&
              c + 0.54 > z + oz &&
              pos.y + 0.001 < y + oy + h &&
              pos.y + 1.74 > y + oy
            )
              return true;
        }
    return false;
  }
  const crouched = () => !input.fly && (input.crouch || keys.has("ShiftLeft"));
  function move(axis: "x" | "y" | "z", amount: number) {
    if (!amount) return;
    const before = pos[axis];
    pos[axis] += amount;
    if (collides() || pos.y > 49) {
      if (axis === "y") {
        pos.y = before;
        ground = amount < 0;
        if (ground) {
          const floor = Math.floor((before + 0.001) * 2) / 2;
          pos.y = floor;
          if (collides()) pos.y = before;
        }
        vertical = 0;
        return;
      }
      if (ground && !input.fly) {
        pos.y += 0.5;
        if (!collides()) return;
        pos.y -= 0.5;
        if (input.auto && !crouched()) jump();
      }
      pos[axis] = before;
    } else if (axis === "y") ground = false;
    else if (ground && crouched()) {
      pos.y -= 0.1;
      if (!collides()) pos[axis] = before;
      pos.y += 0.1;
    }
  }
  function jump() {
    if (ground && !input.fly) {
      vertical = 8;
      ground = false;
    }
  }
  function look(dx: number, dy: number) {
    if (input.paused) return;
    yaw = (yaw - dx * 0.004 * input.sensitivity) % (2 * Math.PI);
    pitch = Math.max(
      -1.55,
      Math.min(1.55, pitch - dy * 0.004 * input.sensitivity),
    );
  }
  function target(px?: number, py?: number) {
    const origin = view.camera.position;
    if (px !== undefined && py !== undefined) {
      view.camera.updateMatrixWorld();
      dir
        .set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5)
        .unproject(view.camera)
        .sub(origin)
        .normalize();
    } else view.camera.getWorldDirection(dir);
    let previous = -1;
    for (let d = 0.02; d < 8; d += 0.025) {
      const u = origin.x + d * dir.x,
        v = origin.y + d * dir.y,
        w = origin.z + d * dir.z;
      const x = Math.floor(u),
        y = Math.floor(v),
        z = Math.floor(w);
      if (x < 0 || x >= 96 || z < 0 || z >= 96 || y < 0) break;
      if (y >= 48) continue;
      const n = index(x, y, z),
        i = door(cells![n - 9216]) ? n - 9216 : n,
        b = cells![i];
      const base = Math.floor(i / 9216);
      if (
        b &&
        parts(b, cells!, i).some(
          ([a, h, c, l, r, t]) =>
            u >= x + a &&
            u <= x + a + l &&
            v >= base + h &&
            v <= base + h + r &&
            w >= z + c &&
            w <= z + c + t,
        )
      )
        return { x, y: base, z, i, previous };
      if (!b) previous = n;
    }
  }
  function edit(place: boolean, px?: number, py?: number) {
    if (!connected || !ready || input.paused || ws.readyState !== 1) return;
    const hit = target(px, py);
    if (!hit) return;
    const old = cells![hit.i];
    const toggle = place && door(old) && !crouched();
    const merge =
      place &&
      old === 27 &&
      input.block === 27 &&
      hit.previous === hit.i + 9216;
    const i = place && !toggle && !merge ? hit.previous : hit.i;
    if (i < 9216 || door(cells![i - 9216])) return;
    let b = toggle
      ? old + (old >= 33 ? -4 : 4)
      : merge
        ? 7
        : place
          ? input.block
          : 0;
    if (!toggle && (b === 23 || b === 29))
      b += (Math.round(yaw / (Math.PI / 2)) + 8) % 4;
    if (door(b) && (i >= 47 * 9216 || cells![i + 9216])) return;
    const before = cells![i];
    cells![i] = b;
    const inside = collides();
    cells![i] = before;
    if (inside && place) return;
    view.swing(place);
    apply([i, b]);
    ws.send(encode([i, b]));
    if (input.sound) effect(place ? b : before, place);
    if (!place) view.burst(i, before);
  }
  let prev = 0,
    lastSend = 0,
    slow = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (!ready || document.hidden || now - prev < (input.low ? 32 : 14)) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!input.low) {
      slow = Math.max(0, slow + (dt > 0.036 ? 1 : -1));
      if (slow > 30 && scale > 0.65) {
        scale -= 0.15;
        resize();
        slow = 0;
      }
    }
    if (!input.paused) {
      while (collides() && pos.y < 49) pos.y = Math.floor(pos.y) + 1;
      const x = input.x + Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        z = input.y + Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
      const fast = input.sprint || keys.has("ControlLeft");
      const speed =
        (dt * (input.fly ? (fast ? 14 : 7) : crouched() ? 1.8 : fast ? 8 : 5)) /
        Math.max(1, Math.hypot(x, z));
      move("x", (Math.cos(yaw) * x + Math.sin(yaw) * z) * speed);
      move("z", (Math.cos(yaw) * z - Math.sin(yaw) * x) * speed);
      vertical = input.fly
        ? (fast ? 10 : 5) *
          (Number(input.up || keys.has("Space")) -
            Number(input.down || keys.has("ShiftLeft")))
        : Math.max(-16, vertical - 21 * dt);
      move("y", vertical * dt);
    }
    view.camera.position.copy(pos);
    view.camera.position.y += crouched() ? 1.26 : 1.56;
    view.camera.rotation.set(pitch, yaw, 0, "YXZ");
    const hit = target();
    view.outline.visible = !!hit;
    if (hit) view.outline.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    if (connected && ws.readyState === 1 && now - lastSend > 100) {
      const pose = [pos.x, pos.y, pos.z, yaw].map(
        (v) => Math.round(v * 100) / 100,
      );
      if (lastPos !== String(pose)) {
        ws.send(encode(pose));
        lastPos = String(pose);
      }
      lastSend = now;
    }
    view.frame(now, input);
  }
  requestAnimationFrame(frame);
  window.addEventListener("blur", () => {
    keys.clear();
    input.x = input.y = 0;
    input.up = input.down = false;
  });
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => location.reload());
  return { input, keys, look, edit, jump, resize };
}
