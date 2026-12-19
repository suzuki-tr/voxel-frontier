import {
  bed,
  crop,
  seed,
  stage,
  variety,
  produce,
  climate,
  tree,
  irrigated,
} from "./farm";
import { phase, wake } from "./light";
import { atlas as makeAtlas } from "./atlas";
import { slotAddress, chestBase } from "../../../packages/protocol/building";
import { liquid, transient, waterBlock } from "./blocks";
import {
  managed,
  type Command,
  type Social,
} from "../../../packages/protocol/social";
import { widthFor, visibleChunks } from "../../../packages/protocol/layout.ts";
import { door, flower, parts } from "./blocks";
import { effect, scenery, ambience } from "./sound";
import { Vector3 } from "three";
import { renderer } from "./render";
import {
  decode,
  encode,
  type Event as Packet,
  type Edit,
} from "../../../packages/protocol/index.ts";
export function game(
  canvas: HTMLCanvasElement,
  room: string,
  status: (s: string) => void,
  count: (n: number) => void,
  water: (on: boolean) => void,
  profile: Extract<Command, { action: "profile" }>,
  showChest: (slots: number[] | null) => void,
  notice: (text: string) => void,
  basket: number[],
  saveBasket: (next: number[]) => void,
  sunrise: () => void,
  historyChanged: (counts: [number, number]) => void,
  report: (s: Social, id: string) => void,
) {
  let self = "",
    canBuild = !managed(room),
    reach = 8;
  const backward = new Vector3();
  function send(c: Command) {
    if (c.action === "profile") profile = c;
    if (connected && ws.readyState === 1) ws.send(encode(c));
  }
  const width = widthFor(room),
    layer = width * width;
  const index = (x: number, y: number, z: number) => x + y * layer + z * width;
  const chunk = (x: number, z: number) =>
    Math.floor(x / 16) + Math.floor(z / 16) * (width / 16);
  const view = renderer(canvas, width),
    pos = new Vector3(width / 2 + 0.5, 16, width / 2 + 19.5),
    dir = new Vector3();
  const atlas = makeAtlas(width, room, pos);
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
    third: false,
    up: false,
    down: false,
    paused: false,
    sensitivity: 1,
    mode: "auto",
    weather: "auto",
    showHand: true,
    left: false,
    distance: 3,
    underwater: false,
    low: false,
    auto: true,
    sound: true,
    sprint: false,
    crouch: false,
  };
  const chests = new Map<number, number>();
  let opened = -1;
  function contents() {
    showChest(
      Array.from(
        { length: 9 },
        (_, n) => chests.get(slotAddress(opened, n)) || 0,
      ),
    );
  }
  function storeSlot(n: number, b: number) {
    if (
      !canBuild ||
      !connected ||
      !ready ||
      cells?.[opened] !== 124 ||
      ws.readyState !== 1
    )
      return;
    const i = slotAddress(opened, n);
    chests.set(i, b);
    contents();
    ws.send(encode([i, b]));
  }
  type Change = [number, number, number];
  const past: Change[] = [],
    future: Change[] = [];
  function counts() {
    historyChanged([past.length, future.length]);
  }
  function undo(redo = false) {
    if (
      !canBuild ||
      !connected ||
      !ready ||
      !cells ||
      input.paused ||
      ws.readyState !== 1
    )
      return;
    const from = redo ? future : past,
      to = redo ? past : future;
    while (from.length) {
      const entry = from.pop()!;
      const [i, old, b] = entry,
        expected = redo ? old : b,
        next = redo ? b : old;
      if (
        (transient(cells[i]) ? 0 : cells[i]) !== expected ||
        door(cells[i - layer]) ||
        (door(next) && cells[i + layer])
      )
        continue;
      to.push(entry);
      apply([i, next]);
      ws.send(encode([i, next, expected]));
      view.swing(!!next);
      if (input.sound) effect(next || expected, !!next);
      break;
    }
    counts();
  }
  let scale = 1;
  const resize = () => view.resize(input.low ? 0.65 : scale);
  resize();
  window.addEventListener("resize", resize);
  let active = new Set<number>(),
    lastRegion = "",
    swimming = false;
  const distance = () => (input.low ? 2 : input.distance);
  function stream(reset = false) {
    const key = chunk(pos.x, pos.z) + ":" + distance();
    if (!reset && key === lastRegion) return [];
    lastRegion = key;
    const next = visibleChunks(width, pos.x, pos.z, distance());
    const fresh = next.filter((k) => reset || !active.has(k));
    active = new Set(next);
    view.trim(active);
    return fresh;
  }
  const wet = (dy: number) =>
    waterBlock(
      cells?.[
        index(Math.floor(pos.x), Math.floor(pos.y + dy), Math.floor(pos.z))
      ] ?? 0,
    );
  const growing = new Map<number, number>();
  let tickAt = 0;
  function track(i: number, b: number) {
    if (b === 134 || (crop(b) && stage(b) < 2)) growing.set(i, 0);
    else growing.delete(i);
  }
  function grow(now: number, rain: boolean) {
    if (
      !canBuild ||
      !connected ||
      !cells ||
      ws.readyState !== 1 ||
      now < tickAt
    )
      return;
    tickAt = now + 1000;
    let budget = 8;
    for (const [i, age] of growing) {
      const b = cells[i];
      if (b !== 134 && (!crop(b) || cells[i - layer] !== 223)) {
        growing.delete(i);
        continue;
      }
      const wet =
        (rain && atlas.height[i % layer] <= Math.floor(i / layer)) ||
        irrigated(cells, i - layer, width);
      const progress = age + (wet ? 2 : 1);
      if (progress < (b === 134 ? 50 : 18)) {
        growing.set(i, progress);
        continue;
      }
      if (b === 134) {
        const plan = tree(cells, i, width);
        if (!plan.length) continue;
        for (const [j, next] of plan)
          ws.send(encode([j, next, j === i ? 134 : -1]));
        budget = 0;
      } else {
        ws.send(encode([i, b + 1, b]));
        budget--;
      }
      growing.delete(i);
      if (budget <= 0) break;
    }
  }
  function init(edits: Edit[]) {
    ready = false;
    past.length = future.length = 0;
    counts();
    opened = -1;
    showChest(null);
    chests.clear();
    for (const [i, b] of edits) if (i >= chestBase) chests.set(i, b);
    edits = edits.filter((e) => e[0] < chestBase);
    clearTimeout(scheduled);
    scheduled = 0;
    changedCells.clear();
    changedChunks.clear();
    growing.clear();
    for (const [i, b] of edits) track(i, b);
    cells = undefined;
    pending.length = 0;
    worker?.terminate();
    worker = new Worker(new URL("./island.worker.ts", import.meta.url), {
      type: "module",
    });
    const initial = stream(true);
    let left = initial.length;
    worker.onerror = () => status("地形生成エラー");
    worker.onmessage = ({ data }) => {
      if (data.cells) atlas.invalidate();
      if (data.patch) for (const [i] of data.patch) atlas.invalidate(i);
      if (data.patch) {
        if (cells)
          for (const [i, b] of data.patch)
            if (!cells[i] || transient(cells[i])) cells[i] = b;
        return;
      }
      if (data.cells) {
        cells = data.cells;
        for (const [i, b] of pending) cells![i] = b;
        pending.length = 0;
        return;
      }
      if (active.has(data.chunk))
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
      width,
      chunks: initial,
    });
  }
  // Combine edits from the same tree into one worker mesh update.
  const changedChunks = new Set<number>(),
    changedCells = new Map<number, number>();
  let scheduled = 0;
  function apply(edit: Edit) {
    track(edit[0], edit[1]);
    atlas.invalidate(edit[0]);
    const [i, b] = edit,
      x = i % width,
      z = Math.floor(i / width) % width;
    if (i === opened && b !== 124) {
      opened = -1;
      showChest(null);
    }
    if (cells) cells[i] = b;
    else pending.push(edit);
    const chunks = new Set([chunk(x, z)]);
    for (const d of [-1, 1]) {
      if (x + d >= 0 && x + d < width) chunks.add(chunk(x + d, z));
      if (z + d >= 0 && z + d < width) chunks.add(chunk(x, z + d));
    }
    for (const c of chunks) changedChunks.add(c);
    changedCells.set(i, b);
    if (!scheduled)
      scheduled = window.setTimeout(() => {
        scheduled = 0;
        worker.postMessage({
          chunks: [...changedChunks],
          edits: [...changedCells],
        });
        changedCells.clear();
        changedChunks.clear();
      }, 12);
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
        case "social":
          canBuild =
            !managed(room) ||
            event.state.members.some(
              (m) => m.id === self && m.role !== "viewer",
            );
          view.members(event.state.members, self);
          report(event.state, self);
          break;
        case "swing":
          view.guests.get(event.id)?.swing();
          break;
        case "denied":
          ws.close();
          break;
        case "full":
          full = true;
          status("満員です。新しい島を作成してください");
          break;
        case "hello":
          self = event.id;
          canBuild = !managed(room);
          connected = true;
          send(profile);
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
        case "harvest": {
          const k = variety(event.crop);
          basket[k]++;
          saveBasket([...basket]);
          notice(produce[k] + "を収穫　×" + basket[k]);
          break;
        }
        case "edit":
          if (event.edit[0] >= chestBase) {
            const [i, b] = event.edit;
            chests.set(i, b);
            if (opened >= 0 && Math.floor((i - chestBase) / 9) === opened)
              contents();
            break;
          }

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
    if (a < 0 || a + 0.54 >= width || c < 0 || c + 0.54 >= width || pos.y < 0)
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
          if (!b || liquid(b) || b === 129 || flower(b)) continue;
          for (const [ox, oy, oz, w, h, l] of parts(b, cells!, i, width))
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
  const crouched = () =>
    !swimming && !input.fly && (input.crouch || keys.has("ShiftLeft"));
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
      if (ground && !input.fly && !swimming) {
        pos.y += 0.5;
        if (!collides()) return;
        pos.y -= 0.5;
        if (input.auto && !crouched() && pos.y + 1.53 <= 49) {
          // Test the landing footprint and the full jump arc on both sides.
          const base = pos.y;
          pos.y = base + 1;
          let clear = !collides();
          pos.y = base + 1.53;
          clear = clear && !collides();
          pos[axis] = before;
          clear = clear && !collides();
          pos.y = base;
          if (clear) jump();
        }
      }
      pos[axis] = before;
    } else if (axis === "y") ground = false;
    else if (ground && crouched()) {
      pos.y -= 0.1;
      if (!collides()) pos[axis] = before;
      pos.y += 0.1;
    }
  }
  // One launch per press. Keep its momentum until the feet clear the water.
  let launch = false,
    spent = false,
    requested = false;
  function jump() {
    if (swimming && wet(0.12) && !wet(1.32)) requested = true;
    if (ground && !input.fly && !swimming) {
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
    for (let d = 0.02; d < reach; d += 0.025) {
      const u = origin.x + d * dir.x,
        v = origin.y + d * dir.y,
        w = origin.z + d * dir.z;
      const x = Math.floor(u),
        y = Math.floor(v),
        z = Math.floor(w);
      if (x < 0 || x >= width || z < 0 || z >= width || y < 0) break;
      if (y >= 48) continue;
      const n = index(x, y, z),
        i = door(cells![n - layer]) ? n - layer : n,
        b = cells![i];
      // Reach the bed through lake water. Holding water selects the water itself.
      if (b === 8 && !waterBlock(input.block)) {
        previous = n;
        continue;
      }
      const base = Math.floor(i / layer);
      if (
        (bed(b) && v - base < 0.68) ||
        (crop(b) && v - base < 0.32 + 0.3 * stage(b))
      )
        return { x, y: base, z, i, previous };
      if (
        b &&
        !transient(b) &&
        parts(b, cells!, i, width).some(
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
      if (!b || transient(b)) previous = n;
    }
  }
  function edit(place: boolean, px?: number, py?: number) {
    if (!connected || !ready || input.paused || ws.readyState !== 1) return;
    if (place && input.block === 236) {
      const which = basket.findIndex((n) => n > 0);
      if (which < 0) return notice("畑で作物を収穫しましょう");
      const name = view.animals.feed(pos);
      if (!name) return notice("動物の5マス以内に近づいてください");
      basket[which]--;
      saveBasket([...basket]);
      return notice(name + "に" + produce[which] + "をあげました ♥");
    }
    const hit = target(px, py);
    if (!hit) return;
    const old = cells![hit.i];
    if (place && bed(old) && !crouched()) {
      if (phase(input.mode, Date.now()).height > 0.16)
        return notice("眠れるのは夕方と夜です");
      wake();
      input.mode = "auto";
      sunrise();
      return notice("おはようございます ☀");
    }
    if (place && old === 124 && !crouched()) {
      opened = hit.i;
      contents();
      return;
    }
    if (!canBuild) return;
    const till = place && input.block === 222 && !crop(old);
    if (
      till &&
      (![1, 2].includes(old) || cells![hit.i + layer] || hit.i >= 47 * layer)
    )
      return notice("上に空きのある草地か土を耕せます");
    if (place && crop(old) && stage(old) < 2)
      return notice(produce[variety(old)] + "を栽培中");
    const harvest = crop(old) && stage(old) === 2;
    if (place && seed(input.block) && !harvest && old !== 223)
      return notice("クワで耕した畑に植えましょう");
    if (!place && old === 223 && crop(cells![hit.i + layer]))
      return notice("先に作物を取り除いてください");
    const toggle =
      place && (door(old) || old === 127 || old === 128) && !crouched();
    const merge =
      place &&
      old === 27 &&
      input.block === 27 &&
      hit.previous === hit.i + layer;
    const planting = place && !harvest && seed(input.block);
    const i = planting
      ? hit.i + layer
      : place && !toggle && !merge && !till && !harvest
        ? hit.previous
        : hit.i;
    if (planting && (i >= cells!.length || cells![i]))
      return notice("畑の上を空けてください");
    if (i < layer || door(cells![i - layer])) return;
    let b = harvest
      ? 0
      : till
        ? 223
        : toggle
          ? old >= 125
            ? old + (old % 2 ? 1 : -1)
            : old + (old >= 33 ? -4 : 4)
          : merge
            ? 7
            : place
              ? input.block
              : 0;
    // Keep existing oceans and saved pools static. New water placements emit flow.
    if (b === 8) b = 130;
    if (!toggle && (b === 23 || b === 29))
      b += (Math.round(yaw / (Math.PI / 2)) + 8) % 4;
    if (door(b) && (i >= 47 * layer || cells![i + layer])) return;
    const before = cells![i];
    cells![i] = b;
    const inside = collides();
    cells![i] = before;
    if (inside && place && !till && !harvest) return;
    view.guests.get(self)?.swing();
    view.swing(place);
    if (!harvest) {
      if (till) notice("耕地にしました ・ 種を選んで植えましょう");
      if (planting) notice(produce[variety(b)] + "を植えました");
      past.push([i, transient(before) ? 0 : before, b]);
    }
    if (past.length > 100) past.shift();
    future.length = 0;
    counts();
    apply([i, b]);
    ws.send(encode(harvest ? [i, b, old] : [i, b]));
    if (input.sound) effect(place && !harvest ? b : before, place && !harvest);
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
    const climbing =
      !input.fly &&
      [0.1, 0.85, 1.5].some(
        (d) =>
          cells![
            index(Math.floor(pos.x), Math.floor(pos.y + d), Math.floor(pos.z))
          ] === 129,
      );
    const diving = !input.fly && (wet(0.12) || climbing);
    if (diving !== swimming) {
      swimming = diving;
      water(diving);
      input.down = false;
      if (diving || !launch) vertical = 0;
      launch = false;
    }
    if (!input.paused) {
      while (collides() && pos.y < 49) pos.y = Math.floor(pos.y) + 1;
      const x = input.x + Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        z = input.y + Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
      const fast = input.sprint || keys.has("ControlLeft");
      const speed =
        (dt *
          (input.fly
            ? fast
              ? 14
              : 7
            : swimming
              ? fast
                ? 4.4
                : 3
              : crouched()
                ? 1.8
                : fast
                  ? 8
                  : 5)) /
        Math.max(1, Math.hypot(x, z));
      move("x", (Math.cos(yaw) * x + Math.sin(yaw) * z) * speed);
      move("z", (Math.cos(yaw) * z - Math.sin(yaw) * x) * speed);
      const up = input.up || keys.has("Space");
      const down = input.down || keys.has("ShiftLeft");
      if (!up) spent = false;
      if (input.fly || climbing) {
        vertical =
          (input.fly ? (fast ? 10 : 5) : 4.6) * (Number(up) - Number(down));
      } else if (swimming) {
        if (down) {
          launch = false;
          vertical = -3.8;
        } else if (launch && vertical > 0) {
          vertical -= 21 * dt;
        } else if ((requested || (up && !spent)) && !wet(1.32)) {
          launch = spent = true;
          // Aim 1.45 blocks above the surface, compensating for the first gravity step.
          const depth = Math.floor(pos.y + (wet(1) ? 1 : 0.12)) + 1 - pos.y;
          vertical = Math.sqrt(42 * (depth + 1.45)) - 10.5 * dt;
          ground = false;
        } else {
          launch = false;
          vertical =
            up && !spent ? 4.6 : wet(1.28) ? 1.7 : wet(1.13) ? 0 : -1.5;
        }
      } else vertical = Math.max(-16, vertical - 21 * dt);
      requested = false;
      move("y", vertical * dt);
    }
    view.camera.position.copy(pos);
    view.camera.position.y += crouched() ? 1.26 : 1.56;
    view.camera.rotation.set(pitch, yaw, 0, "YXZ");
    reach = 8;
    if (input.third) {
      view.player(self, [pos.x, pos.y, pos.z, yaw]);
      view.camera.getWorldDirection(backward).negate();
      // Offset the camera along the local right axis so the avatar clears the reticle.
      const side =
        (input.left ? -1 : 1) * Math.min(0.24, view.camera.aspect * 0.44);
      backward.x += Math.cos(yaw) * side;
      backward.z -= Math.sin(yaw) * side;
      for (let n = 0; n < 40; n++) {
        const v = view.camera.position;
        const x = Math.floor(v.x + backward.x * 0.23),
          y = Math.floor(v.y + backward.y * 0.23),
          z = Math.floor(v.z + backward.z * 0.23);
        const b = cells![index(x, y, z)];
        if (
          x < 0 ||
          x >= width ||
          z < 0 ||
          z >= width ||
          y < 0 ||
          (b && !liquid(b) && b !== 129 && !flower(b))
        )
          break;
        v.addScaledVector(backward, 0.1);
        reach += 0.1;
      }
    } else if (view.guests.has(self)) view.remove(self);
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
    input.underwater = wet(crouched() ? 1.26 : 1.56);
    const fresh = stream();
    if (fresh.length) worker.postMessage({ chunks: fresh, edits: [] });
    scenery(now, input.mode, cells!, width, pos.x, pos.y, pos.z);
    if (input.sound && !input.paused) ambience(now);
    const paths = atlas.update(cells!, now);
    const weather = climate(
      input.weather,
      Date.now(),
      atlas.top[Math.floor(pos.x) + width * Math.floor(pos.z)] === 10,
    );
    grow(now, weather === "rain");
    view.weather(weather, now / 1000, pos, input.low, atlas.height);
    view.animals(paths, Date.now() / 1000, pos, input.low, view.tint);
    view.frame(now, input);
  }
  requestAnimationFrame(frame);
  window.addEventListener("blur", () => {
    keys.clear();
    input.x = input.y = 0;
    input.up = input.down = false;
  });
  // Avoid a synthetic click on the dialog that opens on pointerup.
  canvas.addEventListener("touchstart", (e) => e.preventDefault(), {
    passive: false,
  });
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => location.reload());
  return {
    atlas,
    map: (c: HTMLCanvasElement, large: boolean) => atlas.draw(c, yaw, large),
    camp: () => {
      if (!ready || !ground || input.fly || swimming || collides())
        return false;
      atlas.save();
      return true;
    },
    respawn: () => {
      if (!ready) return false;
      const before = pos.clone();
      for (const point of [atlas.home(), atlas.start]) {
        pos.copy(point);
        for (; pos.y <= 47; pos.y++) {
          if (collides() || wet(0.12)) continue;
          pos.y -= 0.05;
          const safe = collides();
          pos.y += 0.05;
          if (!safe) continue;
          vertical = 0;
          ground = true;
          launch = requested = false;
          input.up = input.down = false;
          return true;
        }
      }
      pos.copy(before);
      return false;
    },
    closeChest: () => {
      opened = -1;
    },
    undo,
    storeSlot,
    input,
    keys,
    look,
    edit,
    jump,
    resize,
    send,
  };
}
