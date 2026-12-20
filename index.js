import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/**
 * Superviseur : relance le bot s'il s'arrête (commande restart/update, crash...). Remplace pm2 :
 * un paquet de moins, ~50 Mo de RAM économisés. Les erreurs en boucle ralentissent la relance (anti-crash-loop).
 */
if (!process.env.OVL_WORKER) {
  let fast = 0, stopping = false, child;
  const launch = () => {
    const started = Date.now();
    const args = process.env.NODE_MAX_MB ? [`--max-old-space-size=${process.env.NODE_MAX_MB}`] : [];
    child = spawn(process.execPath, [...args, fileURLToPath(import.meta.url)], { stdio: "inherit", env: { ...process.env, OVL_WORKER: "1" } });
    child.on("exit", (code, signal) => {
      if (stopping) return process.exit(code ?? 0);
      fast = Date.now() - started < 15000 ? fast + 1 : 0;
      const wait = fast >= 5 ? 30000 : 1500;
      console.log(`♻️ Processus arrêté (code ${code ?? signal}). Relance dans ${wait / 1000}s...`);
      setTimeout(launch, wait);
    });
  };
  for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { stopping = true; child?.kill(s); setTimeout(() => process.exit(0), 8000).unref(); });
  launch();
} else {
  await import("./lib/lib/boot.js");
}
