// build.mjs — macht aus content/*.md die Website in public/.
// Aufruf: node build.mjs
//
// Grundsatz: Nur Einträge mit "visibility: public" werden gebaut.
// Alles andere wird gar nicht erst erzeugt (nicht versteckt). Am Ende prüft
// der Build alle erzeugten Dateien noch einmal und bricht ab, wenn darin
// Titel oder Adressen nicht-öffentlicher Einträge vorkommen.

import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

const OUT = "public";
const site = yaml.load(fs.readFileSync("site.yml", "utf8"));
const kontakt = site.kontakt || {};

// ─── 1. Einträge lesen ───────────────────────────────────────────────────
const str = (v) => (v == null ? "" : String(v));
function readEntry(file) {
  const raw = fs.readFileSync(path.join("content", file), "utf8");
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const fm = m ? yaml.load(m[1], { schema: yaml.CORE_SCHEMA }) || {} : {};
  return {
    slug: file.replace(/\.md$/, ""),
    fm,
    body: (m ? m[2] : raw).replace(/\\\[\\\[/g, "[[").replace(/\\\]\\\]/g, "]]").trim(),
    title: str(fm.title) || file.replace(/\.md$/, ""),
    type: str(fm.type) || "note",
    status: str(fm.status) || "fragment",
    visibility: str(fm.visibility) || "private", // ohne Angabe: privat
  };
}
const all = fs.readdirSync("content").filter((f) => f.endsWith(".md")).map(readEntry);
const pub = all.filter((e) => e.visibility === "public");
const hidden = all.filter((e) => e.visibility !== "public");
const E = new Map(pub.map((e) => [e.slug, e]));
// Bezüge können als Name ("lazerhaze") oder als Pfad ("content/lazerhaze.md", so speichert Pages CMS) dastehen.
for (const e of all) e.fm.related = [].concat(e.fm.related || []).map((r) => str(r).replace(/^.*\//, "").replace(/\.md$/, "")).filter(Boolean);

// ─── 2. Hilfen ───────────────────────────────────────────────────────────
const esc = (s) => str(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const STAT = { ongoing: "läuft", done: "abgeschlossen", development: "in arbeit", idea: "idee", published: "erschienen", fragment: "fragment" };
const CAT = { kunst: "K", musik: "M", forschung: "F", institution: "I", lehre: "L", gestaltung: "G" };
const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const isText = (e) => e.type === "note" || e.type === "document" || e.fm.publikation != null;
const isWork = (e) => e.type === "project" || e.type === "note";

function mdate(fm) {
  const m = str(fm.date).match(/(\d{4})-(\d\d)-(\d\d)/);
  if (!m) return ["", ""];
  if (m[2] === "01" && m[3] === "01") return [m[1], str(fm.date)];
  return [`${m[3]}-${MON[+m[2] - 1]}-${m[1]}`, str(fm.date)];
}
const year4 = (fm) => { const m = (str(fm.year) || str(fm.date)).match(/(?:19|20)\d\d/); return m ? +m[0] : 0; };

// Verweise: in der Wand-Ansicht öffnen sie Fenster, auf den einfachen Seiten sind es normale Links.
const href = (e) => `/${isWork(e) && e.type !== "note" ? "arbeiten" : "texte"}/${e.slug}/`;
const linkApp = (e, label) => `<a href="${href(e)}" ${isWork(e) ? "data-go" : "data-read"}="${e.slug}">${label ?? esc(e.title)}</a>`;
const linkStatic = (e, label) => `<a href="${href(e)}">${label ?? esc(e.title)}</a>`;

function inline(t, link) {
  t = esc(t);
  // [[eintrag]] oder [[eintrag|eigener Text]]. Nicht-öffentliche Ziele: nur der Text bleibt, ohne Link.
  t = t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, s, label) => { const e = E.get(s.trim()); return e ? link(e, label) : (label || ""); });
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener" target="_blank">$1</a>');
  t = t.replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, '<a href="$1" rel="noopener" target="_blank">$1</a>');
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
  return t;
}
function md(body, link = linkApp, h = "h3") {
  const out = []; let para = [], list = [], quote = [];
  const flush = () => {
    if (para.length) out.push("<p>" + para.map((l) => inline(l.replace(/ {2,}$/, ""), link)).join("<br>") + "</p>"), (para = []);
    if (list.length) out.push("<ul>" + list.map((l) => "<li>" + inline(l, link) + "</li>").join("") + "</ul>"), (list = []);
    if (quote.length) out.push("<blockquote><p>" + quote.map((l) => inline(l, link)).join("<br>") + "</p></blockquote>"), (quote = []);
  };
  for (const raw of body.split(/\r?\n/)) {
    const l = raw.replace(/\s+$/, (s) => (s.startsWith("  ") ? "  " : ""));
    if (!l.trim()) { flush(); continue; }
    if (/^(\* ?){3,}$|^(- ?){3,}$|^(_ ?){3,}$/.test(l.trim())) { flush(); out.push("<hr>"); continue; }
    if (/^#{1,6}\s/.test(l)) { flush(); out.push(`<${h}>` + inline(l.replace(/^#+\s*/, ""), link) + `</${h}>`); continue; }
    if (/^[-*] /.test(l)) { if (para.length || quote.length) flush(); list.push(l.slice(2).trim()); continue; }
    if (/^> ?/.test(l)) { if (para.length || list.length) flush(); quote.push(l.replace(/^> ?/, "")); continue; }
    if (list.length || quote.length) flush();
    para.push(l.trim().length < l.length && l.endsWith("  ") ? l.trim() + "  " : l.trim());
  }
  flush();
  return out.join("");
}
const plain = (body) => body.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, s, label) => label || E.get(s.trim())?.title || "")
  .replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/^#+\s*/gm, "").replace(/<!--[\s\S]*?-->/g, "").trim();
