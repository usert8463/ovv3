import { WhatsAppBot } from "./index.js";

// bruit de libsignal/baileys sans intérêt
const noisy = /^(Closing|Removing old|Decrypted|Session error|Failed to decrypt|Bad MAC|Over \d+ messages|Closing open session|Migrating)/;
for (const level of ["info", "warn", "error"]) {
  const orig = console[level].bind(console);
  console[level] = (...a) => { if (typeof a[0] === "string" && noisy.test(a[0])) return; orig(...a); };
}

process.on("uncaughtException", (e) => console.error("Erreur inattendue :", e));
process.on("unhandledRejection", (r) => console.error("Rejection non gérée :", r));

const bot = new WhatsAppBot();
bot.startWebServer();
bot.startPrincipalSession().catch((e) => console.error("Démarrage :", e));

const stop = async () => { await bot.shutdown(); process.exit(0); };
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
