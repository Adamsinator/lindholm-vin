// The sommelier's judgement: which bottle, for whom, tonight. Rules only (no AI, nothing leaves the page).
// sommelier.js reads the question and knows the wines; this file weighs the bottles. What was said comes first, then the
// risk that a bottle is dead, then the size of the table and the price, whether it's ready, the food, and last how many are
// left and what you thought of it. The years are rules of thumb: when a wine tends to be at its best, a narrower thing than
// the drinking window (how long it can be kept). K is what it borrows from sommelier.js.
(function (root) {
"use strict";
const T = {
  pick: ["I'd open {0}.", "Jeg ville åbne {0}.", "J'ouvrirais {0}.", "Ich würde {0} öffnen."],
  pickCook: ["For the pot: {0}.", "Til gryden: {0}.", "Pour la cuisine : {0}.", "Für den Topf: {0}."],
  pickGift: ["As a gift: {0}.", "Som gave: {0}.", "À offrir : {0}.", "Als Geschenk: {0}."],
  or: ["Next choice: {0}", "Næste valg: {0}", "Autre choix : {0}", "Nächste Wahl: {0}"],
  best: ["at its best about {0}–{1}", "bedst omkring {0}–{1}", "à son mieux vers {0}–{1}", "am besten etwa {0}–{1}"],
  late: ["past its best years (about {0}–{1}), so drink it now", "forbi sine bedste år (cirka {0}–{1}), så drik den nu", "ses meilleures années (vers {0}–{1}) sont passées, à boire maintenant", "die besten Jahre (etwa {0}–{1}) sind vorbei, also jetzt trinken"],
  early: ["still young: best from about {0}", "stadig ung: bedst fra omkring {0}", "encore jeune : à son mieux dès {0} environ", "noch jung: am besten ab etwa {0}"],
  rated: ["you gave it {0}/10", "du gav den {0}/10", "votre note : {0}/10", "Ihre Note: {0}/10"],
  ratedP: ["you've given this producer {0}/10 on average", "du har i snit givet producenten {0}/10", "vous notez ce producteur {0}/10 en moyenne", "Sie geben diesem Erzeuger im Schnitt {0}/10"],
  goes: ["suits {0}", "passer til {0}", "va avec {0}", "passt zu {0}"],
  kr: ["{0}", "{0}", "{0}", "{0}"],
  people: ["{0} people", "{0} personer", "{0} personnes", "{0} Personen"], max: ["up to {0} a bottle", "op til {0} pr. flaske", "jusqu'à {0} la bouteille", "bis {0} pro Flasche"],
  min: ["from {0} up", "fra {0} og op", "à partir de {0}", "ab {0}"], reckon: ["Going by: {0}", "Jeg går ud fra: {0}", "Je pars sur : {0}", "Annahme: {0}"],
  bring: ["{0} bottles for {1}: that's about {2} cl each.", "{0} flasker til {1}: det er cirka {2} cl til hver.", "{0} bouteilles pour {1} : environ {2} cl chacun.", "{0} Flaschen für {1}: etwa {2} cl pro Kopf."],
  short: ["You have {0} of it, about {1} cl each for {2}, so put something else beside it.", "Du har {0} af den, cirka {1} cl til hver ved {2}, så stil noget andet ved siden af.", "Vous en avez {0}, soit environ {1} cl chacun à {2} : prévoyez autre chose à côté.", "Davon haben Sie {0}, bei {2} etwa {1} cl pro Kopf, also noch etwas danebenstellen."],
  risk: ["It may be tired, so keep {0} ready as well.", "Den kan være træt, så hav også {0} klar.", "Il peut être fatigué : gardez aussi {0} sous la main.", "Er kann müde sein, also auch {0} bereithalten."],
  risk0: ["It may be tired, so have something else ready as well.", "Den kan være træt, så hav også noget andet klar.", "Il peut être fatigué : prévoyez autre chose.", "Er kann müde sein, also noch etwas anderes bereithalten."],
  cook: ["Taste it first: tired is fine in a sauce, corked or vinegary isn't.", "Smag på den først: træt er fint i en sauce, prop eller eddike er ikke.", "Goûtez-le d'abord : fatigué, ça va dans une sauce ; bouchonné ou vinaigré, non.", "Zuerst probieren: Müde geht in der Sauce, Kork oder Essig nicht."],
  giftWait: ["Tell them to give it until about {0}.", "Sig, at den gerne må ligge til omkring {0}.", "Dites-leur d'attendre {0} environ.", "Sagen Sie dazu, dass er bis etwa {0} liegen darf."],
  old: ["Stand it up the day before, open it just before serving and pour gently.", "Stil den op dagen før, åbn den lige før servering, og skænk forsigtigt.", "Mettez-le debout la veille, ouvrez-le juste avant de servir et versez doucement.", "Am Vortag aufstellen, kurz vor dem Servieren öffnen und vorsichtig einschenken."],
  dry: ["It may still taste drier than the cake: an Auslese is sweet, but cake is sweeter.", "Den kan stadig smage tørrere end kagen: en Auslese er sød, men kage er sødere.", "Il peut encore paraître plus sec que le gâteau : un Auslese est doux, le gâteau l'est davantage.", "Er kann neben dem Kuchen trockener wirken: Eine Auslese ist süß, Kuchen ist süßer."],
  yes: ["Yes, {0} is ready.", "Ja, {0} er klar.", "Oui, {0} est prêt.", "Ja, {0} ist so weit."], wait: ["I'd wait with {0}.", "Jeg ville vente med {0}.", "J'attendrais pour {0}.", "Mit {0} würde ich warten."],
  now: ["Open {0} soon.", "Åbn {0} snart.", "Ouvrez {0} bientôt.", "{0} bald öffnen."], dead: ["Probably past it, but open {0} now and see.", "Nok over toppen, men åbn {0} nu og se.", "Sans doute passé, mais ouvrez {0} maintenant pour voir.", "Wohl über den Punkt, aber {0} jetzt öffnen und sehen."],
  test: ["With {0} left you can open one now to see how it's coming along.", "Med {0} tilbage kan du godt åbne én nu og se, hvor den er.", "Avec {0} restantes, vous pouvez en ouvrir une pour voir où il en est.", "Bei {0} Flaschen können Sie jetzt eine öffnen und nachsehen."],
  first: ["If the first is tired or flat, don't pour the rest for guests.", "Er den første træt eller flad, så servér ikke resten for gæster.", "Si la première est fatiguée ou plate, ne servez pas les autres à des invités.", "Ist die erste müde oder schal, die übrigen nicht Gästen einschenken."],
  soonish: ["It's drinkable, but early in its best years, and it's your only one.", "Den kan drikkes, men det er tidligt i dens bedste år, og det er din eneste.", "Il se boit, mais c'est tôt dans ses meilleures années, et c'est votre seule bouteille.", "Trinkbar, aber früh in seinen besten Jahren, und es ist Ihre einzige."],
  small: ["I'd keep {0} for a smaller table: it's your only one, and {1} people get about {2} cl each.", "Jeg ville gemme {0} til et mindre selskab: det er din eneste, og {1} personer får cirka {2} cl hver.", "Je garderais {0} pour une table plus petite : c'est votre seule bouteille, et à {1} cela fait environ {2} cl chacun.", "Ich würde {0} für eine kleinere Runde aufheben: Es ist Ihre einzige, und bei {1} sind es etwa {2} cl pro Kopf."],
  fine: ["Then {0} is a good choice.", "Så er {0} et godt valg.", "Alors {0} est un bon choix.", "Dann ist {0} eine gute Wahl."], keep: ["Then keep {0}.", "Så gem {0}.", "Alors gardez {0}.", "Dann {0} aufheben."],
  from: ["I left out what came from {0}: no surprise there.", "Jeg har udeladt det, der kom fra {0}: det er ingen overraskelse.", "J'ai écarté ce qui vient de {0} : ce ne serait pas une surprise.", "Was von {0} kam, habe ich weggelassen: Das wäre keine Überraschung."],
  back: ["Back to the first one, then.", "Så tilbage til den første.", "On revient donc au premier.", "Dann zurück zum ersten."], none: ["Nothing ready in your cellar fits all of that.", "Intet klart i din kælder passer på det hele.", "Rien de prêt dans votre cave ne correspond à tout cela.", "Nichts Trinkreifes im Keller passt zu alldem."],
  soonA: ["Drink these now, they're past their best or close to it:", "Drik disse nu, de er forbi toppen eller tæt på:", "À boire maintenant, passés ou presque :", "Jetzt trinken, über den Höhepunkt oder kurz davor:"], soonB: ["Worth more, and closing. Pick an evening for these soon:", "Mere værd og ved at lukke. Find snart en aften til disse:", "Plus précieux, et sur le déclin. Choisissez-leur vite une soirée :", "Wertvoller und bald am Ende. Dafür bald einen Abend finden:"],
};
const L = ["en", "da", "fr", "de"];
// how it's written on a phone: "hva sku vi åbne", "for 6 ppl", "good w cake"
const SLANG = [[/\b(hva|hvd)\b/gi, "hvad"], [/\bikk?\b/gi, "ikke"], [/\bsku\b/gi, "skulle"], [/\bska\b/gi, "skal"], [/\bku\b/gi, "kunne"], [/\bnoet\b/gi, "noget"], [/\bistedet\b/gi, "i stedet"], [/\bppl\b/gi, "people"], [/\bpers\b\.?/gi, "personer"], [/\b(gf|bf)\b/gi, m => ({ gf: "girlfriend", bf: "boyfriend" })[m.toLowerCase()]], [/\bw\/?\s(?=[a-zæøå])/gi, "with "], [/\bwhats\b/gi, "what's"], [/\btmrw\b/gi, "tomorrow"]];
const DANISH = /[æøå]|\b(hva|hvad|vi|og|til|ikke?|ska|sku|ku|min|mit|mine|noget|jeg|er|det)\b/i, MER = [/\bmer\b/gi, "mere"];
const plain = (q, lang) => { let s = String(q || ""); if (!DANISH.test(s) && lang !== "da") return SLANG.slice(7).reduce((a, [re, v]) => a.replace(re, v), s); return SLANG.concat([MER]).reduce((a, [re, v]) => a.replace(re, v), s); };

const make = K => {
  const { norm, left, hasW, foodOf, styleOk, notesTier, wordsOf, alike, esc, state, nameOf, kroner, isNV, boughtY } = K;
  const say = (lang, k, ...a) => T[k][Math.max(0, L.indexOf(lang))].replace(/\{(\d)\}/g, (_, i) => a[i]);
  // Brachetto and Moscato d'Asti are sweet too: for the cake, not for the toast at midnight
  const sweet = w => K.sweet(w) || /\b(brachetto|moscato|asti)\b/.test(norm([w.name, w.commune, w.grape].join(" "))) && !/\b(secco|dry|sec)\b/.test(norm(w.name));
  const year = () => new Date().getFullYear(), price = w => Number(w.price) || Number(w.value) || 0, vint = w => Number(w.vintage) || 0, cl = n => Math.round(75 / n);
  const p = s => `<p>${s}</p>`, ul = l => l.length ? `<ul>${l.map(x => `<li>${x}</li>`).join("")}</ul>` : "";

  // ── when it's at its best ──
  function peak(ctx, w0) {
    const win = ctx.window ? ctx.window(w0) : null; if (w0.drinkFrom != null || w0.drinkTo != null) return win && win.from != null && win.to != null ? { from: win.from, to: win.to } : null;
    const w = ctx.fix ? ctx.fix(w0) : w0, v = vint(w), reg = norm(w.region), t = norm([w.commune, w.name, w.region, w.classification].join(" ")), g = norm(w.grape), c = norm(w.classification), at = (a, b) => ({ from: v + a, to: v + b });
    if (isNV(w)) { const b = boughtY(w); return b ? { from: b, to: b + 5 } : null; }
    if (!v) return null;
    if (/\b(brachetto|moscato d asti|asti)\b/.test(t + " " + g)) return at(0, 3);
    if (w.style === "Bobler") return reg === "champagne" ? at(6, win && win.to - win.from > 20 ? 26 : 20) : win && { from: win.from, to: win.to };
    if (w.style === "Rosé") return at(0, 2);
    const grand = /\bgrand cru\b/.test(c) || c === "gc", prem = /\b(1|1er|premier)\b/.test(c), burg = /^(bourgogne|chablis)$/.test(reg);
    if (burg && w.style === "Hvid") return /\bmacon\b/.test(t) ? at(1, 4) : grand ? at(6, 15) : prem ? at(4, 11) : /^(bourgogne|coteaux bourguignons)/.test(norm(w.commune) || norm(w.name)) || /\bhautes cotes\b/.test(t) ? at(1, 6) : at(3, 9);
    if (burg && w.style === "Rød") { const lv = grand ? 4 : prem ? 3 : /\bhautes cotes\b/.test(t) ? 1 : /^(bourgogne|coteaux bourguignons)/.test(norm(w.commune) || norm(w.name)) ? 0 : 2; return [[2, 8], [3, 11], [5, 16], [8, 22], [12, 30]].map(a => at(...a))[lv === 2 && price(w) > 1500 ? 3 : lv]; }
    if (/^(mosel|saar|ruwer|rheingau|nahe)$/.test(reg)) { const x = notesTier(ctx, w) >= .8 ? 5 : 0; return /auslese|eiswein/.test(t) ? at(8, 30 + x) : /spatlese/.test(t) ? at(5, 25 + x) : at(3, 20 + x); }
    if (/\bbarolo\b/.test(t)) return at(10, 25); if (/\bbarbaresco\b/.test(t)) return at(8, 20); if (/\bbarbera\b/.test(t + " " + g)) return at(3, 10);
    if (w.style === "Rød" && price(w) > 0 && price(w) <= 150 && !grand && !prem && !/\b(reserva|riserva|gran)\b/.test(t)) return at(1, 7);
    if (!win || win.from == null || win.to == null) return null; const n = win.to - win.from; // else the first half or so of its window
    return { from: Math.round(win.from + n * .1), to: Math.round(win.from + n * (n <= 9 ? .75 : .6)) };
  }
  // young, ready, late (past its best, still in its window) or past; and whether the bottle itself is a gamble
  function shape(ctx, w) {
    const Y = year(), pk = peak(ctx, w), st = state(ctx, w), own = w.drinkFrom != null || w.drinkTo != null, k = own || !pk ? (st === "now" ? "ready" : st) : Y < pk.from ? "young" : Y <= pk.to ? "ready" : st === "past" || Y > pk.to + 8 ? "past" : "late";
    const risk = k === "past" || (isNV(w) && boughtY(w) > 0 && Y - boughtY(w) > 7) || (w.style === "Bobler" && vint(w) > 0 && Y - vint(w) >= 20) || (w.style === "Hvid" && norm(w.region) === "bourgogne" && vint(w) > 0 && Y - vint(w) >= 10);
    return { pk, k, risk, used: pk && pk.to > pk.from ? Math.min(1, Math.max(0, (Y - pk.from) / (pk.to - pk.from))) : .4, early: pk ? Math.max(0, pk.from - Y) : 0, over: pk ? Math.max(0, Y - pk.to) : 0 };
  }
  // ── the food ──
  const RED = new Set(["pinot noir", "cabernet sauvignon", "syrah", "merlot", "nebbiolo", "gamay", "grenache", "sangiovese"]);
  function fit(dish, w) {
    if (!dish) return .5; const m = dish.match, g = String(w.grape || "").split(/,\s*|\s+og\s+|\s*&\s*/).map(norm), gs = (m.g || []).map(norm), i = gs.findIndex(x => g.some(y => y.includes(x)));
    if (m.s === "D") return sweet(w) ? 1 : 0; const keys = dish.keys || [], isF = k => keys.includes(k);
    if (isF("cheese") ? false : sweet(w)) return .1;
    const semi = /\b(spatlese|kabinett|demi sec|halbtrocken|feinherb)\b/.test(norm([w.name, w.classification].join(" "))) || norm(w.region) === "mosel";
    if (isF("thai")) return semi && w.style === "Hvid" ? 1 : gs.includes(norm(w.grape)) ? .8 : .15; if (semi) return isF("sushi") ? .7 : .3;
    if (isF("oysters")) return w.style === "Bobler" ? .75 : w.style !== "Hvid" ? 0 : /\bchablis\b/.test(norm([w.region, w.commune, w.name].join(" "))) ? 1 : Math.max(.3, (i >= 0 ? .95 : .6) - Math.max(0, year() - vint(w) - 2) * .06);
    const want = m.s || "", redDish = want === "R" || !want && gs.slice(0, 1).some(x => RED.has(x)); if (w.style === "Bobler") return (m.r || []).includes("Champagne") ? .7 : .2;
    if (want && !styleOk(want, w)) return i >= 0 && w.style !== "Bobler" ? .75 : .05; if (!want && redDish && w.style !== "Rød" && i < 0) return .2;
    return i >= 0 ? 1 - Math.min(.2, i * .05) : (m.r || []).includes(w.region) ? .8 : .45;
  }
  // ── what you thought of it: this wine's own mark, else the producer's average at half weight ──
  const marks = (ctx, w) => { const own = Number(w.rating) || 0; if (own) return { own, v: (own - 5) / 5 }; const l = (ctx.wines || []).filter(x => Number(x.rating) > 0 && norm(x.producer) === norm(w.producer)); if (!l.length) return { v: .25 }; const a = l.reduce((s, x) => s + Number(x.rating), 0) / l.length; return { avg: Math.round(a * 10) / 10, v: .15 + (a - 5) / 10 }; };
  function weigh(ctx, w, e) {
    const s = shape(ctx, w), n = e.n || 0, pr = price(w) || 300, one = left(w) === 1, need = n >= 7 ? Math.ceil(n / 8) : 1;
    const ready = { ready: 3, late: s.over <= 3 ? 2.2 : 1.4, young: 2.2 - Math.min(3, s.early * .7), past: -1.2 }[s.k] ?? 1.5;
    const cost = e.nice ? -.25 : e.cheap ? n >= 7 ? .9 : .55 : n >= 7 ? .6 : n >= 5 ? .5 : n >= 3 ? .3 : n ? .12 : .3;
    return ready + fit(e.dish, w) * (e.dish ? n >= 10 ? 1.2 : 3 : 0) + s.used * (e.midnight ? 0 : .8) + marks(ctx, w).v * 2 + Math.min(left(w), 5) / 5 * (e.nice ? .4 : 1) + notesTier(ctx, w) * (e.nice ? .6 : .3) - Math.log2(Math.max(e.cheap ? 100 : 250, pr) / 200) * cost
      - (one && pr > 600 ? n >= 5 ? 1.2 : n ? 0 : .5 : 0) - (s.risk ? e.midnight || n >= 7 ? 3 : .7 : 0) - (left(w) < need ? .6 : 0) + (e.fun ? odd(w) + (s.risk ? .7 : 0) : 0) + (e.cheap || n > 6 ? 0 : cru(ctx.fix ? ctx.fix(w) : w) * (e.dish || e.nice ? 1 : .4)) + (e.cream && w.style === "Hvid" ? .5 : 0);
  }
  // off the beaten track: a grower's special club, an old champagne, a grape or place you have little of
  const cru = w => { const c = norm(w.classification); return /\bgrand cru\b/.test(c) ? .8 : /\b(1|1er|premier) cru\b/.test(c) ? .5 : 0; };
  const odd = w => (/\bspecial club\b/.test(norm(w.name)) ? 1.6 : 0) + (w.style === "Bobler" && vint(w) && year() - vint(w) >= 12 ? 1 : 0) + (/\b(pinot noir|chardonnay)\b/.test(norm(w.grape)) && norm(w.region) === "bourgogne" ? 0 : .5);
  const rank = (ctx, e) => { const m = new Map(), f = w => { if (!m.has(w)) m.set(w, weigh(ctx, w, e)); return m.get(w); }; return (a, b) => f(b) - f(a) || vint(a) - vint(b) || price(a) - price(b); };

  // ── reading the question ──
  const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, to: 2, tre: 3, fire: 4, fem: 5, seks: 6, syv: 7, otte: 8, ni: 9, ti: 10, tolv: 12, deux: 2, trois: 3, quatre: 4, cinq: 5, huit: 8, neuf: 9, dix: 10, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 }, num = x => Number(x) || NUMW[x] || 0;
  const PEOPLE = / (\w+) (?:people|persons|guests|of us|personer|mennesker|mand|gaester|personnes|invites|personen|leute|gaste|gasten) /, WEARE = / (?:we are|we re|there are|vi er|vi bliver|nous sommes|on est|wir sind) (?:kun |only |just |nur )?(\w+) /, TWO = / (just us two|us two|two of us|for two|bare os(?: to)?|os to|til to|kun os|me and my \w+|for me and my \w+|mig og min \w+|min kaereste og (?:mig|jeg)|a deux|nous deux|zu zweit|uns (?:beide|zwei)|date night) /;
  const MIDDLE = / (not (?:too|that) (?:expensive|pricey)|ikke (?:for|saa|sa) dyrt?\w*|(?:prisen|price) (?:taeller|counts|matters)|pas trop cher\w*|nicht zu teuer) /;
  const CHEAP = / (cheap|inexpensive|not (?:too|that) (?:expensive|pricey)|billig\w*|ikke (?:for|saa|sa) dyrt?\w*|(?:prisen|price) (?:taeller|counts|matters)|pas (?:trop )?cher\w*|bon marche|gunstig\w*|preiswert\w*|nicht (?:zu )?teuer) /, NICE = / (nicer|nicest|(?:my |min |mit )?(?:very )?best(?: \w+)? for|bedste(?: \w+)? til|something (?:nice|special|fancy)|special occasion|treat|splurge|they know wine|wine people|(?:ma|maa) (?:godt|gerne) koste\w*|noget (?:laekkert|saerligt|fint|finere|godt)|finere|bedre|flottere|kender vin|vinkendere|fancier|finer|better|arsdag|jubilaeum|bryllupsdag|anniversary|birthday|fodselsdag|mieux|special|anniversaire|besonderes|besser\w*|jahrestag) /;
  const GIFT = / (gave til|en gave|som gave|vaertindegave|gaveide|gift|a present|cadeau|geschenk|mitbringsel) /, COOK = / (sovs|sovsen|saucen|the sauce|cook with|cooking|for cooking|madlavning|til gryden|koge med|pour cuisiner|pour la sauce|zum kochen|fur die sauce) /, MIDNIGHT = / (midnat|midnight|minuit|mitternacht|toast|kl 12) /;
  const FUN = / (sjov\w*|anderledes|skaev\w*|spaendende|usaedvanlig\w*|smagt alt|overrask\w*|fun|unusual|quirky|interesting|surprise|tried everything|had everything|original|insolite|surprenant|ausgefallen\w*|ungewohnlich\w*) /;
  const BACK = / (back to the first|the first one|first one again|tilbage til (?:den|det) forste|den forste igen|tag den forste|(?:le|au) premier|zuruck zum ersten|den ersten) /, SAVE = / (save it|keep it|hold on to it|gemme (?:den|dem)|gem den|beholde den|le garder|la garder|aufheben|behalten) /, MUCH = / (too much|for meget|for dyrt?|too expensive|trop cher|zu teuer) /;
  const NOTDRINK = / (?:ikke|not|no|doesn t (?:drink|like)|don t (?:drink|like|want)|drikker ikke|kan ikke lide|pas de|n aime pas(?: le)?|kein\w*|mag keinen?) (?:\w+ )?(hvid\w*|white\w*|rod\w*|reds?|blanc|rouge|weiss\w*|rotwein|bobler|bubbles|champagne|rose) /, COL = [[/^(hvid|white|blanc|weiss)/, "Hvid"], [/^(rod|red|rouge)/, "Rød"], [/^(bobl|bubb|champ)/, "Bobler"], [/^rose/, "Rosé"]];
  const STATUS = / (still (?:ok|okay|good|alive|fine)|(?:now|nu|jetzt|maintenant) (?:or|eller|oder|ou)|or wait|eller vente|dod|dead|(?:can|should|could) i (?:drink|open)|(?:kan|skal|bor|ma) (?:jeg|vi) (?:drikke|abne)|too old|for gammel|er .* klar|is .* ready|hvad gor jeg med|what (?:do|should) i do with|hvad skal jeg gore med|stadig (?:god|ok|i live)|(?:taenker|overvejer)(?: pa)? at abne|thinking (?:of|about) opening|puis je (?:boire|ouvrir)|kann ich .* (?:trinken|offnen)|trop vieux|zu alt|encore bon|noch gut) /;
  const AGING = / (?:er|is|are|what s|whats|hvad er) .*(?:getting (?:too )?old|blive (?:for )?gam\w+|going over|ved at do|pa vej over|past it) /, WHICH = / (which|hvilken|hvilke|hvilket|quel\w*|welche\w*) /, WITH = / (good with|go(?:es)? with|work with|passer|til|with|avec|zu|passt|for) /;
  const NOTHING = ["howMany", "where", "temp", "decant", "storage", "worth", "stFree", "stOut", "compare", "soil", "classif"];
  function read(t, q) {
    const x = " " + t + " ", o = {}, no = NOTDRINK.exec(x), y = no ? x.replace(no[0], " ") : x;
    let m = PEOPLE.exec(x) || WEARE.exec(x); const n = m && num(m[1]); if (n > 0 && n < 200) o.n = n; else if (TWO.test(x)) o.n = 2;
    m = / (?:max|maks|maximum|under|op til|hojst|below|less than|up to|moins de|jusqu a|hochstens|bis zu|unter|budget\w*(?: pa| of)?) (\d{2,5})(?! (?:people|personer|cl|ar|years)) /.exec(x); if (m && !/(€|eur|euro|\$|£)/i.test(q)) o.budget = Number(m[1]);
    if (no) { const c = COL.find(([re]) => re.test(no[1])); if (c) o.no = c[1]; } const st = K.ownStyle(y.trim()); if (st) o.style = st;
    if (MIDDLE.test(x)) o.mid = true; else if (CHEAP.test(x) || K.LESS.test(x)) o.cheap = true; if (NICE.test(x) || K.MORE.test(x)) o.nice = true; if (/ (they know wine|wine people|kender vin|vinkendere|vinfolk|connaisseurs|weinkenner) /.test(x)) o.expert = true; if (GIFT.test(x)) o.gift = true; if (MIDNIGHT.test(x)) o.midnight = true; if (FUN.test(x)) o.fun = true;
    const d = foodOf(t); if (d) { o.dish = d; o.cream = / (flode\w*|cream\w*|creme|rahm\w*|sahne\w*|\w+rahmsauce|a la creme) /.test(x); } else if (COOK.test(x)) o.cook = true; return o;
  }
  // the bottles a question names: by price ("the 137kr mosel"), by producer (first or last name), or by a grape you have little of
  function pointed(t, q, cellar, ctx) {
    const ws = wordsOf(t).map(w => w.replace(/s$/, "")), kr = (String(q).replace(/(\d)[.,](\d{3})\b/g, "$1$2").match(/\b(\d{2,5})\s*(?:kr|dkk|,-|kroner)/i) || [])[1];
    if (kr && !/ (max|under|op til|up to|below) /.test(" " + t + " ")) { const m = cellar.filter(w => Math.abs(price(w) - kr) <= Math.max(1, kr * .01)), n = m.filter(w => ws.some(h => wordsOf([w.region, w.commune, w.name, w.producer, w.grape].join(" ")).some(z => alike(z, h)))); const l = n.length ? n : m; if (l.length && l.length < 4) return l; }
    let l = K.byProducer(cellar, ws); if (!l.length) l = cellar.filter(w => { const f = wordsOf(w.producer); return f.length > 1 && f[0].length > 3 && ws.includes(f[0]) && !/^(bodegas|azienda|jean|philippe|domaine|robert|michel|georges|henri|francois|anne|marc)$/.test(f[0]); });
    if (l.length > 1) { const hit = w => wordsOf([w.name, w.commune].join(" ")).filter(h => ws.some(z => alike(z, h))).length, m = Math.max(...l.map(hit)), ys = (t.match(/\b(19[4-9]\d|20[0-3]\d)\b/g) || []).map(Number); if (m) l = l.filter(w => hit(w) === m); if (ys.length) { const k = l.filter(w => ys.includes(vint(w))); if (k.length) l = k; } }
    if (!l.length) { const g = cellar.filter(w => wordsOf(w.grape).some(z => z.length > 5 && ws.includes(z))); if (g.length && g.length <= 2) l = g; }
    return l;
  }
  // "something for Peter": the bottles that came from the person it's for
  const GIVER = new Set("wine wines vinbutik supermarked champagne producenten restaurant gave shop butik fredag lordag sondag friday saturday sunday dinner middag".split(" "));
  const giver = (t, cellar) => { const ws = [...t.matchAll(/\b(?:til|for|to|with|med|hos|pour|chez|fur|bei)\s+(\w{4,})/g)].map(m => m[1]).filter(w => !GIVER.has(w) && !foodOf(w)); for (const h of ws) { const l = cellar.filter(w => norm(w.source).split(" ").includes(h)); if (l.length) return { name: h.replace(/^./, c => c.toUpperCase()), l }; } return null; };

  // ── the answer ──
  const about = (lang, ctx, w, e) => { const s = shape(ctx, w), m = marks(ctx, w), out = [];
    if (s.pk) out.push(say(lang, s.k === "young" ? "early" : s.k === "ready" ? "best" : "late", s.pk.from, s.pk.to)); if (m.own) out.push(say(lang, "rated", m.own)); else if (m.avg) out.push(say(lang, "ratedP", String(m.avg).replace(".", lang === "en" ? "." : ",")));
    if (e && e.dish && fit(e.dish, w) >= .75) out.push(say(lang, "goes", K.dishLabel(lang, e.dish, e.q))); out.push(K.bottlesTxt(lang, left(w))); if (price(w)) out.push(kroner(lang, price(w))); const o = K.oddTxt(lang, ctx, w); if (o) out.push(o); return esc(out.join(" · ")); };
  const line = (lang, ctx, w, e) => `${nameOf(w)} <span class="sm-m">· ${about(lang, ctx, w, e)}</span>`;
  const beside = (ctx, w, e, pool) => pool.filter(b => b !== w && b.style === w.style && sweet(b) === sweet(w) && !shape(ctx, b).risk && shape(ctx, b).k !== "young").sort(rank(ctx, { ...e, midnight: true }))[0] || null;
  function choose(lang, ctx, e, cellar, lead) {
    const Y = year(), cook = e.cook; let pool = cellar.filter(w => !(e.out || []).includes(w.row)), ceil = e.budget || ((e.floor || e.expert || e.nice && !(e.n >= 4)) ? Infinity : e.n >= 7 ? 600 : e.n >= 4 ? 1500 : Infinity);
    if (e.only) pool = pool.filter(w => e.only.includes(w.row)); if (e.style) pool = pool.filter(w => (ctx.fix ? ctx.fix(w) : w).style === e.style); if (e.region) pool = pool.filter(w => w.region === e.region); if (e.where) pool = K.within(lang, pool, e.where); if (e.no) pool = pool.filter(w => w.style !== e.no);
    if (e.dish && e.dish.match.s === "D") pool = pool.filter(sweet); else if (!e.only) pool = pool.filter(w => !sweet(w));
    if (cook) pool = pool.filter(w => w.style === (e.style || "Rød") && !(price(w) > 150)); else if (!e.only) pool = pool.filter(w => !(Number(w.rating) > 0 && Number(w.rating) <= 4));
    if (!e.style && !e.only && !e.dish && !cook && !e.fun) pool = pool.filter(w => w.style !== "Hedvin");
    if ((e.cheap || e.mid) && !e.budget && !e.only && !cook) { const ps = pool.map(price).filter(Boolean).sort((a, b) => a - b); if (ps.length) ceil = Math.min(ceil, Math.max(150, ps[Math.floor(ps.length * (e.cheap ? .2 : .35))])); }
    if (e.floor) pool = pool.filter(w => price(w) >= e.floor); if (ceil < Infinity && !e.only) pool = pool.filter(w => !price(w) || price(w) <= ceil);
    if (e.gift) pool = pool.filter(w => { const s = shape(ctx, w); return !s.risk && s.k !== "late" && vint(w) && Y - vint(w) <= 10 && price(w) >= Math.min(200, ceil / 2); });
    if (!pool.length) return null;
    if (e.midnight && !cook) { const s = pool.filter(w => !shape(ctx, w).risk); if (s.length) pool = s; }
    const r = cook ? (a, b) => price(a) - price(b) || left(b) - left(a) : e.gift ? (a, b) => price(b) - price(a) : rank(ctx, e), l = pool.slice().sort(r), a = l[0], b = l.find(w => w !== a && norm(w.producer) !== norm(a.producer)) || l[1] || null, s = shape(ctx, a);
    const need = e.n ? (e.midnight ? Math.max(1, Math.round(e.n / 7)) : Math.ceil(e.n / 7)) : 1, tips = [];
    if (cook) tips.push(say(lang, "cook")); else { if (e.n >= 7) tips.push(left(a) >= need ? need > 1 ? say(lang, "bring", need, e.n, Math.round(need * 75 / e.n)) : "" : say(lang, "short", left(a), Math.round(left(a) * 75 / e.n), e.n));
      if (e.gift && s.k === "young") tips.push(say(lang, "giftWait", s.pk.from)); if (s.risk) { const k = beside(ctx, a, e, cellar.filter(w => !(e.out || []).includes(w.row))); tips.push(k ? say(lang, "risk", nameOf(k)) : say(lang, "risk0")); }
      if (a.style === "Rød" && vint(a) && Y - vint(a) >= 15) tips.push(say(lang, "old")); if (e.dish && e.dish.match.s === "D" && /auslese/.test(norm([a.name, a.classification].join(" ")))) tips.push(say(lang, "dry")); }
    const by = [e.where && e.where.map(x => K.whereName(lang, x)).join(" "), e.style && K.styleWord(lang, e.style), e.dish && K.dishLabel(lang, e.dish, e.q), e.n && say(lang, "people", e.n), ceil < Infinity && !cook && !e.only && say(lang, "max", kroner(lang, ceil)), e.floor && say(lang, "min", kroner(lang, e.floor))].filter(Boolean);
    return { a, b, html: (lead || "") + p(say(lang, cook ? "pickCook" : e.gift ? "pickGift" : "pick", nameOf(a))) + ul([about(lang, ctx, a, e)]) + (tips.filter(Boolean).length ? p(tips.filter(Boolean).join(" ")) : "") + (b ? p(say(lang, "or", line(lang, ctx, b, e))) : "") + (by.length > 1 || e.n ? p(`<span class="sm-m">${esc(say(lang, "reckon", by.join(" · ")))}</span>`) : "") };
  }
  const done = (e, r, shown) => ({ html: r.html, crit: { dish: e.dish || null, label: e.dish ? K.dishLabel(e.lang || "en", e.dish, e.q) : "", style: e.style || null, places: [], budget: null, many: 0, shown: shown || [r.a, r.b].filter(Boolean), top: r.a, ev: { ...e, focus: r.a, asked: shown || null, hist: (e.hist || []).concat({ e: { ...e, hist: undefined }, a: r.a }) } } });
  // one or a few bottles asked about: ready, wait, or now
  function verdict(lang, ctx, l, e, old) {
    const Y = year(), o = l.slice().sort((a, b) => old ? vint(a) - vint(b) : (shape(ctx, a).k === "young") - (shape(ctx, b).k === "young") || (shape(ctx, a).pk || {}).to - (shape(ctx, b).pk || {}).to || vint(a) - vint(b)), a = o[0], s = shape(ctx, a), nice = Number.isFinite(s.used) && s.k === "ready" && s.used < .3 && left(a) === 1 && price(a) > 1500;
    const tips = [nice && say(lang, "soonish"), s.k === "young" && left(a) >= 3 && !(price(a) > 1000) && say(lang, "test", left(a)), (s.k === "late" || s.k === "past") && left(a) >= 3 && say(lang, "first"), a.style === "Rød" && vint(a) && Y - vint(a) >= 15 && s.k !== "young" && say(lang, "old"), s.risk && left(a) < 3 && (k => k ? say(lang, "risk", nameOf(k)) : say(lang, "risk0"))(beside(ctx, a, e, ctx.wines.filter(w => left(w) > 0 && !l.includes(w))))].filter(Boolean);
    return done(e, { a, html: p(say(lang, s.k === "young" || nice ? "wait" : s.k === "ready" ? "yes" : s.k === "late" ? "now" : "dead", nameOf(a))) + ul(o.slice(0, 6).map(w => line(lang, ctx, w, e))) + (tips.length ? p(tips.join(" ")) : "") }, o);
  }
  function aging(lang, ctx, cellar) {
    const l = cellar.map(w => ({ w, s: shape(ctx, w) })).filter(x => x.s.k === "past" || x.s.k === "late" || x.s.risk && x.s.k !== "young").sort((a, b) => (b.s.k === "past") - (a.s.k === "past") || b.s.over - a.s.over), lo = l.filter(x => price(x.w) < 600).slice(0, 9), hi = l.filter(x => price(x.w) >= 600).slice(0, 7); if (!l.length) return null;
    const row = x => line(lang, ctx, x.w); return done({}, { a: (lo[0] || hi[0]).w, html: (lo.length ? p(say(lang, "soonA")) + ul(lo.map(row)) : "") + (hi.length ? p(say(lang, "soonB")) + ul(hi.map(row)) : "") }, lo.concat(hi).map(x => x.w));
  }
  function evening(lang, q, t, ctx) {
    if (!ctx.wines) return null; if (/^(what is|what s|hvad er|qu est ce qu\w*|c est quoi|was ist) (a|an|en|et|un|une|ein|eine) /.test(t) || / (supermark\w*|supermarch\w*|butikken|vinhandler\w*) /.test(" " + t + " ")) return null;
    const x = " " + t + " ", cellar = ctx.wines.filter(w => left(w) > 0), nw = t.split(" ").length; if (cellar.length < 2 || K.BUY.test(t) || K.LEARN.test(t.replace(/\b(they|who|people who) know (their )?wines?\b/g, "")) || NOTHING.some(k => K.W[k] && hasW(t, k))) return null;
    const was = ctx.crit && ctx.crit.ev, o = read(t, q), sig = o.n || o.budget || o.cheap || o.mid || o.nice || o.gift || o.cook || o.midnight || o.fun, pl = K.places(t), champ = pl.some(e => e.ref.n === "Champagne"), places = pl.filter(e => e.ref.n !== "Champagne"), ask = / (vintage|vintages|argang\w*|millesime\w*|jahrgang\w*) /.test(x) || /^(what|who|which|where|when|why|how|is|are|tell|hvad|hvem|hvor\w*|er|fortael|que|qui|quel\w*|ou|comment|was|wer|wo|wie|ist)\b/.test(t); if (champ && !o.style) o.style = "Bobler"; if (champ) o.region = "Champagne"; if (places.length) o.where = places;
    // ── the next message about the same evening: it changes only what it names ──
    if (was && nw <= 14 && !(places.length && (nw > 5 || ask))) {
      const f = was.focus, h = was.hist || [], base = { ...was, q: o.dish ? q : was.q }, first = BACK.test(x) && h[0]; delete base.focus; delete base.asked;
      if (first) { const e = { ...first.e, hist: h }; const r = choose(lang, ctx, e, cellar, p(say(lang, "back"))); return r && done(e, r); }
      const list = (was.asked || ctx.crit.shown || []).filter(w => left(w) > 0), by = / (?:the|den|det|la|le|den|die|das) (cheap\w*|billig\w*|moins cher\w*|gunstig\w*|old\w*|gamle|aeldste|vieux|vieille|alte\w*|young\w*|unge|yngste|jeune|junge\w*|dear\w*|dyre\w*|expensive|teure\w*)(?: one| ones)? /.exec(x);
      if (by && list.length > 1 && nw <= 6) { const w = list.slice().sort(/^(cheap|billig|moins|gunst)/.test(by[1]) ? (a, b) => price(a) - price(b) : /^(old|gam|aeld|vie|alt)/.test(by[1]) ? (a, b) => vint(a) - vint(b) : /^(young|un|yng|je|ju)/.test(by[1]) ? (a, b) => vint(b) - vint(a) : (a, b) => price(b) - price(a))[0]; return verdict(lang, ctx, [w], { ...base, only: null, named: true }); }
      if (SAVE.test(x) && f) { const e = { ...base, only: null, named: false, style: f.style, nice: was.nice, out: (was.out || []).concat(f.row), n: was.n || (was.nice ? 2 : 0) }; const r = choose(lang, ctx, e, cellar, p(say(lang, "keep", nameOf(f)))); return r && done(e, r); }
      // another one, an older or a younger one
      const other = K.OLDER.test(x) ? 1 : K.YOUNGER.test(x) ? -1 : K.ANOTHER.test(x) ? 0 : null;
      if (other !== null && f && nw <= 9 && !was.named) { const v = vint(f), e = { ...base, ...o, q: o.dish ? q : was.q, out: (was.out || []).concat(f.row) }, l2 = other && v ? cellar.filter(w => vint(w) && (vint(w) - v) * other < 0) : cellar, r = choose(lang, ctx, e, l2); return r ? done(e, r) : { html: p(say(lang, "none")), crit: ctx.crit }; }
      // the one we're talking about: is it right for this many?
      if (was.named && f && (o.n || o.nice) && !o.dish && !o.style) { const n = o.n || was.n || 0, e = { ...base, n, nice: o.nice || was.nice };
        if (n >= 5 && left(f) === 1 && price(f) >= 1000) { const near = cellar.filter(w => w !== f && w.style === f.style && w.region === f.region && !(price(w) >= 1000)), r = choose(lang, ctx, { ...e, only: null, nice: false, dish: null }, near.length ? near : cellar.filter(w => w !== f && w.style === f.style), p(say(lang, "small", nameOf(f), n, cl(n)))); if (r) return done(e, { ...r, a: f }, [f, r.a]); }
        const v = verdict(lang, ctx, [f], e); return { ...v, html: p(say(lang, "fine", nameOf(f))) + v.html.replace(/^<p>.*?<\/p>/, "") }; }
      if (sig || o.where || o.style || o.no || o.dish || MUCH.test(x)) { const e = { ...base, ...o, q: o.dish ? q : was.q, only: o.dish || o.style ? null : was.only, named: false };
        if (o.dish && !o.style && was.dish && o.dish.match.s !== was.dish.match.s) e.style = null; if (o.no && e.style === o.no) e.style = null; if (o.no && !e.style && f && f.style !== o.no) e.style = null; if (o.nice && f) { e.floor = Math.round(price(f) * 1.25); e.cheap = false; } if (o.cheap || o.mid && f || MUCH.test(x)) { e.floor = 0; e.nice = false; if (f && price(f)) e.budget = Math.min(e.budget || Infinity, Math.round(price(f) * .9)); }
        const r = choose(lang, ctx, e, cellar); return r ? done(e, r) : { html: p(say(lang, "none")), crit: ctx.crit }; }
    }
    if (AGING.test(x) && nw <= 12) { const a = aging(lang, ctx, cellar); if (a) return a; }
    const l = pointed(t, q, cellar, ctx), old = / (old|gamle|gammel|vieux|vieille|alte|alten) /.test(x) && !/ too old | for gam/.test(x), ys = (t.match(/\b(19|20)\d\d\b/g) || []).length;
    if (l.length && !o.dish && !o.gift && STATUS.test(x) && l.length <= 8) return verdict(lang, ctx, l, { named: true, n: o.n }, old);
    if (l.length && !o.dish && !sig && ABOUTIT.test(x) && nw <= 6 && ys < 2 && l.length <= 5 && !(ctx.crit && ctx.crit.bag)) return verdict(lang, ctx, l, { named: true }, old);
    // a dish and one of your producers: "which Cholet for oysters?", "the 137 kr Mosel, good with cake?"
    if (l.length && l.length <= 12 && o.dish && (WHICH.test(x) || WITH.test(x) || l.length === 1)) { const e = { ...o, q, only: l.map(w => w.row), dish: o.dish }, fits = l.some(w => fit(o.dish, w) >= .5); if (!fits) return null;
      const r = choose(lang, ctx, e, cellar); if (!r) return null; if (!r.b) { const z = choose(lang, ctx, { ...e, only: null, out: [r.a.row] }, cellar.filter(w => w.region === r.a.region && fit(o.dish, w) > 0)); if (z) { r.b = z.a; r.html += p(say(lang, "or", line(lang, ctx, z.a, e))); } } return done({ ...e, only: null }, r); }
    if (!sig || (o.nice || o.cheap || o.mid) && !o.n && !o.style && !o.dish || o.budget && !o.style && !o.gift && !o.n && !o.dish || l.length) return null;
    // a plain "red under 200 kr" stays with the older answer; here it takes a table, an occasion, or a dish with a price
    if ((places.length || champ) && ask || / (vintages?|argang\w*|millesimes?|jahrg[a-z]*) /.test(x) || (t.match(/\b(19|20)\d\d\b/) && !o.n)) return null;
    if (!(o.n || o.gift || o.cook || o.midnight || o.fun || (o.cheap || o.mid || o.nice || o.budget) && (o.dish || o.style))) return null;
    if (o.cook && nw > 9) return null; const from = giver(t, cellar), e = { ...o, q, lang, out: from ? from.l.map(w => w.row) : [] };
    if (o.dish && !o.style && o.dish.match.s === "R") e.style = "Rød"; if (o.midnight && !o.style) e.style = "Bobler";
    const r = choose(lang, ctx, e, cellar, from ? p(esc(say(lang, "from", from.name))) : ""); return r && done(e, r);
  }
  const ABOUTIT = / (what about|how about|hvad med|hvad saa med|og hvad med|et mon|et ma|et mes|et le|et la|was ist mit|and the|and my|og den|og min|og mine|und der|und die|und mein\w*) /;
  return { evening, choose, rank, peak, shape, fit };
};
const api = { make, plain };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SOMM_EVENING = api;
})(typeof window !== "undefined" ? window : globalThis);
