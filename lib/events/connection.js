import fs from "node:fs";
import { DisconnectReason } from "@whiskeysockets/baileys";
import { cmd } from "../lib/ovlcmd.js";
import { decodeJid } from "../utils/jid.js";

const pkg = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

export default async function connection_update(update, ovl, inst) {
  if (inst.stopped || inst.sock !== ovl) return; // événement d'un ancien socket
  const { connection, lastDisconnect } = update;

  if (connection === "connecting") {
    if (inst.state !== "reconnecting") inst.state = "starting";
    return;
  }

  if (connection === "open") {
    inst.state = "open";
    inst.attempts = 0;
    inst.numero ||= decodeJid(ovl.user.id).split("@")[0];
    console.log(`✅ Instance ${inst.name} en ligne (${inst.numero})`);
    inst.manager.emit?.("open", inst);
    if (!inst.openedOnce) {
      inst.openedOnce = true;
      const c = inst.cfg;
      const text = inst.t("connexion.demarrage", {
        prefixe: c.PREFIXE, mode: c.MODE, commandes: cmd.length, version: pkg.version, instance: inst.isPrimary ? inst.t("connexion.principale") : inst.numero
      });
      await ovl.sendMessage(inst.idBot, {
        text,
        contextInfo: { forwardingScore: 1, isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: "120363371282577847@newsletter", newsletterName: "OVL-MD" } }
      }).catch(() => {});
    }
    return;
  }

  if (connection === "close") {
    const code = lastDisconnect?.error?.output?.statusCode ?? lastDisconnect?.error?.statusCode;
    if (code === DisconnectReason.loggedOut) {
      inst.state = "logged_out";
      inst.closeSocket();
      console.log(`⛔ Instance ${inst.name} déconnectée (session terminée)`);
      inst.manager.onLoggedOut?.(inst);
    } else if (code === DisconnectReason.connectionReplaced) {
      inst.state = "replaced";
      inst.closeSocket();
      console.log(`⚠️ Instance ${inst.name} remplacée par une autre connexion : arrêt (pas de boucle de reconnexion).`);
    } else {
      if (code === DisconnectReason.badSession) inst.forceRestore = true;
      console.log(`⚠️ Instance ${inst.name} : connexion perdue (code ${code ?? "?"}), reconnexion...`);
      inst.scheduleRestart(code === DisconnectReason.restartRequired ? 500 : 0);
    }
  }
}
