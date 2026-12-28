// Browser test of the storage page (storage.js in app.js's #storage, API 68's storage/setstorage), against the real
// Code.gs (gas-harness.js):
//   • the Storage tab (desktop and the phone's bar); a first visit: a starter fridge with the setup wizard open
//   • setting up places the cellar's bottles; the layout saves to the "Lager" tab and comes back after a reload
//   • the cellar leads: a bottle drunk in the cellar leaves its place; drinking one here marks it drunk in the cellar
//   • another device's save wins over a stale one, with a note; logging out drops the planner
//   • the what's-new note for a member who knows the page, its "Show me" (the storage tour, 7 steps), the intro tour's
//     stop on Storage, and the front page's card that leads to storage-demo.html (which runs on its own)
//   • the planner in Danish, German and French (storage-i18n-*.js): a language picked while it's open draws it again
//   • placing by search from a free place (Enter, then the next free place); the cellar's pins lead to Storage and the
//     sommelier's context knows the places; the demo: a fridge 2 deep and staggered, Size, standing in a room, turned, help
//   node tools/run-tests.js storage-ui
"use strict";
const { chromium } = require("./pw");
const H = require("./gas-harness");
const BASE = process.env.BASE || "http://localhost:8765/";
const shot = (p, name) => process.env.SHOTS ? p.screenshot({ path: require("path").join(process.env.SHOTS, name + ".png") }) : null; // SHOTS=dir: pictures to look at
const HEAD = ["Producent", "Land", "Område", "Kommune", "Mark/Navn", "Klassifikation", "Type", "Drue", "Årgang", "Antal", "Pris kr (WS)", "Drukket", "Kilde", "Note", "Drik fra", "Drik til"];
const ROWS = [
  ["Krug", "Frankrig", "Champagne", "", "Grande Cuvée", "", "Mousserende", "", "NV", 6, 1800, "", "", "", 2024, 2034],
  ["Rousseau", "Frankrig", "Bourgogne", "Gevrey-Chambertin", "Clos St-Jacques", "1er Cru", "Rød", "Pinot Noir", 2015, 4, 2500, 1, "", "", 2025, 2040],
  ["Raveneau", "Frankrig", "Bourgogne", "Chablis", "Montée de Tonnerre", "1er Cru", "Hvid", "Chardonnay", 2019, 3, 900, "", "", "", 2024, 2032],
];
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
async function session(b, opts = {}) {
  const gas = opts.gas || H({ Ark1: [HEAD, ...ROWS] }), ctx = await b.newContext(opts.vp || { viewport: { width: 1366, height: 900 } }), errs = [];
  await require("./turnstile-fake")(ctx);
  const LOG = []; await ctx.route(require("./api-route"), async r => { const p = JSON.parse(r.request().postData() || "{}"); let x; LOG.push(p.action);
    if (p.action === "login") x = { ok: true, user: p.user, token: "tok", v: 26 }; else if (p.action === "prelogin") x = { ok: false, error: "bad-code" };
    else { delete p.user; delete p.token; p.code = "test-code"; try { x = gas.call(p); } catch (e) { console.log("FAIL harness " + p.action + ": " + e.message); x = { ok: false, error: String(e.message) }; } } await r.fulfill({ contentType: "application/json", body: JSON.stringify(x) }); });
  if (opts.seen) await ctx.addInitScript(() => { try { localStorage.setItem("vinTour:adam", "1"); } catch (e) {} });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
  await p.goto(BASE); await p.fill("#gateUser", "adam"); await p.fill("#gatePass", "pw"); await p.click("#gateSubmit");
  await p.waitForSelector("#content:not([hidden])", { timeout: 20000 }); await p.waitForTimeout(400);
  return { gas, ctx, p, errs, LOG };
}
const stats = p => p.evaluate(() => STG && STG.stats());
const inPlanner = (p, sel) => p.evaluate(s => { const r = document.getElementById("stHost").shadowRoot; return r ? r.querySelectorAll(s).length : -1; }, sel);
const clickIn = (p, sel) => p.locator("#stHost").locator(sel).first().click();
const openStorage = async p => { await p.click('.gbar .tabs [data-page="storage"]'); await p.waitForFunction(() => window.STORAGE && STG, null, { timeout: 15000 }); await p.waitForTimeout(300); };
const saved = (gas) => gas.call({ action: "storage", code: "test-code" });
const state = p => p.evaluate(() => { const c = document.querySelector(".tour-card"); if (!c) return null; const r = c.getBoundingClientRect();
  return { n: c.querySelector(".tour-n").textContent, h: c.querySelector("h3").textContent, on: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });

(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  let gas0;
  {
    const { gas, ctx, p, errs, LOG } = await session(b); gas0 = gas;
    check("a member who hasn't seen the tour gets no storage note (the tour comes first)", !(await p.isVisible("#storeNote")));
    check("the Storage tab is in the page bar", await p.isVisible('.gbar .tabs [data-page="storage"]'));
    await openStorage(p);
    let s = await stats(p);
    check("a first visit: a starter room with a fridge in it, the setup wizard open, the cellar's 12 bottles known and none placed yet",
      s.stores === 2 && s.wizard && s.wines === 3 && s.out === 12 && s.placed === 0, JSON.stringify(s));
    check("…the add button (＋) is gone on this page, the page marked as the one open", await p.evaluate(() => document.getElementById("pFab").hidden) && p.url().endsWith("#storage")
      && await p.evaluate(() => document.querySelector('.gbar .tabs [data-page="storage"]').classList.contains("active")),
      JSON.stringify(await p.evaluate(() => [document.getElementById("pFab").hidden, location.hash, document.querySelector('.gbar .tabs [data-page="storage"]').className])));
    check("…nothing saved yet, just from looking", saved(gas).storage === "");
    check("…setup asks about the 12 bottles: placing them yourself is picked, Place them for me is there", await p.locator("#stHost").locator("#w-fill-me").isChecked() && !(await p.locator("#stHost").locator("#w-fill-auto").isChecked()));
    await clickIn(p, "#w-fill-auto"); await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(300);
    await shot(p, "1-wizard");
    s = await stats(p);
    check("setting up places every bottle", s.stores >= 1 && !s.wizard && s.placed === 12 && s.out === 0, JSON.stringify(s));
    await p.waitForTimeout(3600); await shot(p, "2-placed");
    let sv = saved(gas);
    check("…and saves the layout to the Lager tab (version 1)", sv.sver === 1 && /"stores"/.test(sv.storage) && (await stats(p)).sver === 1, JSON.stringify({ sver: sv.sver, n: sv.storage.length }));
    check("…the save names wines by producer|name|vintage|size, not by row", /krug\|grande cuvée\|nv/i.test(sv.storage) && !/"row"/.test(sv.storage));
    check("…the footer says it's saved", /saved/i.test(await p.evaluate(() => document.getElementById("stHost").shadowRoot.getElementById("svst").textContent)));
    // the cellar leads: a bottle drunk in the cellar leaves its place here
    await p.evaluate(async () => { const w = WINES.find(x => x.producer === "Krug"); const r = await api({ action: "drink", row: w.row, qty: 2 }); WINES = normalize(r.wines); renderOverview(); });
    await p.waitForTimeout(300); s = await stats(p);
    check("two Krug drunk in the cellar: two fewer bottles in their places", s.placed === 10 && s.out === 0, JSON.stringify(s));
    await p.waitForTimeout(3600); sv = saved(gas);
    check("…and that layout is saved (version 2)", sv.sver === 2, sv.sver);
    // drinking here: select a bottle, Drunk, and the cellar marks it
    const before = await p.evaluate(() => WINES.reduce((a, w) => a + w.left, 0));
    await p.locator("#stHost").locator(".sl[data-f]").first().click().catch(() => {});
    const drunkBtn = p.locator("#stHost").locator("[data-act=drunk]");
    if (await drunkBtn.count()) { await drunkBtn.first().click(); await p.waitForTimeout(150); await drunkBtn.first().click(); await p.waitForTimeout(800); } // it asks once more first
    const after = await p.evaluate(() => WINES.reduce((a, w) => a + w.left, 0));
    s = await stats(p);
    check("a bottle marked drunk here is drunk in the cellar too, and leaves its place", after === before - 1 && s.placed === 9, JSON.stringify({ before, after, s }));
    // reload: the same layout comes back
    await p.waitForTimeout(3600);
    await p.reload(); await p.waitForFunction(() => window.STORAGE && STG, null, { timeout: 15000 }); await p.waitForTimeout(300);
    s = await stats(p);
    check("after a reload (#storage) the same layout is back: 9 bottles in their places, no wizard", s.placed === 9 && !s.wizard && s.sver === 3, JSON.stringify(s));
    // another device saves meanwhile: this one's next save is stale, and the other's layout wins, with a note
    const other = JSON.parse(saved(gas).storage); other.stores[0].name = "Saved elsewhere";
    const w2 = gas.call({ action: "setstorage", data: JSON.stringify(other), ver: 3, code: "test-code" });
    await p.locator("#stHost").locator(".sl[data-f]").first().click().catch(() => {});
    await clickIn(p, "[data-act=out]").catch(() => {}); await p.waitForTimeout(3800);
    const tabs = await p.evaluate(() => document.getElementById("stHost").shadowRoot.getElementById("tabs").textContent);
    const toast = await p.evaluate(() => document.getElementById("stHost").shadowRoot.getElementById("toast").textContent);
    check("another device's save wins over this one's stale save, with a note", w2.ok && /Saved elsewhere/.test(tabs) && /Another device/.test(toast) && saved(gas).sver === 4, JSON.stringify({ w2, toast }));
    check("the server refuses a stale version", gas.call({ action: "setstorage", data: JSON.stringify(other), ver: 1, code: "test-code" }).error === "stale-storage");
    check("…and something that isn't a layout", gas.call({ action: "setstorage", data: "{\"x\":1}", ver: 4, code: "test-code" }).error === "bad-storage");
    // log out: the planner goes with the member
    await p.evaluate(() => forgetAuth()); await p.waitForTimeout(200);
    check("logging out drops the planner, and nothing of it stays in the page", await p.evaluate(() => STG === null && !document.getElementById("stHost").shadowRoot));
    check("no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    const { ctx, p, errs } = await session(b, { seen: true });
    await shot(p, "3-note");
    check("a member who has seen the tour: a one-time note on Storage", await p.isVisible("#storeNote") && !(await p.isVisible("#tourNote")));
    await p.click("#storeGo"); await p.waitForSelector(".tour-card", { timeout: 15000 });
    await p.waitForTimeout(300); await shot(p, "4-tour1"); let s = await state(p); const bad = [];
    check("“Show me”: the storage page and its tour, 1 of 7", /#storage$/.test(p.url()) && /1 of 7/.test(s.n) && s.on && !(await p.isVisible("#storeNote")), JSON.stringify(s));
    for (let k = 2; k <= 7; k++) { await p.click(".tour-card .primary"); await p.waitForTimeout(450); s = await state(p); if (!s || !new RegExp(`${k} of 7`).test(s.n) || !s.on) bad.push(k + " " + JSON.stringify(s)); }
    check("…each step's card on screen", !bad.length, bad.join(" | "));
    await p.click(".tour-card .primary"); await p.waitForTimeout(200);
    check("…Done ends it", !(await p.$(".tour-card")));
    await p.goto(BASE); await p.waitForSelector("#content:not([hidden])"); await p.waitForTimeout(400);
    check("…and the note doesn't come back", !(await p.isVisible("#storeNote")) && !(await p.isVisible("#tourNote")));
    check("no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    const { ctx, p, errs } = await session(b, { seen: true });
    await p.click("#storeNo"); await p.reload(); await p.waitForSelector("#content:not([hidden])"); await p.waitForTimeout(300);
    check("“Not now” puts the storage note away for good", !(await p.isVisible("#storeNote")));
    await ctx.close();
  }
  {
    const { ctx, p, errs } = await session(b, { vp: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, gas: gas0 });
    const bar = await p.evaluate(() => { const t = document.querySelector('#ptabs [data-page="storage"]'), r = t.getBoundingClientRect(), pt = document.getElementById("ptabs");
      return { w: r.width, in: r.right <= innerWidth, fits: pt.scrollWidth <= pt.clientWidth + 1, n: pt.querySelectorAll("button[data-page]").length }; });
    check("a phone: Storage in the bar at the bottom, the bar still fits", bar.w > 40 && bar.in && bar.fits, JSON.stringify(bar));
    await p.tap('#ptabs [data-page="storage"]'); await p.waitForFunction(() => window.STORAGE && STG, null, { timeout: 15000 }); await p.waitForTimeout(400);
    await shot(p, "5-phone");
    const s = await stats(p), wide = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    check("…it opens the saved layout, and the page doesn't scroll sideways", s.placed > 0 && wide, JSON.stringify({ s, wide }));
    check("a phone: no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    // the planner in the member's language: its own dictionaries (storage-i18n-*.js), loaded with it; another language
    // picked while it's open draws it again in that one, from the layout it holds, without asking the server
    // a new member, so the starter fridge and its zones are named in Danish (names already given stay as they are: they're the member's)
    const { ctx, p, errs, LOG } = await session(b, { seen: true });
    await p.evaluate(() => I18N.setLang("da")); await p.waitForTimeout(300);
    await openStorage(p);
    const texts = () => p.evaluate(() => { const out = new Set(), walk = n => { if (n.nodeType === 11) { n.childNodes.forEach(walk); return; }
      if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) out.add(t); return; } if (n.nodeType !== 1 || n.hidden || n.tagName === "STYLE") return;
      for (const a of ["aria-label", "title", "placeholder"]) if (n.getAttribute(a)) out.add(n.getAttribute(a)); n.childNodes.forEach(walk); };
      walk(document.getElementById("stHost").shadowRoot); return [...out]; });
    const english = async l => { const D = await p.evaluate(l => STORAGE_I18N[l], l); return (await texts()).filter(t => t !== "m" && D[t] !== undefined && D[t] !== t); }; // "m": the plan's metres, the same in every language (the key is millions)
    const da = { h: await p.textContent("#stHost >> h1"), edit: await p.textContent("#stHost >> #editBtn"), eng: await english("da") }; // the setup wizard is open
    await clickIn(p, "#w-fill-auto"); await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(3600); da.eng.push(...await english("da"));
    await clickIn(p, "[data-act=view][data-v=plan]"); await p.waitForTimeout(300); da.eng.push(...await english("da"));
    check("in Danish: the planner's own texts are Danish (Lager, Tilpas), its starter fridge too, none left in English", da.h === "Lager" && da.edit === "Tilpas" && !da.eng.length
      && (await stats(p)).placed === 12 && /Vinkøleskab/.test(await p.textContent("#stHost >> #tabs")), JSON.stringify(da));
    const before = await stats(p), saves = LOG.filter(a => a === "setstorage").length, gets = LOG.filter(a => a === "storage").length;
    await p.evaluate(() => I18N.setLang("de")); await p.waitForFunction(() => { const r = document.getElementById("stHost").shadowRoot; return r && r.getElementById("editBtn").textContent === "Anpassen"; }, null, { timeout: 10000 }).catch(() => {});
    const after = await stats(p), de = { edit: await p.textContent("#stHost >> #editBtn"), eng: await english("de") };
    check("…German picked while it's open: drawn again in German, the same layout, not fetched again", de.edit === "Anpassen" && !de.eng.length && after.placed === before.placed && after.sver === before.sver
      && LOG.filter(a => a === "storage").length === gets, JSON.stringify({ de, before, after }));
    await clickIn(p, "[data-act=view][data-v=\"2d\"]"); await p.waitForTimeout(200);
    await clickIn(p, ".sl[data-f], .cub, [data-act=openzone]"); await p.waitForTimeout(300);
    await p.evaluate(() => I18N.setLang("da")); await p.waitForTimeout(1500);
    await clickIn(p, "#editBtn"); await p.waitForTimeout(200); await clickIn(p, "#editBtn"); await p.waitForTimeout(3400);
    check("…a change after that saves without a clash", LOG.filter(a => a === "setstorage").length >= saves && !(await p.evaluate(() => STG.pending())) && (await stats(p)).sver >= after.sver);
    await p.evaluate(() => storageTour()); await p.waitForSelector(".tour-card", { timeout: 8000 });
    let h = []; for (let i = 0; i < 7; i++) { const st = await state(p); h.push(st && st.h); await p.click(".tour-card .primary").catch(() => {}); await p.waitForTimeout(400); }
    check("…its tour in Danish names the Danish buttons (Tilpas)", h.includes("Tilpas") && h.includes("Forfra, Plan og 3D"), h.join(" · "));
    check("languages: no page errors", !errs.length, errs.join(" | "));
    await p.evaluate(() => I18N.setLang("en")); await ctx.close();
  }
  {
    // an encrypted account: the layout is one of the vault's tabs, sealed in the browser; the server never sees it plain
    const gas = H({ Ark1: [HEAD, ...ROWS] }, { settings: { OWNER_USER: "adam", OWNER_PASSWORD: "owner-pass-1" } }); gas.run("makeOwner()");
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }), errs = [];
    await require("./turnstile-fake")(ctx);
    await ctx.route(require("./api-route"), async r => { const x = gas.call(JSON.parse(r.request().postData() || "{}")); await r.fulfill({ contentType: "application/json", body: JSON.stringify(x) }); });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.goto(BASE); await p.fill("#gateUser", "adam"); await p.fill("#gatePass", "owner-pass-1"); await p.click("#gateSubmit");
    await p.waitForSelector("#recModal.open", { timeout: 20000 }); await p.check("#recOk"); await p.click("#recDone");
    await p.waitForSelector("#app:not([hidden])", { timeout: 30000 }); await p.waitForTimeout(1500);
    await openStorage(p); await clickIn(p, "#w-fill-auto"); await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(3800);
    const v = await p.evaluate(() => VAULT.call({ action: "storage" }));
    const plain = (gas.rows("Lager") || []).length;
    check("an encrypted account: the layout saves in the vault (version 1, every bottle placed)", v.sver === 1 && /"stores"/.test(v.storage) && (await stats(p)).placed === 12, JSON.stringify({ sver: v.sver }));
    check("…and the server holds no plain Lager tab", plain === 0, plain);
    await p.reload(); await p.waitForFunction(() => window.STORAGE && STG, null, { timeout: 30000 }); await p.waitForTimeout(300);
    const s = await stats(p);
    check("…a reload opens it again from the vault", s.placed === 12 && s.sver === 1 && !s.wizard, JSON.stringify(s));
    check("an encrypted account: no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }), p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
    await require("./turnstile-fake")(ctx);
    await p.goto(BASE); await p.waitForSelector("#storeband", { timeout: 15000 }).catch(() => {});
    await p.evaluate(() => document.getElementById("storeband") && document.getElementById("storeband").scrollIntoView()); await p.waitForFunction(() => { const i = document.querySelector("#storeband img"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 }).catch(() => {}); await shot(p, "6-band");
    const band = await p.evaluate(() => { const a = document.getElementById("storeband"), z = document.getElementById("bizband"); const im = a && a.querySelector("img"); return a && { tag: a.tagName, links: a.querySelectorAll("a").length, h: a.querySelector("h2").textContent, img: im && im.currentSrc, loaded: !!im && im.complete && im.naturalWidth > 0, alt: im && im.alt, first: !!z && !!(a.compareDocumentPosition(z) & 4) }; });
    check("the front page: Storage shown off above business, a 3D cellar picture, not a link", band && band.tag === "SECTION" && !band.links && /every bottle/.test(band.h) && /cellar-3d/.test(band.img) && band.loaded && /3D/.test(band.alt) && band.first, JSON.stringify(band));
    await p.evaluate(() => I18N.setLang("da")); await p.waitForTimeout(300);
    check("…in Danish too", /Se, hvor hver flaske står/.test(await p.textContent("#storeband h2")));
    await p.goto(BASE + "storage-demo.html"); await p.waitForTimeout(800);
    const demo = await p.evaluate(() => { const r = document.getElementById("planner").shadowRoot; return r && r.querySelectorAll("#tabs [data-act=room]").length; });
    check("storage-demo.html: the sample in its three rooms (kitchen, cellar, summer house)", demo === 3, demo);
    await p.locator("#planner").locator('[data-act=view][data-v="3d"]').click(); await p.waitForTimeout(2500);
    check("…its 3D view draws (three.js from vendor/)", await p.evaluate(() => !!document.getElementById("planner").shadowRoot.querySelector("#s3d canvas")));
    await p.goto(BASE + "storage-demo.html?lang=fr"); await p.waitForTimeout(800);
    const fr = await p.evaluate(() => { const r = document.getElementById("planner").shadowRoot; return { lang: document.documentElement.lang, h: r.querySelector("h1").textContent,
      cur: document.querySelector("#langs [aria-current]").textContent, cta: document.querySelector(".demohead .cta").textContent }; });
    check("storage-demo.html?lang=fr: in French, the page around it too", fr.lang === "fr" && fr.h === "Planificateur de rangement" && fr.cur === "FR" && /cave/.test(fr.cta), JSON.stringify(fr));
    await p.locator("#planner").locator("[data-act=import]").first().click(); await p.locator("#planner").locator("[data-act=impsample]").click(); await p.waitForTimeout(300);
    const st = await p.evaluate(() => [...document.getElementById("planner").shadowRoot.querySelectorAll(".itab .stt")].map(s => s.className.split(" ")[1]).join(","));
    check("…its example list is French, and finds the places as the English one does", st === "newz,zone,exact,exact,zone,zone,zone,newz,zone,none", st);
    check("the front page and the demo: no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    // placing by search, the cellar's pins to storage and back, and the sommelier knowing the places
    const { gas, ctx, p, errs } = await session(b);
    const R = sel => p.locator("#stHost").locator(sel);
    await openStorage(p); await R("#w-fill-me").scrollIntoViewIfNeeded(); await shot(p, "8-setup-choice"); await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(400);
    // placing them yourself (the default): Create opens on the first free place, the search ready
    let s0 = await stats(p);
    const st0 = { head: await R("#detail h3").textContent(), prog: await R(".pprog").textContent(), q: await R("#pq").count() };
    check("placing them yourself: Create opens on the first free place with the search, 0 of 12 placed", s0.placed === 0 && s0.out === 12 && /free/.test(st0.head) && /0 of 12 bottles placed/.test(st0.prog) && st0.q === 1, JSON.stringify({ s0, st0 }));
    await R("#pq").fill("krug"); await p.waitForTimeout(120); await R("#pq").press("Enter"); await p.waitForTimeout(250);
    const same = await R("#plist .pw.same").textContent().catch(() => ""); await shot(p, "9-placing");
    check("…krug, Enter: placed, on to the next place, and Same again: Krug is first", (await stats(p)).placed === 1 && /Same again: Krug/.test(same), same);
    await R("#pq").press("Enter"); await p.waitForTimeout(250);
    const h1 = await R("#detail h3").textContent();
    check("…Enter with the search empty places the same wine again", (await stats(p)).placed === 2 && /2 of 12 bottles placed/.test(await R(".pprog").textContent()));
    await R("[data-act=pskip]").click(); await p.waitForTimeout(200);
    check("…Empty here, skip: on to the next place, nothing placed", (await stats(p)).placed === 2 && (await R("#detail h3").textContent()) !== h1 && /free/.test(await R("#detail h3").textContent()), h1 + " → " + await R("#detail h3").textContent());
    await clickIn(p, "[data-act=autoplace]"); await p.waitForTimeout(300);
    check("…and Find places for all places the rest", (await stats(p)).placed === 12);
    await R(".sl[data-f]").first().click(); await clickIn(p, "[data-act=out]"); await p.waitForTimeout(200);
    let s = await stats(p);
    check("a bottle taken out waits in Not placed", s.out === 1 && s.placed === 11, JSON.stringify(s));
    await R(".sl:not([data-f])").first().click(); await p.waitForTimeout(150);
    const head = await R("#detail h3").textContent(), wait = await R("#plist").innerText(), who = (await R("#plist .pn").first().textContent()).replace(/^↻ Same again: /, "").split(" ")[0];
    check("a free place asks which bottle goes there, the one waiting first", /free/.test(head) && /1 not placed/.test(wait), head + " / " + wait);
    const other = who === "Krug" ? "rous" : "krug";
    await R("#pq").fill(other); await p.waitForTimeout(120);
    check("…the search finds any wine in the cellar: one with all its bottles placed can move here", /All placed\. Move one here from/.test(await R("#plist").innerText()), await R("#plist").innerText());
    await R("#pq").fill(who.slice(0, 4).toLowerCase()); await p.waitForTimeout(120);
    await R("#pq").press("Enter"); await p.waitForTimeout(250); s = await stats(p);
    check("Enter places the first match; the panel moves on to the next free place", s.placed === 12 && s.out === 0 && /free/.test(await R("#detail h3").textContent()), JSON.stringify(s));
    await p.waitForTimeout(3600); // saved
    // the cellar: a pin with the place, and it leads back
    await p.click('.gbar .tabs [data-page="cellar"]'); await p.waitForTimeout(400);
    await shot(p, "7-pins");
    const pin = await p.evaluate(() => { const b = document.querySelector("#tbl td.c-wine .wstg"); return b && { t: b.textContent.trim(), row: b.dataset.stg }; });
    check("the cellar's list shows where a wine is in Storage, as a pin", pin && /fridge/i.test(pin.t), JSON.stringify(pin));
    await p.locator("#tbl td.c-wine .wstg").first().click(); await p.waitForTimeout(700);
    check("…and the pin opens Storage with that wine's bottles selected", /#storage$/.test(p.url()) && await inPlanner(p, ".sl.sel") > 0, p.url());
    const ctxS = await p.evaluate(async () => { await sommUi(); const c = sommCtx(); return c.storage && { zones: c.storage.zones.length, loc: (c.wines.find(w => w.producer === "Krug") || {}).location }; });
    check("the sommelier knows Storage: its sections and where each wine is, to the shelf and number", ctxS && ctxS.zones > 0 && /fridge.*: shelf \d+, no\. \d+/i.test(ctxS.loc || ""), JSON.stringify(ctxS));
    await p.evaluate(() => forgetAuth()); await p.waitForTimeout(150);
    check("logging out forgets the places", await p.evaluate(() => STG_TXT === null));
    check("no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    // the demo: a fridge two deep and staggered, standing in the rack's room on the plan, turned there; the help
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
    await p.goto(BASE + "storage-demo.html"); await p.waitForTimeout(700);
    const R = sel => p.locator("#planner").locator(sel), ev = f => p.evaluate(f);
    // a bottle's panel: Move, Take out, Drunk first; price and tags folded, their values in the fold's line, open while tagging
    await R(".sl[data-f]").first().click(); await p.waitForTimeout(200);
    const pan = await ev(() => { const d = document.getElementById("planner").shadowRoot.querySelector("#detail"), f = d.querySelector("details[data-k=pt]"), a = d.querySelector(".acts"); return { first: [...a.querySelectorAll("button")].map(b => b.dataset.act).join(","), fold: !!f && !f.open, priceIn: !!f && !!f.querySelector("[data-act=price]") }; });
    check("a bottle's panel leads with Move, Take out, Drunk; price and tags are folded away", pan.first === "move,out,drunk" && pan.fold && pan.priceIn, JSON.stringify(pan));
    await R("details[data-k=pt] summary").click(); await R("details[data-k=pt] [data-act=tag]").first().click(); await p.waitForTimeout(200);
    check("…the fold stays open while tagging, and its line names the tag", await R("details[data-k=pt]").evaluate(d => d.open) && /Drink now/.test(await R("details[data-k=pt] summary").textContent()), await R("details[data-k=pt] summary").textContent());
    await R("[data-act=close]").first().click(); await p.waitForTimeout(100);
    // + Add room: a room to name, and what stands in it; here a fridge 2 deep, staggered
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    check("+ Add room opens setup on one empty room to name, with what can stand in it", await R("#w-r0").count() === 1 && await R("[data-act=wline]").count() === 5 && await R(".wcard").count() === 0);
    await R("#w-r0").fill("Pantry"); await R("#w-r0").dispatchEvent("change");
    await R("[data-act=wline][data-k=fridge]").click(); await p.waitForTimeout(150);
    await R("#w-0-dp").fill("2"); await R("#w-0-dp").dispatchEvent("change"); await p.waitForTimeout(150);
    await R("[data-act=wstag][data-v='1']").click(); await p.waitForTimeout(150);
    const sum = await R("#wsum").textContent();
    await R("[data-act=wizgo]").click(); await p.waitForTimeout(400);
    const deep = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { shf: r.querySelectorAll(".shf.st").length, stg: r.querySelectorAll(".row.stg .sl").length, front: r.querySelectorAll(".shf .row:not(.bk) .sl").length, head: r.querySelector(".zh span").textContent, tab: r.querySelector(".tab.on b").textContent, room: r.querySelector(".tgrp.in > .tab[data-act=room] b").textContent }; });
    check("setup: a fridge 2 deep, staggered, in Pantry: Pantry opens on the fridge's shelves, each with a row behind, half a place over", /Creates Pantry: 1 fridge/.test(sum) && /2 deep, staggered/.test(sum) && deep.shf > 0 && deep.stg === deep.front && /2 deep, staggered/.test(deep.head) && deep.room === "Pantry" && /^Wine fridge/.test(deep.tab), JSON.stringify({ sum, deep }));
    const nest = await ev(() => { const r = document.getElementById("planner").shadowRoot, zid = r.querySelector(".g.deep[data-z]").dataset.z, m = STORAGE.mount(document.getElementById("planner"), { demo: true }); return [m.place3(zid, 0), m.place3(zid, 1)]; });
    check("…in 3D the back row lies as in a real fridge: turned round, half a place over, its body beside the front necks (43.7 cm, not two bottle lengths)", nest[0].z === 0 && !nest[0].rev && nest[1].rev && nest[1].z === -0.437 && Math.abs(nest[1].x - nest[0].x - nest[0].cw / 2) < 1e-3 && nest[0].cw === 0.114 && nest[0].d < 0.5, JSON.stringify(nest));
    await R(".row.stg .sl").first().click(); await p.waitForTimeout(150);
    check("…a place behind is named so", /behind/.test(await R("#detail").innerText()), await R("#detail").innerText());
    // placing walks a deep shelf as you'd see it: the front row left to right, then the row behind
    const wk = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = r.querySelector(".g.deep[data-z]"), m = STORAGE.mount(document.getElementById("planner"), { demo: true }), c = g.querySelector(".shf .row:not(.bk)").querySelectorAll(".sl").length; return { w: m.walk(g.dataset.z).slice(0, 2 * c + 1), c }; });
    check("placing walks a deep shelf front row first, left to right, then the row behind, then the next shelf", wk.c > 1 && wk.w.slice(0, wk.c).every((x, j) => x === 2 * j) && wk.w.slice(wk.c, 2 * wk.c).every((x, j) => x === 2 * j + 1) && (wk.w.length === 2 * wk.c || wk.w[2 * wk.c] === 2 * wk.c), JSON.stringify(wk));
    // a row behind that can't be seen: tick Order not known on a free place behind and name what lies there in any order
    if (!(await R(".shf .row.bk .sl:not([data-f])").count())) { await R(".shf .row.bk .sl[data-f]").first().click(); await p.waitForTimeout(150); await R("#detail [data-act=out]").click(); await p.waitForTimeout(250); }
    const bk = R(".shf .row.bk .sl:not([data-f])").first(), bz = await bk.getAttribute("data-z"), bi = await bk.getAttribute("data-i");
    await bk.click(); await p.waitForTimeout(200);
    const pro0 = await ev(() => { const d = document.getElementById("planner").shadowRoot.querySelector("#detail .pro"); return d && { on: d.querySelector("#pro").checked, t: d.innerText }; });
    check("a free place behind offers Order not known for its shelf, off", pro0 && !pro0.on && /Order not known on shelf \d/.test(pro0.t), JSON.stringify(pro0));
    await R("#pro").check(); await p.waitForTimeout(250);
    const ro = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { rows: r.querySelectorAll(".shf .row.ro").length, q: (r.querySelector(".shf .row.ro > i") || {}).textContent, h: r.querySelector("#detail h3").textContent, note: (r.querySelector("#detail .pro p") || {}).textContent, on: !!(r.querySelector("#pro") || {}).checked }; });
    check("…ticked: the shelf's row behind is marked ?, and the place is shelf N, somewhere behind", ro.rows === 1 && ro.q === "?" && /^shelf \d+, somewhere behind is free/.test(ro.h) && /in any order/.test(ro.note) && ro.on, JSON.stringify(ro));
    await shot(p, "10-order-not-known");
    await R("#plist .pw").first().click(); await p.waitForTimeout(250);
    const lab = await R(`.sl[data-z="${bz}"][data-i="${bi}"]`).getAttribute("aria-label");
    check("…a bottle named there is kept as somewhere behind on that shelf", /^shelf \d+, somewhere behind: /.test(lab || "") && !/: empty$/.test(lab || ""), lab);
    for (let n = 0; n < 2; n++) { await R("[data-act=undo]").first().click(); await p.waitForTimeout(200); }
    check("…and Undo takes the mark away again", await R(".shf .row.ro").count() === 0, String(await R(".shf .row.ro").count()));
    await R(".zsz").first().click(); await p.waitForTimeout(150);
    await R("#detail .size [data-d=k][data-v='1']").click(); await p.waitForTimeout(200);
    check("Size on a section: its panel changes how deep, here 3", /3 deep/.test(await R(".zh span").first().textContent()), await R(".zh span").first().textContent());
    // the fridge in Plan and 3D: its room's, the fridge selected
    await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(250);
    const cab = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = r.querySelector('.pi[data-pz^="F"]'); return g && { tr: g.getAttribute("transform"), tab: r.querySelector(".tab.on b").textContent, bar: !!r.querySelector(".pturn"), name: r.querySelector("#rname").value }; });
    check("Plan on the fridge: Pantry's plan, the fridge a cabinet in it, selected, with the turn bar; the plan's Name is the room's", cab && cab.bar && cab.tab === "Pantry" && cab.name === "Pantry", JSON.stringify(cab));
    await R(".pturn [data-act=zrot][data-v='90']").click(); await p.waitForTimeout(250);
    const tr2 = await ev(() => document.getElementById("planner").shadowRoot.querySelector('.pi[data-pz^="F"]').getAttribute("transform"));
    check("…and the bar turns it", tr2 && tr2 !== cab.tr, tr2);
    const fid = await ev(() => document.getElementById("planner").shadowRoot.querySelector('.pi[data-pz^="F"]').dataset.pz.slice(1));
    await R(`#tabs .tab.sub[data-id="${fid}"]`).click(); await p.waitForTimeout(300);
    const sh = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on b").textContent, front: !r.querySelector("#s2d").hidden && r.querySelectorAll("#s2d .shf, #s2d .g").length > 0 }; });
    check("the fridge's sub-tab under its room opens its shelves, in Front view", /^Wine fridge/.test(sh.tab) && sh.front, JSON.stringify(sh));
    await R("[data-act=view][data-v='3d']").click(); await p.waitForTimeout(1500);
    const v3 = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on b").textContent, s3: !r.querySelector("#s3d").hidden, open: !!r.querySelector('[data-act=tab][data-front]') }; });
    check("the fridge's own 3D is its room's: Pantry in 3D, the fridge selected", v3.tab === "Pantry" && v3.s3 && v3.open, JSON.stringify(v3));
    const g3 = await ev(() => STORAGE.mount(document.getElementById("planner"), { demo: true }).bottles3()); // the planner already there
    check("…its bottles show through the fridge's glass door in the room's 3D", g3 && g3.inGuests > 0, JSON.stringify(g3));
    check("…and every bottle in 3D has its foil and its label", g3 && g3.drawn > 0 && g3.foils === g3.drawn && g3.labels === g3.drawn, JSON.stringify(g3));
    await R("[data-act=tab][data-front]:visible").first().click(); await p.waitForTimeout(400);
    const fv = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on b").textContent, front: !r.querySelector("#s2d").hidden && r.querySelector("#s3d").hidden }; });
    check("…Open the fridge: its own shelves, in Front view", /^Wine fridge/.test(fv.tab) && fv.front, JSON.stringify(fv));
    await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(250);
    await R(".addm summary").click(); await p.waitForTimeout(100);
    const nf = await R("[data-act=addfridge]").count(); await R("[data-act=addfridge]").first().click(); await p.waitForTimeout(300);
    const g2 = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = [...r.querySelectorAll("#tabs .tgrp")].find(x => /Pantry/.test(x.textContent)); return { subs: g ? g.querySelectorAll(".tab.sub[data-act=tab]").length : 0, cabs: r.querySelectorAll('.pi[data-pz^="F"]').length }; });
    check("+ Add › Wine fridge on a room's plan stands a new fridge in that room, under its tab", nf >= 1 && g2.subs === 2 && g2.cabs === 2, JSON.stringify({ nf, g2 }));
    await R("#undoBtn").click(); await p.waitForTimeout(300);
    // a room with a fridge, a rack and boxes: one tab, what stands in it under it
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    const pi = await ev(() => [...document.getElementById("planner").shadowRoot.querySelectorAll("[data-act=preset]")].findIndex(b => /fridge, a rack and boxes/.test(b.textContent)));
    await R(`[data-act=preset][data-i="${pi}"]`).click(); await p.waitForTimeout(150);
    const cards = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { room: r.querySelector("#w-r0").value, n: r.querySelectorAll(".wroom .wcard").length }; });
    await R("[data-act=wizgo]").click(); await p.waitForTimeout(400);
    const lr = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = [...r.querySelectorAll("#tabs .tgrp")].find(x => /Living room/.test(x.textContent)); return g && { on: g.classList.contains("in"), subs: g.querySelectorAll(".tab.sub[data-act=tab]").length, kinds: [...g.querySelectorAll(".tab.sub[data-act=grp] b")].map(b => b.textContent).join(",") }; });
    check("setup: the room preset is one Living room card with three things in it, and makes one Living room tab: its rack, its boxes and its fridge under it", pi >= 0 && cards.room === "Living room" && cards.n === 3 && lr && lr.on && lr.subs === 1 && lr.kinds === "Rack,Boxes", JSON.stringify({ pi, cards, lr }));
    const kinds = async () => ev(() => { const r = document.getElementById("planner").shadowRoot; return { racks: r.querySelectorAll("#s2d .g[data-z]").length, boxes: r.querySelectorAll("#s2d .boxcard, #s2d [data-zone] .g.nolbl").length, heads: [...r.querySelectorAll("#s2d .zh")].map(h => h.innerText.split("\n")[0]).join(","), on: [...r.querySelectorAll("#tabs .tab.on b")].map(b => b.textContent).join(",") }; });
    await R("[data-act=view][data-v='2d']").click(); await p.waitForTimeout(300);
    const whole = await kinds();
    await R('.tab.sub[data-act=grp][data-g=box]').click(); await p.waitForTimeout(300);
    const onlyBx = await kinds();
    check("…its Boxes sub-tab shows only the boxes, in Front view", onlyBx.on === "Boxes" && !/Rack/.test(onlyBx.heads) && /Box/.test(onlyBx.heads) && whole.heads.split(",").length > onlyBx.heads.split(",").length, JSON.stringify({ whole, onlyBx }));
    await R('.tgrp.in > .tab[data-act=room]').click(); await p.waitForTimeout(300);
    check("…and the room's own tab shows everything in the room again", (await kinds()).heads === whole.heads, JSON.stringify(await kinds()));
    await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(300);
    await R("#undoBtn").click(); await p.waitForTimeout(300);
    await R('#tabs [data-act=room]:has-text("Kitchen")').first().click(); await p.waitForTimeout(250); await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(300);
    const pcs = await R(".pi").count();
    check("the plan's one + Add menu holds storage and the room; the view bar has no extra add buttons", (await R(".addm [data-act=adddoor]").count()) === 1 && (await R("[data-act=boxform]").count()) === (await R(".addm [data-act=boxform]").count()));
    await R(".addm summary").click(); await R("[data-act=addsec][data-t=box]").click(); await p.waitForTimeout(200); await R(".addm summary").click(); await R("[data-act=addsec][data-t=loose]").click(); await p.waitForTimeout(300);
    check("a rack's plan takes an empty box and loose bottles, beside the rack", await R(".pi").count() === pcs + 2, pcs);
    await R("[data-act=view][data-v='2d']").click(); await p.waitForTimeout(300);
    const loose = await ev(() => { const z = document.getElementById("planner").shadowRoot.querySelector(".zone.loose"); return z && { n: z.querySelectorAll(".sl").length, lid: !!z.querySelector("[data-act=boxtoggle]") }; });
    check("…loose bottles in the front view: 12 places, no box and no lid", loose && loose.n === 12 && !loose.lid, JSON.stringify(loose));
    await R("[data-act=selmode]").click(); await p.waitForTimeout(150); await R("[data-act=selstore]").click(); await p.waitForTimeout(200);
    const all = await ev(() => document.getElementById("planner").shadowRoot.querySelectorAll(".sl.sel").length);
    await R(".sl.sel").first().click(); await p.waitForTimeout(200);
    const left = await ev(() => document.getElementById("planner").shadowRoot.querySelectorAll(".sl.sel").length);
    await R("#detail [data-act=out]").click(); await p.waitForTimeout(300);
    const rest = await ev(() => document.getElementById("planner").shadowRoot.querySelectorAll(".sl[data-f]").length);
    check("Select several › Select all, tap one to leave it out, Take out: all but that one wait in Not placed", all > 5 && left === all - 1 && rest === 1, JSON.stringify({ all, left, rest }));
    // a room of boxes only: + Boxes in setup
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    await R("[data-act=wline][data-k=boxes]").click(); await p.waitForTimeout(150); await R("[data-act=wizgo]").click(); await p.waitForTimeout(400);
    const bx = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on small").textContent, name: r.querySelector(".tab.on b").textContent, boxes: r.querySelectorAll("#s2d .boxcard, #s2d [data-zone]").length }; });
    check("+ Boxes in a new room: a room of its own with 3 boxes of 6", bx.name === "Room 1" && /^Boxes · 18 of 18/.test(bx.tab) && bx.boxes >= 3, JSON.stringify(bx));
    // describe it in words: rooms and what stands in them, read from Danish, said back, and made
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    await R(".wsay summary").click(); await R("#w-say").fill("Stue: en vinreol 6x8, et køleskab til 66 flasker og 3 kasser. Kælder: 2 reoler og nogle løse flasker"); await R("[data-act=wsay]").click(); await p.waitForTimeout(200);
    const said = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { rooms: [...r.querySelectorAll("[data-wr]")].map(i => i.value), cards: [...r.querySelectorAll(".wroom")].map(w => [...w.querySelectorAll(".wch b")].map(b => b.textContent).join("+")), caps: [...r.querySelectorAll("[data-wf=cap]")].map(i => +i.value), boxes: [...r.querySelectorAll("[data-wf=boxes]")].map(i => +i.value), heard: r.querySelector(".wsay > p").textContent }; });
    check("Describe it in your own words: Danish read into Stue (a 48-bottle rack, a 66-bottle fridge, 3 boxes) and Kælder (2 racks, loose bottles), said back",
      said.rooms.join() === "Stue,Kælder" && said.cards.join("|") === "Rack+Wine fridge+Boxes|Rack+Loose bottles" && said.caps.join() === "48,66,48" && said.boxes.join() === "3" && /^Read as: Stue: 1 rack of 48 bottles/.test(said.heard), JSON.stringify(said));
    await R("#w-say").fill("I like wine"); await R("[data-act=wsay]").click(); await p.waitForTimeout(150);
    check("…a text with no racks, fridges or boxes in it says so, and leaves the rooms as they were", /No racks, fridges or boxes found/.test(await R(".wsay > p").textContent()) && await R(".wroom").count() === 2);
    await R("#w-tot").fill("400"); await R("#w-tot").dispatchEvent("input"); await R("[data-act=wsuggest]").click(); await p.waitForTimeout(150);
    const sug = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { rooms: [...r.querySelectorAll("[data-wr]")].map(i => i.value), sum: r.querySelector("#wsum").textContent }; });
    const room = +((sug.sum.match(/Room for ([\d,]+) bottles/) || [])[1] || "0").replace(/,/g, "");
    check("Suggest for my 400 bottles: one living room with a fridge, racks and boxes, about a fifth spare", sug.rooms.join() === "Living room" && room >= 480 && room <= 560, JSON.stringify(sug));
    await R("[data-act=wizx]").click(); await p.waitForTimeout(150);
    // no dead ends: a room can be empty; Remove room takes its fridges too, bottles to Not placed; the last room starts over
    await R('#tabs [data-act=room]:has-text("Room 1")').first().click(); await p.waitForTimeout(200); await R("[data-act=view][data-v='2d']").click(); await p.waitForTimeout(200);
    await R("#editBtn").click(); await p.waitForTimeout(150);
    let guard = 0; while (await R("[data-act=delzone]").count() && guard++ < 6) { await R("[data-act=delzone]").first().click(); await p.waitForTimeout(80); if (await R("[data-act=delzone]").count()) { await R("[data-act=delzone]").first().click(); await p.waitForTimeout(120); } }
    check("a room's last section can go: the room stays, empty, and says how to fill it", /Nothing stands in Room 1 yet/.test(await R("#s2d").innerText()), await R("#s2d").innerText());
    await R('#tabs [data-act=room]:has-text("Pantry")').first().click(); await p.waitForTimeout(250);
    const pre = await ev(() => { const m = STORAGE.mount(document.getElementById("planner"), { demo: true }).stats(); return m; });
    const delLbl = await R("[data-act=delstore]").textContent();
    await R("[data-act=delstore]").click(); await R("[data-act=delstore]").click(); await p.waitForTimeout(300);
    const mid = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tabs: [...r.querySelectorAll("#tabs [data-act=room] b")].map(b => b.textContent), txt: r.querySelector("#s2d").innerText, del: r.querySelector("[data-act=delstore]").textContent }; });
    await R("[data-act=delstore]").click(); await R("[data-act=delstore]").click(); await p.waitForTimeout(300);
    const post = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tabs: [...r.querySelectorAll("#tabs [data-act=room] b")].map(b => b.textContent), st: STORAGE.mount(document.getElementById("planner"), { demo: true }).stats() }; });
    check("Pantry opens on its fridge, and Customize there says Remove fridge: the room stays, empty, and its Customize says Remove room", delLbl === "Remove fridge" && mid.tabs.includes("Pantry") && /Nothing stands in Pantry yet/.test(mid.txt) && mid.del === "Remove room", JSON.stringify({ delLbl, mid }));
    check("…Remove room: Pantry gone, its fridge's bottles waiting in Not placed, none lost", !post.tabs.includes("Pantry") && post.st.stores === pre.stores - 2 && post.st.out > pre.out && post.st.placed + post.st.out === pre.placed + pre.out, JSON.stringify({ pre, post }));
    await R("#editBtn").click(); await p.waitForTimeout(150);
    // the open room's tab has ＋ (add things, from any view) and ⋯ (rename, remove); a selected thing goes with Delete, twice
    const st = () => ev(() => STORAGE.mount(document.getElementById("planner"), { demo: true }).stats());
    const zn = () => ev(() => document.getElementById("planner").shadowRoot.querySelectorAll("#s2d section.zone").length);
    const tabNames = () => ev(() => [...document.getElementById("planner").shadowRoot.querySelectorAll("#tabs [data-act=room] b")].map(b => b.textContent));
    await R('#tabs [data-act=room]:has-text("Kitchen")').first().click(); await p.waitForTimeout(250);
    const z0 = await zn();
    await R('#tabs [data-act=pop][data-k=add]').click(); await p.waitForTimeout(150);
    const menu = await ev(() => { const r = document.getElementById("planner").shadowRoot, m = r.querySelector("#pop"), b = m.getBoundingClientRect(); return { shown: !m.hidden && b.height > 100, items: [...m.querySelectorAll(".mi")].map(x => x.dataset.act + ":" + (x.dataset.t || "")).join(","), head: m.querySelector(".mh").textContent }; });
    check("＋ on Kitchen's tab: what can stand in Kitchen, the same list as Plan's + Add, shown whole", menu.shown && /Kitchen/.test(menu.head) && /addsec:grid,addsec:bin,addsec:niche,addsec:box,addsec:loose,boxform:,addfridge:/.test(menu.items) && /adddoor/.test(menu.items), JSON.stringify(menu));
    await R('#pop [data-act=addsec][data-t=loose]').click(); await p.waitForTimeout(250);
    const lo = { n: await zn(), view: await ev(() => !document.getElementById("planner").shadowRoot.querySelector("#s2d").hidden), det: await R("#detail").innerText(), pop: await R("#pop").isHidden() };
    check("…Loose bottles: added to Kitchen right here in Front, selected, the menu closed", lo.n === z0 + 1 && lo.view && /Loose bottles/.test(lo.det) && lo.pop, JSON.stringify({ z0, ...lo, det: lo.det.slice(0, 80) }));
    await p.keyboard.press("Delete"); await p.waitForTimeout(150);
    const armed = await R('#detail [data-act=delzone]').textContent();
    await p.keyboard.press("Delete"); await p.waitForTimeout(250);
    check("Delete on the selected section asks once (Tap again to remove), the second Delete removes it", /Tap again/.test(armed) && await zn() === z0, armed);
    await R('#tabs [data-act=pop][data-k=add]').click(); await p.waitForTimeout(150); await R('#pop [data-act=adddoor]').click(); await p.waitForTimeout(300);
    check("…＋ › Door is drawn in Plan, so it opens Plan", await ev(() => !document.getElementById("planner").shadowRoot.querySelector(".plan").closest("[hidden]")) && await R(".dbar").count() === 1);
    await p.keyboard.press("Control+z"); await p.waitForTimeout(150); await R("[data-act=view][data-v='2d']").click(); await p.waitForTimeout(200);
    // a fridge: where it stands is one list of every room, and Remove fridge is in its panel in Front too
    await R('#tabs [data-act=tab]:has-text("Wine fridge")').first().click(); await p.waitForTimeout(250);
    const opts = await R("#detail [data-act=fmove] option").allTextContents();
    check("the fridge's panel: Stands in lists every room, Kitchen picked", opts.includes("Summer house") && opts.includes("Kitchen") && (await R("#detail [data-act=fmove] option:checked").textContent()) === "Kitchen", opts.join(" | "));
    const fmv = await R('#detail [data-act=fmove] option:has-text("Summer house")').first().getAttribute("value");
    await R("#detail [data-act=fmove]").selectOption(fmv); await p.waitForTimeout(250);
    const moved = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = [...r.querySelectorAll("#tabs .tgrp")].find(x => /Wine fridge/.test(x.textContent)); return g ? g.querySelector("[data-act=room] b").textContent : ""; });
    check("…moved to Summer house: its tab now sits with Summer house", moved === "Summer house", moved);
    const f0 = await st();
    await R("#detail [data-act=fdel]").click(); await R("#detail [data-act=fdel]").click(); await p.waitForTimeout(300);
    const f1 = await st();
    check("…Remove fridge (twice) right there: gone, its bottles in Not placed, none lost", f1.stores === f0.stores - 1 && f1.out > f0.out && f1.placed + f1.out === f0.placed + f0.out && !(await tabNames()).includes("Wine fridge"), JSON.stringify({ f0, f1 }));
    await p.keyboard.press("Control+z"); await p.waitForTimeout(200);
    check("…Undo brings it back", (await st()).stores === f0.stores && (await st()).placed === f0.placed);
    // ⋯ on a room's tab: rename it, remove it (twice); the last room says Start over
    await R('#tabs [data-act=room]:has-text("Cellar")').first().click(); await p.waitForTimeout(250);
    await R('#tabs [data-act=pop][data-k=room]').click(); await p.waitForTimeout(150);
    await R("#popname").fill("Vault"); await R("#popname").press("Enter"); await p.waitForTimeout(250);
    check("⋯ › Name: the room is renamed, its tab too", (await tabNames()).includes("Vault") && !(await tabNames()).includes("Cellar"), (await tabNames()).join());
    const c0 = await st();
    await R('#tabs [data-act=pop][data-k=room]').click(); await p.waitForTimeout(150);
    const rmTxt = await R("#pop [data-act=poprm]").textContent();
    await R("#pop [data-act=poprm]").click(); await p.waitForTimeout(150);
    const rmArm = await R("#pop [data-act=poprm]").textContent();
    await R("#pop [data-act=poprm]").click(); await p.waitForTimeout(300);
    const c1 = await st();
    check("…Remove Vault, tapped twice: gone with what stood in it, bottles to Not placed, none lost", rmTxt === "Remove Vault" && /Tap again/.test(rmArm) && !(await tabNames()).includes("Vault") && c1.placed + c1.out === c0.placed + c0.out && c1.out > c0.out, JSON.stringify({ rmTxt, rmArm, c0, c1 }));
    await p.keyboard.press("Control+z"); await p.waitForTimeout(150); await p.keyboard.press("Control+z"); await p.waitForTimeout(200);
    check("…Undo, twice: back, under its old name", (await tabNames()).includes("Cellar") && (await st()).placed === c0.placed, (await tabNames()).join());
    await R('#tabs [data-act=pop][data-k=room]').click(); await p.waitForTimeout(150); await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    check("…Escape closes the menu", await R("#pop").isHidden());
        await R("#helpBtn").click(); await p.waitForTimeout(200);
    check("the ? opens How do I… with its topics, deleting and starting over among them", (await R(".help details").count()) >= 9 && (await R(".help details[data-h=del]").count()) === 1);
    check("demo: no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    // a layout from before rooms came first, as many have it: a rack storage "Vinreol" whose one room is "Hovedrum", and a
    // fridge on its own. It opens as one room, Hovedrum, with Vinreol and the fridge in it, a backup kept from before
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
    const legacy = { v: 2, nextW: 2, cur: "s1", tags: [], wines: { 1: { id: 1, p: "Dujac", w: "Clos de la Roche", v: "2016", s: "red", r: "Burgundy", t: [], out: 0, price: 2400 } },
      stores: [{ id: "s1", kind: "rack", name: "Vinreol", rooms: [{ id: "r1", name: "Hovedrum" }], zones: [{ id: "z1", name: "Rack", note: "", type: "grid", rows: 4, cols: 6, k: 1, slots: [1, 1, ...new Array(22).fill(0)] }] },
        { id: "s2", kind: "fridge", name: "Køleskab", zones: [{ id: "z2", name: "Fridge", note: "", type: "shelf", rows: 3, cols: 6, k: 1, slots: [1, ...new Array(17).fill(0)] }] }] };
    await p.addInitScript(l => { if (!sessionStorage.getItem("seeded")) { localStorage.clear(); localStorage.setItem("aw-storage-demo-5", JSON.stringify(l)); sessionStorage.setItem("seeded", "1"); } }, legacy);
    await p.goto(BASE + "storage-demo.html?lang=en"); await p.waitForTimeout(900);
    const R = sel => p.locator("#planner").locator(sel), ev = f => p.evaluate(f);
    await R('#tabs [data-act=room]:has-text("Hovedrum")').first().click(); await p.waitForTimeout(250);
    const look = () => ev(() => { const r = document.getElementById("planner").shadowRoot, g = r.querySelector("#tabs .tgrp.in");
      return { rooms: [...r.querySelectorAll("#tabs [data-act=room] b")].map(b => b.textContent), subs: g ? [...g.querySelectorAll(".tab.sub b")].map(b => b.textContent) : [], st: STORAGE.mount(document.getElementById("planner"), { demo: true }).stats(),
        bk: JSON.parse(localStorage.getItem("aw-storage-snapmeta-4") || "[]").map(m => m.label) }; });
    const lg = await look();
    check("an old layout (rack storage Vinreol, its room Hovedrum, a fridge on its own) opens as one room, Hovedrum, with Vinreol and Køleskab under it; bottles where they were",
      lg.rooms.join() === "Hovedrum" && lg.subs.join() === "Vinreol,Køleskab" && lg.st.placed === 3 && lg.st.out === 0, JSON.stringify(lg));
    check("…with a backup from before the change", lg.bk.includes("Before rooms came first"), JSON.stringify(lg.bk));
    await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(250);
    check("…Plan's Name is the room's, Hovedrum, and the fridge stands in it", await R("#rname").inputValue() === "Hovedrum" && await R('.pi[data-pz^="F"]').count() === 1);
    await R("#rname").fill("Stue"); await R("#rname").dispatchEvent("change"); await p.waitForTimeout(3300);
    await p.reload(); await p.waitForTimeout(900);
    const lg2 = await look();
    check("…renamed Stue in Plan, the tab is Stue, and after a reload it's still one room, converted once", lg2.rooms.join() === "Stue" && lg2.bk.filter(x => x === "Before rooms came first").length === 1, JSON.stringify(lg2));
    await R("[data-act=view][data-v='2d']").click(); await p.waitForTimeout(200); await R('#tabs .tgrp.in > [data-act=room]').click(); await p.waitForTimeout(200);
    await R("#editBtn").click(); await p.waitForTimeout(150);
    const lastLbl = await R("[data-act=delstore]").textContent(); await R("[data-act=delstore]").click(); await p.waitForTimeout(200);
    check("the last room: Customize says Start over, which opens setup on Replace everything; nothing is deleted yet", lastLbl === "Start over" && await R("#w-fresh").isChecked() && (await look()).st.placed === 3, lastLbl);
    check("old layout: no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  {
    // a phone: the planner fills the screen, finding, details and Not placed are tabs of a bottom sheet, the top
    // buttons live in ⋯; in 3D one finger moves the room, two twist it (as in a map app)
    const ctx = await b.newContext({ ...require("./pw").devices["iPhone 13"], deviceScaleFactor: 1 }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
    await p.goto(BASE + "storage-demo.html?lang=en"); await p.waitForTimeout(700);
    const R = sel => p.locator("#planner").locator(sel), ev = f => p.evaluate(f), side = () => ev(() => { const d = document.getElementById("planner").shadowRoot.querySelector(".side"); return { pos: getComputedStyle(d).position, tab: d.dataset.tab, st: d.dataset.st, h: d.getBoundingClientRect().height }; });
    await R("[data-act=nowelcome]").click().catch(() => {}); await p.waitForTimeout(200);
    const s0 = await side();
    check("phone: a sheet at the bottom, lowered, its tabs showing", s0.pos === "fixed" && s0.st === "peek" && s0.h < 100 && await R(".stab[data-v=tray]").isVisible(), JSON.stringify(s0));
    check("…one way to add a room: + Add room, at the end of the tabs; no Set up storage anywhere", await R("#tabs [data-act=wizard]").count() === 1 && await R(".tools [data-act=wizard]").count() === 0);
    await R(".tools .more summary").click(); await p.waitForTimeout(150);
    check("…⋯ holds Import, Customize, History, Backups and Help", await R(".more .menu .mo[data-act=import]").isVisible() && await R(".more .menu [data-act=sheet][data-v=bk]").isVisible());
    await R(".tools .more summary").click(); await p.waitForTimeout(150);
    await R(".stab[data-v=find]").click(); await p.waitForTimeout(350);
    const s1 = await side();
    check("…Find raises it with the search", s1.st === "half" && s1.tab === "find" && await R("#q").isVisible(), JSON.stringify(s1));
    await R(".stab[data-v=find]").click(); await p.waitForTimeout(350);
    await R(".sl[data-f]").nth(2).click(); await p.waitForTimeout(350);
    const s2 = await side();
    check("…a bottle tapped: the sheet opens on Details", s2.st === "half" && s2.tab === "detail" && await R("#detail [data-act=out]").isVisible(), JSON.stringify(s2));
    await R("#detail [data-act=close]").click().catch(() => {}); await R(".stab[data-v=detail]").click(); await p.waitForTimeout(350);
    await R("#tabs [data-act=room]").nth(2).click(); await R("[data-act=view][data-v='3d']").click(); await p.waitForTimeout(2500);
    const cam = () => ev(() => STORAGE.mount(document.getElementById("planner")).cam3());
    const cdp = await ctx.newCDPSession(p), bx = await R("#s3d .cv canvas").boundingBox(), cx = bx.x + bx.width / 2, cy = bx.y + bx.height / 2;
    const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
    const c0 = await cam();
    await touch("touchStart", [[cx, cy]]); for (let i = 1; i <= 8; i++) await touch("touchMove", [[cx + i * 10, cy]]); await touch("touchEnd", []);
    const c1 = await cam();
    check("phone 3D: one finger moves the room, without turning it", c0 && Math.hypot(c1.x - c0.x, c1.z - c0.z) > .3 && Math.abs(c1.th - c0.th) < 1e-9, JSON.stringify({ c0, c1 }));
    const at = a => [[cx - 60 * Math.cos(a), cy - 60 * Math.sin(a)], [cx + 60 * Math.cos(a), cy + 60 * Math.sin(a)]];
    await touch("touchStart", at(0)); for (let i = 1; i <= 10; i++) await touch("touchMove", at(i * Math.PI / 60)); await touch("touchEnd", []);
    const c2 = await cam();
    check("…two fingers twisted a sixth of a turn turn it as much", Math.abs(c2.th - c1.th - Math.PI / 6) < .02, JSON.stringify(c2));
    check("phone: no page errors", !errs.length, errs.join(" | "));
    await ctx.close();
  }
  await b.close();
  const k = results.filter(Boolean).length; console.log(`\n${k}/${results.length} passed`); process.exit(k === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
