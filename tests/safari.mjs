import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 950, height: 320 } });
  await page.goto(
    (process.env.BASE_URL || "http://127.0.0.1:5173") + "/src/flow.ts",
  );
  const stats = await page.evaluate(async () => {
    const text = await (await fetch("/src/wildlife.ts")).text();
    const T = await import(text.match(/import \* as T from "([^"]+)"/)[1]);
    const { wildlife } = await import("/src/wildlife.ts");
    const scene = new T.Scene(),
      draw = wildlife(scene);
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(950, 320);
    document.body.replaceChildren(renderer.domElement);
    document.body.style.margin = "0";
    scene.background = new T.Color("#d6eee9");
    const camera = new T.OrthographicCamera(-7.125, 7.125, 2.4, -2.4, 0.1, 100);
    camera.position.set(0, 4, 18);
    camera.lookAt(0, 1.8, 0);
    const paths = [4, 5, 6, 7, 8].map((kind, i) => ({
      kind,
      x: (i - 2) * 2.69,
      y: kind === 8 ? 2.1 : 0,
      z: 0,
      length: 0,
      dx: 0.68,
      dz: 0.74,
      phase: 0,
    }));
    const pos = new T.Vector3(),
      tint = new T.Color("#ffffff");
    const mesh = scene.children.find((m) => m.isInstancedMesh);
    function frame(t) {
      draw(paths, t, pos, false, tint);
      renderer.render(scene, camera);
      return mesh.instanceMatrix.array.slice(0, mesh.count * 16);
    }
    const a = frame(1),
      b = frame(1.5);
    const results = {
      animated: a.some((v, j) => v !== b[j]),
      finite: b.every(Number.isFinite),
      parts: mesh.count,
      calls: renderer.info.render.calls,
    };
    return results;
  });
  console.log(stats);
  assert(
    stats.finite && stats.animated && stats.parts > 75 && stats.calls === 1,
  );
  await page.screenshot({ path: "/tmp/safari.png" });
} finally {
  await browser.close();
}
