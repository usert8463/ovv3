# OVL-MD V3

Bot WhatsApp multi-appareil **multi-instances** (ES modules, Node ≥ 20) basé sur Baileys 7.
Un seul bot déployé peut héberger **ton compte et ceux de tes proches**, chacun avec ses propres réglages.

## Démarrage rapide

```bash
cp .env.example .env     # remplis SESSION_ID et NUMERO_OWNER
npm install
npm start                # superviseur + bot (relance automatique)
npm test                 # 49 tests automatiques (faux socket WhatsApp, aucun accès réseau)
```

Hébergeurs (Koyeb, Render, Heroku…) : déploie avec le `Dockerfile` et saisis les variables dans le tableau de bord (jamais dans un fichier du dépôt).
La `SESSION_ID` se génère sur le site de sessions (`Ovl-MD_xxx_SESSION-ID`) ; le bot la récupère sur `ovl-web.koyeb.app` (variable `SESSION_API` pour changer le serveur).

## Variables

| Variable | Rôle | Défaut |
|---|---|---|
| `SESSION_ID` | session de **ton** compte | — |
| `NUMERO_OWNER`, `NOM_OWNER`, `NOM_BOT` | identité du propriétaire / du bot | — |
| `PREFIXE` | préfixe(s) des commandes : `.` (un seul), `.,/,+` (plusieurs à la fois), `none` ou vide (aucun requis) | `.` |
| `MODE` | `public` ou `private` | `public` |
| `BOT_LANGUE` | `fr` ou `en` | `fr` |
| `DATABASE` | URL Postgres (sinon SQLite local) | SQLite |
| `MAX_SESSIONS` | nombre max d'instances « amis » | 30 |
| `TELEMETRY_URL` | tableau de bord recevant l'état du bot toutes les 30 s ; `off` pour désactiver | tableau de bord par défaut |
| `UPDATE_REPO` | dépôt utilisé par `update` | `Ainz-devs/ovl` |
| `MAX_CONCURRENT_CMDS`, `STORE_MAX`, `NODE_MAX_MB` | réglages de performance | 16 / 800 / — |

## Partager le bot avec des proches (multi-instances)

