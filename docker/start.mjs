// Container entrypoint: starts the Next.js server, then rebuilds the public
// page from the database (the image itself is built without database access).
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";

const port = process.env.PORT || "3000";
const token = randomBytes(24).toString("hex");
const base = `http://127.0.0.1:${port}`;

const server = spawn(process.execPath, ["server.js"], {
  stdio: "inherit",
  env: { ...process.env, PORT: port, HOSTNAME: "0.0.0.0", BOOT_TOKEN: token },
});
server.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.kill(signal));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (let attempt = 0; attempt < 60; attempt++) {
  await sleep(500);
  try {
    const res = await fetch(`${base}/api/internal/refresh`, { method: "POST", headers: { "x-boot-token": token } });
    if (res.status !== 204) continue;
    await fetch(base).catch(() => {}); // warm the page so the first visitor doesn't wait
    console.log("Public page refreshed from the database.");
    break;
  } catch {
    // Server not listening yet.
  }
}
