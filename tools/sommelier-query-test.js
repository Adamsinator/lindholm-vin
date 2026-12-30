// The sommelier on your own cellar as data (sommelier-query.js): what you bought and drank and when, counts, sums,
// averages, rankings, groups, follow-ups that keep the context, and, as important, what it leaves to the others or says it
// doesn't know. Each figure is checked against one worked out here from the wines.
//   node tools/sommelier-query-test.js
"use strict";
const path = require("path");
global.window = {};
["burgundy-data.js", "burgundy-data-beaune.js", "burgundy-vintages.js", "notes.js"].forEach(f => { try { require(path.join(__dirname, "..", f)); } catch (e) {} });
const S = require("../sommelier.js");
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
const now = new Date(), Y = now.getFullYear(), iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
const today = iso(now), lastMonth = iso(new Date(Y, now.getMonth() - 1, 10));
const w = (row, producer, name, commune, region, country, style, vintage, qty, drunk, price, acquired, more) => ({ row, producer, name, commune, region, country, style, grape: "", classification: "", vintage, qty, drunk, left: qty - drunk, price, acquired, drunkDate: "", location: "", source: "", rating: null, ...more });
const wines = [
  w(2, "Armand Rousseau", "Clos St-Jacques", "Gevrey-Chambertin", "Bourgogne", "Frankrig", "Rød", 2016, 3, 0, 4500, "2018-05-04", { classification: "1. cru", source: "Shop A" }),
  w(3, "Domaine Leflaive", "Les Pucelles", "Puligny-Montrachet", "Bourgogne", "Frankrig", "Hvid", 2014, 2, 0, 1900, "2018-12-31", { classification: "1. cru", source: "Shop B" }),
  w(4, "Giacomo Conterno", "Barolo Francia", "", "Piemonte", "Italien", "Rød", 2017, 4, 1, 950, Y + "-01-01", { drunkDate: lastMonth, rating: 9, source: "Shop A" }),
  w(5, "Château Lynch-Bages", "", "Pauillac", "Bordeaux", "Frankrig", "Rød", 2005, 6, 0, 300, "2019-01-01", { source: "Shop A" }),
  w(6, "Krug", "Grande Cuvée", "", "Champagne", "Frankrig", "Bobler", "NV", 2, 2, 1650, Y + "-01-01", { drunkDate: today, rating: 10 }),
  w(7, "Maison Example", "", "Vosne-Romanée", "Bourgogne", "Frankrig", "Rød", 2019, 1, 0, 0, ""),
  w(8, "Somewhere Else", "", "", "Mosel", "Tyskland", "Hvid", 2010, 1, 1, 999, "", { elsewhere: true, drunkDate: today, rating: 4 }),
];
const text = h => h.replace(/<br>/g, " ").replace(/<\/?(p|li|ul)>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const base = lang => ({ lang, wines, burg: window.BURG, vint: window.BURG_VINTAGES, burgI18n: null, notes: window.PRODUCER_NOTES, readiness: x => ({ k: "now", soon: false }), window: x => typeof x.vintage === "number" ? { from: x.vintage + 5, to: x.vintage + 15 } : null });
// a conversation, remembered as sommelier-ui.js does
const talk = (lang, qs) => { let m = {}, r; qs.forEach((q, i) => { r = S.chat(q, { ...base(lang), turn: i + 1, ...m }); m = { prev: r.asked || q, picked: !!r.picked, crit: r.crit || null, offer: r.offer || "", lastLead: r.lead || "", hist: [] }; }); return { t: text(r.html), r }; };
const t = (name, lang, q, ...res) => { const { t: h } = talk(lang, [].concat(q)); check(`${name}: [${lang}] ${[].concat(q).join(" → ")}`, res.every(re => re instanceof RegExp ? re.test(h) : !h.includes(re.not)), h.slice(0, 330)); };

// bought, and when
t("bought in a year, both ends of it", "en", "what did i buy in 2018?", /^You bought 5 bottles \(2 wines\) for 17,300 kr\./, /Read as: bought 2018/);
t("…in Danish", "da", "hvad købte jeg i 2018?", /^Du købte 5 flasker \(2 vine\) for 17\.300 kr\./, /Læst som: købt 2018/);
t("…in French", "fr", "qu'est-ce que j'ai acheté en 2018 ?", /^Vous avez acheté 5 bouteilles \(2 vins\)/);
t("…in German", "de", "was habe ich 2018 gekauft?", /^Sie haben 5 Flaschen \(2 Weine\)/);
t("this year: also what's drunk, not what was never bought", "en", "how many bottles did i buy this year?", /^You bought 6 bottles \(2 wines\)/, { not: "Somewhere" });
t("before a year, and still there", "en", "wines i bought before 2019 and haven't opened", /^You bought 5 bottles \(2 wines\)/, /not opened/);
t("a wine without a date is said, not counted", "en", "what did i buy in 2018?", /Not counted: 1 bottle without a date/);
t("when", "da", "hvornår købte jeg min rousseau?", /Clos St-Jacques 2016.*købt 4\. maj 2018/);
t("held longest", "en", "what have i had the longest?", /^You've had these the longest: Armand Rousseau/);
t("newest", "en", "what are my newest bottles?", /^Your latest purchases: Giacomo Conterno/);
t("spent", "en", "how much have i spent on wine this year?", /^You spent 7,100 kr\. on 6 bottles/);
t("paid most", "en", "what's the most i've paid for a bottle?", /^Your dearest: Armand Rousseau/);
// drunk
t("drunk last month", "en", "what did i drink last month?", /^You drank 1 bottle \(1 wine\)\. Giacomo Conterno/, /9\/10/);
t("drunk last", "da", "hvad drak jeg sidst?", /^Det, du drak sidst: (Krug|Somewhere)/);
// how much, how many
t("value of a part, not of the whole", "en", "how much is my burgundy worth?", /^17,300 kr\. at what you paid, for 6 bottles/, /1 bottle without a price/);
t("count of a colour", "da", "hvor mange røde har jeg?", /^Du har 13 flasker \(4 vine\)/);
t("average and median by bottle", "en", "average price of my bottles?", /^1,568 kr\. a bottle on average, over 14 bottles\. Half of them cost 950 kr\. or less/); // (3·4500 + 2·1900 + 3·950 + 6·300) / 14
t("under leaves the limit out", "en", "show my wines under 300 kr", /^None that I can find/);
t("…up to doesn't", "en", "show my wines up to 300 kr", /^You have 6 bottles \(1 wine\)/);
t("the dearest of a colour", "en", "what's my most expensive white?", /^Your dearest: Domaine Leflaive/, { not: "Rousseau" });
t("best scored, drunk ones too", "en", "what's my best rated wine?", /Krug.*10\/10.*Conterno.*9\/10/);
t("scored 9 or higher", "en", "which wines did i score 9 or higher?", /Krug/, /Conterno/, { not: "Somewhere" });
t("a côte is its villages", "en", "how many côte de nuits do i have?", /^You have 4 bottles \(2 wines\)/, /Côte de Nuits/);
t("most of", "en", "which producers do i have most of?", /^Most of, by bottles: Château Lynch-Bages · 6 bottles · 40 %/);
t("bought most from", "da", "hvilken butik har jeg købt mest i?", /Shop A · 13 flasker/);
t("one against another", "en", "puligny or pauillac, which do i have more of?", /Pauillac · 6 bottles.*Puligny-Montrachet · 2 bottles/);
t("a share, and how spread out", "en", "is my cellar too heavy on burgundy?", /^6 of your 15 bottles, so 40 %/, /2\.8 equally large regions/); // 1 / (0.4² + 0.4² + 0.2²)
t("buying against drinking", "en", "am i buying faster than i'm drinking?", /bought \d+ bottles? and drank 3 bottles from the cellar/);
t("ready in a year to come", "en", "what's ready in 2031?", /In 2031, 7 bottles.*8 bottles will be past it, and 0 bottles still too young/);
t("this year against last", "en", "how many bottles did i buy this year vs last year?", /You bought 6 bottles.*None that I can find/);
t("nothing filled in", "en", "which wines are missing a date?", /Maison Example/, { not: "Rousseau" });
t("a year before the verb is when", "de", "welche Weine habe ich 2018 gekauft?", /gekauft 2018/, { not: "Jahrgang 2018" });
// the next message keeps the rest
t("a follow-up changes only what it names", "en", ["show me all my burgundy", "only the reds", "how much are they worth?"], /^13,500 kr\. at what you paid, for 4 bottles/, /red · Burgundy/);
t("…in Danish", "da", ["hvad købte jeg i 2018?", "og de hvide?"], /^Du købte 2 flasker \(1 vin\)/);
t("…and then which to open: one of those", "en", ["show me all my burgundy", "which one should i open?"], /(Rousseau|Leflaive|Maison)/, { not: "Lynch" });
t("“they” with nothing before isn't guessed at", "en", "how much are they worth?", { not: "at what you paid, for" });
// said another way
t("opened is drunk", "en", "which champagnes did i open this year?", /^You drank 2 bottles \(1 wine\)\. Krug/);
t("from a year, do I have", "en", "what wines from 2016 do i have?", /^You have 3 bottles \(1 wine\)/);
t("had since before a year: bought by then, and still there", "en", "bottles i've had since before 2019", /Read as: bought up to 31 Dec 2018 · not opened/);
t("top n by rating", "en", "what are my top 5 wines by rating?", /^The ones you scored highest: Krug/);
t("top n by price", "da", "mine top 3 vine efter pris", /Rousseau.*Leflaive.*Conterno/, { not: "Lynch" });
t("worth, in French", "fr", "combien vaut ma cave ?", /^21 950 kr\./);
t("a list in French", "fr", "mes bourgognes blancs achetés en 2018", /^Vous avez acheté 2 bouteilles \(1 vin\)/);
t("the list, then the dearest of it", "en", ["show my unopened wines from before 2010", "which is the most expensive?"], /^Your dearest: Château Lynch-Bages/, { not: "Rousseau" });
t("a year or older", "da", "hvor mange af mine vine er fra 2014 eller ældre?", /^Du har 8 flasker \(2 vine\)/);
t("last summer", "en", "what did i buy last summer?", /Read as: bought 1 Jun \d{4} – 31 Aug \d{4}/);
t("show me a year, then narrower", "en", ["show me the 2014s", "sort out just the whites"], /^You have 2 bottles \(1 wine\)/);
t("own", "en", "do i own any rousseau?", /^Yes, 1 wine: Armand Rousseau/);
t("worth more: by the money", "en", "is my pauillac worth more than my puligny?", /Puligny.*3,800 kr\..*Pauillac.*1,800 kr\./);
t("held longest, in French", "fr", "quelles bouteilles ai-je depuis le plus longtemps ?", /^Vous.*Rousseau/);
// honest, and out of the way
t("a word it doesn't know is said", "en", "what did i drink at noma?", /^I don't recognise “noma”/);
t("the world's prices", "en", "what is the most expensive wine in the world?", /^I don't follow the market/);
for (const [l, q] of [["en", "how many bottles do i need for 8 people?"], ["en", "is 2015 a good year for barolo?"], ["en", "what goes with lamb?"], ["en", "best vintages for barolo"], ["en", "i bought a barolo today"], ["da", "hvad skal jeg købe mere af?"], ["en", "how many grand crus are there in burgundy?"], ["da", "hvad skal vi drikke i aften?"], ["en", "which grapes are in champagne?"], ["en", "show me chablis"], ["da", "må jeg drikke rødvin til fisk?"], ["en", "what did they drink in versailles?"]]) {
  const { r } = talk(l, [q]); check(`left to the others: [${l}] ${q}`, !(r.crit && r.crit.query) && !/Read as|Læst som/.test(r.html), text(r.html).slice(0, 160)); }
{ const bad = { ...wines[0], row: 99, producer: "<img src=x onerror=1>" }; const r = S.chat("show my wines over 4000 kr", { ...base("en"), wines: [bad] }); check("what's typed into the cellar is escaped", !/<img/.test(r.html) && /&lt;img/.test(r.html), r.html.slice(0, 200)); }
{ const r = S.chat("what did i drink at <b>x9</b>?", base("en")); check("…and what's asked", !/<b>x9/.test(r.html), r.html.slice(0, 200)); }
const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
