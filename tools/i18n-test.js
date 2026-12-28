// Checks that every language has every string: the UI dictionaries in i18n.js (Danish, German, French), the atlas
// texts (burgundy-i18n-*.js) and the vintage notes (burgundy-vintages.js), with the same {0} placeholders and the same
// list lengths as the source.
//   node tools/i18n-test.js
"use strict";
const fs = require("fs"), path = require("path");
const R = f => path.join(__dirname, "..", f);
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
const ph = s => (String(s).match(/\{\d\}/g) || []).sort().join();

// UI: one dictionary file per language (i18n-da.js…), loaded by i18n.js
const src = fs.readFileSync(R("i18n.js"), "utf8");
// the shared dictionary, plus the privacy page's and the atlas's own (privacy-i18n-*.js, atlas-i18n-*.js, loaded only there)
const dict = l => { const w = {}; new Function("window", fs.readFileSync(R(`i18n-${l}.js`), "utf8"))(w);
  new Function("window", fs.readFileSync(R(`privacy-i18n-${l}.js`), "utf8"))(w);
  new Function("window", fs.readFileSync(R(`i18n-cellar-${l}.js`), "utf8"))(w); // the cellar's own words (tools/i18n-split.js)
  new Function("window", fs.readFileSync(R(`atlas-i18n-${l}.js`), "utf8"))(w); // the atlas's own (atlas-i18n-*.js, loaded only there)
  new Function("window", fs.readFileSync(R("atlas-wx-i18n.js"), "utf8"))(w); Object.entries(w.ATLAS_WX_I18N[l]).forEach(([k, v]) => { if (!(k in w.I18N_DICT[l])) w.I18N_DICT[l][k] = v; }); // the weather panel's own
  return w.I18N_DICT[l]; };
const D = { da: dict("da"), de: dict("de"), fr: dict("fr") };
check("i18n.js names each dictionary file", ["da", "fr", "de"].every(l => new RegExp(`${l}: "i18n-${l}\\.js\\?v=\\d+"`).test(src)));
const all = new Set(Object.values(D).flatMap(Object.keys));
for (const [l, d] of Object.entries(D)) {
  const missing = [...all].filter(k => !(k in d));
  check(`UI ${l}: every string translated (${Object.keys(d).length})`, !missing.length, missing.slice(0, 5).join(" | "));
  const bad = Object.entries(d).filter(([k, v]) => ph(k) !== ph(v)).map(([k]) => k);
  check(`UI ${l}: placeholders kept`, !bad.length, bad.slice(0, 5).join(" | "));
  const empty = Object.entries(d).filter(([, v]) => !String(v).trim()).map(([k]) => k);
  check(`UI ${l}: no empty strings`, !empty.length, empty.join(" | "));
}
{ const r = require("child_process").spawnSync(process.execPath, [R("tools/i18n-split.js"), "--check"], { encoding: "utf8" });
  check("each word in the right file: the cellar's own in i18n-cellar-*.js, the rest shared (tools/i18n-split.js)", r.status === 0, (r.stderr || "").trim().split("\n").pop()); }
