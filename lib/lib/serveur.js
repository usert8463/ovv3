import express from "express";
import config from "../../config.js";

const HTML = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OVL-MD V3</title>
<style>
*{margin:0;box-sizing:border-box}body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#060610;color:#e8e8f0;min-height:100vh;display:grid;place-items:center;background-image:linear-gradient(rgba(0,255,200,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,200,.03) 1px,transparent 1px);background-size:40px 40px}
.card{background:rgba(13,13,32,.9);border:1px solid rgba(0,255,200,.14);border-radius:22px;padding:2.4rem 2rem;text-align:center;width:90%;max-width:360px}
h1{font-size:1.8rem}h1 span{background:linear-gradient(90deg,#00ffc8,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{font-family:ui-monospace,Menlo,monospace;font-size:.7rem;color:#e8e8f066;letter-spacing:.12em;text-transform:uppercase;margin:.4rem 0 1.6rem}
.st{display:inline-flex;gap:8px;align-items:center;padding:8px 18px;border-radius:100px;border:1px solid rgba(0,255,200,.2);color:#00ffc8;font-family:ui-monospace,Menlo,monospace;font-size:.72rem;margin-bottom:1.6rem}
.d{width:7px;height:7px;border-radius:50%;background:#00ffc8;animation:b 2s infinite}@keyframes b{50%{opacity:.25}}
.f{font-family:ui-monospace,Menlo,monospace;font-size:.62rem;color:#e8e8f033}@media(prefers-reduced-motion:reduce){.d{animation:none}}
</style></head><body><div class="card"><h1>OVL-MD <span>V3</span></h1><p class="sub">Assistant WhatsApp</p><div class="st"><span class="d"></span>Serveur en ligne</div><div class="f">By Ainz ◆ OVL-MD-V3 Bot</div></div></body></html>`;

export function server(manager, onListen) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'" });
    next();
  });
  app.get("/", (req, res) => res.type("html").send(HTML));
  // aucune donnée sensible (ni numéros, ni sessions) : uniquement des compteurs
  app.get("/healthz", (req, res) => {
    const s = manager.status();
    res.json({ ok: true, uptime: s.uptime, instances: s.instances.length, connected: s.instances.filter((i) => i.state === "open").length });
  });
  app.use((req, res) => res.status(404).type("text").send("Not found"));
  return app.listen(config.PORT, () => {
    console.log(`🌐 Serveur Web démarré sur le port ${config.PORT}`);
    onListen?.();
  });
}