1. Le proche génère **sa** SESSION_ID sur le site de sessions.
2. Tu lui envoies la commande `connect <SESSION_ID>` depuis ton bot (propriétaire de l'instance principale uniquement).
3. En moins de 30 s, son compte devient une **instance** indépendante (classe `OvlInstance`) :
   - préfixe, mode, nom du bot, langue, sudo, bannis, anti-link/spam…, welcome/goodbye, chatbot, mention… **propres à lui** ;
   - il est propriétaire de **son** instance (`NUMERO_OWNER` = son numéro) et règle tout avec `setvar PREFIXE = !`, `lang en`, etc. ;
   - il n'a **aucun** pouvoir sur le serveur : `restart`, `update`, `connect`, `disconnect`, plugins sont réservés à l'instance principale.
4. `instances` (principale) liste les instances et leur état ; `disconnect <numéro>` en retire une.

L'économie et le classement restent communs à toutes les instances. Une déconnexion (session terminée) retire automatiquement l'instance.

## Architecture

```
index.js                  superviseur (relance le worker, remplace pm2)
config.js                 configuration globale (+ modèle des instances secondaires)
lib/lib/
  client.js               WhatsAppBot : gestionnaire d'instances, web, maintenance
  instance.js             OvlInstance : UN compte WhatsApp (socket, config, caches, listes)
  ovlcmd.js  plugin.js    registre des commandes (index O(1)) et chargeur de plugins
  langue.js               i18n fr (langue 1) / en (langue 2), repli automatique sur le français
  ranking.js store.js cache.js   XP par lots, mémoire des messages (LRU), TTL/sémaphore
lib/events/               message_upsert (pipeline), connexion, groupes, appels, modération
lib/database/             1 connexion, modèles, caches (Repo/ScopedList), vue par instance (scoped.js)
lib/cmd/                  362 commandes (mêmes noms/alias que l'ancien bot) + Instances.js
lib/langue/{fr,en}.json   textes
test/                     tests de bout en bout + cohérence des traductions
```

### Préfixe

`PREFIXE` accepte un seul caractère (`.`), plusieurs à la fois séparés par une virgule ou une espace (`.,/,+` : `.`, `/` et `+` fonctionnent tous), ou `none` / une valeur vide pour qu'aucun préfixe ne soit requis. Se change avec `setvar PREFIXE = .,/,+` (propriétaire uniquement), par instance.

### Numéros développeur

`$ <commande shell>` et `> <code JavaScript>` sont réservés à deux numéros **fixés dans le code** (`config.js`), pas configurables par variable d'environnement : ce sont les commandes les plus sensibles du bot (accès shell complet), valables sur chaque déploiement de ce code, y compris ceux de tes proches. Pour les retirer ou les changer, modifie `DEV_NUMBERS` directement dans `config.js`.

### Ajouter une langue
Copie `lib/langue/fr.json` en `lib/langue/es.json`, traduis, c'est tout : `lang es` la propose. Les clés manquantes retombent sur le français.

### Écrire une commande
```js
import { ovlcmd } from "../lib/ovlcmd.js";
import { trd } from "../lib/langue.js";
ovlcmd({ nom_cmd: "hello", classe: "Fun", desc: trd("hello.desc") }, async (ms_org, ovl, { repondre, t, cfg, db, fns, inst }) => {
  repondre(t("hello.salut", { nom: cfg.NOM_BOT }));
});
```
`t`, `cfg`, `db(Modèle)`, `fns.*` sont **propres à l'instance** qui exécute la commande. Drapeaux : `ownerOnly`, `hostOnly`.
Les anciens plugins CommonJS (`require("../lib/ovlcmd")`, `require("../DataBase/...")`, `require("../set")`) fonctionnent sans modification.

## Nouvelles commandes (cette session)

- **Modération de groupe** : `antigroupstatus` (statut de GROUPE natif WhatsApp — distinct de `antimentiongc`, qui vise la mention du groupe dans un statut personnel), `antigroupcall` (bloque les appels lancés dans un groupe, par groupe, distinct de l'`anticall` général).
- **Chaînes** : `follow <lien ou code>`, `unfollow <lien, code ou jid>`.
- **Statut de groupe** : `postgroupstatus <texte>` (ou en réponse à une image/vidéo) — poste un statut visible uniquement par les membres du groupe.
- **Statuts** : `commentstatus` (on/off, add/del/reset) commente automatiquement les statuts vus avec une vraie phrase, pas juste un like ; liste par défaut modifiable. `nolike add/del/list @user` exclut quelqu'un du like **et** du commentaire automatiques. `schedulestatus <minutes|HH:MM> <texte>` (ou en réponse à une image/vidéo), `schedulestatus list`, `schedulestatus cancel <id>` — programme l'envoi d'un statut.
- **Stickers sonores** : `crop aud`, `circle aud`, `round aud` ajoutent le son de la vidéo source au sticker si elle en a un (sinon comportement inchangé). `take` garde automatiquement le son d'un sticker sonore cité. `as` crée un sticker sonore : en réponse directe à une vidéo avec son, ou en deux temps (`as` sur un sticker puis `as` sur un audio, dans n'importe quel ordre, puis `as result` — même principe que `fusion`).
- **Vues uniques** : `vv`/`vv2` ne téléchargent plus rien au moment où on les tape — le média est capturé automatiquement dès sa réception (son contenu peut expirer côté serveur WhatsApp peu après) et gardé 1h en mémoire ; `vv`/`vv2` le retrouvent par ce biais. `antivv on/off` renvoie en plus, immédiatement, chaque vue unique reçue vers la messagerie privée du propriétaire.
- **Navigateur** : le socket se présente maintenant comme `Browsers.macOS("Safari")`.

## Compatibilité avec l'ancien bot
Mêmes tables et colonnes (une base existante est reprise telle quelle), même format de SESSION_ID et même serveur de sessions, mêmes variables d'environnement, mêmes commandes et alias.
