// Vérifie le pipeline ffmpeg réel pour les stickers sonores (hors réseau WhatsApp).
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import { ok, summary, section } from "./helpers.mjs";

function hasAudioTrack(filePath) {
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", filePath]).toString();
    return out.trim().length > 0;
  } catch { return false; }
}
function ffmpegRun(args) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", args);
    let stderr = "";
    p.stderr.on("data", (d) => (stderr += d));
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg (${code}): ${stderr.slice(-300)}`))));
  });
}
async function extractStickerSound(filePath) {
  if (!hasAudioTrack(filePath)) return null;
  const out = `/tmp/stk/out_${Date.now()}.ogg`;
  await ffmpegRun(["-y", "-i", filePath, "-t", "29", "-vn", "-c:a", "libopus", "-b:a", "64k", "-ar", "48000", "-ac", "1", out]);
  return out;
}

section("pipeline audio des stickers (ffmpeg réel)");
ok("détecte une piste audio sur la vidéo qui en a une", hasAudioTrack("/tmp/stk/with_audio.webm"));
ok("ne détecte aucune piste sur la vidéo muette", !hasAudioTrack("/tmp/stk/no_audio.webm"));

const out1 = await extractStickerSound("/tmp/stk/with_audio.webm");
ok("extrait un fichier .ogg pour la vidéo avec son", !!out1 && fs.existsSync(out1));
const magic = fs.readFileSync(out1).subarray(0, 4).toString("ascii");
ok("le fichier produit est bien un conteneur Ogg (magic 'OggS')", magic === "OggS", magic);
const sizeKB = fs.statSync(out1).size / 1024;
ok("le fichier reste largement sous 1 Mo (limite WhatsApp)", sizeKB < 900, `${sizeKB.toFixed(1)} Ko`);

const out2 = await extractStickerSound("/tmp/stk/no_audio.webm");
ok("renvoie null pour une vidéo sans son (pas d'erreur, pas de fichier vide créé)", out2 === null);

// piste trop longue (>29s) : vérifie le découpage
await ffmpegRun(["-y", "-f", "lavfi", "-i", "sine=frequency=220:duration=45", "/tmp/stk/long_audio.ogg"]);
const out3 = await extractStickerSound("/tmp/stk/long_audio.ogg");
const dur = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out3]).toString().trim();
ok("un audio de 45s est bien découpé à 29s max", parseFloat(dur) <= 29.5, dur);

for (const f of [out1, out2, out3].filter(Boolean)) fs.unlinkSync(f);
process.exit(summary() ? 1 : 0);
