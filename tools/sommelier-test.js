// Tests of the sommelier (sommelier.js) in Node, with the atlas data loaded as the page loads it: questions in the four
// languages about appellations, grapes, Burgundy vineyards and owners, vintages, serving, decanting, food and the
// cellar; typos; and that every answer is escaped and in the asked language.
//   node tools/sommelier-test.js
"use strict";
const path = require("path");
global.window = {};
["burgundy-data.js", "burgundy-data-beaune.js", "burgundy-vintages.js", "burgundy-i18n-da.js", "burgundy-i18n-de.js", "burgundy-i18n-fr.js", "notes.js"]
  .forEach(f => { try { require(path.join(__dirname, "..", f)); } catch (e) {} });
const S = require("../sommelier.js"), D = require("../sommelier-data.js");
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };

const wines = [
  { row: 2, producer: "Armand Rousseau", name: "Clos St-Jacques", commune: "Gevrey-Chambertin", region: "Bourgogne", country: "Frankrig", style: "Rød", grape: "Pinot Noir", vintage: 2016, qty: 3, drunk: 0, left: 3, price: 4500, location: "Kælder, reol 3" },
  { row: 3, producer: "Domaine Leflaive", name: "Les Pucelles", commune: "Puligny-Montrachet", region: "Bourgogne", country: "Frankrig", style: "Hvid", grape: "Chardonnay", vintage: 2014, qty: 2, drunk: 0, left: 2, price: 1900, location: "" },
  { row: 4, producer: "Giacomo Conterno", name: "Barolo Francia", commune: "", region: "Piemonte", country: "Italien", style: "Rød", grape: "Nebbiolo", vintage: 2017, qty: 4, drunk: 1, left: 3, price: 950, location: "Køleskab" },
  { row: 5, producer: "Château Lynch-Bages", name: "", commune: "Pauillac", region: "Bordeaux", country: "Frankrig", style: "Rød", grape: "Cabernet Sauvignon, Merlot", vintage: 2005, qty: 6, drunk: 0, left: 6, price: 1200, location: "Kælder, reol 1" },
  { row: 6, producer: "Krug", name: "Grande Cuvée", commune: "", region: "Champagne", country: "Frankrig", style: "Bobler", grape: "", vintage: "NV", qty: 1, drunk: 1, left: 0, price: 1650, location: "" },
];
const readiness = w => typeof w.vintage !== "number" ? null : w.vintage <= 2010 ? { k: "now", soon: false } : w.vintage === 2014 ? { k: "past" } : { k: "young" };
const ctx = (lang, extra) => Object.assign({ lang, wines, burg: window.BURG, vint: window.BURG_VINTAGES, burgI18n: window.BURG_I18N[lang] || null, readiness,
  window: w => typeof w.vintage === "number" ? { from: w.vintage + 8, to: w.vintage + 25 } : null, notes: window.PRODUCER_NOTES }, extra || {});