const ksize = (b) => `${Math.max(0.1, Buffer.byteLength(b) / 1024).toFixed(1)}K`;
const stripComments = (b) => b.replace(/<!--[\s\S]*?-->/g, "").trim();

// Bezüge in beide Richtungen
const BACK = new Map();
for (const e of pub) {
  const targets = new Set([...(e.fm.related || []).map(String), ...[...e.body.matchAll(/\[\[([^\]|]+)\]\]/g)].map((m) => m[1].trim())]);
  for (const t of targets) { if (!BACK.has(t)) BACK.set(t, new Set()); BACK.get(t).add(e.slug); }
}
const relAll = (e) => [...new Set([...(e.fm.related || []).map(String), ...(BACK.get(e.slug) || [])])].filter((s) => E.has(s) && s !== e.slug).sort();

// ─── 3. Bilder und Bewegtbild ────────────────────────────────────────────
// Eigenes Bild: Feld "bild" (über Pages CMS) oder Datei media/<eintrag>.jpg|png|webp|gif.
// Bewegtbild: media/<eintrag>.mp4 zusätzlich zu einem Standbild mit gleichem Namen.
// Ohne eigenes Bild: Platzhalter aus media/platzhalter/ (abschaltbar in site.yml).
const media = fs.existsSync("media") ? fs.readdirSync("media") : [];
const PH = [["dondorf", "Treppenhaus der ehemaligen Dondorf-Druckerei, Neonlicht"], ["kirche", "Kirchenschiff von hinten, leer"], ["club", "Club, Nebel, eine Hand im Gegenlicht"],
  ["strasse", "Straße nachts, nasser Asphalt"], ["portrait", "Porträt, unscharf, rotes Licht"], ["hof", "Innenhof, Mittag"], ["orgel", "Orgelempore, Kabel auf dem Boden"],
  ["papiere", "Papiere auf einem Tisch, Kopien, Klebeband"], ["seminar", "Seminar, Stühle im Kreis"], ["strasse", "Menge, verwackelt"], ["wand", "Wand, frisch gestrichen"], ["studio", "Studio, Kabel, Mischpult"]];
const FIX = { "2og-dondorf": 0, "sonic-sites": 1, "dora-donnerstag": 2, kaiserlei: 3, lazerhaze: 4, paradieshof: 5, "organ-electronics": 6, gedaechtnislabor: 7, "hfg-johannesgemeinde": 8, "rave-sound-ritual": 9, "open-walls": 10 };
const photos = [], mov = {};
function photoFor(e, k) {
  let src = str(e.fm.bild);
  if (!src) { const f = media.find((x) => x.replace(/\.[^.]+$/, "") === e.slug && /\.(jpe?g|png|webp|gif)$/i.test(x)); if (f) src = "/media/" + f; }
  if (src) {
    const base = src.replace(/\.[^.]+$/, "");
    if (fs.existsSync("." + base + ".mp4")) mov[src] = { m: base + ".mp4", s: src };
    photos.push({ src, alt: str(e.fm.bild_alt) || e.title });
    return photos.length - 1;
  }
  if (site.platzhalter === false) return null;
  const i = FIX[e.slug] ?? k % PH.length;
  const [n, alt] = PH[i], key = `/media/platzhalter/${n}.jpg`;
  let idx = photos.findIndex((p) => p.src === key && p.alt === alt);
  if (idx < 0) { photos.push({ src: key, alt }); idx = photos.length - 1; mov[key] = { m: `/media/platzhalter/${n}.mp4`, s: key }; }
  return idx;
}

