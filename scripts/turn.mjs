// Runs a command when it is this repo's turn to use the computer for browser tests, or right away where 2draw.net's queue isn't there.
//   node scripts/turn.mjs <command> [<argument> …]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
const queue = path.join(os.homedir(), "github/2draw.net/worker/scripts/lib/e2e-lock.ts"),
  lock = fs.existsSync(queue) ? await import(queue) : null;
await lock?.e2eLock("history site tests", 20);
spawn(process.argv[2], process.argv.slice(3), { stdio: "inherit" }).on("exit", (code) => {
  lock?.e2eUnlock();
  process.exit(code ?? 1);
});