const ask = (lang, q, extra) => S.answer(q, ctx(lang, extra)).html;
const text = h => h.replace(/<\/?(p|li|ul)>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const has = (lang, q, re, extra) => { const h = text(ask(lang, q, extra)); return [re.test(h), h.slice(0, 260)]; };
const t = (name, lang, q, re, extra) => { const [ok, h] = has(lang, q, re, extra); check(`${name}: [${lang}] ${q}`, ok, h); };

// the two examples from the request
t("appellation grapes", "en", "what grape is sancerre", /Sancerre.*Loire.*White: Sauvignon Blanc.*Red \/ rosé: Pinot Noir/);
t("Burgundy vintage", "en", "is 2005 a good year for red cote de nuits?", /Red Côte de Nuits 2005: 98\/100 — outstanding/);
// in the other languages
t("…Danish", "da", "Hvilken drue er Sancerre?", /Sancerre er en appellation i Loire, Frankrig.*Hvid: Sauvignon Blanc/);
t("…French", "fr", "Quel cépage pour le Sancerre ?", /Sancerre est une appellation de Loire, France.*Blanc : Sauvignon Blanc/);
t("…German", "de", "Welche Rebsorte ist Sancerre?", /Sancerre ist eine Appellation in Loire, Frankreich.*Weiß: Sauvignon Blanc/);
t("…Danish vintage", "da", "Er 2005 en god årgang for rød Côte de Nuits?", /Rød Côte de Nuits 2005: 98\/100 — fremragende.*Tør, sund årgang|Rød Côte de Nuits 2005: 98\/100/);
t("…German vintage", "de", "Ist 2005 ein guter Jahrgang für rote Côte de Nuits?", /Rote Côte de Nuits 2005: 98\/100 – herausragend/);
// spelling slips
t("typo in an appellation", "da", "hvilken drue er sancere", /Sancerre er en appellation/);
t("typo in a grape", "en", "tell me about nebiolo", /Nebbiolo is a red grape from Piedmont/);
t("a typo in Beaujolais", "en", "tell me about beaujolias", /Beaujolais is an appellation in Beaujolais/);
t("a typo in Chablis", "en", "what goes with chabils", /Chablis/);
t("a typo in Barolo", "da", "fortæl om barollo", /Barolo/);
t("a budget in kroner is answered in kroner too", "en", "recommend a wine under 100 kr", /up to €13 \(≈ 100 kr\.\)/);
// Burgundy colours and côtes
t("white Burgundy", "en", "2014 white burgundy", /White Côte de Beaune 2014/);
t("a commune picks its côte", "en", "how was 2010 in Volnay", /Red Côte de Beaune 2010/);
t("a white appellation picks white", "en", "Meursault 2017?", /White Côte de Beaune 2017/);
t("white Côte de Nuits explained", "en", "2019 white cote de nuits", /only — its few whites|for red only/);
// other regions
t("right bank from Pomerol", "en", "Pomerol 2015 vintage", /Right Bank .* 2015: ★★★★★ — outstanding/);
t("left bank from Pauillac", "fr", "2015 est-il un bon millésime à Pauillac ?", /rive gauche .* 2015 : ★★★★☆ — très bon/);
t("Barolo", "de", "Wie war 2016 in Barolo?", /Piemont \(Barolo, Barbaresco\) 2016: ★★★★★/);
t("Napa 2020 smoke", "en", "napa 2020", /2020: ★☆☆☆☆ — poor/);
t("Port not declared", "en", "2012 port vintage", /2012 was not a general declaration year/);
t("a year alone", "en", "how was 2010", /2010 around the wine world.*Bordeaux, Left Bank.*Rioja/);
// the atlas
t("a premier cru", "en", "Les Amoureuses", /premier cru in Chambolle-Musigny, 5.4 ha.*Largest listed owners: Robert Groffier 1.09 ha/);
t("who owns a grand cru", "en", "Who owns Musigny?", /Musigny is a grand cru in Chambolle-Musigny.*Comte Georges de Vogüé 7.14 ha/);
t("…with the Danish description", "da", "hvem ejer musigny", /Den mest silkebløde|grand cru i Chambolle-Musigny/);
t("a name two vineyards share", "en", "la romanee", /Several vineyards are called La Romanée.*Vosne-Romanée — grand cru.*Chassagne-Montrachet — premier cru/);
t("a monopole", "en", "Romanée-Conti", /grand cru in Vosne-Romanée.*A monopole of Domaine de la Romanée-Conti/);
t("a name several vineyards share", "en", "perrieres", /Several vineyards are called Les Perrières.*Meursault.*Puligny-Montrachet/);
t("…narrowed by the commune", "en", "Meursault Perrières", /Les Perrières is a premier cru in Meursault/);
t("a producer", "en", "what is Domaine Leflaive", /Domaine Leflaive.*Holdings on the atlas: Chevalier-Montrachet 1.92 ha.*In your cellar: 2 bottles/);
// grapes and regions
t("a grape profile", "en", "Tell me about Nebbiolo", /medium-bodied, high acidity, firm tannins.*cherry, rose, tar.*Barolo, Barbaresco/);
t("…in German", "de", "Was ist Riesling?", /Riesling ist eine weiße Rebsorte aus Mosel.*hohe Säure/);
t("synonyms", "en", "what is Spätburgunder", /Pinot Noir is a red grape/);
t("a region", "en", "tell me about rioja", /Rioja.*Tempranillo/);
// glossary
t("glossary", "en", "What is a monopole?", /owned entirely by one producer/);
t("…German", "de", "Was ist Spätlese?", /deutschen Prädikate/);
t("…Danish", "da", "hvad betyder premier cru", /Andet trin blandt Bourgognes marker/);
// serving, decanting, keeping
t("serve a light white", "fr", "À quelle température servir un Chablis ?", /Servez Chablis à 8–10 °C/);
t("serve a full red", "en", "what temperature for Barolo", /Barolo at 16–18 °C/);
t("serve red Burgundy", "en", "how warm should I serve Volnay", /Volnay at 13–15 °C .*Pinot Noir and red Burgundy 14–16 °C/);
t("decant Barolo", "en", "Should I decant Barolo?", /1–3 hours/);
t("decant Burgundy", "en", "decant a young burgundy?", /rarely need it/);
t("decant an old bottle", "da", "skal jeg dekantere en gammel flaske", /Gamle flasker/);
t("opened bottle", "en", "how long does an opened bottle keep", /3–5 days/);
t("storage", "de", "Wie soll ich Wein lagern?", /10–14 °C/);
// food
t("lamb", "da", "hvad passer til lam?", /Til lam: Bordeaux.*Fra din kælder, klar nu:.*Lynch-Bages/);
t("roast pork, Danish words", "da", "hvad skal jeg drikke til flæskesteg", /Til flæskesteg: Pinot Noir.*halvtør Riesling/);
t("'and' in English isn't duck", "en", "what goes with salmon and dill", /With salmon: white Burgundy/);
t("duck in Danish", "da", "vin til and", /Til and: Pinot Noir/);
t("blue cheese before cheese", "en", "wine with blue cheese", /Sauternes, Tokaji/);
t("Christmas", "da", "hvilken vin til julemiddag", /and og flæskesteg: Pinot Noir/);
t("no dish named", "en", "what goes well with it", /Which dish\?/);
// your cellar
t("drink now", "en", "What should I drink now?", /Ready to drink.*Leflaive Les Pucelles 2014.*past its window.*Lynch-Bages 2005/);
t("…German", "de", "Was soll ich heute Abend öffnen?", /^Ich würde .* öffnen/);
t("where is", "en", "where is my rousseau", /Armand Rousseau Clos St-Jacques 2016 · 3 bottles · Kælder, reol 3/);
t("where, no location", "da", "hvor er min leflaive", /Les Pucelles 2014 · 2 flasker · ingen placering/);
t("how many red", "da", "hvor mange flasker rødvin har jeg", /Du har 12 flasker \(3 vine\).*Læst som: rød · i kælderen/);
t("how many of a region", "en", "how many bottles of burgundy do I have", /5 bottles \(2 wines\).*Read as: Burgundy · in the cellar/);
t("how many in all", "en", "how many bottles do I have", /You have 14 bottles \(4 wines\), 27,350 kr\./);
t("do I have, drunk-out ones don't count", "en", "do I have any Krug", /can't find/);
t("do I have", "fr", "ai-je du Barolo ?", /Oui, 1 vin.*Conterno/);
t("most expensive", "en", "my most expensive wine", /^Your dearest: Armand Rousseau.*4,500 kr\./);
t("oldest", "en", "what's my oldest wine", /oldest vintages.*Lynch-Bages 2005/);
t("value", "en", "what is my cellar worth", /^27,350 kr\. at what you paid, for 14 bottles\./);
t("not logged in", "en", "where is my rousseau", /Log in to your cellar/, { wines: null });
// help, unknown
t("greeting: a short hello, not the whole menu", "da", "hej", /^(Hej! Hvad skal vi drikke\?|Hej\. Spørg mig om vin, eller om din kælder\.|Godt at se dig\..*)$/);
t("empty question", "fr", "", /Je suis le sommelier/);
t("unknown", "en", "qwertyuiop", /(don't know that one yet|beyond me for now|not sure what you mean).*Try asking/);
check("…with two suggestions, not eleven", (ask("en", "qwertyuiop").match(/<li>/g) || []).length === 2);
check("…and the first greeting offers three", (ask("en", "").match(/<li>/g) || []).length === 3);

// how long wines keep
t("ageing", "en", "how long can I keep Barolo?", /Barolo.*8–30 years after the vintage/);
t("ageing, with a year", "en", "how long can i keep a 2010 bonnes mares", /Bonnes-Mares.*10–30 years.*A 2010 would be at its best about 2020–2040/);
t("ageing, a village", "en", "how long does Meursault keep", /Meursault.*3–10 years/);
t("ageing, the note", "da", "hvor længe kan jeg gemme chablis", /Chablis.*3–10 år.*grands crus 8–20/);
t("ageing, drink young", "en", "how long can I keep prosecco", /Prosecco.*best young, within 2 years/);
t("ageing, Burgundy's levels", "en", "how long can I keep burgundy", /regional wines 2–6 years, village 4–12.*grand cru 10–30/);
t("ageing, a grape", "fr", "combien de temps garder un pinot noir", /Pinot Noir.*3 à 12 ans/);
t("ageing, German", "de", "wie lange kann ich barolo lagern", /Barolo.*8–30 Jahre/);
t("ageing, your own", "en", "how long can I keep my rousseau", /drink windows.*Clos St-Jacques 2016.*drink 2024–2041/);
t("an opened bottle is not ageing", "de", "wie lange hält ein geöffneter wein", /Nach dem Öffnen/);
t("storing is not ageing", "de", "Wie soll ich Wein lagern?", /10–14 °C/);
// the best years
t("best vintages, Burgundy", "en", "best vintages for red cote de nuits", /best vintages for red Côte de Nuits.*2015 98.*2005 98/);
t("best vintages, a chart", "da", "bedste årgange for champagne", /Champagne \(årgang\).*2012.*2008.*2002/);
t("a good vintage, no year", "en", "what is a good champagne vintage", /best vintages for Champagne/);
// comparisons, places, terms, facts
t("difference between two terms", "en", "what is the difference between premier cru and grand cru", /Premier cru.*second tier.*Grand cru.*top classification/);
t("X vs Y", "da", "barolo vs barbaresco", /Barolo er en appellation.*Barbaresco er en appellation/);
t("where is a place not in the cellar", "en", "where is chablis", /Chablis is an appellation in Burgundy/);
t("soil", "en", "what soil is in chablis", /Kimmeridgian limestone and marl/);
t("style and soil on the card", "fr", "parle-moi de pauillac", /graves sur calcaire.*Lafite, Latour, Mouton/);
t("how long it keeps on the card", "en", "tell me about pauillac", /Keeps: typically 10–30 years/);
t("glasses", "en", "what glass for burgundy", /wide bowl for Pinot Noir/);
t("glasses per bottle, not the cellar", "da", "hvor mange glas i en flaske", /fem glas á 15 cl/);
t("calories", "en", "how many calories in wine", /90–100 kcal/);
t("bottle sizes", "de", "was ist eine magnum", /Magnum 1,5 l/);
t("a producer's nickname", "en", "what is DRC", /Domaine de la Romanée-Conti/);
t("brett", "en", "what does brett mean in wine", /wild yeast/);
t("a typo of German 'lange' is not Langhe", "de", "wie lange kann ich chablis lagern", /Chablis/);

// safety: what is typed is never HTML
const h = ask("en", '<img src=x onerror=alert(1)> where is my <b>rousseau</b>');
check("typed HTML is never echoed as HTML", !/<img|<b>rousseau/i.test(h), h);
const h2 = S.answer("qwerty <script>x</script>", ctx("en")).html;
check("…nor in the unknown answer", !/<script/i.test(h2));
// ── recommendations, budgets and opinions ──
{ let [ok, h] = has("en", "Can you recommend a wine from piemonte", /Worth buying[\s\S]*Barolo/);
  check("'recommend a wine from Piemonte': Piemonte wines to buy (your Barolo 2017 isn't ready, so it isn't offered)", ok && !/Burgundy ·|From your own cellar/.test(h), h);
  [ok, h] = has("en", "recommend a Bordeaux", /From your own cellar[\s\S]*Lynch-Bages[\s\S]*Worth buying[\s\S]*Bordeaux/);
  check("…your own ready bottles come first", ok, h);
  [ok, h] = has("en", "recommend a white burgundy under 60 euros", /Worth buying for up to €60/);
  const prices = [...h.matchAll(/€(\d+)/g)].map(m => +m[1]).slice(1);
  check("…a white Burgundy under 60 €: only white Burgundy at or under the budget", ok && prices.length && prices.every(x => x <= 63) && /Chablis|Mâcon/.test(h), h);
  [ok, h] = has("en", "If i gave you 1000 euros which wine would you buy", /For €1,000 I'd buy one great bottle[\s\S]*Or make it six bottles/);
  check("…'1000 euros, which wine would you buy': one great bottle, or six", ok && !/From your own cellar/.test(h), h);
  check("…starting from what you drink most (Bordeaux in this cellar)", /You drink a lot of Bordeaux[\s\S]*Lafite/.test(h), h);
  [ok, h] = has("da", "anbefal en champagne under 500 kr", /højst €67 \(≈ 500 kr\.\)/);
  check("…in Danish, a budget in kroner is read and shown in both currencies", ok && /Champagne/.test(h), h);
  [ok, h] = has("en", "what Riesling should I buy", /Worth buying[\s\S]*Riesling/);
  check("…by grape", ok && !/Chardonnay ·|Pinot Noir ·/.test(h), h);
  [ok, h] = has("de", "Empfiehl einen Barolo unter 100 €", /Kaufenswert bis €100/);
  check("…in German", ok, h); }
{ let [ok, h] = has("en", "Do you prefer white burgundy or white wine from denmark", /If I had to choose: White Burgundy/);
  check("'white Burgundy or Danish white?': an opinion, with reasons", ok && /Solaris/.test(h) && /keeps/i.test(h), h);
  [ok, h] = has("da", "Foretrækker du hvid bourgogne eller dansk hvidvin?", /Hvis jeg skulle vælge: Hvid Bourgogne[\s\S]*Danmark har også/);
  check("…in Danish, 'dansk' is Denmark", ok, h);
  [ok, h] = has("en", "Barolo or Barbaresco?", /If I had to choose: Barolo[\s\S]*Barbaresco has its moments/);
  check("'Barolo or Barbaresco?' without 'prefer' is a choice too", ok, h);
  [ok, h] = has("en", "Bordeaux or Burgundy?", /If I had to choose: Bordeaux[\s\S]*close call[\s\S]*cellar tips it/);
  check("…two great regions: a close call that your cellar tips", ok, h);
  [ok, h] = has("en", "red or white tonight?", /Ready to drink from your cellar/);
  check("'red or white tonight?' goes to what's ready in the cellar", ok, h); }
{ let [ok, h] = has("en", "is red cote de nuits from 15 or 13 best", /2015, by far: 98\/100 against 90\/100[\s\S]*2013[\s\S]*hats off/);
  check("'red Côte de Nuits 15 or 13': 2015 by far, what each year was like, and hats off to a fine 2013", ok && !/2013, by far/.test(h), h);
  [ok, h] = has("en", "2010 or 2005 for red Côte de Nuits?", /2005, clearly: 98\/100 against 95\/100/);
  check("…a smaller gap says 'clearly', with no hat-tip for a great year", ok && !/hats off/.test(h), h);
  [ok, h] = has("da", "er rød côte de nuits fra 15 eller 13 bedst?", /2015, med længder[\s\S]*hatten af/);
  check("…in Danish", ok, h);
  [ok, h] = has("en", "Barolo 2010 vs 2014", /2010, by far: ★★★★★/);
  check("…other regions from the star charts", ok, h);
  check("'under 50 euros' is not read as the years 2050", !/2050/.test(text(ask("en", "recommend a champagne under 50 euros")))); }
check("every pick names a region the site knows", (() => { const KB = require("../wine-kb.js"); const ok = new Set([...KB.regions.map(r => r.n), ...KB.countries.map(c => c.n)]); return D.picks.every(pk => ok.has(pk.region) && pk.eur > 0 && "rwsdf".includes(pk.col)); })());

// every phrase in all four languages
const missing = Object.entries(S.SAY).filter(([k, v]) => !Array.isArray(v) || v.length !== 4 || v.some(x => x === "" && !["tannin"].includes(k)));
check("every phrase has four languages", !missing.length, missing.map(m => m[0]).join());
check("food suggestions in four languages", D.food.every(f => ["en", "da", "fr", "de"].every(l => f.wines[l] && f.label[l])));
// speed
const t0 = Date.now(); for (let i = 0; i < 50; i++) S.answer(["what grape is sancerre", "where is my rousseau", "2005 cote de nuits", "lamb"][i % 4], ctx("en"));
const ms = (Date.now() - t0) / 50;
check(`answers are instant (${ms.toFixed(1)} ms each)`, ms < 50);

// ── smarter: the dish over "tonight", the year against how long a wine keeps, the cellar's top and its due bottles ──
t("a dish beats 'tonight'", "en", "what should I drink tonight with steak", /With beef or steak: Cabernet.*From your cellar, ready now: Château Lynch-Bages/);
t("…with sushi", "en", "what is a good wine with sushi", /With sushi: Riesling Kabinett/);
const YOUNG = new Date().getFullYear() - 5; // Barolo is ready from its eighth year: this one isn't, whatever year the test runs in
t("a young vintage of a named wine", "en", `is ${YOUNG} Barolo ready`, new RegExp(`Barolo ${YOUNG} is probably still too young: it should be at its best about ${YOUNG + 8}–${YOUNG + 30}`));
t("…with the year's stars", "en", "is 2019 Barolo ready", /about 2027–2049.*2019: ★★★★★/);
t("…a ready one", "en", "is 2005 Barolo ready?", /Barolo 2005 should be in its window now, about 2013–2035/);
t("…in Danish", "da", `er ${YOUNG} Barolo klar?`, new RegExp(`Barolo ${YOUNG} er nok stadig for ung`));
t("what you have most of", "en", "which producer do I have most of", /^Most of, by bottles: Château Lynch-Bages · 6 bottles · 43 %/);
t("…by region, in Danish", "da", "hvilken region har jeg flest af", /^Flest, efter flasker: Bordeaux · 6 flasker · 43 %/);
t("the most valuable bottle", "en", "what is my most valuable bottle", /most valuable bottles.*Armand Rousseau Clos St-Jacques 2016.*4\.500 kr/);
const Y = new Date().getFullYear(), soonWin = w => w.producer === "Château Lynch-Bages" ? { from: 2013, to: Y } : w.producer === "Domaine Leflaive" ? { from: 2018, to: Y - 2 } : { from: 2030, to: 2045 };
t("what must be drunk this year", "da", "hvilke vine skal drikkes i år", new RegExp(`Disse bør drikkes inden udgangen af ${Y} \\(8 flasker\\).*Domaine Leflaive Les Pucelles 2014.*forbi vinduet siden ${Y - 2}.*Lynch-Bages 2005.*vinduet lukker ${Y}`), { window: soonWin });
t("what is past its peak", "en", "which of my wines are past their peak", /Past their drink window \(2 bottles\)\. Open these first: Domaine Leflaive Les Pucelles 2014/);
t("…in German, with the window", "de", "Welche Weine sind über dem Höhepunkt?", new RegExp(`Domaine Leflaive Les Pucelles 2014.*Fenster seit ${Y - 2} vorbei`), { window: soonWin });
t("…and nothing due says what's next", "en", "which of my wines need drinking soon", new RegExp(`Nothing in your cellar closes its window before the end of ${Y + 1}`));
// producers beyond Burgundy, in every language
t("a Mosel producer", "en", "tell me about Egon Müller", /Egon Müller · Mosel.*Scharzhofberger/);
t("…a Piedmont producer you own", "en", "tell me about Giacomo Conterno", /Monfortino.*In your cellar: 3 bottles · 1 wine/);
t("…Champagne, in Danish", "da", "fortæl om Krug", /Krug · Champagne Huset, hvor al vin gæres/);
t("…in French", "fr", "Parlez-moi de Gaja", /Gaja · Piémont Angelo Gaja a mis le Barbaresco/);
t("…two side by side", "en", "Krug or Bollinger?", /Krug · Champagne.*Bollinger · Champagne/);
t("…and in the cellar", "en", "do I have any Lynch-Bages", /Yes, 1 wine: Château Lynch-Bages 2005/);
const noKeller = text(ask("de", "Was soll ich heute Abend aus meinem Keller trinken?")), noWeil = text(ask("de", "Ich frage, weil ich Gäste habe: was passt zu Lamm?"));
check("German 'Keller' (cellar) isn't the producer Keller", !/Rheinhessen|G-Max/.test(noKeller), noKeller.slice(0, 160));
check("…nor 'weil' (because) Robert Weil", !/Kiedrich/.test(noWeil) && /Lamm/.test(noWeil), noWeil.slice(0, 160));
// more terms
t("Chablis's grands crus", "en", "what are the grand crus of Chablis", /seven climats \(Blanchot, Bougros, Les Clos, Grenouilles, Les Preuses, Valmur and Vaudésir\)/);
t("a classification named with its place", "en", "what is the Bordeaux 1855 classification", /1855 classification ranked the Médoc/);
t("why Burgundy costs so much", "da", "hvorfor er bourgogne så dyr", /Lidt vin, og hele verden vil have den/);
t("the Beaujolais crus", "en", "what are the beaujolais crus", /Saint-Amour, Juliénas, Chénas, Moulin-à-Vent/);
t("Wachau's categories", "de", "Was ist Smaragd?", /Steinfeder.*Federspiel.*Smaragd/);
t("an everyday short name is the appellation", "en", "what is Brunello", /Brunello di Montalcino is an appellation in Tuscany/);
// value
t("a good-value Burgundy", "en", "what is a good value Burgundy", /Marsannay, Fixin.*Good-value bottles worth looking for: .*Bourgogne/);
t("…cheap Bordeaux in Danish", "da", "billig Bordeaux", /Médocs crus bourgeois.*Gode køb/);
// follow-ups: the previous question with the year or the wine swapped
const S2 = S, fu = (lang, a, b) => { const r1 = S2.answer(a, ctx(lang)); const r2 = S2.answer(b, ctx(lang, { prev: r1.asked })); return [r2.asked, text(r2.html)]; };
let [asked, ans] = fu("en", "is 2015 a good year for red cote de nuits", "and 2013?");
check("a follow-up swaps the year: 'and 2013?'", /2013/.test(asked) && /Red Côte de Nuits 2013: \d+\/100/.test(ans), asked + " → " + ans.slice(0, 120));
[asked, ans] = fu("da", "hvor længe kan jeg lagre Barolo", "hvad med Barbaresco?");
check("…or the wine: 'hvad med Barbaresco?'", /barbaresco/.test(asked) && /^Barbaresco: typisk bedst/.test(ans), asked + " → " + ans.slice(0, 120));
[asked, ans] = fu("en", "is 2015 a good year for red cote de nuits", "what goes with lamb?");
check("…but a new question stays a new question", asked === "what goes with lamb?" && /With lamb/.test(ans), asked);
// the data: every producer, term and value tip in all four languages, every alias reachable
const WD = require("../sommelier-world.js");
check(`world data: ${WD.producers.length} producers, ${WD.terms.length} terms, ${Object.keys(WD.value).length} value tips, all in four languages`,
  [...WD.producers, ...WD.terms, ...Object.values(WD.value).map(text => ({ text }))].every(x => ["en", "da", "fr", "de"].every(l => String(x.text[l] || "").length > 20)));
const unreached = WD.producers.filter(pr => !S.findEntities(pr.n, window.BURG).some(e => e.type === "wproducer" && e.ref === pr)).map(pr => pr.n);
check("…and every producer is found by its own name", !unreached.length, unreached.join(", "));

// ── how it talks (chat): an opening fitting the answer, in the asked language; hints that don't repeat the question ──
const chats = l => Array.from({ length: 30 }, (_, i) => S.chat(["what goes with lamb", "is 2015 good for red cote de nuits", "what should I drink now", "what is a monopole"][i % 4], ctx(l, { turn: i })));
const en = chats("en"), da = chats("da");
check("chat tags each answer with its kind", en.map(r => r.kind).slice(0, 4).join() === "food,vintage,cellar,term", en.map(r => r.kind).slice(0, 4).join());
check("…opens some answers with a short plain line, not most (every answer read as put-on)", en.filter(r => /sm-lead/.test(r.html)).length >= 3 && en.filter(r => /sm-lead/.test(r.html)).length <= 15, en.filter(r => /sm-lead/.test(r.html)).length);
check("…in the asked language", da.filter(r => /sm-lead/.test(r.html)).every(r => /Fra din kælder|Her er|Det ville|Gode match|Sådan|Et par|Kort fortalt/.test(r.html.match(/sm-lead">([^<]*)/)[1])), da.map(r => (r.html.match(/sm-lead">([^<]*)/) || [])[1]).filter(Boolean).slice(0, 5).join(" | "));
check("…never hints 'what to open tonight?' after 'what should I drink now'", en.filter((r, i) => i % 4 === 2).every(r => !/sm-hint/.test(r.html)));
check("…and the knowledge is the same as answer() gives", text(S.chat("what grape is sancerre", ctx("en", { turn: 3 })).html).includes(text(ask("en", "what grape is sancerre"))));
check("…while the greeting stays a greeting", !/sm-lead|sm-hint/.test(S.chat("", ctx("en")).html));

// ── round E: small talk, memory, chips that follow the answer, wine → food, the journal ──
const NOW = "2026-11-05T18:42:00";
t("the time", "en", "what time is it?", /It's 18:42 on Thursday 5 November\. Dinner time/, { now: NOW });
t("…in Danish", "da", "hvad er klokken?", /Klokken er 18:42, torsdag 5\. november\. Middagstid/, { now: NOW });
t("…in German, in the morning", "de", "Wie spät ist es?", /Es ist 08:05 Uhr.*Etwas früh für ein Glas/, { now: "2026-11-05T08:05:00" });
t("…in French, late", "fr", "quelle heure est-il ?", /Il est 23:30.*porto/, { now: "2026-11-05T23:30:00" });
t("thanks", "da", "tusind tak", /Det var så lidt|Selv tak|Når som helst/);
t("how are you", "fr", "ça va ?", /Très bien|Bien, merci|Tout va bien/);
t("bye", "de", "tschüss", /Prost|Auf Wiedersehen/);
t("who are you: the introduction", "en", "who are you?", /I'm the cellar's sommelier.*Try asking/);
check("small talk varies with the turn", new Set(Array.from({ length: 12 }, (_, i) => S.answer("thanks", ctx("en", { turn: i })).html)).size >= 2);
check("'ça va avec le poulet' is a pairing, not small talk", /With|Avec le poulet/.test(text(ask("fr", "ça va avec le poulet ?"))) && !/Très bien/.test(text(ask("fr", "ça va avec le poulet ?"))), text(ask("fr", "ça va avec le poulet ?")).slice(0, 80));
// memory: "it" is the wine of the last answers
const conv = (lang, qs, extra) => { let hist = [], prev = "", offer = "", r; qs.forEach((q, turn) => { r = S.chat(q, ctx(lang, Object.assign({ hist, prev, offer, turn }, extra || {})));
  hist = hist.concat({ asked: r.asked, subject: r.subject }); prev = r.asked; offer = r.offer || ""; }); return r; };
let r = conv("en", ["tell me about barolo", "how long does it keep?"]);
check("'how long does it keep?' after Barolo is about Barolo", r.kind === "age" && /Barolo.*8–30 years/.test(text(r.html)), r.asked + " → " + text(r.html).slice(0, 100));
r = conv("en", ["tell me about barolo", "how long does it keep?", "should I decant it?"]);
check("…and still two questions later", /Barolo/.test(r.asked) && /decanter/.test(text(r.html)), r.asked);
r = conv("da", ["fortæl om chablis", "hvor længe kan jeg gemme den?"]);
check("…in Danish ('gemme den' is neither Ghemme nor anything else)", /Chablis.*3–10 år/.test(text(r.html)), r.asked + " → " + text(r.html).slice(0, 100));
r = conv("fr", ["parle-moi du barolo", "faut-il le carafer ?"]);
check("…in French ('le carafer')", /Barolo/.test(r.asked) && /carafe/.test(text(r.html)), r.asked);
r = conv("en", ["tell me about chablis", "and the soil?"]);
check("a bare 'and the soil?' builds on the last answer", /Kimmeridgian/.test(text(r.html)), text(r.html).slice(0, 100));
r = conv("en", ["tell me about barolo", "qwertyuiop"]);
check("…but gibberish stays gibberish", r.kind === "unknown", r.kind);
r = conv("en", ["what is a monopole", "how long does it keep?"]);
check("…and with no wine to remember, 'it' isn't invented", !/Barolo|Chablis/.test(r.asked), r.asked);
// yes to an offer
{ const all = Array.from({ length: 40 }, (_, i) => S.chat("do I have any Barolo", ctx("en", { turn: i })));
  check("no answer ends with an offer ('Want me to …?'): it read as a button and wasn't one", all.every(x => !x.offer && !/sm-hint/.test(x.html)));
  check("…while 'yes' with nothing offered is just friendly", S.chat("yes", ctx("en")).kind === "talk"); }
// chips
r = S.chat("tell me about barolo", ctx("en", { turn: 0 }));
check("chips follow the answer: Barolo's next questions first", r.chips.length === 3 && /Barolo/.test(r.chips[0]) && /Barolo/.test(r.chips[1]), JSON.stringify(r.chips));
check("…and every chip gives an answer", r.chips.every(c => !["unknown", "help"].includes(S.answer(c, ctx("en", { prev: r.asked })).kind)), JSON.stringify(r.chips));
r = S.chat("is 2015 a good year for red cote de nuits", ctx("en", { turn: 0 }));
check("…a vintage offers the year before", r.chips[0] === "And 2014?", JSON.stringify(r.chips));
check("…never the question just asked", !S.chat("Should I decant Barolo?", ctx("en")).chips.some(c => /decant Barolo/.test(c)));
// a wine's dishes
t("which dishes suit a wine", "en", "what food goes with barolo?", /Barolo goes well with game.*mushrooms and truffle/);
t("…a grape, in German", "de", "Welches Essen passt zu Riesling?", /Riesling passt gut zu .*Sushi/);
t("…a sweet wine to dessert and blue cheese", "en", "what goes with sauternes", /Sauternes goes well with (blue cheese|dessert)/);
t("new dishes: charcuterie", "da", "hvad passer til pålæg", /Til pålæg og tapas: fino/);
t("…vegetarian", "en", "wine with vegetarian food", /With vegetarian dishes: Grüner Veltliner/);
// the journal
const journal = [{ producer: "Conterno", wine: "Barolo", vintage: 2010, food: "Lammekølle", pairing: "good", date: "2026-01-01" },
  { producer: "Bad Idea", wine: "Riesling", food: "lamb chops", pairing: "bad", date: "2026-02-01" }, { producer: "Other", wine: "X", food: "fish", pairing: "good" }];
{ const h = text(ask("en", "what goes with lamb?", { journal }));
  check("pairing shows what the journal says about the dish", /From your journal: Conterno Barolo 2010 · Lammekølle · worked well Bad Idea Riesling · lamb chops · didn't work/.test(h), h);
  check("…only for that dish", !/Other X/.test(h)); }
// knowledge
t("organic", "da", "hvad er økologisk vin", /grønne blad/);
t("Champagne sweetness", "en", "what is extra brut", /Extra Brut up to 6, Brut up to 12/);
t("German dryness", "de", "was bedeutet feinherb", /halbtrocken/);
t("Madeira", "fr", "qu'est-ce que le madère", /Sercial, Verdelho/);

// ── everyday chat: thanks, "great", a laugh, a slip, emoji; questions behind a "thanks,"; plain words ──
{
  const say = (q, l = "en") => S.chat(q, ctx(l)), txt = r => r.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const talkIs = (qs, l, re) => qs.every(q => { const r = say(q, l); return r.kind === "talk" && re.test(txt(r)); });
  check("thanks, however it's said, is a thank-you", talkIs(["thank you so much, that was really helpful", "ok thanks", "thanks!", "🙏"], "en", /welcome|pleasure|Any time/)
    && talkIs(["mange tak for hjælpen", "tak"], "da", /tak|Når som helst|Det var så lidt/));
  check("…\"great\", \"perfect\", \"fedt\" and a thumbs up are an ok, not a question", talkIs(["great", "perfect", "cool", "nice one", "👍"], "en", /Anything else|helps|Ask away/) && talkIs(["fedt", "super"], "da", /Andet|hjalp|Spørg/));
  check("…a laugh, an apology, a correction and a \"hmm\" get a word each", talkIs(["haha", "lol"], "en", /^Ha/) && talkIs(["sorry"], "en", /worries|problem/)
    && talkIs(["you're wrong", "that's not right"], "en", /Sorry|right/) && talkIs(["hmm"], "en", /Take your time/));
  check("…asked what it is, it says plainly: no AI service, nothing leaves the page", talkIs(["are you an AI?", "who made you"], "en", /not an AI service.*nothing you type leaves/));
  check("…a joke, a favourite, a bad day and a celebration", talkIs(["tell me a joke"], "en", /\?|bottle|juice|whine/) && talkIs(["what's your favourite wine"], "en", /What do you like/)
    && talkIs(["i'm sad"], "en", /comforting/) && talkIs(["we're celebrating"], "en", /Congratulations/));
  const r1 = say("thanks, and what about pork?"), r2 = say("ok so what goes with duck");
  check("a question behind a \"thanks,\" or an \"ok so\" is answered", r1.kind === "food" && /pork|flæskesteg/i.test(txt(r1)) && r2.kind === "food" && /duck/i.test(txt(r2)), txt(r1).slice(0, 80) + " | " + txt(r2).slice(0, 80));
  const r3 = say("I'm drinking a Barolo tonight");
  check("\"I'm drinking a Barolo tonight\": how to serve it and what to eat, not the cellar", /Serve Barolo at/.test(txt(r3)) && /Good choice/.test(txt(r3)) && !/cellar is empty/.test(txt(r3)), txt(r3).slice(0, 160));
  const r4 = say("how much wine for 10 people"), r5 = say("hvor mange flasker til 7 personer", "da");
  check("\"how much wine for 10 people\" does the sum for that many", /For 10 people.*5–6 bottles.*2 of bubbles/.test(txt(r4)) && /Til 7 personer.*4–5 flasker/.test(txt(r5)), txt(r4) + " | " + txt(r5));
  const r6 = say("difference between pinot noir and merlot");
  check("a difference asked: both, side by side", /Side by side/.test(txt(r6)) && /Pinot Noir is/.test(txt(r6)) && /Merlot is/.test(txt(r6)), txt(r6).slice(0, 160));
  check("…but \"Barolo or Barbaresco?\" is still a choice", !/Side by side/.test(txt(say("Barolo or Barbaresco?"))));
  check("new basics: red wine in the fridge, a beginner, letting it breathe, Champagne or Prosecco",
    /14–18 °C/.test(txt(say("can i put red wine in the fridge"))) && /fruity and not too heavy/.test(txt(say("what wine for a beginner")))
    && /(carafe|decanter)/.test(txt(say("should i let it breathe"))) && /tank/.test(txt(say("champagne or prosecco"))));
  const leads = Array.from({ length: 30 }, (_, i) => S.chat(["what goes with lamb", "what is a monopole", "is 2015 good for red cote de nuits"][i % 3], ctx("en", { turn: i })))
    .map(r => (r.html.match(/sm-lead">([^<]*)/) || [])[1]).filter(Boolean);
  check("no put-on openings any more (\"Ah, vintages: my favourite subject\", \"Wine words, decoded\")", !leads.some(l => /favourite subject|decoded|simpler than it sounds|Ooh|a fun one|Timing is half/.test(l)), leads.join(" | "));
}

{ // Storage (ctx.storage from app.js: the planner's sections, what waits for a place, where each wine is)
  const by = r => wines.find(w => w.row === r);
  const storage = { zones: [{ place: "Fridge › Top", free: 2, cap: 12, fridge: true, store: "Fridge" }, { place: "Fridge › Bottom", free: 0, cap: 12, fridge: true, store: "Fridge" },
    { place: "Rack", free: 9, cap: 24, fridge: false, store: "Rack" }], out: [{ w: by(4), n: 3 }, { w: by(5), n: 2 }], placed: 7,
    at: r => ({ 2: "Rack", 3: "Fridge › Top" })[r] || "" };
  const st = { storage };
  t("storage: what has no place", "en", "what is not placed?", /Not placed in Storage yet, 5 bottles in all:.*Conterno.*Lynch-Bages.*tap a free place/, st);
  t("storage: what has no place", "da", "hvad er ikke placeret", /Endnu ikke placeret på lageret, 5 flasker i alt/, st);
  t("storage: room for six", "en", "where is there room for 6 bottles?", /Room for 6 bottles together:.*Rack · 9 free/, st);
  t("storage: room for six, not in the fridge with two", "en", "where is there room for 6 bottles?", /^(?!.*Fridge › Top).*$/, st);
  t("storage: room for more than any section has", "da", "plads til 20 flasker", /Ingen sektion har 20 ledige pladser samlet; flest er der i Rack \(9 ledige\)/, st);
  t("storage: a white wine goes next to its own, else the fridge", "en", "where should i put the leflaive?", /For Domaine Leflaive.*next to its own bottles: Fridge › Top.*room in Fridge › Top/, st);
  t("storage: a red goes to the rack", "en", "where should i put the conterno", /For Giacomo Conterno.*room in Rack \(9 free\)/, st);
  t("storage: free places by storage", "fr", "places libres", /Places libres dans votre rangement :.*Fridge · 2 libres sur 24.*Rack · 9 libres sur 24.*5 bouteilles attendent/, st);
  t("storage: not set up", "en", "where is there room for 6 bottles?", /haven't set up Storage yet/);
  const ex = c => S.examples(c.lang, c).map(e => typeof e === "string" ? e : e.q || JSON.stringify(e)).join(" | ");
  check("storage: the examples offer the room question only with Storage", /room for 6 bottles/.test(ex(ctx("en", st))) && !/room for 6/.test(ex(ctx("en"))) && /plads til 6 flasker/.test(ex(ctx("da", st))), ex(ctx("en", st)));
}

// ── a bottle from your own cellar, not an encyclopaedia article ──
{ const W = (row, producer, name, commune, region, country, style, grape, vintage, left, price, classification) => ({ row, producer, name, commune, region, country, style, grape, vintage, qty: left, drunk: 0, left, price, classification, location: "" });
  const own = { wines: [W(2, "Armand Rousseau", "Clos St-Jacques", "Gevrey-Chambertin", "Bourgogne", "Frankrig", "Rød", "Pinot Noir", 2020, 3, 4500, "1er Cru"), W(3, "Leflaive", "Les Pucelles", "Puligny-Montrachet", "Bourgogne", "Frankrig", "Hvid", "Chardonnay", 2009, 2, 1900, "1er Cru"),
    W(4, "Mugnier", "Chambolle-Musigny", "Chambolle-Musigny", "Bourgogne", "Frankrig", "Rød", "Pinot Noir", 2008, 2, 1100, "Village"), W(5, "Jadot", "Bourgogne Rouge", "", "Bourgogne", "Frankrig", "Rød", "Pinot Noir", 2010, 4, 160, ""),
    W(6, "Château Lynch-Bages", "", "Pauillac", "Bordeaux", "Frankrig", "Rød", "Cabernet Sauvignon", 2005, 6, 1200, ""), W(7, "Krug", "Grande Cuvée", "", "Champagne", "Frankrig", "Bobler", "", "NV", 1, 1650, "")] };
  const T = (n, l, q, re) => t("your cellar: " + n, l, q, re, own);
  T("the question from the screenshot", "da", "Vil gerne have en af mine gode flasker bourgogne", /^Jeg ville åbne denne: Leflaive.*Også gode: Mugnier Chambolle-Musigny 2008.*Jadot/);
  T("…in English", "en", "I'd like one of my good bottles of burgundy", /^I'd open this one: Leflaive Les Pucelles 2009/);
  T("…in French", "fr", "je voudrais une de mes bonnes bouteilles de bourgogne", /^J'ouvrirais celle-ci : Leflaive/);
  T("…in German", "de", "ich möchte eine meiner guten Flaschen Burgunder", /^Ich würde diese öffnen: Leflaive/);
  T("a colour and a place to sit", "da", "noget hvidt fra min kælder", /^Jeg ville åbne denne: Leflaive Les Pucelles 2009/);
  T("the best there is, ready or not", "da", "hvad er min bedste flaske", /^Din fineste: Armand Rousseau.*for ung/);
  T("an everyday bottle is the simple one, not the grand one", "da", "en billig hverdagsvin fra kælderen", /^Jeg ville åbne denne: Jadot Bourgogne Rouge/);
  T("a budget", "en", "something under 200 kr from my cellar", /^I'd open this one: Jadot(?!.*Lynch)/);
  T("New Year's Eve: bubbles, then dinner", "da", "hvad skal jeg drikke nytårsaften", /Bobler til midnat: Krug.*Og til maden: Leflaive/);
  T("…asked in German", "de", "Welchen Wein zu Silvester trinken?", /Mitternacht: Krug/);
  T("is mine ready", "da", "kan jeg drikke min rousseau nu", /^Jeg ville vente med Armand Rousseau Clos St-Jacques 2020.*stadig ung/);
  T("what to leave", "da", "hvilke vine skal jeg vente med", /^Lad disse ligge lidt endnu: Armand Rousseau(?!.*Krug)/);
  T("nothing of the kind: said, with the nearest", "da", "jeg vil gerne have en rioja", /^Det kan jeg ikke finde i din kælder.*Krug|Leflaive/);
  T("asking what Burgundy is still tells you", "da", "hvad er bourgogne", /^Bourgogne er et vinområde i Frankrig/);
  T("'I want to know about' is a question, not a wish", "en", "I want to know about Barolo", /Barolo is an appellation/);
  T("pork tenderloin isn't beef", "da", "rødvin til svinemørbrad", /^Til svinemørbrad: Pinot Noir/);
  T("a compound dish", "da", "vin til oksehaleragout", /^Til oksehaleragout: Cabernet/);
  T("marzipan wants it sweet", "da", "vin til kransekage", /demi-sec champagne/);
  T("a dessert never gets a dry Bordeaux", "da", "vin til chokoladekage eller dessert", /^Til dessert og chokolade:(?!.*Lynch)/);
  T("'is' in English isn't Danish ice cream", "en", "what is Brunello", /Brunello di Montalcino/);
  // the chat: the dish from before is remembered, as the page passes it on
  const say = (l, qs) => { let m = {}, r; qs.forEach((q, i) => { r = S.chat(q, ctx(l, { ...own, ...m, turn: i + 1 })); m = { prev: r.asked || q, picked: !!r.picked, crit: r.crit || (["serve", "age", "unknown", "talk", "term"].includes(r.kind) ? m.crit : null), hist: [] }; }); return text(r.html); };
  const c1 = say("da", ["Rødvin til nytår med mørbrad?", "Vil gerne have en af mine gode flasker bourgogne"]); check("your cellar: the screenshot's two questions in a row: a red Burgundy, for the tenderloin", /^Til mørbrad ville jeg åbne denne: Mugnier/.test(c1) && !/Pucelles/.test(c1), c1.slice(0, 200));
  const c2 = say("da", ["hvad passer til svinemørbrad", "og hvis det skal være bourgogne?", "hvad med en hvid?"]); check("your cellar: 'hvad med en hvid?' keeps the dish", /^Til svinemørbrad ville jeg åbne denne: Leflaive/.test(c2), c2.slice(0, 200));
  const c3 = say("da", ["en god bourgogne fra min kælder", "hvad med en hvid?"]); check("your cellar: …and the place", /^Jeg ville åbne denne: Leflaive/.test(c3) && !/Krug/.test(c3), c3.slice(0, 200));
  // …and so is everything else asked for: the next message changes only what it names
  const N = (n, l, qs, re) => { const h = say(l, qs); check("narrowed: " + n, re.test(h), qs.join(" / ") + "  →  " + h.slice(0, 220)); };
  N("the second screenshot: reds I have more of", "da", ["Champagne til nytår?", "Rødvine? Og gerne en jeg har flere af"], /^Dem her har du flere af: (?!.*(Krug|Leflaive))(?=.*Lynch-Bages 2005 · 6 flasker)(?=.*Mugnier)/);
  N("…in English", "en", ["Champagne for New Year?", "Reds? Preferably one I have several of"], /^You have more than one of these: .*Lynch/);
  N("…in French", "fr", ["Champagne pour le nouvel an ?", "Des rouges ? Plutôt un dont j'ai plusieurs bouteilles"], /^Vous en avez plusieurs de ceux-ci : .*Lynch/);
  N("…in German", "de", ["Champagner zu Silvester?", "Rotweine? Am liebsten einen, von dem ich mehrere habe"], /^Davon haben Sie mehrere: .*Lynch/);
  N("six of the same", "da", ["Champagne til nytår?", "jeg skal bruge 6 flasker rødvin"], /Lynch-Bages(?!.*(Mugnier|Jadot))/);
  N("more than there are of any: said", "da", ["Champagne til nytår?", "jeg skal bruge 12 flasker rødvin"], /^Så mange har du ikke af den samme/);
  N("cheaper", "da", ["Champagne til nytår?", "rødvin?", "noget billigere?"], /^(?!.*Lynch).*Mugnier|Jadot/);
  N("not too expensive", "da", ["rødvin?", "den skal ikke være for dyr"], /^(?!.*Lynch).*Jadot/);
  N("another", "en", ["something red from my cellar", "not that one"], /^(?!.*Lynch)/);
  N("the dish and the count stay as the place changes", "da", ["Rødvin til mørbrad?", "gerne en jeg har flere af", "hellere bourgogne"], /^Til mørbrad ville jeg åbne denne: Mugnier/);
  N("how cold: the bottle just picked", "da", ["Rødvin til mørbrad?", "hellere bordeaux", "hvor kold skal den være?"], /^Château Lynch-Bages 2005 ?.*Pauillac ved 1[5-7]–1[78] °C/);
  N("how long: its own window", "da", ["en god bourgogne fra min kælder", "rød", "hvor længe kan den ligge?"], /^Mugnier.*klar nu/);
  N("a question of its own is still answered", "da", ["Champagne til nytår?", "hvilken drue er Sancerre?"], /Sauvignon Blanc/);
  N("thanks, then on", "da", ["Champagne til nytår?", "tak", "rødvin?"], /Lynch/);
  N("no dry red for the cake", "da", ["vin til chokoladekage", "en jeg har flere af"], /^(?!.*(Lynch|Mugnier|Jadot))/);
  N("nonsense stays nonsense", "da", ["Champagne til nytår?", "blip blop"], /^(?!.*(Krug|Lynch))/);
  T("chateau briand in two words", "da", "Hvad ville du drikke som rød til nytår til chateau briand?", /^Til .*(chateau ?briand|mørbrad)/i);
  T("without anything before it", "da", "rødvine jeg har flere af", /^Dem her har du flere af: .*Lynch/);
}

// ── bottles named in the question, weighed against each other, with the page's own drinking windows ──
{ const src = require("fs").readFileSync(path.join(__dirname, "..", "app.js"), "utf8"), a = src.indexOf("const KEEPS"), b = src.indexOf("// The window in effect");
  const win = new Function("PRODUCER_NOTES", src.match(/const normName = .*\n/)[0] + src.slice(a, b) + "return defaultWindow")({}), Y = 2026, RealDate = Date;
  const at26 = f => { global.Date = class extends RealDate { constructor(...x) { super(...(x.length ? x : ["2026-12-30T12:00:00Z"])); } }; try { return f(); } finally { global.Date = RealDate; } }; // the answer depends on the year: fixed
  const ready = w => { const d = win(w); return !d ? null : { k: Y < d.from ? "young" : Y > d.to ? "past" : "now", soon: d.to - Y <= 1 }; };
  const W = (row, producer, name, commune, region, style, grape, vintage, left) => ({ row, producer, name, commune, region, country: "", style, grape, vintage, qty: left, drunk: 0, left, price: 400, classification: "", location: "" });
  const mine = [W(2, "Bouchard Père & Fils", "Vosne-Romanée", "Vosne-Romanée", "Bourgogne", "Rød", "Pinot Noir", 2022, 5), W(3, "Conterno", "Barbera d'Alba Vigna Cerretta", "", "Piemonte", "Rød", "Barbera", 2018, 5), W(4, "Leflaive", "Chablis", "Chablis", "Bourgogne", "Hvid", "Chardonnay", 2021, 2), W(5, "Château Lynch-Bages", "", "Pauillac", "Bordeaux", "Rød", "Cabernet Sauvignon", 2005, 6)];
  const talk = (l, qs, wines) => at26(() => { let m = {}, r; qs.forEach((q, i) => { r = S.chat(q, ctx(l, { wines, readiness: ready, window: win, ...m, turn: i + 1 })); m = { prev: r.asked || q, picked: !!r.picked, crit: r.crit || null, hist: [] }; }); return text(r.html); });
  const N = (n, l, qs, re, wines = mine) => { const h = talk(l, qs, wines); check("choose: " + n, re.test(h), qs.join(" / ") + "  →  " + h.slice(0, 260)); };
  const asked = "What would you drink as red for new year chateau Briand?\nI have 5 of 2022 vosne romanee Bouchard Pere et fils and 5 2018 conterno Barbera d Alba vigna ceretta";
  N("the question as it was asked, the bottles in the cellar", "en", [asked], /^With beef tenderloin I'd open Conterno Barbera d'Alba Vigna Cerretta 2018 ?\..*middle of its window.*Bouchard.*2022.*only just coming into its window.*open both/);
  N("…and the same when they aren't in it", "en", [asked], /I'd open Conterno Barbera.*2018 ?\..*Vosne Romanee.*2022.*only just/, [mine[3]]);
  N("…then the sauce", "en", [asked, "with bearnaise"], /I'd open Conterno Barbera.*acidity cuts through the butter sauce/);
  N("…then how cold", "en", [asked, "how cold should it be?"], /^Conterno Barbera.*16–18 °C/);
  N("in Danish", "da", ["Hvad skal jeg drikke til chateaubriand, min Bouchard Vosne eller min Conterno Barbera?"], /^Til chateaubriand ville jeg åbne Conterno/);
  N("in French", "fr", ["Avec un filet de boeuf, le Bouchard Vosne-Romanée ou le Conterno Barbera ?"], /^Avec le filet de bœuf, j'ouvrirais Conterno/);
  N("in German", "de", ["Soll ich den Bouchard Vosne oder den Conterno zum Rinderfilet öffnen?"], /würde ich Conterno/);
  N("the dish can outweigh it: white for the salmon", "da", ["skal jeg åbne Leflaive Chablis eller Lynch-Bages til laks?"], /^Til laks ville jeg åbne Leflaive.*Lynch-Bages.*Ikke det, retten kalder på/);
  N("with no dish, the one that's readiest", "en", ["should I open the Bouchard 2022 or the Conterno 2018 tonight?"], /^I'd open Conterno/);
  // one of each colour, by how many there are and how soon they close
  const cellar = [...mine.slice(1), W(6, "Louis Jadot", "Bourgogne Rouge", "", "Bourgogne", "Rød", "Pinot Noir", 2018, 1), W(7, "Roulot", "Meursault", "Meursault", "Bourgogne", "Hvid", "Chardonnay", 2015, 4), W(8, "Pierre Péters", "Les Chétillons", "", "Champagne", "Bobler", "Chardonnay", 2008, 3), W(9, "R. Renaudin", "L'Espiègle", "", "Champagne", "Bobler", "", 1998, 1), W(10, "Rousseau", "Clos St-Jacques", "Gevrey-Chambertin", "Bourgogne", "Rød", "Pinot Noir", 2024, 6)];
  const one = "which wine white red and champagne should i bring for new years? look at wines i have many off, stuff that might be getting too old and so on";
  N("one of each, as it was asked", "en", ["using all the knowledge you have from my allwine.dk project " + one], /^I'd bring these: Bubbles ?: Pierre Péters.*White ?: Roulot.*Red ?: Conterno Barbera.*Open soon at home.*Renaudin.*Leave these at home.*Rousseau/, cellar);
  N("…never one that's too young", "en", [one], /^(?!.*Rousseau.*Open soon)/, cellar);
  // your own score and how much there is from one producer count, and are said
  const scored = [W(2, "Florence Cholet", "Les Enseignères", "Puligny-Montrachet", "Bourgogne", "Hvid", "Chardonnay", 2022, 5), W(3, "Florence Cholet", "Bourgogne", "", "Bourgogne", "Hvid", "Chardonnay", 2022, 30), W(4, "Leflaive", "Puligny-Montrachet", "Puligny-Montrachet", "Bourgogne", "Hvid", "Chardonnay", 2012, 1), mine[1], W(5, "Vidal-Fleury", "Gigondas", "", "Rhône", "Rød", "Grenache", 2016, 6)]; scored[0].rating = 9; scored[4].rating = 3;
  N("…a 9 is brought, a 3 isn't, old white Burgundy gets a warning", "en", [one], /White ?: Florence Cholet Les Enseignères 2022.*you gave it 9\/10 · 35 bottles from this producer.*Red ?: Conterno.*Leflaive Puligny-Montrachet 2012.*oxidised/, scored);
  N("…in Danish", "da", ["hvilken hvidvin, rødvin og champagne skal jeg tage med til nytår? gerne nogle jeg har mange af eller som er ved at blive for gamle"], /^Jeg ville tage disse med: Bobler ?: Pierre Péters.*Hvid ?: Roulot.*Rød ?: Conterno/, cellar);
  N("…in French", "fr", ["quel blanc, quel rouge et quel champagne apporter pour le nouvel an ?"], /^J'apporterais ceux-ci : Bulles ?: Pierre Péters.*Blanc.*Rouge/, cellar);
  N("…in German", "de", ["Welchen Weißwein, Rotwein und Champagner soll ich zu Silvester mitbringen?"], /^Ich würde diese mitbringen: Schaumwein ?: Pierre Péters.*Weiß.*Rot/, cellar);
  N("…with no colours named", "da", ["hvad skal jeg tage med til nytår?"], /Bobler.*Hvid.*Rød/, cellar);
  N("…then another white", "da", ["hvad skal jeg tage med til nytår?", "en anden hvid"], /^Så en af disse: (Leflaive|Roulot)/, cellar);
  N("red or white is one bottle, not two", "da", ["rød eller hvid i aften?"], /^(?!Jeg ville åbne disse)/, cellar);
  N("how many red and white", "en", ["how many red and white wines do I have"], /You have 24 bottles/, cellar);
  // the kind of year, and entries that look wrong (tidy.js), with the page's own class lookup
  { require("../burgundy-vintages.js"); const T = require("../tidy.js"), BM = (require("../burgundy-match.js"), window.BURG_MATCH), vint = window.BURG_VINTAGES;
    const mk = (l, wines) => ctx(l, { wines, readiness: ready, window: win, vint, odd: w => T.odd(w, BM), turn: 1 }), K = (n, l, q, re, wines) => { const h = at26(() => text(S.chat(q, mk(l, wines)).html)); check("years: " + n, re.test(h), q + "  →  " + h.slice(0, 300)); };
    const lafon = W(20, "Comtes Lafon", "Champans", "Volnay", "Bourgogne", "Rød", "Pinot Noir", 2007, 1), ens = { ...scored[0], classification: "1er Cru" }, zil = W(21, "Zilliken", "Rausch", "Saarburg", "Mosel", "Hvid", "Chardonnay", 2015, 2), duj = { ...W(22, "Dujac", "Aux Combottes", "Gevrey-Chambertin", "Bourgogne", "Rød", "Pinot Noir", 2015, 1), classification: "1er Cru" }, all = [lafon, ens, zil, duj, mine[1]];
    K("a light year gains little by waiting", "en", "should I drink my Lafon Volnay 2007?", /Lafon Champans 2007.*2007: Light, pretty reds \(a year that gains little by waiting\)/, all);
    K("…and is the one to open", "en", "Lafon Volnay 2007 or Dujac Combottes 2015 with chateaubriand?", /^With chateaubriand I'd open Comtes Lafon.*Dujac.*rewards waiting/, all);
    K("a great year stays at home", "en", one, /Leave these at home.*Dujac Aux Combottes 2015.*rewards waiting/, all);
    K("what looks wrong in the cellar", "da", "er der fejl i min kælder?", /Enseignères 2022.*landsbyniveau.*Zilliken.*Chardonnay, men er normalt Riesling/, all);
    for (const [l, q] of [["en", "what looks wrong in my cellar?"], ["en", "clean up my cellar"], ["da", "ryd op i min kælder"]]) K("…asked another way", l, q, /Zilliken.*Riesling/, all);
    K("…or nothing", "en", "any mistakes in my cellar?", /^I see nothing odd/, [duj, mine[1]]);
    check("years: a Riesling entered as Chardonnay isn't called past its window", !/Zilliken[^•]*past its window/.test(at26(() => text(S.chat(one, mk("en", all)).html))), "");
    // the follow-ups of a real conversation: two years of one producer, a table of eight, a region, the whole cellar
    const big = [{ ...W(30, "Domaine des Comtes Lafon", "Clos des Chênes", "Volnay", "Bourgogne", "Rød", "Pinot Noir", 2002, 1), classification: "AOC", price: 1250 }, { ...W(31, "Domaine des Comtes Lafon", "Les Duresses", "Monthélie", "Bourgogne", "Rød", "Pinot Noir", 2010, 1), classification: "1er Cru", price: 505 },
      { ...W(32, "Florence Cholet", "Bourgogne Côte d'Or", "", "Bourgogne", "Hvid", "Chardonnay", 2023, 9), price: 235, rating: 8 }, { ...ens, price: 500 }, { ...W(33, "Ruinart", "Blanc de Blancs", "", "Champagne", "Bobler", "", "NV", 3), price: 600 }, { ...W(34, "Torelli", "Brachetto", "", "Piemonte", "Bobler", "Brachetto", 2025, 4), price: 120 },
      { ...mine[1], price: 350, rating: 8 }, { ...W(35, "Fritz Haag", "Juffer Spätlese", "Brauneberg", "Mosel", "Hvid", "Riesling", 2015, 2), price: 180 }, { ...W(36, "Egon Muller", "Scharzhofberger Spätlese", "Wiltingen", "Mosel", "Hvid", "Riesling", 2003, 1), price: 2000 }, { ...duj, price: 2500 }];
    const conv = (l, qs) => at26(() => { let m = {}, r; qs.forEach((q, i) => { r = S.chat(q, { ...mk(l, big), notes: { "Domaine des Comtes Lafon": ["legend", ""], Conterno: ["legend", ""], "Jacques Busin": ["solid", "Grower in the Verzenay grand cru."] }, ...m, turn: i + 1 }); m = { prev: r.asked || q, picked: !!r.picked, crit: r.crit || null, hist: [] }; }); return text(r.html); }), F = (n, l, qs, re) => { const h = conv(l, qs); check("follow-up: " + n, re.test(h), qs[qs.length - 1] + "  →  " + h.slice(0, 320)); };
    F("two years of one producer", "en", [one, "What about my 2002 and 2010 lafons?"], /^I'd open Domaine des Comtes Lafon.*Clos des Chênes 2002.*92\/100.*Entered as AOC, but the vineyard is premier cru.*Duresses 2010.*93\/100/);
    F("…in Danish", "da", ["hvad med mine Lafon 2002 og 2010?"], /^Jeg ville åbne Domaine des Comtes Lafon.*2002.*2010/);
    F("eight people and the price", "en", [one, "So what should I bring? Remember to also value prices lol. We are 8 people but it's mainly for me and my girl"], /^8 people get about 9 cl.*Bubbles ?: Ruinart.*600 kr.*White ?: Florence Cholet Bourgogne Côte d'Or 2023.*235 kr.*Red ?: Conterno.*350 kr.*1,185 kr/);
    F("…in Danish", "da", ["hvad skal jeg tage med til nytår? vi er 8 personer og prisen tæller"], /^8 personer får cirka 9 cl.*Ruinart/);
    F("a region, with what to do with each, and what can't wait", "en", [one, "You sure? You looked at all my wines? Nothing needs to be drunk soon and what about all my mosel"], /^Your Mosel, 3 bottles.*Egon Muller.*Fritz Haag.*(should be drunk by|Nothing)/);
    F("the collection", "en", ["You like my collection?"], /^32 bottles of 10 wines.*Bourgogne is 53 %.*best value.*Single-name exposure: Florence Cholet/);
    for (const [l, q] of [["da", "hvad synes du om min samling?"], ["fr", "que penses-tu de ma cave ?"], ["de", "Was hältst du von meiner Sammlung?"]]) F("the collection, " + l, l, [q], /^32 (flasker|bouteilles|Flaschen)/);
    // the bag, kept from one message to the next: locked in, found by price, swapped, taken out
    const nv = (row, p, n, c, gr, left, price, bought) => ({ ...W(row, p, n, c, "Champagne", "Bobler", gr, "NV", left), price, acquired: bought });
    big.splice(big.findIndex(w => w.producer === "Ruinart"), 1, nv(33, "Ruinart", "Blanc de Blancs", "", "Chardonnay", 3, 600, "2026-02-01"));
    big.push(nv(40, "G. Tribaut", "Blanc de Noirs", "Hautvillers", "Pinot Noir", 1, 400, "2017-07-01"), nv(41, "Jacques Busin", "Verzenay Grand Cru", "Verzenay", "", 1, 350, "2018-06-01"),
      { ...W(42, "Fritz Haag", "Juffer Sonnenuhr Auslese", "Brauneberg", "Mosel", "Hvid", "Riesling", 2018, 1), price: 137 }, { ...W(43, "Bouchard Pere et Fils", "Vosne-Romanée", "Vosne-Romanée", "Bourgogne", "Rød", "Pinot Noir", 2022, 5), price: 550, rating: 7 });
    Object.assign(big.find(w => w.producer === "Conterno"), { price: 525 });
    const start = "So what should I bring? We are 8 people but it's mainly for me and my girl", lock = "😘😘 Okay I'm taking a cholet Bourgogne blanc because why not and maybe also the 137kr mosel. And for red we do? And champagne I can bring a ruinart but maybe better with the NV that is getting old? Ruinart I bought this year I believe", trib = "I'm taking the Tribaut";
    F("locked in, one by its price, the old NV with a reserve", "en", [start, lock], /^Good, those are in.*Red ?: Domaine des Comtes Lafon.*Duresses 2010.*with you since 2018.*bought in 2026.*In the bag.*Busin.*350 kr.*Cholet.*235 kr.*Duresses 2010.*505 kr.*Dessert: Fritz Haag Juffer Sonnenuhr Auslese 2018.*137 kr.*reserve.*Ruinart.*600 kr.*1,227 kr.*1,827 kr/);
    F("a better old NV swapped in", "en", [start, trib, "What about my Jacques busin?"], /^Good shout: take Jacques Busin.*instead of G\. Tribaut.*grand cru village.*2018, against 2017.*350 kr.*400 kr.*In the bag.*Bubbles: Jacques Busin/);
    F("a young one stays home", "en", [start, "What about my Bouchard?"], /^I'd stay with Domaine des Comtes Lafon.*Bouchard.*best years ahead/);
    F("why the others stay home, and when to swap", "en", [start, lock, "OK so no conterno or Bouchard hehe"], /^No, they stay home.*Conterno.*real contender.*Bouchard.*too young.*Swap in Conterno.*tomato.*4 more at home.*1,227 kr/);
    F("taken out, the next one in", "en", [start, trib, "no Lafon"], /^Fine, out it goes.*Duresses 2010.*In the bag.*Red: (?!Domaine des Comtes)/);
    { const h = conv("en", [start, lock, "without the ruinart"]); check("follow-up: the reserve taken out, and a fresh NV isn't too young", /^Fine, out it goes/.test(h) && !/too young/.test(h) && !/In reserve/.test(h) && /1,227 kr/.test(h), h.slice(0, 300)); }
    F("the bag in Danish", "da", ["hvad skal jeg tage med til nytår? vi er 8", "jeg tager en Cholet Côte d'Or med og måske moselen til 137 kr. hvad med rød? og ruinart eller den gamle champagne?", "hvad med min Busin?"], /Busin.*er allerede i tasken.*Dessert: Fritz Haag.*I reserve/);
    F("the bag in French", "fr", ["quel vin blanc, rouge et champagne apporter ? nous sommes 8", "je prends le Tribaut", "et mon Busin ?"], /^Bonne idée : prenez Jacques Busin.*Dans le sac/);
    F("the bag in German", "de", ["welchen Weißwein, Rotwein und Champagner soll ich mitbringen? wir sind 8", "ich nehme den Tribaut", "was ist mit meinem Busin?"], /^Gute Idee: Jacques Busin.*In der Tasche/);
    check("'un blanc' is a white wine, not Ugni Blanc", ["un blanc", "vin blanc", "du blanc"].every(w => !S.findEntities(w, window.BURG).length) && S.findEntities("ugni blanc", window.BURG).length === 1);
    check("everyday words aren't places", ["prices", "i morgen", "market", "grill"].every(w => !S.findEntities(w, window.BURG).length));
    // which bottle, for whom, tonight (sommelier-evening.js): the table, the price, the risk, the food, and the next message
    const E = (n, l, qs, re) => { const h = conv(l, qs); check("evening: " + n, re.test(h), qs[qs.length - 1] + "  →  " + h.slice(0, 900)); };
    big.push({ ...W(50, "Domaine Leflaive", "Puligny-Montrachet", "Puligny-Montrachet", "Bourgogne", "Hvid", "Chardonnay", 2012, 1), price: 900 }, { ...W(51, "Baron X", "Rouge", "", "Languedoc-Roussillon", "Rød", "Syrah", 2024, 2), price: 60 }, { ...W(52, "Moillard", "Aligoté", "", "Bourgogne", "Hvid", "Aligoté", 2024, 3), price: 120, rating: 3, source: "Gave fra Mortensen" });
    E("white for five: many of it, liked, sensibly priced", "en", ["white for friday, 5 of us"], /^I'd open Florence Cholet Bourgogne Côte d'Or 2023.*you gave it 8\/10.*Going by: white · 5 people/);
    E("…nicer", "en", ["white for friday, 5 of us", "something nicer, they know wine"], /^I'd open (?!Florence Cholet Bourgogne).*from 294 kr\. up/);
    E("…and back to the first", "en", ["white for friday, 5 of us", "something nicer, they know wine", "ok too much, back to the first"], /^Back to the first one, then\. I'd open Florence Cholet Bourgogne Côte d'Or 2023/);
    E("not that one", "en", ["white for friday, 5 of us", "not that one"], /^I'd open (?!Florence Cholet Bourgogne)/);
    E("written as on a phone, in Danish", "da", ["hva sku vi åbne af hvid i aften, vi er 5 pers, ikk for dyrt"], /^Jeg ville åbne Florence Cholet/);
    E("…in French", "fr", ["un blanc pour ce soir, nous sommes 5"], /^J'ouvrirais Florence Cholet.*votre note : 8\/10/);
    E("…in German", "de", ["Weißwein für heute Abend, wir sind 5"], /^Ich würde Florence Cholet.*öffnen/);
    E("midnight for ten: the fresh NV, two of them, never the old one", "da", ["bobler til midnat vi er 10"], /^Jeg ville åbne Ruinart.*(?!Tribaut)/);
    E("the pot gets the cheapest sound red", "en", ["something for the sauce"], /^For the pot: Baron X.*Taste it first/);
    E("a gift isn't a gamble, and keeps to the price", "en", ["a gift for my boss, red, max 600"], /^As a gift: Bouchard Pere et Fils.*550 kr/);
    E("an old white Burgundy comes with a spare", "en", ["what about the leflaive, still ok?"], /Domaine Leflaive.*It may be tired, so keep/);
    E("too young, with enough to try one", "en", ["can i drink the bouchard now or wait"], /^I'd wait with Bouchard.*still young.*With 5 left you can open one/);
    E("one precious bottle isn't for six", "en", ["what about the egon", "for 6 people?"], /^I'd keep Egon Muller.*for a smaller table.*13 cl each.*I'd open Fritz Haag/);
    E("…but is for two", "en", ["what about the egon", "for 6 people?", "nah just us two then"], /^Then Egon Muller.*is a good choice/);
    E("oysters and one of your producers", "da", ["hvilken cholet til østers"], /^Jeg ville åbne Florence Cholet/);
    E("spicy food gets the off-dry Riesling, the cheaper first", "da", ["thai takeaway hvad passer"], /klar nu ?: Fritz Haag Juffer Spätlese/);
    E("what's getting old", "da", ["hva er ved at blive for gammelt"], /^Drik disse nu.*Tribaut/);
    E("a wine you marked 3 isn't for guests, whatever it costs", "en", ["cheap white for 5 people"], /^(?!.*Moillard)/);
    E("the person it came from doesn't get it back", "da", ["en hvid til mortensen, vi er 3"], /^Jeg har udeladt det, der kom fra Mortensen/);
    E("someone who doesn't drink white", "en", ["chicken for 4 people tonight", "my mum doesn't drink white"], /^I'd open (Domaine des Comtes|Conterno|Bouchard)/);
    E("where it is, after a pick", "en", ["white for friday, 5 of us", "where is it?"], /^Florence Cholet Bourgogne Côte d'Or 2023/);
    E("eight at the table keeps the trio", "da", ["skal have rød hvid og bobler med til nytår", "vi er 8 og prisen tæller lidt lol"], /^8 personer får cirka 9 cl.*Bobler.*Hvid.*Rød/);
    E("…and something for the cake goes in the bag", "da", ["skal have rød hvid og bobler med til nytår", "vi er 8 og prisen tæller lidt lol", "ok og noget til kagen"], /^Jeg ville åbne (Torelli Brachetto|Fritz Haag Juffer Sonnenuhr Auslese).*I tasken.*Bobler ?: Jacques Busin.*Hvid.*Dessert ?: (Torelli|Fritz Haag).*I reserve.*Ruinart/);
    // what isn't an evening stays with the answers it had
    for (const [l, q, re] of [["en", "what is a dry white wine?", /^I'd open/], ["en", "is 2005 a good year for red burgundy?", /^I'd open/], ["en", "best vintages for red burgundy", /^I'd open/], ["en", "how cold should a white be?", /^I'd open/], ["da", "hvad er en billig rødvin i supermarkedet?", /^Jeg ville åbne/], ["en", "how many bottles do I need for 10 people?", /^I'd open/]])
      { const h = conv(l, [l === "da" ? "hvid til fredag, vi er 5" : "white for friday, 5 of us", q]); check("evening: not taken for one: " + q, !re.test(h), h.slice(0, 200)); }
    // entries: a colour, a date and a village that a real cellar had wrong (or right)
    const o = (x) => T.odd({ producer: "X", commune: "", classification: "", vintage: 2020, ...x }, BM) || {};
    check("odd: a white grape on a red wine", o({ name: "Hautes-Côtes de Nuits Blanc", region: "Bourgogne", style: "Rød", grape: "Chardonnay" }).color === "Hvid");
    check("odd: …but Côte-Rôtie may have Viognier", !o({ name: "Côte-Rôtie", region: "Rhône", style: "Rød", grape: "Viognier" }).color);
    check("odd: bought before it was made", o({ name: "Sancerre", region: "Loire", style: "Hvid", grape: "Sauvignon Blanc", vintage: 2022, acquired: "2018-06-01" }).bought === 2018 && !o({ name: "Sancerre", region: "Loire", style: "Hvid", grape: "Sauvignon Blanc", vintage: 2022, acquired: "2023-06-01" }).bought);
    check("odd: a village misspelt isn't its vineyard", !o({ name: "Nuit-Saint-Georges", commune: "Nuits-Saint-Georges", region: "Bourgogne", style: "Rød", grape: "Pinot Noir", classification: "AOC" }).cls);
    const cls = (name, commune) => o({ name, commune, region: "Bourgogne", style: "Rød", grape: "Pinot Noir", classification: "AOC" }).cls;
    for (const [n, c] of [["La Combe d'Orveau", "Chambolle-Musigny"], ["Les Damodes", "Nuits-Saint-Georges"], ["Monts Luisants", "Morey-Saint-Denis"]]) check("odd: AOC may be right where only part is premier cru: " + n, !cls(n, c), String(cls(n, c)));
    for (const [n, c] of [["Clos des Chênes", "Volnay"], ["Clos des Réas", "Vosne-Romanée"], ["Les Amoureuses", "Chambolle-Musigny"], ["Les Vaucrains", "Nuits-Saint-Georges"]]) check("odd: …but not where all of it is: " + n, cls(n, c) === "1er", String(cls(n, c)));
    const bad = []; for (const a of require("../wine-kb.js").apps) for (const g of a.wines) for (const c of g.cols) if ({ r: 1, w: 1 }[c]) for (const gr of g.grapes) if (T.odd({ name: a.n, commune: "", region: a.region, style: c === "r" ? "Rød" : "Hvid", grape: gr, classification: "" }, BM)) bad.push(a.n + " " + gr);
    check("years: no appellation's own grape is called odd", !bad.length, bad.join(", ")); }
  N("places in general aren't bottles", "en", ["difference between Barolo and Barbaresco"], /Barolo is an appellation.*Barbaresco is an appellation/);
  N("nor is a question of where they are", "en", ["where is my Bouchard and my Conterno"], /^(?!.*I'd open)/);
}

// ── drinking windows (app.js): estimated from the commune and the name too, not only the region ──
{ const src = require("fs").readFileSync(path.join(__dirname, "..", "app.js"), "utf8"), a = src.indexOf("const KEEPS"), b = src.indexOf("// The window in effect");
  const win = new Function("PRODUCER_NOTES", src.match(/const normName = .*\n/)[0] + src.slice(a, b) + "return defaultWindow")({});
  const w = (name, commune, region, style, vintage, grape = "", classification = "", producer = "X") => { const d = win({ producer, name, commune, region, style, vintage, grape, classification }); return d ? [d.from - vintage, d.to - vintage] : null; };
  const at = (n, got, lo, hi) => check("window: " + n, got && got[0] >= lo[0] && got[0] <= lo[1] && got[1] >= hi[0] && got[1] <= hi[1], JSON.stringify(got));
  at("Pauillac, known only from its commune", w("", "Pauillac", "Bordeaux", "Rød", 2005), [5, 10], [28, 32]);
  at("Sauternes isn't a dry white", w("", "Sauternes", "Bordeaux", "Hvid", 2009), [5, 10], [40, 60]);
  at("Vouvray isn't a generic white", w("Le Mont Sec", "Vouvray", "Loire", "Hvid", 2018), [2, 5], [20, 30]);
  at("Hermitage by its commune", w("Hermitage", "Hermitage", "Rhône", "Rød", 2011), [5, 10], [25, 32]);
  at("…Crozes-Hermitage is not Hermitage", w("Crozes-Hermitage", "", "Rhône", "Rød", 2018), [2, 5], [8, 16]);
  at("Ventoux is drunk young", w("Ventoux", "", "Rhône", "Rød", 2016), [0, 3], [4, 10]);
  at("Dolcetto isn't Barolo", w("Dolcetto d'Alba", "", "Piemonte", "Rød", 2022), [0, 2], [3, 7]);
  at("…Barolo is", w("Barolo Francia", "", "Piemonte", "Rød", 2010), [5, 10], [28, 35]);
  at("a plain Bourgogne isn't a village wine", w("Bourgogne Rouge", "", "Bourgogne", "Rød", 2020), [1, 3], [6, 11]);
  at("…Meursault with 'Bourgogne' as region still is", w("Meursault", "Meursault", "Bourgogne", "Hvid", 2015), [1, 4], [10, 16]);
  at("a grand cru keeps its own", w("Clos de la Roche", "Morey-Saint-Denis", "Bourgogne", "Rød", 2014, "", "Grand Cru"), [7, 9], [35, 45]);
  at("Kabinett in the name", w("Scharzhofberger Kabinett", "Wiltingen", "Mosel", "Hvid", 2019, "Riesling"), [1, 3], [14, 20]);
  at("a Spätburgunder isn't a Riesling", w("Spätburgunder", "", "Pfalz", "Rød", 2018, "Pinot Noir"), [1, 4], [8, 15]);
  at("Prosecco isn't vintage Champagne", w("Prosecco", "", "Veneto", "Bobler", 2023), [0, 1], [2, 4]);
  at("…a prestige Champagne keeps for decades", w("La Grande Année", "", "Champagne", "Bobler", 2014), [3, 6], [25, 40]);
  at("a small grower's vintage Champagne doesn't, grand cru village or not", w("Supreme vintage", "", "Champagne", "Bobler", 2012, "", "Grand Cru"), [3, 5], [15, 22]);
}

const n = results.filter(Boolean).length;
console.log(`\n${n}/${results.length} passed`);
process.exit(n === results.length ? 0 : 1);