// ─── 4. Daten für die Wand ───────────────────────────────────────────────
let items = pub.filter(isWork).map((e) => {
  const fm = e.fm, [d, iso] = mdate(fm), rall = relAll(e);
  const meta = [fm.year, fm.location, fm.org, fm.role, fm.kind].map(str).filter(Boolean);
  const it = {
    s: e.slug, t: e.title, note: e.type === "note", d, iso, desc: (str(fm.location) || STAT[e.status] || "").toLowerCase(),
    meta: meta.join(" · "), st: STAT[e.status] || "", b: md(stripComments(e.body)), size: ksize(e.body), rall, nrel: rall.length,
    cat: (fm.domains || []).map((x) => CAT[x] || "").join(""), y4: year4(fm), raw: e.status,
    feat: fm.featured === true || fm.featured === "true", dom: (fm.domains || []).map(String),
    rel: (fm.related || []).map(String).filter((r) => E.has(r) && r !== e.slug),
  };
  if (fm.youtube) it.yt = str(fm.youtube);
  return it;
});
items = [...items.filter((x) => x.iso).sort((a, b) => b.iso.localeCompare(a.iso)), ...items.filter((x) => !x.iso)];
let k = 0;
for (const it of items) { if (it.note) continue; const ph = photoFor(E.get(it.s), FIX[it.s] == null ? k++ : 0); if (ph != null) it.ph = ph; }
const years = items.filter((x) => !x.note && x.y4).map((x) => x.y4);
const nWorks = items.filter((x) => !x.note).length;
const DATA = { orient: `${nWorks} Arbeiten zwischen Kunst, Musik, Forschung und Institution, seit ${Math.min(...years)}`, items, photos, mov };

// ─── 5. Texte (Notizen, Dokumente, Publikationen) ────────────────────────
const TEXTS = {};
for (const e of pub.filter(isText).sort((a, b) => str(b.fm.date).localeCompare(str(a.fm.date)))) {
  const p = e.fm.publikation != null ? str(e.fm.publikation) : "";
  const kind = e.type === "note" ? "notiz" : p ? (/geplant/.test(p) ? "geplant" : /^\d{4}$/.test(p) ? "publikation" : "in veröffentlichung") : str(e.fm.kind).toLowerCase() || "text";
  TEXTS[e.slug] = {
    t: e.title, kind, y: p || str(e.fm.year), d: mdate(e.fm)[0], size: ksize(e.body), b: md(stripComments(e.body)),
    txt: e.title + "\n\n" + plain(e.body) + "\n", pub: /^\d{4}$/.test(p), proj: e.type === "project",
    back: [...(BACK.get(e.slug) || [])].filter((b) => E.has(b) && b !== e.slug && isWork(E.get(b))).sort().map((b) => [b, E.get(b).title]),
  };
}

