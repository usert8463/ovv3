import axios from "axios";
import * as cheerio from "cheerio";
import FormData from "form-data";
import * as cookie from "cookie";

const UA = { "User-Agent": "GoogleBot" };

function parseCookies(setCookie = []) {
  const jar = setCookie.map((c) => cookie.parse(c)).reduce((a, b) => ({ ...a, ...b }), {});
  return Object.entries({ __cfduid: jar.__cfduid, PHPSESSID: jar.PHPSESSID })
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => cookie.stringifyCookie ? cookie.stringifyCookie({ [k]: v }) : `${k}=${v}`)
    .join("; ");
}

/** Génère un logo via ephoto360/textpro (axios + form-data : node-fetch n'était même pas dans les dépendances). */
const textmaker = async (url, texts, radioOption = "") => {
  texts = texts.split(";");
  const first = await axios.get(url, { headers: UA, timeout: 20000 });
  const sessionCookies = parseCookies(first.headers["set-cookie"]);
  const $ = cheerio.load(first.data);
  const token = $('input[name="token"]').attr("value");
  const buildServer = $('input[name="build_server"]').attr("value");
  const buildServerId = $('input[name="build_server_id"]').attr("value");

  const radios = $("input[name^='radio0[radio]']").map((i, el) => $(el).val()).get();
  if (radios.length && !radioOption) radioOption = radios[Math.floor(Math.random() * radios.length)];

  const form = new FormData();
  texts.forEach((t) => form.append("text[]", t.trim()));
  form.append("submit", "Go");
  if (radioOption) form.append("radio0[radio]", radioOption);
  form.append("token", token);
  form.append("build_server", buildServer);
  form.append("build_server_id", buildServerId);

  const post = await axios.post(url, form.getBuffer(), {
    headers: { Accept: "*/*", "Accept-Language": "en-US,en;q=0.9", ...UA, Cookie: sessionCookies, ...form.getHeaders() },
    timeout: 30000, responseType: "text"
  });
  const $r = cheerio.load(post.data);
  const resultValue = url.includes("en.ephoto360.com") ? $r('input[name="form_value_input"]').attr("value") : $r("#form_value").first().text();
  if (!resultValue) return { status: false };
  const r = JSON.parse(resultValue);

  const final = new FormData();
  final.append("id", r.id);
  r.text.forEach((t) => final.append("text[]", t));
  final.append("token", r.token);
  final.append("build_server", r.build_server);
  final.append("build_server_id", r.build_server_id);
  if (r.radio0) final.append("radio0[radio]", r.radio0.radio);

  const res = await axios.post(`${url.split("/").slice(0, 3).join("/")}/effect/create-image`, final.getBuffer(), {
    headers: { Accept: "*/*", "Accept-Language": "en-US,en;q=0.9", ...UA, Cookie: sessionCookies, ...final.getHeaders() },
    timeout: 30000
  });
  if (!res.data?.image) throw new Error("textmaker: Erreur lors de la génération de l'image");
  return { status: res.data.success, url: `${buildServer}${res.data.image}` };
};

export default textmaker;
