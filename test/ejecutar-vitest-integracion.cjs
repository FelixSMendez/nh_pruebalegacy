const { spawn } = require("node:child_process");

/** pnpm usa un lanzador .cmd en Windows y un ejecutable en Linux y macOS. */
function ejecutarVitestIntegracion(archivo, entorno) {
  const args = [
    "--dir",
    "frontend",
    "exec",
    "vitest",
    "run",
    archivo,
    "--config",
    "vite.config.ts",
  ];
  return process.platform === "win32"
    ? spawn(
        process.env.ComSpec || "cmd.exe",
        ["/d", "/s", "/c", "pnpm", ...args],
        {
          env: entorno,
          windowsHide: true,
        },
      )
    : spawn("pnpm", args, { env: entorno });
}

module.exports = { ejecutarVitestIntegracion };