// ─── 6. About: Bio und Lebenslauf aus content/about.md ───────────────────
const about = E.get("about");
function aboutHtml() {
  const body = about ? stripComments(about.body) : "";
  const parts = body.split(/^## /m), bio = parts.shift().trim(), secs = [];
  const yrow = (t) => {
    let m = t.match(/^(\d{4}(?:\s*[-–]\s*\d{4})?|seit \d{4}|bis \d{4})\s*·\s*(.+)$/); if (m) return [m[1], m[2]];
    m = t.match(/^(.+?)\s(\d{4})\s(\(.+\))$/); if (m) return [m[2], m[1] + " " + m[3]];
    m = t.match(/^(.+?),?\s((?:seit |bis )?(?:[A-ZÄÖÜ][a-zäöü]+ )?\d{4})$/); if (m) return [m[2], m[1]];
    return ["", t];
  };
  let h = "";
  for (const s of parts) {
    const [head, ...rest] = s.split("\n"), id = head.trim().toLowerCase().replace(/[^a-z0-9äöü]+/g, "-");
    secs.push([id, head.trim()]);
    h += `<h3 data-anchor="${id}">${esc(head.trim())}</h3>`;
    let rows = [];
    const flush = () => { if (rows.length) h += "<table>" + rows.join("") + "</table>"; rows = []; };
    for (const line of rest.join("\n").split("\n")) {
      const l = line.trim(); if (!l) continue;
      const sub = l.match(/^\*\*(.+)\*\*$/);
      if (sub) { flush(); h += `<h4>${esc(sub[1])}</h4>`; continue; }
      if (/^[-*] /.test(l)) {
        const [y, t] = yrow(l.slice(2).trim()); const go = t.match(/\[\[([^\]|]+)/);
        rows.push(`<tr${go && E.has(go[1].trim()) ? ` data-row="${go[1].trim()}"` : ""}><td class="y">${esc(y)}</td><td>${inline(t, linkApp)}</td></tr>`); continue;
      }
      flush(); h += md(l);
    }
    flush();
    if (secs.length === 1) h += `<h4>Arbeiten</h4><table><tr><td class="y">${Math.min(...years)}–</td><td><a href="/arbeiten/" data-opendir="1">index (${nWorks})</a></td></tr></table>`;
  }
  const pubs = pub.filter((e) => e.fm.publikation != null).sort((a, b) => str(b.fm.publikation).localeCompare(str(a.fm.publikation)));
  if (pubs.length) { secs.push(["publikationen", "Publikationen"]); h += `<h3 data-anchor="publikationen">Publikationen</h3><table>` + pubs.map((e) => `<tr data-row="${e.slug}"><td class="y">${esc(str(e.fm.publikation).replace(/,?\s*geplant/, ""))}</td><td>${linkApp(e, esc(e.title) + (/geplant/.test(str(e.fm.publikation)) ? " <em>(geplant)</em>" : ""))}</td></tr>`).join("") + "</table>"; }
  const res = pub.filter((e) => e.type === "project" && (e.fm.domains || []).includes("forschung") && ["ongoing", "development", "idea"].includes(e.status) && e.fm.publikation == null);
  if (res.length) { secs.push(["forschung", "Forschung"]); h += `<h3 data-anchor="forschung">Forschung</h3><table>` + res.map((e) => `<tr data-row="${e.slug}"><td class="y">${esc(STAT[e.status])}</td><td>${linkApp(e)}</td></tr>`).join("") + "</table>"; }
  const toc = secs.map(([id, t]) => `<a href="#" data-sc="${id}">${esc(t.toLowerCase())}</a>`).concat('<a href="#" data-card="1">kontakt</a>').join(" · ");
  TEXTS.bio = { t: site.name, kind: "bio", y: "", d: "", size: ksize(bio), b: md(bio), txt: site.name + "\n\n" + plain(bio) + "\n", pub: false, proj: false, back: [] };
  return `<article class="iv-ab"><h2>${esc(site.name)}</h2><p class="iv-toc">${toc}</p><div class="iv-bio">${md(bio)}</div>${h}<div class="rf"><p><a href="#" data-dl="bio">bio.txt</a></p></div></article>`;
}
const ABOUT = aboutHtml();
const mail = str(kontakt.email), tel = str(kontakt.telefon);
const KONTAKT = (mail ? `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` : "[deine e-mail]") + "<br>" + (tel ? `<a href="tel:${esc(tel.replace(/[^\d+]/g, ""))}">${esc(tel)}</a>` : "[deine handynummer]");

// ─── 7. Seiten schreiben ─────────────────────────────────────────────────
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const write = (p, s) => { fs.mkdirSync(path.dirname(path.join(OUT, p)), { recursive: true }); fs.writeFileSync(path.join(OUT, p), s); };

const app = fs.readFileSync("vorlage/app.html", "utf8")
  .replace("<!--TITEL-->", esc(site.name)).replace("<!--BESCHREIBUNG-->", esc(site.beschreibung || ""))
  .replaceAll("<!--ADRESSE-->", esc(site.adresse || "luca-ganz.com")).replace("<!--ABOUT-->", () => ABOUT).replace("<!--KONTAKT-->", () => KONTAKT)
  .replace("/*DATA*/null", () => json(DATA)).replace("/*TEXTS*/null", () => json(TEXTS));
write("index.html", app);

// Einfache Seiten: ohne JavaScript lesbar, gut für Suchmaschinen und Links
const shell = (title, inner) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><link rel="stylesheet" href="/media/einfach.css"></head><body><header><a href="/">${esc(site.name)}</a> · <a href="/arbeiten/">arbeiten</a> · <a href="/texte/">texte</a></header><main>${inner}</main></body></html>\n`;
const pageOf = (e) => {
  const fm = e.fm, ph = DATA.items.find((x) => x.s === e.slug)?.ph, p = ph != null ? photos[ph] : null;
  const meta = [fm.year, STAT[e.status], fm.location, fm.org, fm.role, fm.kind, fm.collaborators?.length ? "mit " + [].concat(fm.collaborators).join(", ") : ""].map(str).filter(Boolean).join(" · ");
  const links = (fm.links || []).map((l) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.label || l.url)}</a></li>`).join("");
  const rel = relAll(e).map((s) => `<li>${linkStatic(E.get(s))}</li>`).join("");
  return shell(`${e.title} · ${site.name}`, `<article><h1>${esc(e.title)}</h1><p class="meta">${esc(meta)}</p>${p && !str(p.src).includes("platzhalter") ? `<img src="${esc(p.src)}" alt="${esc(p.alt)}">` : ""}${md(stripComments(e.body), linkStatic, "h2")}${links ? `<h2>Links</h2><ul>${links}</ul>` : ""}${rel ? `<h2>Bezüge</h2><ul>${rel}</ul>` : ""}</article>`);
};
const works = DATA.items.filter((x) => !x.note).map((x) => E.get(x.s));
for (const e of works) write(`arbeiten/${e.slug}/index.html`, pageOf(e));
for (const s of Object.keys(TEXTS)) if (s !== "bio") write(`texte/${s}/index.html`, pageOf(E.get(s)));
let list = "<h1>Arbeiten</h1>", lastY = null;
for (const x of DATA.items.filter((x) => !x.note)) { if (x.y4 !== lastY) { list += `${lastY !== null ? "</ul>" : ""}<h2>${x.y4 || "o. J."}</h2><ul>`; lastY = x.y4; } list += `<li>${linkStatic(E.get(x.s))} <small>${esc(x.st)}</small></li>`; }
write("arbeiten/index.html", shell(`Arbeiten · ${site.name}`, list + "</ul>"));
write("texte/index.html", shell(`Texte · ${site.name}`, "<h1>Texte</h1><ul>" + Object.keys(TEXTS).filter((s) => s !== "bio").map((s) => `<li>${linkStatic(E.get(s))} <small>${esc(TEXTS[s].kind)}</small></li>`).join("") + "</ul>"));
write("404.html", shell(`Nicht gefunden · ${site.name}`, `<h1>Nicht gefunden</h1><p><a href="/">Zur Startseite</a> · <a href="/arbeiten/">alle Arbeiten</a></p>`));

