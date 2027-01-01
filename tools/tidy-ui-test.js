// Browser test of the import's corrections and "Tidy up", on an encrypted account against the real Code.gs: a messy
// workbook (typos, shouting, the same wine on several rows), one correction turned off, then a cellar with
// inconsistent spellings and a wine in two rows tidied in one go.
//   (cd .. && python3 -m http.server 8765) & node tools/tidy-ui-test.js
"use strict";
const path = require("path");
const { chromium } = require("./pw");
const H = require("./gas-harness");
const BASE = process.env.BASE || "http://localhost:8765/";
const gas = H({ Ark1: [["Producent", "Land", "Område", "Kommune", "Mark/Navn", "Klassifikation", "Type", "Drue", "Årgang", "Antal", "Pris kr (WS)", "Drukket", "Kilde", "Note"]] },
              { settings: { SIGNUP_CODE: "invite" } });
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await require("./ask-auto")(ctx);
  await require("./turnstile-fake")(ctx);
  await ctx.route(require("./api-route"), async route => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify(gas.call(JSON.parse(route.request().postData() || "{}"))) });
  });
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
  p.on("dialog", d => d.accept());
  const closed = id => p.waitForFunction(i => !document.getElementById(i).classList.contains("open"), id, { timeout: 15000 });
  await p.goto(BASE); await p.waitForTimeout(400);
  await p.click("#gateToggle");
  await p.fill("#gateUser", "erik"); await p.fill("#gatePass", "erik-pass-1"); await p.fill("#gateInvite", "invite"); await p.fill("#gatePass2", "erik-pass-1"); await p.fill("#gateEmail", "someone@example.com");
  await p.click("#gateSubmit");
  await p.waitForSelector("#recModal.open", { timeout: 20000 }); await p.check("#recOk"); await p.click("#recDone");
  await p.waitForSelector("#app:not([hidden])", { timeout: 20000 });

  // a messy workbook
  await p.click("#impBtn"); await p.setInputFiles("#impFile", path.join(__dirname, "fixtures", "messy.xlsx")); await p.waitForSelector("#impMap:not([hidden])");
  const fixes = await p.textContent("#impFixes");
  check("the corrections are listed", /“bourgugndy” → “Bourgogne”/.test(fixes) && /“DOMAINE ROULOT” → “Domaine Roulot”/.test(fixes) && /“Reisling” → “Riesling”/.test(fixes), fixes.slice(0, 300));
  check("…and the merge is offered", await p.isVisible("#impMergeWrap") && /5 rows join others/.test(await p.textContent("#impMergeLbl")), await p.textContent("#impMergeLbl"));
  check("12 rows become 7 wines", /7 wines · /.test(await p.textContent("#impSum")) && /1 total row/.test(await p.textContent("#impSum")), await p.textContent("#impSum"));
  // keep "Reisling" as typed
  await p.uncheck('#impFixes input[data-fix="grape|Reisling"]'); await p.waitForTimeout(150);
  check("a correction can be turned off", (await p.$$eval('#impFixes input[data-fix="grape|Reisling"]', x => x.map(c => c.checked))).join() === "false");
  await p.uncheck("#impMerge"); await p.waitForTimeout(150);
  check("merging can be turned off", /12 wines · /.test(await p.textContent("#impSum")));
  await p.check("#impMerge"); await p.waitForTimeout(150);
  await p.click("#impGo"); await closed("impModal"); await p.waitForTimeout(600);
  const W = () => p.evaluate(() => VAULT.call({ action: "data" }).then(r => r.wines));
  let ws = await W();
  const roul = ws.find(w => w.producer === "Domaine Roulot");
  check("the import: 7 wines, Roulot as one row of 6 at the bottle-weighted 1290", ws.length === 7 && roul.qty === 6 && roul.price === 1290 && roul.region === "Bourgogne", JSON.stringify(roul));
  check("…the correction left off stayed off", ws.find(w => /Keller/.test(w.producer)).grape === "Reisling");

  // a cellar that has drifted: added by hand in other spellings, and a wine in two rows
  for (const [prod, name, vint, region] of [["ROULOT", "MEURSAULT PERRIERES", "2020", "burgundy"], ["Château Margaux", "", "2015", "Bordeaux"]]) {
    await p.click("#addBtn"); await p.fill("#aProducer", prod); await p.fill("#aName", name); await p.fill("#aVintage", vint); await p.fill("#aRegion", region);
    await p.click('#addForm button[type="submit"]'); await p.waitForTimeout(900);
  }
  await p.click("#tidyBtn"); await p.waitForTimeout(300);
  const tf = await p.textContent("#tidyFixes"), td = await p.textContent("#tidyDups");
  check("tidy offers the spellings", /“ROULOT” → “Domaine Roulot”/.test(tf) && /“burgundy” → “Bourgogne”/.test(tf) && /“MEURSAULT PERRIERES” → “Meursault Perrières”/.test(tf), tf);
  check("…and the wines in two rows", /Domaine Roulot/.test(td) && /Château Margaux/.test(td) && /2 rows: 6 \+ 1 bottles/.test(td), td);
  // leave Château Margaux's two rows as they are
  const margKey = await p.$$eval("#tidyDups label", ls => { const l = ls.find(x => /Margaux/.test(x.textContent)); return l.querySelector("input").dataset.grp; });
  await p.uncheck(`#tidyDups input[data-grp="${margKey}"]`); await p.waitForTimeout(150);
  check("the button counts what will happen", /join 1 groups/.test(await p.textContent("#tidyGo")), await p.textContent("#tidyGo"));
  await p.click("#tidyGo"); await closed("tidyModal"); await p.waitForTimeout(600);
  ws = await W();
  const r2 = ws.filter(w => w.producer === "Domaine Roulot" && w.vintage === 2020);
  check("after tidying: one Roulot Perrières 2020 with 7 bottles", r2.length === 1 && r2[0].qty === 7 && r2[0].name === "Meursault Perrières", JSON.stringify(r2));
  check("…regions consistent", ws.every(w => !w.region || ["Bourgogne", "Bordeaux", "Piemonte", "Napa Valley", "Rheinhessen"].includes(w.region)), JSON.stringify(ws.map(w => w.region)));
  check("…and the group left unticked kept its two rows", ws.filter(w => w.producer === "Château Margaux").length === 2);
  await p.click("#tidyBtn"); await p.waitForTimeout(300);
  check("tidy again: only the group left alone remains", /Château Margaux/.test(await p.textContent("#tidyDups")) && (await p.$$("#tidyFixes label")).length === 0);
  await p.click("#tidyCancel");
  // what's missing that the appellation says, what's worth a look, and how complete the cellar is
  await p.click("#addBtn"); await p.fill("#aProducer", "Domaine Leflaive"); await p.fill("#aName", "Puligny-Montrachet Les Pucelles");
  await p.evaluate(() => { for (const id of ["aRegion", "aCountry", "aGrape"]) { const e = document.getElementById(id); if (e) { e.value = ""; e.dataset.sg = ""; } } });
  await p.click('#addForm button[type="submit"]'); await p.waitForTimeout(900);
  const lef = (await W()).find(w => w.producer === "Domaine Leflaive");
  await p.click("#tidyBtn"); await p.waitForTimeout(400);
  const gp = await p.textContent("#tidyGaps"), lk = await p.textContent("#tidyLook"), hl = await p.textContent("#tidyHealth");
  check("tidy offers what's missing from the appellation (Puligny-Montrachet: Bourgogne, Chardonnay)", lef && (lef.region ? true : /Region.*Bourgogne/.test(gp)) && (lef.grape ? true : /Grape.*Chardonnay/.test(gp)), gp + " | " + JSON.stringify(lef));
  check("…lists what's worth a look (no vintage, no price…) and how complete the cellar is", /No vintage/.test(lk) && /No price/.test(lk) && /How complete your cellar is/.test(hl) && /Vintage/.test(hl), lk.slice(0, 200) + " | " + hl.slice(0, 200));
  await p.click('#tidyLook details:first-child summary'); await p.click("#tidyLook button.tlw");
  check("…a wine in that list opens it", await p.waitForFunction(() => !document.getElementById("tidyModal").classList.contains("open"), null, { timeout: 5000 }).then(() => true, () => false));
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  await p.click("#tidyBtn"); await p.waitForTimeout(300); await p.click("#tidyGo"); await closed("tidyModal"); await p.waitForTimeout(600);
  const lef2 = (await W()).find(w => w.producer === "Domaine Leflaive");
  check("…and filling in sets them", lef2 && lef2.region === "Bourgogne" && /Chardonnay/.test(lef2.grape) && lef2.country === "Frankrig", JSON.stringify(lef2));
  // a price that looks off: the same wine's other vintages cost about a tenth
  for (const [vint, price] of [["2018", "350"], ["2019", "360"], ["2020", "3500"]]) {
    await p.click("#addBtn"); await p.fill("#aProducer", "Domaine Rapet"); await p.fill("#aName", "Pernand-Vergelesses"); await p.fill("#aVintage", vint); await p.fill("#aPrice", price);
    await p.click('#addForm button[type="submit"]'); await p.waitForTimeout(900); }
  await p.click("#tidyBtn"); await p.waitForTimeout(400);
  const pl = await p.textContent("#tidyLook");
  check("Tidy up flags a price far from the same wine's other rows, and asks if it's a digit too many", /A price that looks off/.test(pl) && /Domaine Rapet Pernand-Vergelesses 2020/.test(pl) && /a digit too many\?/.test(pl)
    && !/Pernand-Vergelesses 2018/.test(pl.split("A price that looks off")[1].split(/No vintage|No price|Past its|No drinking|Unusually/)[0]), pl.slice(0, 400));
  await p.click("#tidyCancel");
  // twice in Enjoyed: the cellar's bottle marked drunk, and the journal's row for the same one; a second wine drunk in spring and in autumn was two
  const add = (w, date, elsewhere) => p.evaluate(async ([w, d, e]) => { const wine = { producer: w[0], name: w[1], vintage: w[2], country: "Frankrig", region: "Champagne", type: "Hvid" }; let r;
    if (e) r = await api({ action: "enjoyadd", entry: { producer: w[0], wine: w[1], vintage: w[2], country: "Frankrig", region: "Champagne", rating: 8, drunkDate: d } }); // as the journal does it
    else { r = await api({ action: "add", wine: { ...wine, qty: 1 } }); const row = normalize(r.wines).find(y => y.producer === w[0] && y.left > 0).row; await api({ action: "drink", row, qty: 1 }); r = await api({ action: "setdate", row, field: "drunkDate", value: d }); }
    WINES = normalize(r.wines); renderTable(); renderEnjoyed(); }, [w, date, elsewhere]);
  const B = ["Jacques Busin", "Verzenay", "NV"], K = ["Krug", "Grande Cuvée", "NV"];
  await add(B, "2026-12-24", false); await add(B, "2027-01-01", true); await add(K, "2026-03-01", false); await add(K, "2026-10-01", true);
  const E = () => p.evaluate(() => WINES.filter(w => w.drunk > 0).map(w => [w.producer, !!w.elsewhere, w.drunkDate, w.rating].join("|")).sort());
  const before = await E(); check("…(two wines, each with two rows in Enjoyed)", before.length === 4, JSON.stringify(before));
  await p.click("#tidyBtn"); await p.waitForTimeout(400); const tw = await p.textContent("#tidyTwice");
  check("Twice in Enjoyed: asks about the two a week apart, with both dates, and not about the two in spring and autumn", /Jacques Busin/.test(tw) && /from your cellar/.test(tw) && /drunk elsewhere · 8\/10/.test(tw) && !/Krug/.test(tw), tw);
  await p.click("#tidyTwice [data-two]"); await p.waitForTimeout(200); check("…two bottles: both stay, and it isn't asked again", await p.isHidden("#tidyTwice") && (await E()).length === 4);
  await p.evaluate(() => { localStorage.removeItem("vinTwice"); tidyRender(); }); await p.click("#tidyTwice [data-one]"); await p.waitForTimeout(1500); const after = await E();
  check("…one bottle: the extra goes, the cellar's stays and has the score", after.length === 3 && after.some(x => x === "Jacques Busin|false|2026-12-24|8") && await p.isHidden("#tidyTwice"), JSON.stringify(after));
  await p.click("#tidyCancel"); await p.click('#actBtns button:has-text("Undo")'); await p.waitForTimeout(1200); check("…and Undo brings it back", (await E()).length === 4, JSON.stringify(await E()));
  check("no console errors", !errs.length, errs.join(" | "));
  await b.close();
  const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
