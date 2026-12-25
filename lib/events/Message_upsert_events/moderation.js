import { repos } from "../../database/repos.js";
import { addWarning } from "../../database/warnings.js";
import { Antilink_warnings, Antibot, AntibotWarnings, Antimention_warnings, AntispamWarnings, Antitag_warnings, Antigroupstatus_warnings } from "../../database/models.js";

export const WARN_LIMIT = 3;

/** Applique l'action choisie (supp / warn / kick) contre un membre ; messages traduits via inst.t(`anti.<nom>.*`). */
export async function sanction(inst, ovl, ctx, { name, warnModel, settings, deleteKeys = [] }) {
  const { ms, ms_org, auteur_Message } = ctx;
  const user = `@${auteur_Message.split("@")[0]}`;
  const mentions = [auteur_Message];
  const say = (k, vars = {}) => ovl.sendMessage(ms_org, { text: inst.t(`anti.${name}.${k}`, { user, ...vars }), mentions }, { quoted: ms });
  const del = async () => { for (const key of deleteKeys) await ovl.sendMessage(ms_org, { delete: key }).catch(() => {}); };

  switch (settings.type) {
    case "supp":
      await say("supp");
      await del();
      break;
    case "kick":
      await say("kick");
      await del();
      await ovl.groupParticipantsUpdate(ms_org, [auteur_Message], "remove");
      break;
    case "warn": {
      const gid = inst.sid(ms_org);
      const { count, kicked } = await addWarning(warnModel, gid, auteur_Message, WARN_LIMIT);
      await del();
      if (kicked) {
        await say("warnkick");
        await ovl.groupParticipantsUpdate(ms_org, [auteur_Message], "remove");
      } else {
        await say("warn", { count, max: WARN_LIMIT });
      }
      break;
    }
  }
}

/**
 * Fabrique un filtre de modération. `detect(ctx)` est synchrone et rapide : la base (en cache) n'est
 * consultée que si le message correspond ET que le bot peut agir (admin, auteur non admin).
 */
export function makeModeration({ name, repo, warnModel, detect }) {
  return async function (inst, ovl, ctx) {
    if (!ctx.verif_Groupe || ctx.verif_Admin || !ctx.verif_Ovl_Admin) return;
    if (!detect(ctx)) return;
    const settings = await repos[repo].read(inst.sid(ctx.ms_org));
    if (settings.mode !== "oui") return;
    const { ms, ms_org, auteur_Message } = ctx;
    const key = { remoteJid: ms_org, fromMe: false, id: ms.key.id, participant: ms.key.participant || auteur_Message };
    await sanction(inst, ovl, ctx, { name, warnModel, settings, deleteKeys: [key] });
  };
}

const LINK_RE = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/i;
export const antilink = makeModeration({ name: "link", repo: "antilink", warnModel: Antilink_warnings, detect: (c) => c.texte && LINK_RE.test(c.texte) });
export const antibot = makeModeration({
  name: "bot", repo: "antibot", warnModel: AntibotWarnings,
  detect: (c) => !c.ms.key.fromMe && /^(BAES|BAE5|EVO|3EB0)/.test(c.ms.key.id || "")
});
export const antimention = makeModeration({ name: "mention", repo: "antimention", warnModel: Antimention_warnings, detect: (c) => !!c.ms.message?.groupStatusMentionMessage });
export const antitag = makeModeration({
  name: "tag", repo: "antitag", warnModel: Antitag_warnings,
  detect: (c) => (c.ms.message?.[c.mtype]?.contextInfo?.mentionedJid?.length || 0) > 30
});

/**
 * Statut de GROUPE (fonctionnalité native WhatsApp : un membre poste une mise à jour visible
 * uniquement dans ce groupe), distinct d'antimentiongc qui vise la mention du groupe dans un
 * statut PERSONNEL. `isGroupStatus` est un champ du message brut (pas du contenu), d'où `rawMs`.
 */
export const antigroupstatus = makeModeration({
  name: "groupstatus", repo: "antigroupstatus", warnModel: Antigroupstatus_warnings,
  detect: (c) => c.rawMs?.isGroupStatus === true
});

/** Anti-spam : 5 messages en moins de 15 s => suppression des messages + sanction. */
export async function antispam(inst, ovl, ctx) {
  const { verif_Groupe, verif_Admin, verif_Ovl_Admin, ms, ms_org, auteur_Message } = ctx;
  if (!verif_Groupe || verif_Admin || !verif_Ovl_Admin || !auteur_Message || !ms.key?.id) return;
  const settings = await repos.antispam.read(inst.sid(ms_org));
  if (settings.mode?.toLowerCase() !== "oui") return;

  const now = Date.now();
  let users = inst.spam.get(ms_org);
  if (!users) inst.spam.set(ms_org, (users = new Map()));
  let st = users.get(auteur_Message);
  if (!st) users.set(auteur_Message, (st = { msgs: [], until: 0, last: 0 }));
  st.last = now;
  const keyOf = (id) => ({ remoteJid: ms_org, fromMe: false, id, participant: ms.key.participant || auteur_Message });

  if (now < st.until) { // surveillance renforcée après une détection : tout est supprimé
    await ovl.sendMessage(ms_org, { delete: keyOf(ms.key.id) }).catch(() => {});
    return;
  }
  st.msgs.push({ id: ms.key.id, t: now });
  if (st.msgs.length > 10) st.msgs.shift();
  for (let i = 0; i <= st.msgs.length - 5; i++) {
    if (st.msgs[i + 4].t - st.msgs[i].t < 15000) {
      const batch = st.msgs.slice(i, i + 5);
      st.until = now + 2500;
      st.msgs = st.msgs.slice(-1);
      await sanction(inst, ovl, ctx, { name: "spam", warnModel: AntispamWarnings, settings, deleteKeys: batch.map((m) => keyOf(m.id)) });
      return;
    }
  }
}
