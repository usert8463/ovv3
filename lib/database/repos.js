import { Repo } from "./repo.js";
import { WA_CONF, WA_CONF2, ChatbotConf, GroupSettings, Events2, Antilink, Antitag, Antispam, Antibot, Antimention, Antigroupstatus, Antigroupcall, Kv } from "./models.js";

const modeDefaults = { mode: "non", type: "supp" };
/** Dépôts partagés (un cache par table) ; les identifiants sont déjà « scopés » par instance. */
export const repos = {
  conf: new Repo(WA_CONF, { defaults: { presence: "rien", lecture_status: "non", like_status: "non", dl_status: "non", antivv: "non", antidelete: "non", mention: "1" } }),
  conf2: new Repo(WA_CONF2, { defaults: { autoreact_msg: "non", anticall: "non", autoread_msg: "non" } }),
  chatbot: new Repo(ChatbotConf, { defaults: { chatbot_pm: "non", chatbot_gc: "non", enabled_ids: "[]" } }),
  groupSettings: new Repo(GroupSettings, { defaults: { welcome: "non", goodbye: "non", antipromote: "non", antidemote: "non" } }),
  events2: new Repo(Events2, { defaults: { welcome_msg: null, goodbye_msg: null, promoteAlert: "non", demoteAlert: "non" } }),
  antilink: new Repo(Antilink, { defaults: modeDefaults }),
  antitag: new Repo(Antitag, { defaults: modeDefaults }),
  antispam: new Repo(Antispam, { defaults: modeDefaults }),
  antibot: new Repo(Antibot, { defaults: modeDefaults }),
  antimention: new Repo(Antimention, { defaults: modeDefaults }),
  antigroupstatus: new Repo(Antigroupstatus, { defaults: modeDefaults }),
  antigroupcall: new Repo(Antigroupcall, { defaults: { mode: "non" } }),
  kv: new Repo(Kv, { pk: "key", defaults: { value: "{}" } })
};
