import { spawn } from "node:child_process";

function run(script) {
  return new Promise((resolve, reject) => {
    const child = spawn("npm", ["run", script], { stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code, signal) => code === 0 ? resolve() : reject(new Error(`${script} failed (${signal ?? code})`)));
  });
}

await run("lint");
await run("test:run");
console.log("fast verification passed");
