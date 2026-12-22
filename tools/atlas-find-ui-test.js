// The atlas's one search box (atlas-find-ui.js): from the start page and from any region it finds everything the atlas has
// (countries, regions, villages, vineyards, lieux-dits, owners), the likeliest first, and each opens where it is.
//   node tools/run-tests.js atlas-find-ui
"use strict";
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const BASE = "http://localhost:8765/", R = path.join(__dirname, ".."), results = [], errs = [];
const check = (n, ok, d) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && d ? "  " + d : ""}`); };

// nothing on a map that the search doesn't know: every region's named vineyards, owners and lieux-dits
global.window = {};
const js = fs.readFileSync(path.join(R, "atlas.js"), "utf8"), ids = [...js.slice(js.indexOf("const REGIONS = ["), js.indexOf("\n];")).matchAll(/\{ id: "([a-z]+)"/g)].map(m => m[1]);
for (const f of ["atlas-index", "atlas-ldx", ...ids.map(i => "atlas-" + i)]) require(path.join(R, f + ".js"));
const known = new Set(window.ATLAS_INDEX.concat(window.ATLAS_PLX).map(e => (e[1] === "burgundy" ? "cotedor" : e[1]) + "/" + e[2]));
const missing = ids.flatMap(r => { const P = window.ATLAS_PACKS[r]; return P.climats.concat(P.points || []).filter(c => !c.unnamed && !known.has(r + "/" + c.id)).map(c => r + "/" + c.id); });
check(`every named vineyard of all ${ids.length} regions is in the search`, ids.length >= 39 && !missing.length, missing.length + ": " + missing.slice(0, 8).join(", "));
const ld = fs.readdirSync(R).filter(f => /^atlas-[a-z]+-ld\.js$/.test(f)); ld.forEach(f => require(path.join(R, f)));
const bad = Object.entries(window.ATLAS_LD).filter(([r, D]) => (window.ATLAS_LDX[r] || []).reduce((s, c) => s + c[2].split("|").length, 0) !== D.ld.length).map(([r]) => r);
check(`…and every lieu-dit of the ${ld.length} regions that have them`, ld.length === 15 && !bad.length, bad.join(", "));

(async () => {
  const b = await chromium.launch();
  const open = async (h, o) => { const c = await b.newContext(o || { viewport: { width: 1280, height: 860 } }), p = await c.newPage(); p.on("pageerror", x => errs.push(h + ": " + x.message));
    await p.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await p.goto(BASE + "atlas.html" + h); await p.waitForFunction(h => typeof st === "object" && (!h || st.view), h, { timeout: 30000 }); return p; };
  const type = async (p, q) => { if (!await p.isVisible("#fSearch")) await p.click("#srchBtn"); await p.focus("#fSearch"); await p.fill("#fSearch", q);
    await p.waitForFunction(() => window.ATLAS_FIND && window.ATLAS_LDX && window.ATLAS_INDEX && window.ATLAS_KW && !/Searching/.test(document.getElementById("gRes").textContent), null, { timeout: 20000 });
    await p.evaluate(() => ATLAS_FIND.render()); return p.$$eval("#gRes li", l => l.filter(x => !x.matches(".hint")).map(x => x.innerText.replace(/\n/g, " · "))); };

  // the first hit, the same from everywhere
  const FIRST = { auxey: /Auxey-Duresses.*Village/, "auxey-duresses": /Auxey-Duresses.*Village/, puligny: /^Puligny-Montrachet .*Village/, meursault: /^Meursault .*Village/, "les vireux": /^Les Vireux .*Lieu-dit · Auxey-Duresses/,
    enseigneres: /^Les Enseignères .*Puligny/, montrachet: /^Le Montrachet .*Grand cru/, chambertin: /^Chambertin .*Grand cru/, chablis: /^Chablis · Region/, beaune: /^Beaune .*Village/, riquewihr: /^Riquewihr .*Alsace.*Village/,
    "domaine leroy": /^Domaine Leroy .*Owner/, "coche dury": /^Coche-Dury .*Owner/, rioja: /^Rioja · Region · Spain/, italy: /^Italy · Country/, tuscany: /^Toscana · Region/, wachau: /^Niederösterreich · Region/,
    "dürnstein": /^Dürnstein .*Village/, "wehlener sonnenuhr": /^Wehlener Sonnenuhr .*Mosel/, "duhart milon": /^Château Duhart-Milon .*Bordeaux/, "château margaux": /^Château Margaux .*Bordeaux/, montalcino: /^Montalcino .*Toscana/,
    // slips, words run together, short forms, other names
    mersault: /^Meursault .*Village/, mersau: /^Meursault .*Village/, "vosne romane": /^Vosne-Romanée .*Village/, vosneromanee: /^Vosne-Romanée .*Village/, "gevry chambertin": /^Gevrey-Chambertin .*Village/, pomard: /^Pommard .*Village/, volney: /^Volnay .*Village/,
    "puligni montrachet": /^Puligny-Montrachet .*Village/, "cote d rhone": /^Rhône · Region · France/, "cotes du rhone": /^Rhône · Region/, denmark: /^Denmark · Country/, denmrk: /^Denmark · Country/, "cote dor": /^Côte d'Or · Region/, burgandy: /^Burgundy · Region/,
    bordaux: /^Bordeaux · Region/, barollo: /^Barolo · Region/, "st emilion": /^Saint-Émilion /, "chatenuf du pape": /^Châteauneuf-du-Pape /, "wehlener sonenuhr": /^Wehlener Sonnenuhr /, lerroy: /^Domaine Leroy /, aloxe: /^Aloxe-Corton .*Village/, zzqx: /^Nothing by that name/ };
  for (const h of ["", "#r=chablis", "#r=cotedor"]) {
    const p = await open(h), wrong = [];
    for (const [q, re] of Object.entries(FIRST)) { const l = await type(p, q); if (!re.test(l[0] || "")) wrong.push(`${q} → ${l[0]}`); }
    // (in the Côte d'Or its name is left out: the open region goes without saying)
    check(`${Object.keys(FIRST).length} names (slips too) from ${h || "the start page"}: each finds the right thing first`, !wrong.length, wrong.join(" | "));
    if (!h) { const ms = await p.evaluate(() => { const t = performance.now(); for (const q of ["le", "les", "les v", "puligny m", "clos de"]) ATLAS_FIND.find(q); return (performance.now() - t) / 5; }); check("a letter typed takes under 150 ms to search it all", ms < 150, ms.toFixed(0) + " ms"); }
    await p.context().close();
  }

  { // the box itself: suggestions before a letter is typed, "Did you mean" over a guess, what matched in bold
    const p = await open(""); await type(p, ""); const l = await p.$$eval("#gRes li", l => l.map(x => x.textContent));
    check("an empty box suggests places to go", /^Suggestions/.test(l[0]) && l.length >= 7 && /Burgundy/.test(l[1]), l.join(" | "));
    await p.press("#fSearch", "ArrowDown"); await p.press("#fSearch", "Escape"); check("…and Escape closes it", await p.isHidden("#gRes"));
    await type(p, "mersault"); check("a guess says so", /Did you mean/.test(await p.textContent("#gRes li.hint")));
    await type(p, "gevrey"); check("a match doesn't, and shows what matched", !await p.$("#gRes li.hint") && await p.textContent("#gRes mark") === "Gevrey");
    await p.context().close();
  }
  // the commune is lit up on the map, and what's opened from it takes the light away
  { const p = await open("#r=alsace&m=Riquewihr"), lit = () => p.evaluate(() => !!document.querySelector("#map .clit .cedge")); await p.waitForSelector("#map .clit .cedge", { state: "attached", timeout: 25000 }).catch(() => {});
    check("a commune's link lights it up, with its vineyards and lieux-dits in the panel", await lit() && /Riquewihr/.test(await p.textContent("#side h2")) && /Schoenenbourg/.test(await p.textContent("#side")) && /Lieux-dits/i.test(await p.textContent("#side")));
    await p.waitForTimeout(1500); // the glide there
    check("…in one line round it, without a mask (Safari blurs those), only its own vineyards named", await p.evaluate(() => { const d = document.querySelector("#map .cedge").getAttribute("d"); return d.split("M").length === 2 && !document.querySelector("#map mask") && ATLAS_FIND.calm()
      && st.pack.climats.every(c => !c.lb || c.lb.style.display === "none" || !ATLAS_FIND.out(c.lp)) && [...document.querySelectorAll("#map .ldn")].every(g => g.style.display === "none"); }));
    await p.evaluate(() => zoomAt(.4, st.view[0] + st.view[2] / 2, st.view[1] + st.view[3] / 2, 0)); await p.waitForTimeout(1200); check("…closer in, the lieux-dits' names are back", await p.evaluate(() => !ATLAS_FIND.calm() && document.querySelector("#map .ldn").style.display !== "none"));
    await p.click('#side button[data-c]'); await p.waitForTimeout(400); check("…a vineyard picked from it opens, the light gone", !await lit() && await p.evaluate(() => !!st.sel && !/m=/.test(location.hash)));
    await p.context().close(); }

  { // a phone: the village whole between the title and the sheet, then over the screen once the sheet is put away
    const p = await open("#r=cotedor&v=vosne", require("playwright").devices["iPhone 13"]); await p.waitForSelector("#map .cedge", { state: "attached", timeout: 25000 }).catch(() => {}); await p.waitForTimeout(1200);
    const at = () => p.evaluate(() => { const e = document.querySelector("#map .cedge").getBoundingClientRect(), s = document.getElementById("sideWrap").getBoundingClientRect(); return [e.top, e.bottom, document.getElementById("crumb").getBoundingClientRect().bottom, s.top, e.height]; });
    const a = await at(); check("on a phone, the village sits whole between the title and its sheet", a[0] >= a[2] - 2 && a[1] <= a[3] + 2, JSON.stringify(a));
    await p.evaluate(() => closeSel()); await p.waitForTimeout(1000); const c = await at(); check("…and grows to the screen when the sheet is put away", c[4] > a[4] * 1.3 && c[0] >= c[2] - 2 && await p.evaluate(() => st.vsel === "vosne"), JSON.stringify(c));
    await p.context().close(); }

  // each kind opens where it is
  const GO = [["", "auxey", () => st.region && st.view && st.region.id === "cotedor" && st.vsel === "monthelie" && st.place === "Auxey-Duresses" && !!document.querySelector("#map .clit")], ["", "vosne-romanee", () => st.region && st.view && st.vsel === "vosne" && !!document.querySelector("#map .clit")], ["#r=chablis", "cote d rhone", () => !st.pack && location.hash === "#c=fr&g=rhone" && /Rhône/.test(document.querySelector("#side h2").textContent)], ["", "denmark", () => !st.pack && location.hash === "#c=dk"], ["#r=rioja", "domaine leroy", () => st.region && st.view && st.region.id === "cotedor" && st.prod === "leroy"],
    ["", "riquewihr", () => st.region && st.view && st.region.id === "alsace" && st.view[2] < 9000], ["#r=chablis", "dürnstein", () => st.region && st.view && st.region.id === "noe" && st.view[2] < 14000], ["", "rioja", () => st.region && st.view && st.region.id === "rioja"],
    ["#r=chablis", "italy", () => !st.pack && location.hash === "#c=it"], ["", "montalcino", () => st.region && st.view && st.region.id === "toscana" && !!st.sel], ["#r=alsace", "ribeauville", () => st.region && st.view && st.region.id === "alsace" && st.view[2] < 9000]];
  for (const phone of [false, true]) for (const [h, q, ok] of phone ? GO.slice(0, 3) : GO) {
    const p = await open(h, phone ? require("playwright").devices["iPhone 13"] : null); await type(p, q);
    if (phone) await p.tap("#gRes li[data-i] >> nth=0"); else await p.click("#gRes li[data-i] >> nth=0");
    const done = await p.waitForFunction(ok, null, { timeout: 25000 }).then(() => true, () => false);
    check(`${phone ? "on a phone, " : ""}${q} from ${h || "the start page"} opens there`, done, await p.evaluate(() => JSON.stringify([location.hash, st.region && st.region.id, st.view, st.vsel, st.prod, st.sel])));
    await p.context().close();
  }
  check("no page errors", !errs.length, errs.join(" | "));
  await b.close();
  const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
