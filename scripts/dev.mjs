// Start the SQLite API and Vite in one process so they share a lifecycle.
import "../adapters/local/server.ts";
import { createServer } from "vite";
const server = await createServer({
  root: "apps/web",
  server: { host: process.argv.includes("--lan") ? "0.0.0.0" : "127.0.0.1" },
});
await server.listen();
server.printUrls();
