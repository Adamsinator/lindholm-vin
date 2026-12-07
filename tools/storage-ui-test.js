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
    check("a first visit: a starter fridge, the setup wizard open, the cellar's 12 bottles known and none placed yet",
      s.stores === 1 && s.wizard && s.wines === 3 && s.out === 12 && s.placed === 0, JSON.stringify(s));
    check("…the add button (＋) is gone on this page, the page marked as the one open", await p.evaluate(() => document.getElementById("pFab").hidden) && p.url().endsWith("#storage")
      && await p.evaluate(() => document.querySelector('.gbar .tabs [data-page="storage"]').classList.contains("active")),
      JSON.stringify(await p.evaluate(() => [document.getElementById("pFab").hidden, location.hash, document.querySelector('.gbar .tabs [data-page="storage"]').className])));
    check("…nothing saved yet, just from looking", saved(gas).storage === "");
    await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(300);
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
    const english = async l => { const D = await p.evaluate(l => STORAGE_I18N[l], l); return (await texts()).filter(t => D[t] !== undefined && D[t] !== t); };
    const da = { h: await p.textContent("#stHost >> h1"), edit: await p.textContent("#stHost >> #editBtn"), eng: await english("da") }; // the setup wizard is open
    await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(3600); da.eng.push(...await english("da"));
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
    await openStorage(p); await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(3800);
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
    await p.evaluate(() => document.getElementById("storeband") && document.getElementById("storeband").scrollIntoView()); await p.waitForTimeout(300); await shot(p, "6-band");
    const band = await p.evaluate(() => { const a = document.getElementById("storeband"), z = document.getElementById("bizband"); return a && { href: a.getAttribute("href"), h: a.querySelector("h2").textContent, first: !!z && !!(a.compareDocumentPosition(z) & 4) }; });
    check("the front page: a card for Storage, above the one for business, leading to the demo", band && band.href === "storage-demo.html" && /every bottle/.test(band.h) && band.first, JSON.stringify(band));
    await p.evaluate(() => I18N.setLang("da")); await p.waitForTimeout(300);
    check("…in Danish too", /Se, hvor hver flaske står/.test(await p.textContent("#storeband h2")));
    await p.goto(BASE + "storage-demo.html"); await p.waitForTimeout(800);
    const demo = await p.evaluate(() => { const r = document.getElementById("planner").shadowRoot; return r && r.querySelectorAll("#tabs [data-act=room]").length; });
    check("storage-demo.html: the sample cellar with its four storages", demo === 4, demo);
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
    await openStorage(p); await clickIn(p, "[data-act=wizgo]"); await p.waitForTimeout(400);
    const R = sel => p.locator("#stHost").locator(sel);
    await R(".sl[data-f]").first().click(); await clickIn(p, "[data-act=out]"); await p.waitForTimeout(200);
    let s = await stats(p);
    check("a bottle taken out waits in Not placed", s.out === 1 && s.placed === 11, JSON.stringify(s));
    await R(".sl:not([data-f])").first().click(); await p.waitForTimeout(150);
    const head = await R("#detail h3").textContent(), wait = await R("#plist").innerText(), who = (await R("#plist .pn").first().textContent()).split(" ")[0];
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
    const ctxS = await p.evaluate(() => { const c = sommCtx(); return c.storage && { zones: c.storage.zones.length, loc: (c.wines.find(w => w.producer === "Krug") || {}).location }; });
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
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    await R("#w-0-dp").fill("2"); await R("#w-0-dp").dispatchEvent("change"); await p.waitForTimeout(150);
    await R("[data-act=wstag][data-v='1']").click(); await p.waitForTimeout(150);
    const sum = await R("#wsum").textContent();
    await R("[data-act=wizgo]").click(); await p.waitForTimeout(400);
    const deep = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { shf: r.querySelectorAll(".shf.st").length, stg: r.querySelectorAll(".row.stg .sl").length, front: r.querySelectorAll(".shf .row:not(.bk) .sl").length, head: r.querySelector(".zh span").textContent }; });
    check("setup: a fridge 2 deep, staggered: each shelf has a row behind, half a place over", /2 deep, staggered/.test(sum) && deep.shf > 0 && deep.stg === deep.front && /2 deep, staggered/.test(deep.head), JSON.stringify({ sum, deep }));
    const nest = await ev(() => { const r = document.getElementById("planner").shadowRoot, zid = r.querySelector(".g.deep[data-z]").dataset.z, m = STORAGE.mount(document.getElementById("planner"), { demo: true }); return [m.place3(zid, 0), m.place3(zid, 1)]; });
    check("…in 3D the back row lies as in a real fridge: turned round, half a place over, its body beside the front necks (43.7 cm, not two bottle lengths)", nest[0].z === 0 && !nest[0].rev && nest[1].rev && nest[1].z === -0.437 && Math.abs(nest[1].x - nest[0].x - nest[0].cw / 2) < 1e-3 && nest[0].cw === 0.114 && nest[0].d < 0.5, JSON.stringify(nest));
    await R(".row.stg .sl").first().click(); await p.waitForTimeout(150);
    check("…a place behind is named so", /behind/.test(await R("#detail").innerText()), await R("#detail").innerText());
    await R(".zsz").first().click(); await p.waitForTimeout(150);
    await R("#detail .size [data-d=k][data-v='1']").click(); await p.waitForTimeout(200);
    check("Size on a section: its panel changes how deep, here 3", /3 deep/.test(await R(".zh span").first().textContent()), await R(".zh span").first().textContent());
    // the fridge stands in the kitchen rack's room
    await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(250);
    check("a fridge's plan asks where it stands, not “a fridge keeps its shelves in one cabinet”", /Where does this fridge stand/.test(await R("#s2d").innerText()));
    await R("#hostsel").selectOption({ index: 0 }); await R("[data-act=hostgo]").click(); await p.waitForTimeout(350);
    const cab = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = r.querySelector('.pi[data-pz^="F"]'); return g && { tr: g.getAttribute("transform"), tab: r.querySelector(".tab.on b").textContent, bar: !!r.querySelector(".pturn") }; });
    check("…Put it there: it's a cabinet on that room's plan, selected, with the turn bar", cab && cab.bar && cab.tab === "Kitchen rack", JSON.stringify(cab));
    await R(".pturn [data-act=zrot][data-v='90']").click(); await p.waitForTimeout(250);
    const tr2 = await ev(() => document.getElementById("planner").shadowRoot.querySelector('.pi[data-pz^="F"]').getAttribute("transform"));
    check("…and the bar turns it", tr2 && tr2 !== cab.tr, tr2);
    const fid = await ev(() => document.getElementById("planner").shadowRoot.querySelector('.pi[data-pz^="F"]').dataset.pz.slice(1));
    await R(`#tabs .tab.sub[data-id="${fid}"]`).click(); await p.waitForTimeout(300);
    const sh = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on b").textContent, front: !r.querySelector("#s2d").hidden && r.querySelectorAll("#s2d .shf, #s2d .g").length > 0 }; });
    check("the fridge's sub-tab under its room opens its shelves, in Front view", /^Wine fridge/.test(sh.tab) && sh.front, JSON.stringify(sh));
    await R("[data-act=view][data-v='3d']").click(); await p.waitForTimeout(1500);
    const v3 = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on b").textContent, s3: !r.querySelector("#s3d").hidden, open: !!r.querySelector('[data-act=tab][data-front]') }; });
    check("the fridge's own 3D is its room's: Kitchen rack in 3D, the fridge selected", v3.tab === "Kitchen rack" && v3.s3 && v3.open, JSON.stringify(v3));
    const g3 = await ev(() => STORAGE.mount(document.getElementById("planner"), { demo: true }).bottles3()); // the planner already there
    check("…its bottles show through the fridge's glass door in the room's 3D", g3 && g3.inGuests > 0, JSON.stringify(g3));
    check("…and every bottle in 3D has its foil and its label", g3 && g3.drawn > 0 && g3.foils === g3.drawn && g3.labels === g3.drawn, JSON.stringify(g3));
    await R("[data-act=tab][data-front]:visible").first().click(); await p.waitForTimeout(400);
    const fv = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on b").textContent, front: !r.querySelector("#s2d").hidden && r.querySelector("#s3d").hidden }; });
    check("…Open the fridge: its own shelves, in Front view", /^Wine fridge/.test(fv.tab) && fv.front, JSON.stringify(fv));
    await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(250);
    const tabOn = () => ev(() => document.getElementById("planner").shadowRoot.querySelector(".tab.on b").textContent);
    const grp = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = [...r.querySelectorAll("#tabs .tgrp")].find(x => /Kitchen rack/.test(x.textContent)); return g && { subs: [...g.querySelectorAll(".tab.sub b")].map(b => b.textContent), main: g.querySelector(".tab:not(.sub) small").textContent, alone: [...r.querySelectorAll("#tabs > .tab b")].map(b => b.textContent) }; });
    check("a tab is a room: what stands in Kitchen rack — its rack and the fridge — are sub-tabs under it, not beside it", grp && grp.subs.length === 2 && grp.subs[0] === "Rack" && /^Wine fridge/.test(grp.subs[1]) && /Fridge/.test(grp.main) && !grp.alone.includes(grp.subs[1]), JSON.stringify(grp));
    await R(`#tabs .tab.sub[data-id="${fid}"]`).click(); await p.waitForTimeout(300); await R("[data-act=view][data-v=plan]").click(); await p.waitForTimeout(300);
    const fr = await tabOn();
    check("Plan on the fridge under the room's tab: its room's plan, the fridge selected", fr === "Kitchen rack" && await R(".pturn").count() === 1, fr);
    await R(".addm summary").click(); await p.waitForTimeout(100);
    const nf = await R("[data-act=addfridge]").count(); await R("[data-act=addfridge]").first().click(); await p.waitForTimeout(300);
    const g2 = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = [...r.querySelectorAll("#tabs .tgrp")].find(x => /Kitchen rack/.test(x.textContent)); return { subs: g ? g.querySelectorAll(".tab.sub[data-act=tab]").length : 0, cabs: r.querySelectorAll('.pi[data-pz^="F"]').length }; });
    check("+ Add › Wine fridge on a room's plan stands a new fridge in that room, under its tab", nf >= 1 && g2.subs === 2 && g2.cabs === 2, JSON.stringify({ nf, g2 }));
    await R("#undoBtn").click(); await p.waitForTimeout(300);
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    const pi = await ev(() => [...document.getElementById("planner").shadowRoot.querySelectorAll("[data-act=preset]")].findIndex(b => /fridge, a rack and boxes/.test(b.textContent)));
    await R(`[data-act=preset][data-i="${pi}"]`).click(); await p.waitForTimeout(150);
    const sel = await ev(() => { const o = document.getElementById("planner").shadowRoot.querySelector("[data-wf=in]"); return o && o.options[o.selectedIndex].text; });
    await R("[data-act=wizgo]").click(); await p.waitForTimeout(400);
    const lr = await ev(() => { const r = document.getElementById("planner").shadowRoot, g = [...r.querySelectorAll("#tabs .tgrp")].find(x => /Living room/.test(x.textContent)); return g && { on: g.classList.contains("in"), subs: g.querySelectorAll(".tab.sub[data-act=tab]").length, kinds: [...g.querySelectorAll(".tab.sub[data-act=grp] b")].map(b => b.textContent).join(",") }; });
    check("setup: a fridge card asks where it Stands in; the room preset makes one Living room tab with its fridge under it", pi >= 0 && sel === "Living room" && lr && lr.on && lr.subs === 1 && lr.kinds === "Rack,Boxes", JSON.stringify({ pi, sel, lr }));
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
    // boxes on their own: the setup wizard's + Boxes card makes a storage of boxes of 6 (and loose bottles), side by side up front
    await R("[data-act=wizard]").first().click(); await p.waitForTimeout(150);
    while (await R("[data-act=wdel]").count()) { await R("[data-act=wdel]").first().click(); await p.waitForTimeout(60); }
    await R("[data-act=wline][data-k=boxes]").click(); await p.waitForTimeout(150); await R("[data-act=wizgo]").click(); await p.waitForTimeout(400);
    const bx = await ev(() => { const r = document.getElementById("planner").shadowRoot; return { tab: r.querySelector(".tab.on small").textContent, unit: !!r.querySelector(".unit.u-boxes"), boxes: r.querySelectorAll(".u-boxes .z-case, .u-boxes [data-z]").length }; });
    check("+ Boxes in the setup makes a storage of its own: 4 boxes of 6", /^Boxes · 24 of 24/.test(bx.tab) && bx.unit, JSON.stringify(bx));
    await R("#helpBtn").click(); await p.waitForTimeout(200);
    check("the ? opens How do I… with its topics, deleting and starting over among them", (await R(".help details").count()) >= 9 && (await R(".help details[data-h=del]").count()) === 1);
    check("demo: no page errors", !errs.length, errs.join(" | "));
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
    check("…Set up storage is in ⋯, not on the page", !(await R(".tools > [data-act=wizard]").isVisible()));
    await R(".tools .more summary").click(); await p.waitForTimeout(150);
    check("…⋯ holds Set up storage, Import, Customize, History, Backups and Help", await R(".more .menu .mo[data-act=wizard]").isVisible() && await R(".more .menu [data-act=sheet][data-v=bk]").isVisible());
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
