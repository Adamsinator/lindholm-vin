// Questions about your own cellar as data: "what did I buy in 2018?", "how much is my Burgundy worth?", "my three dearest
// whites", "og de røde?". Rules only (no AI, nothing leaves the page). A question becomes one query: which wines (colour,
// place, producer, grape, vintage, price, class), when bought or drunk, and what to do with them (list, count, add up,
// average, rank, group, compare); the next message changes only what it names. Two rules keep it honest: the answer says how
// the question was read, and a word it doesn't know is said, not skipped. K is what it borrows from sommelier.js.
(function (root) {
"use strict";
const L = ["en", "da", "fr", "de"], LOC = { en: "en-GB", da: "da-DK", fr: "fr-FR", de: "de-DE" };
const T = {
  have: ["You have {0} ({1}), {2} at what you paid.", "Du har {0} ({1}), {2} til købsprisen.", "Vous avez {0} ({1}), {2} au prix d'achat.", "Sie haben {0} ({1}), {2} zum Kaufpreis."],
  bought: ["You bought {0} ({1}) for {2}.", "Du købte {0} ({1}) for {2}.", "Vous avez acheté {0} ({1}) pour {2}.", "Sie haben {0} ({1}) für {2} gekauft."],
  drunk: ["You drank {0} ({1}).", "Du drak {0} ({1}).", "Vous avez bu {0} ({1}).", "Sie haben {0} ({1}) getrunken."],
  worth: ["{0} at what you paid, for {1}.", "{0} til købsprisen for {1}.", "{0} au prix d'achat, pour {1}.", "{0} zum Kaufpreis, für {1}."],
  now: ["With the values you've entered since: {0}.", "Med de værdier, du selv har skrevet ind: {0}.", "Avec les valeurs que vous avez saisies : {0}.", "Mit den Werten, die Sie eingetragen haben: {0}."],
  spent: ["You spent {0} on {1}.", "Du brugte {0} på {1}.", "Vous avez dépensé {0} pour {1}.", "Sie haben {0} für {1} ausgegeben."],
  avg: ["{0} a bottle on average, over {1}. Half of them cost {2} or less.", "{0} pr. flaske i gennemsnit, over {1}. Halvdelen kostede {2} eller mindre.", "{0} la bouteille en moyenne, sur {1}. La moitié ont coûté {2} ou moins.", "{0} pro Flasche im Schnitt, über {1}. Die Hälfte kostete {2} oder weniger."],
  none: ["None that I can find.", "Det kan jeg ikke finde nogen af.", "Je n'en trouve aucun.", "Davon finde ich keine."],
  read: ["Read as: {0}", "Læst som: {0}", "Compris : {0}", "Verstanden als: {0}"],
  more: ["…and {0} more. Say “show all” for the rest.", "…og {0} mere. Skriv “vis alle” for resten.", "…et {0} de plus. Dites « tout montrer » pour le reste.", "…und {0} weitere. „Alle zeigen“ für den Rest."],
  undated: ["Not counted: {0} without a date.", "Ikke talt med: {0} uden dato.", "Non comptées : {0} sans date.", "Nicht mitgezählt: {0} ohne Datum."],
  noprice: ["{0} without a price count as nothing.", "{0} uden pris tæller som nul.", "{0} sans prix comptent pour zéro.", "{0} ohne Preis zählen als null."],
  lastOnly: ["A wine you've had several of counts under the day of the last one.", "En vin, du har drukket flere af, tæller på dagen for den sidste.", "Un vin bu plusieurs fois compte au jour de la dernière bouteille.", "Ein mehrfach getrunkener Wein zählt am Tag der letzten Flasche."],
  unsure: ["I don't recognise “{0}” in your cellar, so I won't guess. I can count, add up and list your wines by colour, place, producer, grape, vintage, price, and when you bought or drank them.", "Jeg kender ikke “{0}” i din kælder, så jeg gætter ikke. Jeg kan tælle, lægge sammen og vise dine vine efter farve, sted, producent, drue, årgang, pris, og hvornår du købte eller drak dem.", "Je ne reconnais pas « {0} » dans votre cave, alors je ne devine pas. Je peux compter, additionner et lister vos vins par couleur, lieu, producteur, cépage, millésime, prix et date d'achat ou de dégustation.", "„{0}“ kenne ich in Ihrem Keller nicht, also rate ich nicht. Ich kann Ihre Weine nach Farbe, Ort, Erzeuger, Rebsorte, Jahrgang, Preis und Kauf- oder Trinkdatum zählen, summieren und auflisten."],
  "price-": ["Your dearest:", "Dine dyreste:", "Vos plus chers :", "Ihre teuersten:"], "price+": ["Your cheapest:", "Dine billigste:", "Vos moins chers :", "Ihre günstigsten:"],
  "vintage+": ["Your oldest vintages:", "Dine ældste årgange:", "Vos plus vieux millésimes :", "Ihre ältesten Jahrgänge:"], "vintage-": ["Your youngest vintages:", "Dine yngste årgange:", "Vos plus jeunes millésimes :", "Ihre jüngsten Jahrgänge:"],
  "acquired+": ["You've had these the longest:", "Dem har du haft længst:", "Vous les avez depuis le plus longtemps :", "Die haben Sie am längsten:"], "acquired-": ["Your latest purchases:", "Dine seneste køb:", "Vos derniers achats :", "Ihre letzten Käufe:"],
  "rating-": ["The ones you scored highest:", "Dem, du gav de højeste karakterer:", "Vos meilleures notes :", "Ihre besten Bewertungen:"], "rating+": ["The ones you scored lowest:", "Dem, du gav de laveste karakterer:", "Vos notes les plus basses :", "Ihre schlechtesten Bewertungen:"],
  "drunkDate-": ["What you drank last:", "Det, du drak sidst:", "Vos dernières bouteilles bues :", "Zuletzt getrunken:"], "drunkDate+": ["What you drank first:", "Det, du drak først:", "Vos premières bouteilles bues :", "Zuerst getrunken:"],
  when: ["Here's when you bought it:", "Her er, hvornår du købte:", "Voici quand vous l'avez acheté :", "Dann haben Sie gekauft:"], whenD: ["Here's when you drank it:", "Her er, hvornår du drak:", "Voici quand vous l'avez bu :", "Dann haben Sie getrunken:"],
  on: ["bought {0}", "købt {0}", "acheté le {0}", "gekauft {0}"], onD: ["drunk {0}", "drukket {0}", "bu le {0}", "getrunken {0}"], noDate: ["no date", "ingen dato", "sans date", "kein Datum"],
  all: ["{0} in all.", "{0} i alt.", "{0} au total.", "{0} insgesamt."], world: ["I don't follow the market, so I only know prices from your own cellar. Ask for your dearest bottle instead.", "Jeg følger ikke markedet, så jeg kender kun priserne i din egen kælder. Spørg i stedet efter din dyreste flaske.", "Je ne suis pas le marché : je ne connais que les prix de votre cave. Demandez plutôt votre bouteille la plus chère.", "Den Markt verfolge ich nicht, ich kenne nur die Preise in Ihrem Keller. Fragen Sie lieber nach Ihrer teuersten Flasche."],
  noPr: ["no price", "ingen pris", "sans prix", "kein Preis"], vs: ["{0} against {1}:", "{0} mod {1}:", "{0} contre {1} :", "{0} gegen {1}:"],
  age: ["{0} years old on average, counted from the vintage, over {1}. The oldest is from {2}.", "{0} år i gennemsnit, regnet fra årgangen, over {1}. Den ældste er fra {2}.", "{0} ans en moyenne, à compter du millésime, sur {1}. La plus vieille est de {2}.", "Im Schnitt {0} Jahre alt, ab dem Jahrgang gerechnet, über {1}. Die älteste ist von {2}."],
  most: ["Most of, by bottles:", "Flest, efter flasker:", "Le plus, en bouteilles :", "Am meisten, nach Flaschen:"], least: ["Least of, by bottles:", "Færrest, efter flasker:", "Le moins, en bouteilles :", "Am wenigsten, nach Flaschen:"],
  share: ["{0} of your {1} bottles, so {2} %, and {3} % of the money.", "{0} af dine {1} flasker, altså {2} %, og {3} % af pengene.", "{0} de vos {1} bouteilles, soit {2} %, et {3} % de l'argent.", "{0} von Ihren {1} Flaschen, also {2} %, und {3} % des Geldes."],
  spread: ["In all, your cellar is as spread out as one with {0} equally large regions (1 ÷ the sum of squared shares).", "Samlet er din kælder lige så spredt som en med {0} lige store områder (1 ÷ summen af de kvadrerede andele).", "Au total, votre cave est aussi répartie que si elle avait {0} régions de même taille (1 ÷ la somme des parts au carré).", "Insgesamt ist Ihr Keller so gestreut wie einer mit {0} gleich großen Regionen (1 ÷ Summe der quadrierten Anteile)."],
  heavy: ["Too much? Only if you'd rather drink something else. By any risk manager's rules it's concentrated.", "For meget? Kun hvis du hellere vil drikke noget andet. Efter enhver risikostyrings regler er det koncentreret.", "Trop ? Seulement si vous préférez boire autre chose. Pour un gestionnaire de risques, c'est concentré.", "Zu viel? Nur wenn Sie lieber etwas anderes trinken. Für jeden Risikomanager ist das konzentriert."],
  flow: ["In the last 12 months you bought {0} and drank {1} from the cellar.", "De seneste 12 måneder købte du {0} og drak {1} fra kælderen.", "Ces 12 derniers mois, vous avez acheté {0} et bu {1} de la cave.", "In den letzten 12 Monaten haben Sie {0} gekauft und {1} aus dem Keller getrunken."],
  grow: ["So yes, you're buying faster: {0} more a year. At the pace you drink, what's there now lasts about {1} years.", "Så ja, du køber hurtigere: {0} mere om året. I det tempo, du drikker, rækker det, der ligger der nu, cirka {1} år.", "Donc oui, vous achetez plus vite : {0} de plus par an. À votre rythme, la cave actuelle dure environ {1} ans.", "Also ja, Sie kaufen schneller: {0} mehr pro Jahr. Bei Ihrem Tempo reicht der jetzige Bestand etwa {1} Jahre."],
  grow0: ["So yes, you're buying faster: {0} more a year.", "Så ja, du køber hurtigere: {0} mere om året.", "Donc oui, vous achetez plus vite : {0} de plus par an.", "Also ja, Sie kaufen schneller: {0} mehr pro Jahr."],
  shrink: ["So no: the cellar shrinks by {0} a year, and lasts about {1} years at that pace.", "Så nej: kælderen skrumper med {0} om året og rækker cirka {1} år i det tempo.", "Donc non : la cave diminue de {0} par an et dure environ {1} ans à ce rythme.", "Also nein: Der Keller schrumpft um {0} im Jahr und reicht so etwa {1} Jahre."], even: ["So it's even.", "Så det går lige op.", "C'est donc à l'équilibre.", "Also ausgeglichen."],
  at: ["In {0}, {1} of what you have now will be in their drinking window.", "I {0} er {1} af det, du har nu, i drikkevinduet.", "En {0}, {1} de ce que vous avez seront dans leur fenêtre.", "{0} sind {1} von dem, was Sie jetzt haben, im Trinkfenster."],
  atRest: ["{0} will be past it, and {1} still too young.", "{0} er forbi det, og {1} er stadig for unge.", "{0} l'auront dépassée, et {1} seront encore trop jeunes.", "{0} sind darüber hinaus, und {1} noch zu jung."],
  fBought: ["bought", "købt", "achetés", "gekauft"], fDrunk: ["drunk", "drukket", "bus", "getrunken"], fCellar: ["in the cellar", "i kælderen", "en cave", "im Keller"], under: ["up to {0}", "op til {0}", "jusqu'à {0}", "bis {0}"], over: ["from {0}", "fra {0}", "dès {0}", "ab {0}"],
  lt: ["under {0}", "under {0}", "moins de {0}", "unter {0}"], gt: ["over {0}", "over {0}", "plus de {0}", "über {0}"],
  vint: ["vintage {0}", "årgang {0}", "millésime {0}", "Jahrgang {0}"], today: ["today", "i dag", "aujourd'hui", "heute"], unopened: ["not opened", "ikke åbnet", "non ouverts", "nicht geöffnet"], other: ["not filled in", "ikke udfyldt", "non renseigné", "nicht ausgefüllt"], or: ["or", "eller", "ou", "oder"],
};
const YR = "(?:19[5-9]\\d|20[0-4]\\d)", MONTHS = [["january", "januar", "janvier"], ["february", "februar", "fevrier"], ["march", "marts", "mars", "marz"], ["april", "avril"], ["may", "maj", "mai"], ["june", "juni", "juin"], ["july", "juli", "juillet"], ["august", "aout"], ["september", "septembre"], ["october", "oktober", "octobre"], ["november", "novembre"], ["december", "decembre", "dezember"]];
const MON = MONTHS.flat().join("|"), monthOf = w => MONTHS.findIndex(m => m.includes(w));
const two = n => String(n).padStart(2, "0"), iso = d => [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join("-");
const SINCE = "since|siden|depuis|seit", BEFORE = "before|prior to|for|inden|avant|vor", AFTER = "after|efter|apres|nach";
// words that carry no filter: what's left after them has to be a wine's own words, or the question isn't ours
const STOP = new Set(("a an the of in on at to from for by with and or is are was were be been am do does did have has had i ive ve m s t re my mine me we our us it its they them their those these this that there here what whats which who how much many any some ones one only just all total currently right now still so far ever yet please can could you tell give get got us bottle bottles btl wine wines cellar collection stock case cases sitting lying kept own owned got at present "
  + "en et den det de der dem disse dette er var har havde jeg min mit mine mig vi vores os i pa til fra af for med og eller hvad hvilke hvilken hvilket hvor hvem mange meget nogen noget nogle kun bare alle alt ialt lige nu stadig sa som at om flaske flasker flaskerne vin vine vinene vinen kaelder kaelderen kaelderens samling lager ligger ligget ligge staar star gang gange du kan mener vis fl har haft "
  + "le la les l un une des du d et ou est sont ai as a avez avons j je mon ma mes nous nos notre c ce cet cette ces ca il elle ils elles y que quel quelle quels quelles qui combien en dans de pour par avec au aux sur tout tous toutes toute seulement encore moi bouteille bouteilles vin vins cave "
  + "der die das den dem ein eine einen einer und oder ist sind war habe haben hat ich mein meine meinen meiner meines wir unser unsere es sie welche welcher welches was wie viel viele wieviel wieviele im in an auf von zu mit fur nur alle alles noch jetzt flasche flaschen wein weine weinen keller mir davon da "
  + "different distinct forskellige differents differentes verschiedene hos chez bei left tilbage reste restent restantes ubrig score scored scores rating karakter karakterer note notes punkte did pay paid everything anything something altogether qu n like liked enjoy good lide godt total i samlet tilsammen nok per pr avg want see look find sort out cost costs koster kostet coute "
  + "about roughly ca cirka omkring kr kroner dkk kronor list show vis vise zeig zeige montre montrez liste x").split(/\s+/));
const MINE = / (ive|my|mine|we|our|jeg|min|mit|mine|vi|vores|je|j|mon|ma|mes|nous|nos|notre|ich|mein|meine|meinen|meiner|wir|unser|unsere) /;
const DIMS = [["producer", "producers?|producent\\w*|domaines?|producteurs?|erzeuger\\w*|winzer|houses?|huse"], ["country", "countr(?:y|ies)|lande?|pays|lander"], ["region", "regions?|regioner|omrader?|omrade|gebiete?|regionen|areas?"], ["commune", "villages?|communes?|kommuner?|landsby\\w*|byer|gemeinden?|appellations?|appellationer"],
  ["grape", "grapes?|druer?|cepages?|rebsorten?|trauben?|varieties|variety"], ["style", "colou?rs?|styles?|types?|typer|farver?|couleurs?|farben?"], ["source", "shops?|stores?|merchants?|butik\\w*|forhandlere?|marchands?|handler|sources?|kilder?"], ["vintage", "vintages?|argange?|millesimes?|jahrgang\\w*|jahrgange|years?|ar|annees?|jahre?"]];

// a côte is its villages, whatever the label says
const COTES = { nuits: ["Côte de Nuits", /^(marsannay|fixin|gevrey|morey|chambolle|vougeot|vosne|flagey|nuits? s)/], beaune: ["Côte de Beaune", /^(ladoix|aloxe|pernand|savigny|chorey|beaune|pommard|volnay|monthelie|auxey|meursault|blagny|puligny|chassagne|saint (aubin|romain)|st (aubin|romain)|santenay|maranges)/] };

const make = K => {
  const { norm, left, esc, kroner, bottlesTxt, winesTxt, nameOf, styleWord, regionName, osa } = K;
  const say = (lang, k, ...a) => T[k][Math.max(0, L.indexOf(lang))].replace(/\{(\d)\}/g, (_, i) => a[i]).replace(/\bkr\.\./g, "kr.");
  const p = s => `<p>${s}</p>`, ul = l => l.length ? `<ul>${l.map(x => `<li>${x}</li>`).join("")}</ul>` : "", dim = s => `<span class="sm-m">${s}</span>`;
  const price = w => Number(w.price) || 0, sum = (l, f) => l.reduce((n, x) => n + f(x), 0);
  const day = (lang, d) => { const m = String(d || "").match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/); return !m ? "" : new Date(+m[1], (+m[2] || 1) - 1, +m[3] || 1).toLocaleDateString(LOC[lang], m[3] ? { day: "numeric", month: "short", year: "numeric" } : m[2] ? { month: "short", year: "numeric" } : { year: "numeric" }); };
  // a wine only ever drunk somewhere else was never bought for the cellar (app.js, isElsewhere)
  const elsewhere = w => !!w.elsewhere || (Number(w.qty) === 1 && Number(w.drunk) === 1 && !w.acquired);
  const hayOf = w => new Set(norm([w.producer, w.name, w.commune, w.region, w.country, w.grape, w.classification, w.location, w.size, w.source].join(" ")).split(" ").filter(Boolean));
  const forms = x => [x, ...(x.length > 4 ? [x.replace(/s$/, ""), x.replace(/er(ne)?$/, ""), x.replace(/e?rs$/, ""), x.replace(/en$/, "")] : [])].filter((v, i, a) => v.length > 2 && a.indexOf(v) === i);
  const hits = (h, x) => forms(x).some(f => h.has(f) || (f.length >= 4 && [...h].some(y => y.startsWith(f)))), near = (h, x) => x.length >= 5 && [...h].some(y => y[0] === x[0] && Math.abs(y.length - x.length) < 2 && osa(x, y, 1) <= 1);

  // ── the question as a query: { op, key, n, verb, f: {style, what, vint, price, when, cls, unopened}, words it didn't know } ──
  function parse(raw, ctx, lang) {
    let s = " " + norm(String(raw || "").replace(/(\d)[.,\u00a0 ](?=\d{3}(?!\d))/g, "$1").replace(/(\d)\s?k\b/gi, "$1000").replace(/['’]/g, " ")) + " ";
    const full = s, now = new Date(), Y = now.getFullYear(), q = { f: {}, op: "", bad: [], mine: MINE.test(s) || (/ i /.test(s) && / (the|what|whats|which|how|is|are|do|did|have|had|ve|of|show|any|most|and|am|was|from|with|bought|drank|many|bottles?|wines?) /.test(s) && !/ (jeg|er|har|og|min|mine|hvad|hvor|hvilke|alt|ar) /.test(s)) || / (in the cellar|i kaelderen|en cave|dans la cave|im keller) /.test(s) };
    const cut = (re, f) => { const m = s.match(new RegExp(" (?:" + re + ")(?= )")); if (!m) return null; s = s.replace(m[0], " |"); if (f) f(m); return m; }, has = re => new RegExp(" (?:" + re + ") ").test(s);
    // said another way: "did I open" is what you drank, "had since before 2016" what you bought by then and still have, "my top 5 by rating"
    s = s.replace(/ (?:(did|have) (i|we) open(?:ed)?|(?:aabnede|abnede) (jeg|vi)|(?:har) (?:jeg|vi) (?:aabnet|abnet)|ai je ouvert\w*|habe ich geoffnet)(?= )/, m => / (aab|abn|har)/.test(m) ? " drak jeg" : / ai je/.test(m) ? " ai je bu" : / habe/.test(m) ? " getrunken" : " did i drink");
    s = s.replace(new RegExp(` (?:had|owned|kept|held|haft|ejet) (?:since|siden) (?:(before|for) )?(?=${YR} )`), (m, b) => { q.f.unopened = true; return b ? " bought before " : " bought since "; });
    if (/ (unopened|uabnede?|non ouvert\w*|ungeoffnet\w*) /.test(s)) { q.f.unopened = true; s = s.replace(/ (unopened|uabnede?|non ouvert\w*|ungeoffnet\w*)(?= )/, " "); }
    // not opened yet
    if (cut("(?:and )?(?:haven|have|hasn|not|never|still)(?: t| not| never)?(?: been)?(?: yet)? (?:opened|drunk|touched)|(?:og )?(?:har |stadig )?(?:ikke|aldrig)(?: har)? (?:abnet|drukket|rort)|(?:pas|jamais)(?: encore)? (?:ouvert\\w*|bus?|bues?)|(?:noch )?(?:nicht|nie) (?:geoffnet|getrunken)")) q.f.unopened = true;
    const still = / (left|tilbage|restent|restantes|ubrig) /.test(s);
    // advice, a table to serve, or a lesson: somebody else's question
    if (has("should|shall|shouldn|must|skal|skulle|burde|bor|" + (lang === "da" ? "ma|" : "") + "dois|doit|devrais|faut|soll|sollte|sollen|recommend|suggest|anbefal\\w*|foresla\\w*|conseille\\w*|empfiehl\\w*|tonight|aften|soir|abend|open|opening|abne|abner|ouvrir|offnen|people|guests?|personer|gaester|personnes|invites|leute|gaste|personen|each|glasses|glas|need|goes|pairs?|passer|dinner|middag|serve|servere\\w*|why|hvorfor|pourquoi|warum|where|ou est|hvor er|hvor ligger|hvor star|wo|if|hvis|wenn|gift|gave|cadeau|geschenk")) return null;
    // buying against drinking
    if (/ (buy\w*|bought|kob\w*|achet\w*|kauf\w*|gekauft) /.test(s) && / (drink\w*|drank|drunk|drik\w*|drak|drukket|boi\w*|bu|trink\w*|getrunken) /.test(s) && / (faster|more|quicker|rate|than|hurtigere|mere|flere|end|plus|vite|schneller|mehr|als) /.test(s)) return { ...q, op: "flow" };
    // the verb: what you bought, or what you drank
    if (cut("(?:i |we |have |has |did |jeg |vi |har |j ai |ai )*(?:spent|spend|spending|brugt|brugte|bruger|depense\\w*|ausgegeben)")) { q.op = "spent"; q.verb = "bought"; }
    if (cut("(?:did|do|have|has|had) (?:i|we) (?:buy|bought|purchased?|acquired?|get|gotten)|bought|purchased|acquired|purchases|kobt|kobte|indkobt|anskaffet|anskaffede|kob|achete\\w*|achats?|gekauft\\w*|kaufte\\w*|kaufe|kaufen")) q.verb = "bought";
    else if (cut("(?:did|have|has|had) (?:i|we) (?:last )?(?:drink|drank|drunk|finished?|enjoyed?|opened)|drank|drunk|finished|enjoyed|drak|drukket|nydt|bus?|bues?|getrunken|trank")) q.verb = "drunk";
    if (still) q.mine = true;
    if (still && q.verb === "bought") q.f.unopened = true;
    if (cut("when|hvornar|quand|wann")) q.op = "when";
    // "what did I pay for the Leflaive?", "the most I've paid"
    if (cut("(?:did |have |has |har |ai |ve )?(?:i |we |jeg |vi |j ai |je |ich )?(?:pay|paid|betalt|betalte|payee?s?|bezahlt)(?: for)?")) { q.verb = "bought"; if (cut("(?:the )?most|(?:det )?meste|mest|le plus|am meisten")) { q.op = "ext"; q.key = "price-"; } else if (!q.op) q.op = "list"; }
    // "more whites than reds?"
    const versus = / (more|fewer|less|flere|faerre|mere|plus|moins|mehr|weniger) .* (than|end|que|als) /.test(s);

    cut("(?:my |mine |mes |meine )?top (\\d{1,2})(?: (?:wines?|bottles?|vine|flasker|vins|bouteilles|weine|flaschen))?(?: (?:by|efter|par|nach) (?:(ratings?|scores?|karakter|note|bewertung)|(price|pris|prix|preis)))?", m => { q.op = "ext"; q.n = +m[1]; q.key = m[3] ? "price-" : "rating-"; q.mine = true; });
    // what you scored: "9 or higher"; and what isn't filled in
    if (/ (scored?|rated?|ratings?|gave|give|given|gav|givet|karakter|note|notes|bewertet) /.test(full)) cut("(?:at least |over |above |mindst |au moins |mindestens )?(\\d{1,2})(?: ?(?:10|out of 10|af 10|sur 10|von 10|points?|point))?(?: (?:or|and|eller|og|et|ou|und|oder) (?:higher|more|above|better|up|mere|hojere|derover|bedre|plus|mehr|hoher|besser))?", m => { if (+m[1] <= 10) { q.f.rate = [+m[1], / (or|and|eller|og|et|ou|und|oder|over|above|at least|mindst|au moins|mindestens) /.test(m[0] + " ") ? 10 : +m[1]]; cut("gave|give|given|gav|givet|rated?|bewertet"); if (!q.op && !q.verb) { q.op = "ext"; q.key = "rating-"; q.n = 10; } } });
    cut("(?:without|missing|lacks?|lacking|with no|no|uden|mangler|ingen|sans|ohne|fehlt)(?: an?| the| en| et| de| ein)? (?:(?:purchase |kobs)?(date|dates|dato|datoer|datum)|(prices?|pris|priser|prix|preis))", m => { q.f.miss = m[1] ? "acquired" : "price"; });

    // money: "under 1000 kr", "between 200 and 400", "over 2k"
    const num = "(\\d{2,7})", kr = "(?: ?(?:kr|dkk|kroner|kronor|euros?|eur))", LOW = "under|below|less than|max|maximum|up to|cheaper than|at most|hojst|billigere end|mindre end|op til|moins de|jusqu a|sous|unter|bis zu|bis|hochstens|weniger als", HIGH = "over|above|more than|at least|min|minimum|mere end|dyrere end|mindst|plus de|au moins|uber|ab|mindestens|mehr als";
    cut(`(?:between|mellem|entre|zwischen|from|fra) ${num}${kr}? (?:and|to|og|til|et|a|und|bis) ${num}${kr}`, m => { q.f.price = [+m[1], +m[2]].sort((a, b) => a - b); });
    if (!q.f.price) { const lo = cut(`(?:${HIGH}) ${num}${kr}?`), hi = cut(`(?:${LOW}) ${num}${kr}?`); if (lo || hi) { q.f.price = [lo ? +lo[1] : 0, hi ? +hi[1] : Infinity]; // "under 300" leaves out 300, "up to 300" doesn't
      q.f.open = [!!lo && /^ (over|above|more|mere|dyrere|plus|uber|mehr)/.test(lo[0]), !!hi && /^ (under|below|less|cheaper|billigere|mindre|moins|sous|unter|weniger)/.test(hi[0])]; } }

    // ready in a year to come
    if (cut("ready|drinkable|drikkeklar\\w*|klar|klare|moden|modne|prets?|pretes?|trinkreif\\w*|reif")) { const m = cut(`(?:to drink )?(?:in |i |en |im |by |ab )?(${YR})`) || cut("(?:in|om|dans) (\\d{1,2}) (?:years?|ar|ans|jahren)"); const y = m && (+m[1] < 100 ? Y + +m[1] : +m[1]);
      if (!y || y < Y) return null; q.op = "at"; q.at = y; }

    // a period, for what was bought or drunk
    const per = (a, b) => { q.f.when = [a || "", b || ""]; }, back = (d, m) => { const x = new Date(now); x.setDate(x.getDate() - d); x.setMonth(x.getMonth() - m); return iso(x); }, today = iso(now);
    const eom = (y, m) => iso(new Date(y, m + 1, 0)), week = new Date(now); week.setDate(week.getDate() - (week.getDay() + 6) % 7); // Monday
    const lastOf = (m, d) => { const y = now.getMonth() > m || (now.getMonth() === m && now.getDate() >= d) ? Y : Y - 1; return [y, two(m + 1), two(d)].join("-"); };
    cut(`(?:${SINCE}) (?:last |sidste |this |the )?(?:(summer|sommer\\w*|l ete|ete)|(christmas|jul|noel|weihnachten)|(new years?|nytar|nouvel an|neujahr)|(easter|paske|paques|ostern)|(yesterday|i gar|hier|gestern))`, m => per(m[1] ? lastOf(5, 1) : m[2] ? lastOf(11, 24) : m[3] ? Y + "-01-01" : m[4] ? lastOf(3, 1) : back(1, 0)));
    cut("(?:in |over |during |i |en |im )?(?:the )?(?:(?:last|sidste|this|denne|letzten|cet|l) )?(?:(summer|sommer\\w*|ete)|(christmas|jul|julen|noel|weihnachten))(?: dernier)?", m => { const y = lastOf(m[1] ? 5 : 11, 1).slice(0, 4); per(...(m[1] ? [y + "-06-01", y + "-08-31"] : [y + "-12-20", y + "-12-31"])); });
    cut(`(${SINCE}|${BEFORE}|${AFTER}) (?:the )?(${MON})(?: (${YR}))?`, m => { const i = monthOf(m[2]), y = m[3] ? +m[3] : now.getMonth() >= i ? Y : Y - 1, a = [y, two(i + 1), "01"].join("-");
      if (new RegExp(`^(${SINCE})$`).test(m[1])) per(a); else if (new RegExp(`^(${AFTER})$`).test(m[1])) per(iso(new Date(y, i + 1, 1))); else per("", iso(new Date(y, i, 0))); });
    cut(`(?:in |i |en |im |during |last |sidste )?(${MON})(?: (${YR}))?`, m => { if (m[1] === "may" && !m[2] && !/ in may /.test(full)) return; const i = monthOf(m[1]), y = m[2] ? +m[2] : now.getMonth() >= i ? Y : Y - 1; per([y, two(i + 1), "01"].join("-"), eom(y, i)); });
    cut("(?:in |i |over |within |inden for )?(?:the |de |les |den |die )?(?:last|past|previous|seneste|sidste|derniers?|dernieres?|letzten) (\\d{1,3}) (days?|dage|jours|tage\\w*|weeks?|uger|semaines|wochen|months?|maneder|mois|monate\\w*|years?|ar|ans|jahre\\w*)", m => { const n = +m[1], u = m[2]; per(/^(d|j(?!ah)|t)/.test(u) ? back(n, 0) : /^(w|u|s)/.test(u) ? back(7 * n, 0) : /^m/.test(u) ? back(0, n) : back(0, 12 * n)); });
    [["today|i dag|aujourd hui|heute", () => per(today, today)], ["yesterday|i gar|hier|gestern", () => per(back(1, 0), back(1, 0))], ["this week|i denne uge|denne uge|cette semaine|diese woche", () => per(iso(week))],
      ["last week|i sidste uge|sidste uge|la semaine derniere|semaine derniere|letzte woche", () => { const a = new Date(week); a.setDate(a.getDate() - 7); const b = new Date(week); b.setDate(b.getDate() - 1); per(iso(a), iso(b)); }],
      ["this month|i denne maned|denne maned|ce mois(?: ci)?|diesen monat", () => per(today.slice(0, 8) + "01")], ["last month|i sidste maned|sidste maned|le mois dernier|mois dernier|letzten monat", () => { const d = new Date(Y, now.getMonth() - 1, 1); per(iso(d), eom(d.getFullYear(), d.getMonth())); }],
      ["(?:so far )?this year|i ar|cette annee|dieses jahr", () => per(Y + "-01-01")], ["last year|sidste ar|i fjor|l an(?:nee)? (?:dernier|passe)e?|annee derniere|letztes jahr", () => per(Y - 1 + "-01-01", Y - 1 + "-12-31")]].forEach(([re, f]) => q.f.when || cut(re, f));
    if (q.f.when) q.explicit = true;

    // years: a vintage, unless it's when it was bought or drunk ("in 2018", "before 2019")
    const vint = (a, b) => { q.f.vint = [a, b]; };
    if (!q.verb) cut(`(?:from |fra |de |aus |in |i )?(${YR}) (?:or|and|og|eller|et|ou|und|oder) (${YR})`, m => { q.f.vint = [+m[1], +m[2]].sort(); q.f.two = q.f.vint[1] - q.f.vint[0] > 1; });
    cut(`(?:from |fra |de |aus )?(${YR}) (?:(?:or|and|eller|og|ou|et|oder|und) )?(?:(older|earlier|before|aeldre|tidligere|avant|plus vieux|alter|fruher)|(younger|newer|later|after|yngre|nyere|senere|apres|plus jeunes?|junger|spater))`, m => vint(m[2] ? 0 : +m[1], m[2] ? +m[1] : 0));
    cut(`(${YR}) ?s|(?:vintages?|argange?n?|millesimes?|jahrgang\\w*) (${YR})|(${YR}) (?:vintages?|argange?n?|millesimes?|jahrgang\\w*)|(?:from|of|fra|aus) (${YR})(?! (?:to|til|bis|a) )`, m => { const y = +(m[1] || m[2] || m[3] || m[4]); vint(y, y); });
    const timed = q.verb ? (a, b) => per(a ? a + "-01-01" : "", b ? b + "-12-31" : "") : vint;
    const twoYears = cut(`(?:between|mellem|entre|zwischen|from|fra|de|von) (${YR}) (?:and|to|og|til|et|a|und|bis) (${YR})`); if (twoYears) timed(Math.min(twoYears[1], twoYears[2]), Math.max(twoYears[1], twoYears[2]));
    cut(`(?:from |fra )?(${SINCE}|${BEFORE}|${AFTER}|older than|aeldre end|plus vieux que|alter als|younger than|newer than|yngre end|nyere end|plus jeunes? que|junger als) (${YR})`, m => { const y = +m[2], old = /^(older|aeldre|plus vieux|alter)/.test(m[1]), young = /^(younger|newer|yngre|nyere|plus jeune|junger)/.test(m[1]);
      if (old) vint(0, y - 1); else if (young) vint(y + 1, 0); else if (new RegExp(`^(${SINCE})$`).test(m[1])) timed(y, 0); else if (new RegExp(`^(${AFTER})$`).test(m[1])) timed(y + 1, 0); else timed(0, y - 1); });
    cut("(?:older than|over|aeldre end|plus de|alter als) (\\d{1,2}) (?:years?|ar|ans|jahre)(?: old| gamle?)?", m => vint(0, Y - +m[1]));
    if (!q.f.when && q.verb) { const m = cut(`(?:in|i|en|im|during|year|aret|jahr) (${YR})`) || (new RegExp(` (${YR}) $`).test(s) || new RegExp(` (${YR}) (gekauft|getrunken|ausgegeben|geoffnet|erworben) `).test(full) ? cut(`(${YR})`) : null); if (m) { per(m[1] + "-01-01", m[1] + "-12-31"); q.explicit = true; } }
    cut(`(?:in|i|en|im)? ?(${YR})`, m => { if (!q.f.vint) vint(+m[1], +m[1]); });
    if (q.f.when && !q.verb) q.needVerb = true; // "how many this year?": of what, only a message before can say

    // what to do with them
    const TOP = "(?:(?:the |de |les |die |mine |my )?(?:top )?(\\d{1,2}|two|three|four|five|to|tre|fire|fem|deux|trois|zwei|drei|funf) )?", N = { two: 2, three: 3, four: 4, five: 5, to: 2, tre: 3, fire: 4, fem: 5, deux: 2, trois: 3, zwei: 2, drei: 3, funf: 5 };
    const ext = (re, key) => !q.key && cut(TOP + "(?:" + re + ")", m => { q.op = q.op === "when" ? "when" : "ext"; q.key = key; if (m[1]) q.n = N[m[1]] || +m[1]; });
    ext("(?:best|highest|top|bedst|hojest\\w*|mieux|am besten|hochst\\w*)(?: |-)?(?:rated|scored|scores?|scoring|ratings?|bedomte?|vurdere\\w*|karakter\\w*|notee?s?|bewertet\\w*)|(?:meilleures?) notes?", "rating-");
    ext("(?:worst|lowest|darligst\\w*|lavest\\w*|moins bien|schlechtest\\w*)(?: |-)?(?:rated|scored|scores?|bedomte?|vurdere\\w*|karakter\\w*|notee?s?|bewertet\\w*)", "rating+");
    ext("(?:most expensive|dearest|priciest|costliest|dyreste?|plus cher\\w*|teuerst\\w*)", "price-"); ext("(?:cheapest|least expensive|billigste?|moins cher\\w*|gunstigst\\w*|billigst\\w*)", "price+");
    ext("(?:had |held |kept |owned |lain |sat )?(?:the )?longest|(?:ligget |haft )?(?:laengst|langst)(?: tid)?|(?:depuis )?(?:le )?plus longtemps|am langsten|oldest purchases?|aeldste kob", "acquired+");
    if (cut("newest vintages?|yngste argange?")) { q.op = "ext"; q.key = "vintage-"; }
    ext("(?:newest|latest|most recent(?:ly)?|nyeste|seneste?|senest|dernier\\w*|recents?|neueste\\w*|zuletzt|letzten?)", q.verb === "drunk" ? "drunkDate-" : "acquired-");
    if (q.verb) { ext("last|sidst|sidste", q.verb === "drunk" ? "drunkDate-" : "acquired-"); ext("first|forst|forste|premiers?|premieres?|zuerst|erste\\w*", q.verb === "drunk" ? "drunkDate+" : "acquired+"); }
    ext("oldest|aeldste?|plus vieux|plus vieilles?|plus ancien\\w*|alteste\\w*", "vintage+"); ext("youngest|yngste?|plus jeunes?|jungste\\w*", "vintage-");
    if (cut("(?:too (?:heavy|much|many)|share|percent(?:age)?|proportion|fraction|balanced|diversified|concentrated|spread|andel|procent|(?:hvor )?stor en del|for (?:meget|mange|tung)|overvaegt|spredt|trop(?: de)?|pourcentage|quelle part|zu viel\\w*|anteil|prozent)(?: of| af| de)?")) q.op = "share";
    const least = cut("least|fewest|faerrest|mindst|le moins|am wenigsten|wenigsten"), most = !least && cut("(?:the )?most|flest|mest|le plus|am meisten|meisten"), by = cut("(?:split|breakdown|divided|grouped|fordelt|fordeling|repartition|verteilt|verteilung)?(?: by| pr| per| efter| pa| par| nach)");
    for (const [d, re] of DIMS) if (!q.op && cut("(?:how many|number of|hvor mange|antal|combien de|wie viele)(?: different| distinct| forskellige| differents?| differentes| verschiedene)? (?:" + re + ")")) { q.op = "group"; q.dim = d; q.tot = true; }
    for (const [d, re] of DIMS) { if (q.op && q.op !== "count") break; if ((least || most || by || / (which|what|hvilke\w*|hvilket|quel\w*|welche\w*) /.test(full)) && cut(re, null)) { q.op = "group"; q.dim = d; q.least = !!least; } }
    if (!q.op && cut("(?:how )?(?:many|number of)|(?:hvor )?mange|antal|combien|wie ?viele|anzahl")) q.op = "count"; else cut("(?:how )?many|(?:hvor )?mange");
    if (cut("worth|values?|vaerd|vaerdi\\w*|valeurs?|vaut|valent|wert\\w*") && q.op !== "share") q.op = q.op && q.op !== "count" ? q.op : "worth";
    if (cut("how old|hvor gammel|hvor gamle|quel age|wie alt") && / (average|gennemsnit\w*|snit|moyen\w*|durchschnitt\w*|cellar|kaelder\w*|cave|keller) /.test(full)) { q.op = "age"; cut("(?:on |i |en |im )?(?:average|gennemsnit\\w*|snit|moyenne|durchschnitt)"); }
    if (cut("average|mean|avg|median|(?:i )?gennemsnit\\w*|i snit|moyen\\w*|(?:im )?durchschnitt\\w*")) q.op = "avg";
    cut("(?:how )?much|(?:hvor )?meget|wie ?viel"); cut("prices?|priser?|prisen|prix|preise?|costs?|koster|kostet|kostede|coutent?|coute|money|penge\\w*|argent|geld");
    if (cut("all of them|show all|the rest|show more|more|all|vis alle|alle|resten|flere|mere|tout(?: montrer)?|le reste|alle zeigen|den rest")) q.all = true;
    if (!q.op && / (show|list|vis|montre\w*|liste|zeig\w*) /.test(full)) q.op = "list";

    // colour and class
    const st = []; [["Rød", "reds?|roede?|rode?|rodvine?\\w*|rouges?|rote[rnsm]?|rot|rotweine?"], ["Hvid", "whites?|hvide?|hvidvine?\\w*|blancs?|blanches?|weisse?[rnsm]?|weiss|weissweine?"], ["Rosé", "roses?|rosevine?"], ["Bobler", "sparkling|bubbles|bubbly|fizz|bobler|mousserende|effervescents?|bulles|schaumweine?|sekt"], ["Hedvin", "fortified|hedvine?|port|sherry"]].forEach(([k, re]) => { while (cut(re)) if (!st.includes(k)) st.push(k); });
    if (st.length) q.f.style = st;
    if (versus && st.length > 1 && (!q.op || q.op === "count")) { q.op = "group"; q.dim = "style"; cut("more|fewer|less|flere|faerre|mere|plus|moins|mehr|weniger"); cut("than|end|que|als"); }
    if (cut("grands? crus?|gc")) q.f.cls = "grand cru"; else if (cut("1er(?: crus?)?|1 crus?|premiers? crus?|1st growths?")) q.f.cls = "1 cru";

    // places, grapes and producers: a name of several words first, then the wines' own words, then a misspelling
    const all = ctx.wines, H = new Map(all.map(w => [w, hayOf(w)])), what = [];
    Object.entries(COTES).forEach(([k, [label, re]]) => { if (cut("(?:the |la )?cotes? de " + k)) what.push({ label, rows: new Set(all.filter(w => { const c = norm(w.commune), n = norm([w.name, w.commune].join(" ")); return re.test(c) || (!c && re.test(norm(w.name))) || (new RegExp("cotes? de " + k).test(n) && !/hautes/.test(n)); })) }); });
    const isPlace = e => ["app", "region", "country", "village", "climat", "grape"].includes(e.type);
    const take = e => { const ws = s.trim().split(/\s+/).slice(e.at, e.at + e.n), rows = new Set(K.within(lang, all, [e])); all.forEach(w => { if (ws.every(x => hits(H.get(w), x))) rows.add(w); });
      what.push({ label: ["region", "country"].includes(e.type) ? regionName(lang, e.ref.n) : e.ref.n, rows }); const a = s.trim().split(/\s+/); for (let i = 0; i < e.n; i++) a[e.at + i] = "|"; s = " " + a.join(" ") + " "; };
    const find = ok => { for (let i = 0; i < 4; i++) { const e = K.entities(s.trim().split(/\s+/).map(x => STOP.has(x) && !/^(de|la|le|les|du|cote|d|l)$/.test(x) ? "|" : x).join(" ")).find(x => isPlace(x) && ok(x)); if (!e) return; take(e); } };
    find(e => e.exact);
    const loose = () => s.trim().split(/\s+/).filter(x => x !== "|" && !STOP.has(x) && x.length > 1 && !/^\d{1,2}$/.test(x));
    loose().forEach(x => { const rows = new Set(all.filter(w => hits(H.get(w), x))); if (rows.size) { what.push({ label: x[0].toUpperCase() + x.slice(1), rows, word: true }); s = s.replace(" " + x + " ", " | "); } });
    find(() => true);
    loose().forEach(x => { const rows = new Set(all.filter(w => near(H.get(w), x))); if (rows.size) { what.push({ label: x[0].toUpperCase() + x.slice(1), rows, word: true }); s = s.replace(" " + x + " ", " | "); } });
    if (what.length) q.f.what = join(what, / (and|or|og|eller|et|ou|und|oder|plus) /.test(full));
    if (what.length === 2 && q.f.what && / (or|eller|ou|oder|vs|versus|than|end|que|als) /.test(full) && / (more|most|fewer|flere|flest|mest|mere|faerre|plus|moins|mehr|meisten|weniger) /.test(full) && (!q.op || ["count", "group", "list", "worth"].includes(q.op))) { q.byMoney = q.op === "worth"; q.op = "duel"; q.f.what = { ...join(what, true), parts: what }; cut("more|than|end|flere|mere|plus|mehr|fewer|faerre|moins|weniger|vs|versus|als|que"); cut("than|end|als|que"); }
    q.bad = loose(); return q;
  }
  // "roumier chambolle" is both; "chambolle and volnay", which no wine is, is either
  function join(what, either) { const both = what.slice(1).reduce((r, x) => new Set([...r].filter(w => x.rows.has(w))), what[0].rows);
    return !either || both.size || what.length < 2 || what.some(x => !x.rows.size) ? { rows: both, label: what.map(x => x.label).join(" ") } : { rows: new Set(what.flatMap(x => [...x.rows])), label: what.map(x => x.label).join(" / ") }; }

  // ── the wines a query is about, each with how many bottles of it count ──
  const within = (d, [a, b]) => !!d && (!a || d >= a.slice(0, d.length)) && (!b || d.slice(0, 10) <= b);
  function rowsOf(q, ctx) {
    const f = q.f, rated = /^rating/.test(q.key || "") || (!!f.rate && !q.verb); let undated = 0; const out = [];
    for (const w of ctx.wines) {
      const n = q.verb === "bought" ? (elsewhere(w) ? 0 : f.unopened ? left(w) : Number(w.qty) || 0) : q.verb === "drunk" ? Number(w.drunk) || 0 : rated ? Math.max(left(w), Number(w.drunk) || 0) : left(w); if (n <= 0) continue;
      if (f.style && !f.style.includes(w.style)) continue; if (f.what && !f.what.rows.has(w) && ![...f.what.rows].some(x => x.row != null && x.row === w.row)) continue;
      if (f.cls && !norm(w.classification).replace(/\b(1er|premier)\b/, "1").includes(f.cls)) continue;
      if (f.vint) { const v = Number(w.vintage) || 0; if (!v || (f.vint[0] && v < f.vint[0]) || (f.vint[1] && v > f.vint[1]) || (f.two && !f.vint.includes(v))) continue; }
      if (f.rate) { const r = Number(w.rating) || 0; if (!r || r < f.rate[0] || r > f.rate[1]) continue; } if (f.miss && (f.miss === "price" ? price(w) : w.acquired)) continue;
      if (f.price) { const x = price(w); const o = f.open || []; if (!x || x < f.price[0] || x > f.price[1] || (o[0] && x === f.price[0]) || (o[1] && x === f.price[1])) continue; }
      if (f.when && q.verb) { const d = String((q.verb === "drunk" ? w.drunkDate : w.acquired) || ""); if (!d) { undated += n; continue; } if (!within(d, f.when)) continue; }
      out.push({ w, n }); }
    return { list: out, undated }; }
  const readAs = (lang, q) => { const f = q.f, o = []; if (f.style) o.push(f.style.map(x => styleWord(lang, x)).join(" + ")); if (f.what) o.push(f.what.label); if (f.cls) o.push(f.cls === "1 cru" ? "1er cru" : "Grand cru");
    if (f.vint) o.push(say(lang, "vint", f.vint[0] === f.vint[1] ? f.vint[0] : f.two ? f.vint.join(" + ") : (f.vint[0] || "…") + "–" + (f.vint[1] || "…")));
    if (f.price) o.push(f.price[0] && f.price[1] < Infinity ? kroner(lang, f.price[0]) + " – " + kroner(lang, f.price[1]) : f.price[0] ? say(lang, f.open && f.open[0] ? "gt" : "over", kroner(lang, f.price[0])) : say(lang, f.open && f.open[1] ? "lt" : "under", kroner(lang, f.price[1])));
    if (f.rate) o.push(f.rate[0] === f.rate[1] ? f.rate[0] + "/10" : f.rate.join("–") + "/10"); if (f.miss) o.push(say(lang, f.miss === "price" ? "noPr" : "noDate"));
    const [a, b] = f.when || [], wh = !f.when ? "" : /-01-01$/.test(a) && b === a.slice(0, 4) + "-12-31" ? a.slice(0, 4) : a && a === b ? day(lang, a) : a ? day(lang, a) + " – " + (b ? day(lang, b) : say(lang, "today")) : say(lang, "under", day(lang, b));
    o.push(q.verb ? say(lang, q.verb === "bought" ? "fBought" : "fDrunk") + (wh ? " " + wh : "") : /^rating/.test(q.key || "") || f.rate ? "" : say(lang, "fCellar")); if (f.unopened) o.push(say(lang, "unopened")); return o.filter(Boolean).join(" · "); };

  function show(lang, q, ctx) {
    const { list, undated } = rowsOf(q, ctx), n = sum(list, x => x.n), money = sum(list, x => x.n * price(x.w)), btl = k => bottlesTxt(lang, k), notes = [];
    if (undated) notes.push(say(lang, "undated", btl(undated)));
    const foot = () => p(dim(esc(say(lang, "read", readAs(lang, q))) + (notes.length ? "<br>" + notes.map(esc).join(" ") : "")));
    const free = () => { const z = sum(list, x => price(x.w) ? 0 : x.n); if (z) notes.push(say(lang, "noprice", btl(z))); };
    const line = (x, extra) => nameOf(x.w) + " " + dim("· " + [btl(x.n), price(x.w) ? kroner(lang, price(x.w)) : "", ...[].concat(extra || [])].filter(Boolean).map(esc).join(" · "));
    const dated = x => q.verb === "drunk" ? [x.w.drunkDate ? day(lang, x.w.drunkDate) : "", x.w.rating ? x.w.rating + "/10" : ""].filter(Boolean).join(" · ") : q.verb === "bought" && x.w.acquired ? day(lang, x.w.acquired) : "";
    const lines = (l, cap, ex) => { const c = q.all ? 80 : cap; return ul(l.slice(0, c).map(x => line(x, ex(x)))) + (l.length > c ? p(dim(esc(say(lang, "more", winesTxt(lang, l.length - c))))) : ""); };
    if (!list.length) return p(esc(say(lang, "none"))) + foot();
    if (q.op === "worth") { free(); const v = sum(list, x => x.n * (Number(x.w.value) || price(x.w))); return p(`<b>${esc(kroner(lang, money))}</b>` + esc(say(lang, "worth", "", btl(n)))) + (v !== money ? p(esc(say(lang, "now", kroner(lang, v)))) : "") + foot(); }
    if (q.op === "spent") { free(); return p(esc(say(lang, "spent", kroner(lang, money), btl(n)))) + foot(); }
    if (q.op === "avg") { const pr = list.filter(x => price(x.w)), m = sum(pr, x => x.n); if (!m) return p(esc(say(lang, "none"))) + foot(); const o = pr.flatMap(x => Array(x.n).fill(price(x.w))).sort((a, b) => a - b);
      return p(esc(say(lang, "avg", kroner(lang, money / m), btl(m), kroner(lang, o[Math.ceil(m / 2) - 1])))) + foot(); }
    if (q.op === "age") { const v = list.filter(x => Number(x.w.vintage)), m = sum(v, x => x.n); if (!m) return p(esc(say(lang, "none"))) + foot(); return p(esc(say(lang, "age", (new Date().getFullYear() - sum(v, x => x.n * Number(x.w.vintage)) / m).toLocaleString(LOC[lang], { maximumFractionDigits: 1 }), btl(m), Math.min(...v.map(x => Number(x.w.vintage)))))) + foot(); }
    if (q.op === "duel") { const o = q.f.what.parts.map(x => { const l = rowsOf({ ...q, f: { ...q.f, what: x } }, ctx).list; return [x.label, sum(l, y => y.n), sum(l, y => y.n * price(y.w))]; }); return p(esc(say(lang, "vs", ...o.map(x => x[0])))) + ul(o.sort((a, b) => q.byMoney ? b[2] - a[2] : b[1] - a[1]).map(x => `<b>${esc(x[0])}</b> ` + dim("· " + esc(btl(x[1])) + " · " + esc(kroner(lang, x[2]))))) + foot(); }
    if (q.op === "ext") { const k = q.key.slice(0, -1), d = q.key.endsWith("-") ? -1 : 1, val = w => k === "price" ? price(w) : k === "vintage" ? Number(w.vintage) || 0 : k === "rating" ? Number(w.rating) || 0 : String(w[k] || ""), o = list.filter(x => val(x.w)).sort((a, b) => { const x = val(a.w), y = val(b.w); return (x < y ? -1 : x > y ? 1 : 0) * d || price(b.w) - price(a.w); });
      if (!o.length) return p(esc(say(lang, "none"))) + foot(); return p(esc(say(lang, q.key))) + lines(o, q.n || 5, x => [k === "acquired" ? say(lang, "on", day(lang, x.w.acquired)) : k === "drunkDate" ? day(lang, x.w.drunkDate) : "", (k === "rating" || k === "drunkDate") && x.w.rating ? x.w.rating + "/10" : ""]) + foot(); }
    if (q.op === "when") { const dr = q.verb === "drunk", k = dr ? "drunkDate" : "acquired"; return p(esc(say(lang, dr ? "whenD" : "when"))) + lines(list.slice().sort((a, b) => String(b.w[k] || "").localeCompare(String(a.w[k] || ""))), 10, x => x.w[k] ? say(lang, dr ? "onD" : "on", day(lang, x.w[k])) : say(lang, "noDate")) + foot(); }
    if (q.op === "group") { const g = new Map(); list.forEach(x => { const v = String(x.w[q.dim] || "") || "—"; g.set(v, (g.get(v) || 0) + x.n); });
      const o = [...g].sort((a, b) => (a[0] === "—") - (b[0] === "—") || (q.least ? a[1] - b[1] : b[1] - a[1]) || a[0].localeCompare(b[0])), name = v => v === "—" ? say(lang, "other") : q.dim === "style" ? styleWord(lang, v) : ["region", "country"].includes(q.dim) ? regionName(lang, v) : v;
      return p((q.tot || (o.length > 8 && !q.all) ? esc(say(lang, "all", o.filter(x => x[0] !== "—").length)) + " " : "") + esc(say(lang, q.least ? "least" : "most"))) + ul(o.slice(0, q.all ? 80 : 8).map(([v, k]) => `<b>${esc(name(v))}</b> ` + dim(`· ${esc(btl(k))} · ${Math.round(k / n * 100)} %`))) + foot(); }
    if (q.op === "share") { const base = rowsOf({ ...q, f: {} }, ctx).list, N = sum(base, x => x.n), M = sum(base, x => x.n * price(x.w)), g = {}; base.forEach(x => { const k = x.w.region || x.w.country || "—"; g[k] = (g[k] || 0) + x.n; });
      const eff = 1 / Object.values(g).reduce((a, k) => a + (k / N) ** 2, 0), one = Object.keys(q.f).length > 0, pc = Math.round(n / N * 100);
      return (one ? p(esc(say(lang, "share", n, N, pc, M ? Math.round(money / M * 100) : 0))) : ul(Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `<b>${esc(regionName(lang, k))}</b> ` + dim(`· ${esc(btl(v))} · ${Math.round(v / N * 100)} %`)))) + p(esc(say(lang, "spread", eff.toLocaleString(LOC[lang], { maximumFractionDigits: 1 })) + (one && pc >= 50 ? " " + say(lang, "heavy") : ""))) + foot(); }
    if (q.op === "at") { const g = { in: [], past: 0, young: 0 }; list.forEach(x => { const win = ctx.window && ctx.window(x.w); if (!win) return; if (win.to != null && q.at > win.to) g.past += x.n; else if (win.from != null && q.at < win.from) g.young += x.n; else g.in.push({ ...x, to: win.to || 9999 }); });
      return p(esc(say(lang, "at", q.at, btl(sum(g.in, x => x.n))) + " " + say(lang, "atRest", btl(g.past), btl(g.young)))) + lines(g.in.sort((a, b) => a.to - b.to), 6, x => x.to < 9999 ? "–" + x.to : "") + foot(); }
    // a list or a count: the count first, then the wines
    if (q.verb === "drunk" && q.f.when && list.some(x => x.n > 1)) notes.push(say(lang, "lastOnly"));
    if (q.verb !== "drunk") free();
    const k = q.verb === "drunk" ? "drunkDate" : "acquired", o = list.slice().sort((a, b) => q.verb ? String(b.w[k] || "").localeCompare(String(a.w[k] || "")) : price(b.w) - price(a.w));
    return p(esc(say(lang, q.verb || "have", btl(n), winesTxt(lang, list.length), kroner(lang, money)))) + lines(o, q.op === "count" ? 4 : 8, dated) + foot();
  }
  function flow(lang, ctx) { const d = new Date(); d.setMonth(d.getMonth() - 12); const from = iso(d), mine = ctx.wines.filter(w => !elsewhere(w)), b = sum(mine, w => within(String(w.acquired || ""), [from, ""]) ? Number(w.qty) || 0 : 0), k = sum(mine, w => within(String(w.drunkDate || ""), [from, ""]) ? Number(w.drunk) || 0 : 0), have = sum(mine, left), btl = n => bottlesTxt(lang, n), yrs = n => (have / n).toLocaleString(LOC[lang], { maximumFractionDigits: 1 });
    return p(esc(say(lang, "flow", btl(b), btl(k)))) + p(esc(b > k ? (k ? say(lang, "grow", btl(b - k), yrs(k)) : say(lang, "grow0", btl(b - k))) : b < k ? say(lang, "shrink", btl(k - b), yrs(k - b)) : say(lang, "even"))); }

  const AGAIN = /^ ?(and|og|et|und|but|men|mais|aber|what about|hvad med|only|just|kun|bare|nur|seulement|uniquement)\b| (them|they|those|these|of them|dem|disse|af dem|davon|ones|ceux|celles|er de|are they|sont ils|sind sie) /;
  // the answer, or null when the question isn't about your cellar as data
  function ask(lang, raw, ctx) {
    if (!ctx.wines || !ctx.wines.length) return null; const t = norm(raw), words = t.split(" ").length; if (!t || words > 22) return null;
    const YN = /\b(this year|i år|cette année|dieses jahr)\b/i, YL = /\b(last year|sidste år|i fjor|l'an dernier|l'année dernière|letztes jahr)\b/i;
    if (YN.test(raw) && YL.test(raw)) { const cutVs = s => s.replace(/\b(vs\.?|versus|compared (to|with)|than|against|i forhold til|sammenlignet med|mod|end|contre|par rapport à|que|gegen|als|gegenüber|and|og|et|und)\s*(?=[?.!]*\s*$)/i, ""), a = ask(lang, cutVs(raw.replace(YL, "")), ctx), b = ask(lang, cutVs(raw.replace(YN, " ").replace(/\b(vs\.?|versus|compared (to|with)|than|against|i forhold til|sammenlignet med|mod|end|contre|gegen|als|and|og|et|und)\b(?=\s*(last|sidste|i fjor|l'|letztes))/i, "")), ctx);
      return a && b && a.crit && b.crit ? { html: a.html + b.html, crit: b.crit } : null; }
    const x0 = " " + t + " "; if (/ (in the world|i verden|du monde|der welt) /.test(x0) && / (expensive|dearest|cheapest|dyreste?|billigste?|cher\w*|teuerst\w*|gunstigst\w*) /.test(x0)) return { html: p(esc(say(lang, "world"))), crit: null };
    const was = ctx.crit && ctx.crit.query, q = parse(raw, ctx, lang); if (!q) return null;
    if (q.op === "flow") return { html: flow(lang, ctx), crit: null };
    const any = Object.keys(q.f).length > 0;
    // the next message on the same wines: it changes what it names, and keeps the rest
    if (was && words <= 12 && !q.bad.length && (q.op || q.verb || any || q.all) && (AGAIN.test(" " + t + " ") || !q.mine)) {
      const keepOp = !q.op || (q.op === "list" && was.op && q.all), m = { ...was, ...q, f: { ...was.f, ...q.f }, verb: q.verb || was.verb, op: keepOp ? was.op : q.op, key: keepOp ? was.key : q.key, dim: keepOp ? was.dim : q.dim, n: q.n || (keepOp ? was.n : 0), all: !!q.all };
      if (m.op === "spent" && q.op !== "spent" && q.verb === "drunk") m.op = "list";
      return { html: show(lang, m, ctx), crit: { query: m } }; }
    if (!was && / (are they|are those|er de|sont ils|sont elles|sind sie) /.test(x0) && !any) return null; // "they": which?
    if (q.needVerb && q.op !== "spent") return null;
    const strong = q.verb || ["count", "worth", "spent", "avg", "ext", "group", "share", "at", "when", "age", "duel"].includes(q.op), listed = any && (q.op === "list" || (q.f.miss && !q.op) || (!q.op && q.mine && / (own|got|ejer|possede\w*|besitze) /.test(x0)) || (!q.op && (q.f.vint || q.f.style || q.f.price) && /^ (show|list|see|vis|zeige?|montre[zr]?) /.test(x0)) || (!q.op && q.mine && / (which|hvilke|hvilken|quels|quelles|welche) /.test(x0) && !/ (one|en|best|bedste?|meilleur\w*|beste\w*) /.test(x0)) || (!q.op && q.mine && / (what|hvad|was|quels?|quelles?) .* (have|har|ai|avons|habe|haben) /.test(x0) && !/ (one|best|good|bedste?|god|gode|meilleur\w*|beste\w*) /.test(x0)) || (!q.op && / (what|whats|any|hvad|was|que) /.test(x0) && / (left|cellar|kaelderen|tilbage|cave|keller) /.test(x0)) || q.op === "list" || (!q.op && /^ (my |mine |all |alle |the |de |mes |meine )*(wines?|bottles?|vine|flasker|vins|bouteilles|weine|flaschen) /.test(x0)));
    const plainly = / (bottles?|wines?|flasker|vine|bouteilles|vins|flaschen|weine) /.test(" " + t + " ") && !/ (in a|in the world|a bottle|pr flaske|per bottle|i en|i verden|dans une?|in einer|does|do you) /.test(" " + t + " ");
    const shown = !q.op && (q.f.vint || q.f.price) && /^ (show|list|see|vis|zeige?|montre[zr]?) /.test(x0);
    if (!(q.mine || q.verb || q.f.miss || shown || q.op === "at" || q.key === "acquired+" || (plainly && q.op === "count" && (q.f.vint || q.f.price)) ? strong || listed : listed || (q.f.price && plainly) || (q.f.miss && plainly))) return null;
    if (q.op === "when" && !q.verb) return null;
    // "I bought a Barolo today" is news, not a question
    if (q.verb && !q.op && !/^ (my|mine|mes|meine) /.test(x0) && !/ (which|what|how|did|have i|any|show|list|wines|bottles|hvad|hvilke\w*|hvor|vis|kob|har jeg|vine|flasker|quels?|quelles?|que|qu|ai je|combien|see|everything|alt|tout|alles|vins|was|welche\w*|wie|habe ich|weine) /.test(x0) && !/\?/.test(raw)) return null;
    if (q.verb && !q.op && !any && !q.explicit && !(q.mine && q.bad.length)) return null;
    if (q.bad.length) return q.bad.length > 2 || (!q.verb && !q.op) ? null : { html: p(esc(say(lang, "unsure", q.bad.join(" ")))), crit: null };
    if (!q.mine && !q.verb && !q.f.miss && !shown && q.op === "list" && !rowsOf(q, ctx).list.length) return null; // "show me Chablis", and there is none: about the place
    return { html: show(lang, q, ctx), crit: { query: q } };
  }
  return { ask, parse, rowsOf };
};
const api = { make };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SOMM_QUERY = api;
})(typeof window !== "undefined" ? window : globalThis);
