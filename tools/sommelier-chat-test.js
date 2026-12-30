// The sommelier as someone to talk to (sommelier-chat.js): what "it" is after a pick, one bottle for tonight, a joke and a
// fact, dates, and names people mix up; and that chat in between doesn't lose the thread.
//   node tools/sommelier-chat-test.js
"use strict";
const path = require("path");
global.window = {};
["burgundy-data.js", "burgundy-data-beaune.js", "burgundy-vintages.js", "notes.js"].forEach(f => { try { require(path.join(__dirname, "..", f)); } catch (e) {} });
const S = require("../sommelier.js");
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
const w = (row, producer, name, commune, region, country, style, vintage, qty, price, more) => ({ row, producer, name, commune, region, country, style, grape: "", classification: "", vintage, qty, drunk: 0, left: qty, price, acquired: "2024-01-01", drunkDate: "", location: "", source: "", rating: null, ...more });
const Y = new Date().getFullYear();
const wines = [ // vintages counted back from today, so the wines don't age out of the test
  w(2, "Armand Rousseau", "Clos St-Jacques", "Gevrey-Chambertin", "Bourgogne", "Frankrig", "Rød", Y - 12, 1, 1500, { classification: "1. cru", rating: 9, location: "Rack A" }),
  w(3, "Giacomo Conterno", "Barolo Francia", "Barolo", "Piemonte", "Italien", "Rød", Y - 14, 5, 700, { rating: 8, location: "Rack B" }),
  w(4, "Domaine Leflaive", "Les Pucelles", "Puligny-Montrachet", "Bourgogne", "Frankrig", "Hvid", Y - 7, 2, 900, { classification: "1. cru" }),
];
const text = h => h.replace(/<br>/g, " ").replace(/<\/?(p|li|ul)>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const base = (lang, x) => ({ lang, wines, burg: window.BURG, vint: window.BURG_VINTAGES, burgI18n: null, notes: window.PRODUCER_NOTES, readiness: () => ({ k: "now", soon: false }), window: v => typeof v.vintage === "number" ? { from: v.vintage + 5, to: v.vintage + 25 } : null, ...x });
const talk = (lang, qs, x) => { let m = {}, r; qs.forEach((q, i) => { r = S.chat(q, { ...base(lang, x), turn: i + 1, ...m }); m = { prev: r.asked || q, picked: !!r.picked, crit: r.crit || null, offer: r.offer || "", lastLead: r.lead || "", hist: [] }; }); return { t: text(r.html), html: r.html, r }; };
const t = (name, lang, q, ...res) => { const { t: h, html } = talk(lang, [].concat(q)); check(`${name}: [${lang}] ${[].concat(q).join(" → ")}`, !/&lt;/.test(html) && res.every(re => re instanceof RegExp ? re.test(h) : !h.includes(re.not)), h.slice(0, 300)); };

// one bottle, not every ready one
t("tonight: one bottle and why", "en", "what should I drink tonight?", /^I'd open /, /bottle/, { not: "Ready to drink from your cellar" });
t("…in Danish", "da", "hvad skal vi drikke i aften?", /^Jeg ville åbne /); t("…in French", "fr", "que dois-je boire ce soir ?", /^J'ouvrirais /); t("…in German", "de", "was trinken wir heute Abend?", /^Ich würde /);
t("a dish still beats tonight", "en", "what should I drink tonight with steak", /beef or steak/);
// "it"
const pick = "what should I drink tonight?", first = talk("en", [pick]).t.match(/(Rousseau|Conterno|Leflaive)/)[0], F = new RegExp(first);
t("why that one", "en", [pick, "ok why that one?"], F, /(drinking window|gave it)/i, /not that one/);
t("…in Danish", "da", ["hvad skal vi drikke i aften?", "hvorfor den?"], /(drikkevindue|Du gav det)/);
t("…in French", "fr", ["que dois-je boire ce soir ?", "pourquoi celui-là ?"], /pas celui-là/); t("…in German", "de", ["was trinken wir heute Abend?", "warum den?"], /nicht den/);
t("what to eat with it", "en", [pick, "cool, what do i eat with it?"], F, /goes well with/); t("…in Danish", "da", ["hvad skal vi drikke i aften?", "hvad skal vi spise til?"], /passer godt til/);
t("how long it keeps", "en", [pick, "how long can i keep it?"], F, /\d{4}–\d{4}/); t("where it is", "en", [pick, "where is it?"], F, /Rack [AB]/); t("more about it", "en", [pick, "tell me more about it"], F, /appellation/);
{ const a = talk("en", [pick, "not that one", "why?"]).t; check("not that one, then why: about the second", !F.test(a) && /(Rousseau|Conterno|Leflaive)/.test(a), a.slice(0, 200)); }
t("small talk in between keeps the thread", "en", [pick, "haha", "tell me a joke", "why that one?"], F, /drinking window|gave it/i);
t("a rough day, then something nice", "en", ["i had a rough day", "something nice for tonight then"], /^I'd open /);
t("nothing picked: “why?” isn't made up", "en", "why?", { not: "drinking window" });
t("no cellar: tonight doesn't invent a bottle", "en", "are you sure?", /taste before you pour/);
// a joke, a fact, a date
t("a joke and a fact: both", "en", "Tell me a wine joke and a fact", /juice/, /(bar|skins|hectares|DNA|roots|Georgia)/); t("a joke in Danish", "da", "fortæl en vinjoke", /(flaske|vinvittighed|druen)/);
{ const a = [1, 2, 3].map(n => text(S.chat("tell me a wine fact", { ...base("en"), turn: n }).html)); check("asked again: another fact", new Set(a).size === 3, a.join(" | ")); }
for (const [now, day] of [["2026-11-18T12:00", "19 November 2026"], ["2026-11-19T20:00", "19 November 2026"], ["2026-11-20T01:00", "18 November 2027"], ["2028-01-01T00:00", "16 November 2028"], ["2029-02-01T00:00", "15 November 2029"], ["2030-05-01T00:00", "21 November 2030"]]) {
  const h = text(S.chat("When is beaujolais released?", { ...base("en"), now, turn: 1 }).html); check(`Beaujolais Nouveau, asked on ${now.slice(0, 10)}: Thursday ${day}`, /Thursday,? /.test(h) && h.includes(day), h.slice(0, 160)); }
t("…in Danish", "da", "hvornår kommer beaujolais nouveau?", /tredje torsdag i november/); t("when to drink one is another question", "en", "when should I drink beaujolais?", { not: "third Thursday" });
// names mixed up, and misspelt
t("Fumé and Fuissé", "en", "Difference between puilly fume and pouilly fuisse", /Pouilly-Fumé is Sauvignon Blanc.*Pouilly-Fuissé is Chardonnay/); t("…in Danish", "da", "hvad er forskellen på pouilly fume og pouilly fuisse", /Kun navnet ligner/);
t("one of them alone is the place", "en", "what is pouilly-fuissé?", /Burgundy/, { not: "Only the name" });
t("Montepulciano, grape and town", "en", "difference between vino nobile di montepulciano and montepulciano d'abruzzo", /Sangiovese/);
t("facts about a place are the place", "en", "facts about barolo", /Nebbiolo/);
// everyday questions, and what only looks like one
t("glasses and driving: none, and no count", "en", "how many glasses can i drink and still drive?", /^If you're driving, none/); t("…in Danish", "da", "hvor mange glas må jeg drikke og stadig køre bil?", /^Skal du køre, så ingen/);
t("a headache", "en", "why does wine give me a headache?", /Sulphites/); t("corked, described", "en", "my wine smells like wet cardboard", /corked/); t("a stain", "en", "how do i get red wine out of a shirt", /blot/);
t("freezing", "da", "kan man fryse vin?", /−6 °C/); t("beginners: not the dearest in the cellar", "en", "what's a good wine for beginners?", /Beaujolais/, { not: "Rousseau" }); t("bored", "da", "jeg keder mig", /Blindsmagning/);
t("the weather of a vintage is the vintage", "en", "what was the weather like in burgundy in 2016?", { not: "window from here" }); t("the dearest bottle isn't a question of principle", "en", "what's my most expensive wine?", /Rousseau/);
const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
