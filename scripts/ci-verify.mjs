import { spawn } from "node:child_process";
import { once } from "node:events";

const children = [];

function start(args) {
  const child = spawn(process.execPath, args, { stdio: "inherit" });
  children.push(child);
  return child;
}

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
}

try {
  start(["node_modules/vite/bin/vite.js", "build"]);
  await once(children[0], "exit");
  if (children[0].exitCode !== 0) throw new Error("Vite build failed");

  const preview = start([
    "node_modules/vite/bin/vite.js",
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    "4173",
  ]);

  const deadline = Date.now() + 30000;
  let ready = false;
  while (Date.now() < deadline && !ready) {
    try {
      const response = await fetch("http://127.0.0.1:4173/");
      ready = response.ok;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  if (!ready) throw new Error("Preview server did not start");

  const verify = start(["scripts/verify-site.mjs"]);
  await once(verify, "exit");
  preview.kill();
  if (verify.exitCode !== 0) process.exitCode = 1;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  shutdown();
}
