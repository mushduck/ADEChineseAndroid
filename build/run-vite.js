const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const tmpDir = path.join(root, ".vite-tmp");
fs.mkdirSync(tmpDir, { recursive: true });

const args = process.argv.slice(2);
const viteBin = path.join(root, "node_modules", "vite", "bin", "vite.js");
const result = spawnSync(process.execPath, [viteBin, ...args], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, TEMP: tmpDir, TMP: tmpDir },
});

fs.rmSync(tmpDir, { recursive: true, force: true });
process.exit(result.status ?? 1);
