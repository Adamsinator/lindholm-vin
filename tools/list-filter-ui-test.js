// The cellar list's filter for when a wine was bought and its sort menu (list-ui.js), on a computer and on a phone, where
// the menus live in a "Filter" sheet with what's on as chips; and the phone's top bar: the sommelier and ＋ sit in it, so
// nothing floats over the wines.
//   (cd .. && python3 -m http.server 8765) & node tools/list-filter-ui-test.js
"use strict";
const { chromium, devices } = require("./pw");
const H = require("./gas-harness");
const BASE = process.env.BASE || "http://localhost:8765/";
const HEAD = ["Producent", "Land", "Område", "Kommune", "Mark/Navn", "Klassifikation", "Type", "Drue", "Årgang", "Antal", "Pris kr (WS)", "Drukket", "Kilde", "Note", "Anskaffet", "Drukket dato", "Rating"];
const row = o => HEAD.map(h => o[h] ?? "");
const iso = back => { const d = new Date(); d.setDate(d.getDate() - back); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
const w = (p, type, vint, price, acq) => row({ Producent: p, Land: "Frankrig", Område: "Bourgogne", "Mark/Navn": "Cuvée " + p, Type: type, Årgang: vint, Antal: 1, "Pris kr (WS)": price, Anskaffet: acq });
const gas = H({
  Ark1: [HEAD, w("Alpha", "Rød", 2015, 100, "2018-01-01"), w("Beta", "Hvid", 2016, 200, "2018-12-31"), w("Gamma", "Rød", 2017, 300, "2019-01-01"), w("Delta", "Rød", 2018, 400, iso(5)), w("Epsilon", "Hvid", 2019, 500, ""), w("Zeta", "Rød", 2020, 600, iso(100)),
    ...Array.from({ length: 14 }, (_, i) => w("Many " + String(i).padStart(2, "0"), "Hvid", 2021, 50, "2020-06-15"))],
  Journal: [["Dato", "Producent", "Vin", "Årgang", "Land", "Område", "Drue", "Sted", "Rating", "Pris", "Note", "Foto"]],
}, { settings: { OWNER_USER: "adam", OWNER_PASSWORD: "owner-pass-1" } });
gas.run("makeOwner()");
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };

(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async opt => { const ctx = await b.newContext(opt);
    await require("./turnstile-fake")(ctx); await require("./ask-auto")(ctx);
    await ctx.route(require("./api-route"), route => route.fulfill({ contentType: "application/json", body: JSON.stringify(gas.call(JSON.parse(route.request().postData() || "{}"))) }));
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
    await p.goto(BASE); await p.waitForTimeout(400); await p.fill("#gateUser", "adam"); await p.fill("#gatePass", "owner-pass-1"); await p.click("#gateSubmit");
    await p.waitForFunction(() => document.querySelector("#recModal.open") || !document.getElementById("app").hidden, null, { timeout: 30000 });
    if (await p.$("#recModal.open")) { await p.check("#recOk"); await p.click("#recDone"); }
    await p.waitForSelector("#app:not([hidden])", { timeout: 30000 }); await p.waitForFunction(() => window.ACQF && window.CELLAR_QOL, null, { timeout: 15000 }); await p.waitForTimeout(300); return p; };
  const shown = p => p.evaluate(() => SHOWN.map(x => x.producer.split(" ")[0]).filter(x => x !== "Many").join());

  // ── a computer ──
  let p = await open({ viewport: { width: 1300, height: 900 } });
  check("the menus are in the row above the list, no Filter button", await p.isVisible("#fAcq") && await p.isVisible("#fSort") && await p.isHidden("#fBtn"));
  await p.setViewportSize({ width: 1650, height: 900 }); await p.waitForTimeout(300);
  check("…on one line; the count, Columns and Select beside List | Timeline", await p.evaluate(() => { const y = s => Math.round(document.querySelector(s).getBoundingClientRect().top), b = document.querySelector("#pageCellar .filters").getBoundingClientRect(); return b.height < 70 && ["#count", "#colBtn", "#selBtn"].every(s => y(s) > b.bottom && Math.abs(y(s) - y("#pageCellar .viewswitch")) < 16); }));
  await p.setViewportSize({ width: 1300, height: 900 });
  const years = await p.$$eval("#fAcq option", o => o.map(x => x.value));
  check("the years offered are those wines were bought in, newest first", years.filter(y => /^\d{4}$/.test(y)).join() === [...new Set(["2018", "2019", "2020", iso(5).slice(0, 4), iso(100).slice(0, 4)])].sort().reverse().join(), years.join());
  await p.selectOption("#fAcq", "2018"); check("bought in 2018: 1 January and 31 December, not the day after", await shown(p) === "Beta,Alpha", await shown(p));
  check("…the row says when, and the rack follows", /Bought 31 Dec 2018/.test(await p.textContent("#rows")) && /of 20 bottles/.test(await p.textContent("#wallSub")), await p.textContent("#wallSub"));
  await p.selectOption("#fAcq", "30d"); check("the last 30 days", await shown(p) === "Delta", await shown(p));
  await p.selectOption("#fAcq", "12m"); check("the last 12 months", await shown(p) === "Zeta,Delta", await shown(p));
  await p.selectOption("#fAcq", "-"); check("without a date", await shown(p) === "Epsilon", await shown(p));
  await p.selectOption("#fAcq", ".."); check("Choose dates… shows two dates, and every wine until one is given", await p.isVisible("#fAcqA") && (await p.evaluate(() => SHOWN.length)) === 20);
  await p.fill("#fAcqA", "2018-12-31"); check("from a date: that day too, none without a date", await shown(p) === "Zeta,Delta,Gamma,Beta", await shown(p));
  await p.fill("#fAcqB", "2019-01-01"); check("…to a date: that day too", await shown(p) === "Gamma,Beta", await shown(p));
  await p.fill("#fAcqB", "2018-01-01"); check("…the wrong way round is still a period", await shown(p) === "Beta,Alpha", await shown(p));
  await p.click("#clear"); check("Clear filters clears it", (await p.evaluate(() => SHOWN.length)) === 20 && (await p.inputValue("#fAcq")) === "" && await p.isHidden("#fAcqA"));
  await p.selectOption("#fSort", "acquired1"); let o = await shown(p); check("oldest purchase first, no date last", o === "Alpha,Beta,Gamma,Zeta,Delta,Epsilon", o);
  await p.selectOption("#fSort", "acquired-1"); o = await shown(p); check("newest purchase first, no date still last", o === "Delta,Zeta,Gamma,Beta,Alpha,Epsilon", o);
  await p.click("#tbl th[data-k=producer] [data-i18n]"); check("a click on a heading shows in the menu as well", ["", "producer1"].includes(await p.inputValue("#fSort")));
  await p.evaluate(() => I18N.setLang("da")); await p.waitForTimeout(500); check("in Danish", /Købt når som helst/.test(await p.textContent("#fAcq")) && /Senest købt først/.test(await p.textContent("#fSort")));
  await p.evaluate(() => I18N.setLang("en")); await p.close();

  // ── a phone ──
  p = await open({ ...devices["iPhone 13"] });
  const box = s => p.$eval(s, e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  const bar = await box("header.top"), order = await Promise.all(["#sommBtn", "#pFab", "#pMore", "#pMe"].map(box));
  check("the sommelier, ＋, ⋯ and your initial side by side in the top bar", order.every((r, i) => r[1] >= bar[1] && r[3] <= bar[3] && (!i || r[0] >= order[i - 1][2])), JSON.stringify([bar, order]));
  await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(300);
  const over = await p.evaluate(() => { const end = document.getElementById("ptabs").getBoundingClientRect().top - 1;
    return [...document.querySelectorAll("body *")].filter(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.position === "fixed" && c.opacity !== "0" && r.width > 20 && r.height > 5 && r.bottom > 60 && r.top < end; }).map(e => e.id || e.className); });
  check("scrolled down: the bar and the search row stay, and nothing floats over the wines", (await box("header.top"))[1] === 0 && (await box("#q"))[1] > 40 && (await box("#q"))[1] < 90 && !over.length, over.join());
  check("no menus on the page, one Filter button", !(await p.$("#pageCellar .filters select")) && await p.isVisible("#fBtn"));
  await p.tap("#fBtn"); await p.waitForTimeout(450);
  check("Filter opens a sheet with the menus and the sort", await p.isVisible("#fSheet #fAcq") && await p.isVisible("#fSheet #fSort") && await p.isVisible("#fSheet #fStyle"));
  await p.selectOption("#fAcq", "2018"); await p.selectOption("#fStyle", "Rød");
  check("…its button counts the wines as you choose", /Show 1 wine$/.test(await p.textContent("#fDone")), await p.textContent("#fDone"));
  await p.tap("#fDone"); await p.waitForTimeout(400);
  check("…and closes it, what's on as chips in view", await p.isHidden("#fSheet") && await shown(p) === "Alpha" && (await p.$$eval("#fChips button", b => b.map(x => x.textContent.trim()).join("|"))) === "Red ✕|Bought 2018 ✕|Clear all" && (await p.textContent("#fBtn b")) === "2" && (await box("#fChips"))[1] >= (await box("#pageCellar .filters"))[3] - 1,
    JSON.stringify([await box("#fChips"), await box("#pageCellar .filters"), await p.innerHTML("#fChips")]));
  await p.tap('#fChips [data-k="style"]'); check("a tap on a chip takes only that filter off", await shown(p) === "Beta,Alpha" && (await p.$eval("#fStyle", e => e.value)) === "", await shown(p));
  check("…one left: its own ✕ is enough", !(await p.$("#fChips .all")));
  await p.tap("#fBtn"); await p.selectOption("#fStyle", "Hvid"); await p.tap("#fDone"); await p.waitForTimeout(400);
  await p.tap("#fChips .all"); check("Clear all clears the rest", (await p.evaluate(() => SHOWN.length)) === 20 && !(await p.$$("#fChips button")).length);
  await p.evaluate(() => { notify("A notice", [], { ms: 60000 }); }); await p.tap("#sommBtn"); await p.waitForSelector("#sommPanel:not([hidden])");
  const vis = () => p.$eval("#actbar", e => e.offsetHeight ? getComputedStyle(e).visibility : "gone"); const during = await vis(); await p.tap("#sommClose"); check("a notice doesn't cover the sommelier, and is there after", during === "hidden" && await vis() === "visible", during);
  check("nothing wider than the phone", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check("no page errors", !errs.length, errs.join(" | "));
  await b.close();
  const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