// Medien kopieren (nur aus media/, nie aus content/ oder privat/)
fs.cpSync("media", path.join(OUT, "media"), { recursive: true });
write("robots.txt", "User-agent: *\nAllow: /\n");
// Cloudflare: Medien lange zwischenspeichern, Seiten immer frisch
write("_headers", "/media/*\n  Cache-Control: public, max-age=604800\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n");

// ─── 8. Prüfung: nichts Nicht-Öffentliches in public/ ────────────────────
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.(html|css|js|txt|json)$/.test(f) && files.push(p); } })(OUT);
const text = files.map((f) => fs.readFileSync(f, "utf8")).join("\n");
const leaks = hidden.filter((e) => text.includes(`"${e.slug}"`) || text.includes(`/${e.slug}/`) || text.includes(`#${e.slug}"`) || (e.title.length > 6 && text.includes(esc(e.title))));
if (leaks.length) { console.error("✗ ABBRUCH: nicht-öffentliche Einträge tauchen in public/ auf:", leaks.map((e) => e.slug).join(", ")); fs.rmSync(OUT, { recursive: true, force: true }); process.exit(1); }
console.log(`✓ ${nWorks} Arbeiten, ${Object.keys(TEXTS).length - 1} Texte öffentlich · ${hidden.length} nicht-öffentliche Einträge geprüft und nicht gebaut → ${OUT}/`);