check("the picker offers German", /\{id:"de", n:"Deutsch"\}/.test(src) && /\n  de: `<svg/.test(src));
// every t("…")/tr("…") literal in the front-end has a translation
const used = new Set();
for (const f of ["app.js", "sommelier-ui.js", "share-ui.js", "cellar-qol.js", "admin.js", "style.js", "domaine.js", "vault.js", "atlas.js", "atlas-cotedor-ui.js", "atlas-ld.js", "atlas-find-ui.js", "atlas-color.js", "atlas-wx.js", "atlas-owners.js"]) {
  const s = fs.readFileSync(R(f), "utf8");
  for (const m of s.matchAll(/\b(?:tr|t|trSet)\("((?:[^"\\]|\\.)+)"/g)) used.add(JSON.parse('"' + m[1] + '"'));
}
for (const f of ["index.html", "domaine.html", "privacy.html", "atlas.html"]) {
  const s = fs.readFileSync(R(f), "utf8");
  for (const m of s.matchAll(/<([a-z0-9]+)\b[^>]*\bdata-i18n(?=[\s>])[^>]*>([^<]+)</g)) used.add(m[2].trim().replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"));
  // placeholders, tooltips and aria labels marked for translation
  for (const m of s.matchAll(/<[a-z0-9]+\b[^>]*>/g)) for (const [attr, mark] of [["placeholder", "data-i18n-ph"], ["title", "data-i18n-title"], ["aria-label", "data-i18n-aria"]]) {
    const v = m[0].match(new RegExp(`\\b${attr}="([^"]*)"`)); if (v && m[0].includes(mark)) used.add(v[1].replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"));
  }
}
const untranslated = [...used].filter(k => !(k in D.de) && /[a-z]{3}/i.test(k));
check(`every t()/tr() string in the code is in the dictionaries (${used.size})`, !untranslated.length, untranslated.length + " missing: " + untranslated.slice(0, 8).join(" | "));
if (process.env.MISSING) require("fs").writeFileSync(process.env.MISSING, JSON.stringify(untranslated, null, 1));

// atlas texts: German and French mirror the Danish file's structure
global.window = {};
["burgundy-i18n-da.js", "burgundy-i18n-fr.js", "burgundy-i18n-de.js"].forEach(f => require(R(f)));
const A = window.BURG_I18N;
for (const l of ["de", "fr"]) {
  const miss = [];
  for (const sec in A.da) for (const k in A.da[sec]) {
    const a = A.da[sec][k], b = (A[l][sec] || {})[k];
    if (b === undefined) { miss.push(sec + "." + k); continue; }
    if (typeof a === "object") for (const f in a) {
      if (!(f in b)) miss.push(`${sec}.${k}.${f}`);
      else if (Array.isArray(a[f]) && a[f].length !== b[f].length) miss.push(`${sec}.${k}.${f} (length)`);
    }
  }
  check(`atlas ${l}: every description`, !miss.length, miss.slice(0, 5).join(" | "));
}
// vintage notes
require(R("burgundy-vintages.js"));
const V = window.BURG_VINTAGES.i18n;
for (const l of ["de", "fr"]) {
  const miss = Object.keys(V.da).filter(k => !(k in (V[l] || {})));
  check(`vintage notes ${l}: all ${Object.keys(V.da).length}`, !miss.length, miss.slice(0, 3).join(" | "));
}

// the storage planner's own dictionaries: every text storage.js shows (tools/storage-i18n-keys.js finds them), with the
// same {0} {1} … as the English, and nothing left over from texts that are gone
{ const { keys } = require("./storage-i18n-keys.js"), K = keys(), w = { STORAGE_I18N: {} }; w.window = w;
  const ph = s => (s.match(/\{\d\}/g) || []).sort().join();
  for (const l of ["da", "de", "fr"]) {
    const f = path.join(__dirname, "..", `storage-i18n-${l}.js`);
    new Function("window", "STORAGE_I18N", fs.readFileSync(f, "utf8"))(w, w.STORAGE_I18N);
    const D = w.STORAGE_I18N[l] || {}, miss = K.filter(k => !(k in D)), extra = Object.keys(D).filter(k => !K.includes(k)),
      bad = Object.keys(D).filter(k => ph(k) !== ph(D[k]) || !String(D[k]).trim());
    check(`storage planner, ${l}: all ${K.length} texts translated`, !miss.length, miss.slice(0, 8).join(" | "));
    check(`storage planner, ${l}: no texts it no longer has`, !extra.length, extra.slice(0, 8).join(" | "));
    check(`storage planner, ${l}: the same {0} {1} … as the English, none empty`, !bad.length, bad.slice(0, 8).join(" | "));
  }
}

const n = results.filter(Boolean).length;
console.log(`\n${n}/${results.length} passed`);
process.exit(n === results.length ? 0 : 1);
