// Size budgets, so the site's speed doesn't creep back: what each page loads before it can be used (its HTML, the
// scripts it names, and the dictionary and texts i18n.js adds for Danish, the language most visitors read), and each
// file a map fetches later, gzipped as GitHub Pages serves them. A budget that fails means something grew: make it
// smaller or load it later — or, if it has to be bigger, raise the budget here on purpose.
//   node tools/size-test.js
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const R = path.join(__dirname, "..");
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
const gz = f => zlib.gzipSync(fs.readFileSync(path.join(R, f)), { level: 9 }).length;
const KB = n => Math.round(n / 1024);

// KB gzipped (2026-11: index 245, atlas 76, burgundy 468, domaine 329, privacy 37, 404 1)
// index.html 280 KB (270 → 275 → 280, November 2026): the cellar app keeps growing; business-only words load on their own.
// Done: the owner's admin code moved out of app.js into admin.js (5 November 2026)
// 21 November 2026: the shared dictionaries split (tools/i18n-split.js): the words only the cellar uses moved to
// i18n-cellar-*.js, which only index.html loads. i18n-da.js went from 37 to 11 KB, so atlas 108 → 82 (budget 88),
// domaine 338 → 312 (320), privacy 52 → 25 (30), help 53 → 26 (30), share 50 → 23 (28); index 280 → 281 (282), as two
// files compress a little worse than one
// index.html 282 → 260 KB (21 November 2026): 257 with the import, export and tidy-up tools (tidy.js, import.js,
// export.js, 25 KB) fetched once the cellar is on screen instead of before it. What's left is mostly app.js (105)
// 28 December 2026, still 260: drinking windows by commune and name took it to 263; the sommelier's chat panel
// (sommelier-ui.js) and the share dialog (share-ui.js) now load on their own
const PAGES = { "index.html": 260, "atlas.html": 88, "burgundy.html": 5, "domaine.html": 320, "privacy.html": 30, "help.html": 30, "share.html": 28, "404.html": 5 };
// atlas.html raised 90 → 95 KB (5 November 2026): the shared dictionaries grew with the style card, the cellar map and the business words; the atlas itself did not
// atlas.html 95 → 97 and privacy.html 50 → 52 KB (6 November 2026): again the shared dictionary (i18n-da.js, 36 KB of the
// 96), now with the map tools' words; the atlas's own new code loads with the region that uses it. The lasting fix is
// to give the atlas its own dictionary, as the business and privacy pages have
// atlas.html 97 → 98 KB (6 November 2026): 97.04 with the regions' lazy weather, lieux-dits and owners files named in
// REGIONS and their loaders; their code and texts load with a region. That dictionary is still the lasting fix
// atlas.html 98 → 99 KB (12 November 2026): 98.6 with geology for the German regions (LGB's labels, title, note and
// credit come with each pack; the atlas only gained the code to show them and LGB's credit where a source is named)
// atlas.html 99 → 100 KB (18 November 2026): 99.6 with Austria (its Rieden class, filter and panel, the start map's
// inset); the two Länder's Rieden and their weather come with each region
// atlas.html 100 → 102 KB (18 November 2026): 102.3 with the start page as countries first (Europe's borders and names,
// a country's regions with their names kept apart); the relief image it no longer draws (95 KB) was never counted here
// atlas.html 102 → 104 KB (19 November 2026): 103.95 with Spain (Rioja's viñedos singulares: their class, panel and lists)
// and the atlas's own dictionary (atlas-i18n-*.js), which keeps the atlas's new words off the cellar page
// atlas.html 104 → 105 KB (20 November 2026): Italy (Barolo and Barbaresco by commune) and Spain's municipalities, each a class
// with its own panel; the longest comments in atlas.js shortened against it
// atlas.html 105 → 108 KB (21 November 2026): about 108 with Denmark, the first country drawn from a field map: its outline in
// europe-lands.js from DAGI (Natural Earth's put its vineyards in the sea; 1.5 KB at 2 km), its PDO list and panel, and the
// atlas's dictionary. The lasting fix is still the shared i18n-da.js (37 KB here, mostly the cellar's words)
for (const [page, budget] of Object.entries(PAGES)) {
  const html = fs.readFileSync(path.join(R, page), "utf8");
  const files = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const extra = ((html.match(/<meta name="i18n-extra" content="([^"]*)"/) || [])[1] || "").split(/\s+/).filter(f => /-da\.js/.test(f)).map(f => f.split("?")[0]);
  if (files.includes("i18n.js")) extra.push("i18n-da.js");
  const all = [page, ...files, ...extra], total = all.reduce((s, f) => s + gz(f), 0);
  const top = all.map(f => [f, gz(f)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f, n]) => `${f} ${KB(n)}`).join(", ");
  check(`${page}: ${KB(total)} KB before it's usable (budget ${budget})`, KB(total) <= budget, `largest: ${top}`);
}
// the files the maps fetch as they're needed: none over 650 KB gzipped (the Côte d'Or's roads and relief, 584, is the largest)
const big = fs.readdirSync(R).filter(f => /^(atlas-|burgundy-).*\.js$/.test(f)).map(f => [f, gz(f)]).filter(([, n]) => KB(n) > 650);
check("no map file over 650 KB gzipped", !big.length, big.map(([f, n]) => `${f} ${KB(n)}`).join(", "));
const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
