// The journal's entries are the same size (cellar-qol.js): a long review shows the lines there's room for and "Show more",
// which opens that one alone; short ones, one with a photo and one without a note keep the size. On a phone, six lines.
//   (cd .. && python3 -m http.server 8765) & node tools/journal-size-ui-test.js
"use strict";
const { chromium } = require("./pw");
const H = require("./gas-harness");
const BASE = process.env.BASE || "http://localhost:8765/";
const J = ["Dato", "Producent", "Vin", "Årgang", "Land", "Område", "Drue", "Sted", "Rating", "Pris", "Note", "Foto"];
const long = Array.from({ length: 24 }, (_, i) => "Line " + i + " of a long evening with a fine bottle and good company.").join(" ");
const e = (d, p, note) => [d, p, "Cuvée", 2010, "Frankrig", "Bourgogne", "Pinot Noir", "Home", 8, "", note, ""];
const gas = H({ Ark1: [["Producent", "Land", "Område", "Kommune", "Mark/Navn", "Klassifikation", "Type", "Drue", "Årgang", "Antal", "Pris kr (WS)", "Drukket", "Kilde", "Note"], ["Alpha", "Frankrig", "Bourgogne", "", "Cuvée", "", "Rød", "", 2015, 1, 100, 0, "", ""]],
  Journal: [J, e("2026-01-05", "A very long producer's name that needs two lines or even three to be written out in full", long), e("2026-01-04", "Beta", "Short and good."), e("2026-01-03", "Gamma", ""), e("2026-01-02", "Delta", long), e("2026-01-01", "Epsilon", "Two words.")] },
  { settings: { OWNER_USER: "adam", OWNER_PASSWORD: "owner-pass-1" } });
gas.run("makeOwner()");
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
(async () => {
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await require("./turnstile-fake")(ctx); await require("./ask-auto")(ctx);
  await ctx.route(require("./api-route"), r => r.fulfill({ contentType: "application/json", body: JSON.stringify(gas.call(JSON.parse(r.request().postData() || "{}"))) }));
  const p = await ctx.newPage(); p.on("pageerror", x => errs.push(x.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
  await p.goto(BASE); await p.waitForTimeout(400); await p.fill("#gateUser", "adam"); await p.fill("#gatePass", "owner-pass-1"); await p.click("#gateSubmit");
  await p.waitForSelector("#recModal.open", { timeout: 30000 }); await p.check("#recOk"); await p.click("#recDone"); await p.waitForSelector("#app:not([hidden])", { timeout: 30000 });
  await p.waitForFunction(() => window.CELLAR_QOL, null, { timeout: 15000 }); await p.click('.tab[data-page="journal"]'); await p.waitForSelector("#jList .jentry"); await p.waitForTimeout(500);
  const S = () => p.$$eval("#jList .jentry", es => es.map(x => { const n = x.querySelector(".jnote"), m = x.querySelector(".jmore:not([hidden])"), r = x.getBoundingClientRect(), lh = n && parseFloat(getComputedStyle(n).lineHeight);
    return { h: Math.round(r.height), lines: n ? +(n.getBoundingClientRect().height / lh).toFixed(2) : 0, more: m ? m.textContent : "", inside: !m || m.getBoundingClientRect().bottom <= r.bottom + 1 }; }));
  let s = await S(); check("every entry is the same size", s.length === 5 && new Set(s.map(x => x.h)).size === 1, JSON.stringify(s));
  check("only the long ones offer Show more, inside the entry, after whole lines", s.map(x => x.more).join("|") === "Show more|||Show more|" && s.every(x => x.inside && Math.abs(x.lines - Math.round(x.lines)) < .05) && s[0].lines >= 3, JSON.stringify(s));
  const h = s[0].h; await p.click("#jList .jentry:nth-child(1) .jmore"); await p.waitForTimeout(150); s = await S();
  check("opened: the whole review, and the others as they were", s[0].h > h && s[0].more === "Show less" && s.slice(1).every(x => x.h === h) && await p.$eval("#jList .jnote", n => n.scrollHeight <= n.clientHeight + 1), JSON.stringify(s));
  await p.evaluate(() => renderJournal()); check("…still open when the list is drawn again", (await S())[0].more === "Show less");
  await p.click("#jList .jentry:nth-child(1) .jmore"); await p.waitForTimeout(150); check("Show less: the same size again", (await S()).every(x => x.h === h));
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(400); s = await S();
  check("a phone: six lines of a long one, a short one as tall as it is", s[0].lines <= 6.05 && s[0].lines > 5.9 && s[0].more === "Show more" && s[1].h < s[0].h && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), JSON.stringify(s));
  check("no page errors", !errs.length, errs.join(" | "));
  await b.close(); const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
})().catch(x => { console.error(x); process.exit(1); });
