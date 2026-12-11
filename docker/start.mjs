// Container entrypoint: starts the Next.js server, then rebuilds the public
// page from the database (the image itself is built without database access).
// The database may come up later than this container (e.g. after a power cut),
// so the rebuild waits until the database can be read.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";

const port = process.env.PORT || "3000";
const token = randomBytes(24).toString("hex");
const base = `http://127.0.0.1:${port}`;
const WAIT_LIMIT_MS = 10 * 60 * 1000;
const MAX_DELAY_MS = 10_000;

const server = spawn(process.execPath, ["server.js"], {
  stdio: "inherit",
  env: { ...process.env, PORT: port, HOSTNAME: "0.0.0.0", BOOT_TOKEN: token },
});
server.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.kill(signal));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const started = Date.now();
let delay = 500;
let lastReason = "";
let refreshed = false;

while (Date.now() - started < WAIT_LIMIT_MS) {
  await sleep(delay);
  let reason;
  try {
    const res = await fetch(`${base}/api/internal/refresh`, { method: "POST", headers: { "x-boot-token": token } });
    if (res.status === 204) {
      await fetch(base).catch(() => {}); // warm the page so the first visitor doesn't wait
      console.log("Public page refreshed from the database.");
      refreshed = true;
      break;
    }
    reason = res.status === 503 ? `database not ready: ${(await res.text()) || "unknown error"}` : `refresh answered ${res.status}`;
  } catch {
    reason = null; // Server not listening yet: normal for the first second or two.
  }
  if (reason) {
    if (reason !== lastReason) console.log(`Waiting for the database before refreshing the public page (${reason})`);
    lastReason = reason;
    delay = Math.min(delay * 2, MAX_DELAY_MS);
  }
}

if (!refreshed) {
  console.error(
    `Gave up refreshing the public page after ${WAIT_LIMIT_MS / 60000} minutes (${lastReason || "server did not start"}). ` +
      "Visitors see the placeholder page. Fix the database, then run: docker compose restart web",
  );
}
