// The sommelier: answers wine questions from what the site already knows, without calling any AI service.
//   • "What grape is Sancerre?"  → wine-kb.js (appellations, grapes, regions)
//   • "Is 2005 a good year for red Côte de Nuits?" → the atlas's Burgundy chart (burgundy-vintages.js), or the
//     consensus charts in sommelier-data.js for other regions
//   • "What is Les Amoureuses?" "Who owns Musigny?" → the atlas (burgundy-data*.js)
//   • "What goes with lamb?" "How cold should I serve Chablis?" "Should I decant Barolo?" "What is a monopole?"
//   • about your own cellar: "What should I drink now?" "Where is my Rousseau?" "How many bottles of Burgundy?"
// It reads the question in English, Danish, French or German, whatever the page language, and answers in the
// page language.
//
//   SOMMELIER.answer(question, { lang, wines, burg, vint, burgI18n, readiness, window, notes }) → { html, chips }
(function (root) {
"use strict";
const node = typeof module !== "undefined" && module.exports;
const KB = node ? require("./wine-kb.js") : root.WINE_KB;
const D = node ? require("./sommelier-data.js") : root.SOMM_DATA;
// producers beyond Burgundy, more terms, where the value is (sommelier-world.js)
const WD = (node ? require("./sommelier-world.js") : root.SOMM_WORLD) || { producers: [], terms: [], value: {} };
const norm = KB.norm;
// which bottle, for whom, tonight (sommelier-evening.js)
const EV = node ? require("./sommelier-evening.js") : root.SOMM_EVENING;
const RP = node ? require("./sommelier-report.js") : root.SOMM_REPORT; // the cellar as a whole: a score, an overview, what to improve, your taste, your year
const CH = node ? require("./sommelier-chat.js") : root.SOMM_CHAT; // what "it" is after a pick, a joke and a fact, names mixed up
const QY = node ? require("./sommelier-query.js") : root.SOMM_QUERY; // your cellar as data: counts, sums, dates bought and drunk
const L = ["en", "da", "fr", "de"];
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ── what the sommelier says ──
const SAY = {
  tonight: ["Good choice. Here's how to make the most of it:", "Godt valg. Sådan får du mest ud af den:", "Bon choix. Pour en profiter au mieux :", "Gute Wahl. So holen Sie das Beste heraus:"],
  party: ["For {0} people at dinner, reckon on {1} bottles (half a bottle each, a little more for a long evening), plus {2} of bubbles to start. Buy one more than you think: what's left keeps.",
    "Til {0} personer til middag kan du regne med {1} flasker (en halv flaske hver, lidt mere til en lang aften), plus {2} med bobler til at starte med. Køb en mere, end du tror: det, der bliver tilovers, holder sig.",
    "Pour {0} personnes à dîner, comptez {1} bouteilles (une demi-bouteille chacun, un peu plus pour une longue soirée), plus {2} de bulles pour commencer. Prévoyez-en une de plus : ce qui reste se garde.",
    "Für {0} Personen beim Essen rechnen Sie mit {1} Flaschen (eine halbe pro Person, etwas mehr für einen langen Abend), dazu {2} mit Perlage zum Anfang. Kaufen Sie eine mehr als gedacht: Was übrig bleibt, hält sich."],
  compare: ["Side by side:", "Side om side:", "Côte à côte :", "Nebeneinander:"],
  hello: ["I'm the cellar's sommelier. I know grapes and appellations, Burgundy's vineyards and owners, vintages, serving and food, and your own cellar. Nothing you ask leaves this page.",
    "Jeg er kælderens sommelier. Jeg kender druer og appellationer, Bourgognes marker og ejere, årgange, servering og mad, og din egen kælder. Intet, du spørger om, forlader siden.",
    "Je suis le sommelier de la cave. Je connais cépages et appellations, les climats bourguignons et leurs propriétaires, les millésimes, le service et les accords, et votre cave. Rien de ce que vous demandez ne quitte cette page.",
    "Ich bin der Sommelier des Kellers. Ich kenne Rebsorten und Appellationen, Burgunds Lagen und Besitzer, Jahrgänge, Service und Speisen – und Ihren eigenen Keller. Nichts, was Sie fragen, verlässt diese Seite."],
  tryAsk: ["Try asking:", "Prøv at spørge:", "Essayez :", "Fragen Sie zum Beispiel:"],
  pairJournal: ["From your journal:", "Fra din journal:", "D'après votre journal :", "Aus Ihrem Journal:"],
  pair_good: ["worked well", "passede godt", "bel accord", "hat gut gepasst"], pair_ok: ["fine", "fint", "correct", "ganz gut"], pair_bad: ["didn't work", "passede ikke", "raté", "hat nicht gepasst"],
  foodsFor: ["{0} goes well with {1}.", "{0} passer godt til {1}.", "{0} va bien avec {1}.", "{0} passt gut zu {1}."],
  foodsTell: ["Tell me the dish and I'll look in your cellar too.", "Sig retten, så kigger jeg også i din kælder.", "Dites-moi le plat et je regarde aussi dans votre cave.", "Nennen Sie das Gericht, dann schaue ich auch in Ihren Keller."],
  // three ways of not knowing, so the same shrug doesn't come back every time
  unknown: [["I don't know that one yet. I can answer about grapes, appellations, Burgundy vineyards, vintages, serving, food pairing and your cellar.",
      "That's beyond me for now. Ask me about a grape, a place, a vintage, a dish or your own bottles.",
      "I'm not sure what you mean. Try naming a wine, a region, a year or a dish."],
    ["Det kender jeg ikke endnu. Jeg kan svare om druer, appellationer, Bourgognes marker, årgange, servering, mad og vin, og din kælder.",
      "Det ligger uden for, hvad jeg ved lige nu. Spørg mig om en drue, et sted, en årgang, en ret eller dine egne flasker.",
      "Jeg er ikke sikker på, hvad du mener. Prøv at nævne en vin, et område, et år eller en ret."],
    ["Je ne connais pas encore cela. Je peux répondre sur les cépages, les appellations, les climats de Bourgogne, les millésimes, le service, les accords et votre cave.",
      "Cela me dépasse pour l'instant. Demandez-moi un cépage, un lieu, un millésime, un plat ou vos propres bouteilles.",
      "Je ne suis pas sûr de comprendre. Essayez de nommer un vin, une région, une année ou un plat."],
    ["Das weiß ich noch nicht. Ich kann Fragen zu Rebsorten, Appellationen, Burgunder Lagen, Jahrgängen, Service, Speisen und Ihrem Keller beantworten.",
      "Das übersteigt mein Wissen im Moment. Fragen Sie mich nach einer Rebsorte, einem Ort, einem Jahrgang, einem Gericht oder Ihren Flaschen.",
      "Ich bin nicht sicher, was Sie meinen. Nennen Sie einen Wein, eine Region, ein Jahr oder ein Gericht."]],
  red: ["red", "rød", "rouge", "rot"], white: ["white", "hvid", "blanc", "weiß"], fortified: ["fortified", "hedvin", "vin muté", "Likörwein"], rose: ["rosé", "rosé", "rosé", "Rosé"],
  sparkling: ["sparkling", "mousserende", "effervescent", "Schaumwein"], sweet: ["sweet", "sød", "liquoreux", "süß"], fortified: ["fortified", "hedvin", "muté", "Likörwein"],
  appIs: ["<b>{0}</b> is an appellation in {1}.", "<b>{0}</b> er en appellation i {1}.", "<b>{0}</b> est une appellation de {1}.", "<b>{0}</b> ist eine Appellation in {1}."],
  madeFrom: ["{0}: {1}", "{0}: {1}", "{0} : {1}", "{0}: {1}"],
  grapeIs: ["<b>{0}</b> is a {1} grape from {2}.", "<b>{0}</b> er en {1} drue fra {2}.", "Le <b>{0}</b> est un cépage {1} originaire de {2}.", "<b>{0}</b> ist eine {1} Rebsorte aus {2}."],
  grapeIsNoHome: ["<b>{0}</b> is a {1} grape.", "<b>{0}</b> er en {1} drue.", "Le <b>{0}</b> est un cépage {1}.", "<b>{0}</b> ist eine {1} Rebsorte."],
  redG: ["red", "blå", "noir", "rote"], whiteG: ["white", "grøn", "blanc", "weiße"],
  style: ["Style: {0}.", "Stil: {0}.", "Style : {0}.", "Stil: {0}."],
  aromas: ["Typical aromas: {0}.", "Typiske aromaer: {0}.", "Arômes typiques : {0}.", "Typische Aromen: {0}."],
  alsoCalled: ["Also on labels as {0}.", "Står også på etiketter som {0}.", "Aussi appelé {0} sur les étiquettes.", "Auf Etiketten auch {0}."],
  grownIn: ["Look for it in {0}.", "Find den i {0}.", "On le trouve en {0}.", "Zu finden in {0}."],
  body: [["light-bodied", "medium-bodied", "full-bodied"], ["let", "mellemfyldig", "fyldig"], ["léger", "moyennement corsé", "corsé"], ["leicht", "mittelkräftig", "kräftig"]],
  acid: [["soft acidity", "medium acidity", "high acidity"], ["blød syre", "middel syre", "høj syre"], ["acidité douce", "acidité moyenne", "acidité vive"], ["milde Säure", "mittlere Säure", "hohe Säure"]],
  tannin: [["", "light tannins", "medium tannins", "firm tannins"], ["", "lette tanniner", "middel tanniner", "faste tanniner"], ["", "tanins légers", "tanins moyens", "tanins fermes"], ["", "leichte Tannine", "mittlere Tannine", "feste Tannine"]],
  regionIs: ["<b>{0}</b> is a wine region in {1}.", "<b>{0}</b> er et vinområde i {1}.", "<b>{0}</b> est une région viticole de {1}.", "<b>{0}</b> ist ein Weinbaugebiet in {1}."],
  mainApps: ["Main appellations: {0}.", "Vigtigste appellationer: {0}.", "Principales appellations : {0}.", "Wichtigste Appellationen: {0}."],
  mainGrapes: ["Main grapes: {0}.", "Vigtigste druer: {0}.", "Principaux cépages : {0}.", "Wichtigste Rebsorten: {0}."],
  urgent: ["These should be drunk by the end of {0} ({1}):", "Disse bør drikkes inden udgangen af {0} ({1}):", "À boire d'ici la fin de {0} ({1}) :", "Diese sollten bis Ende {0} getrunken werden ({1}):"],
  urgentNone: ["Nothing in your cellar closes its window before the end of {0}. Next up: {1}.", "Intet i din kælder lukker sit vindue før udgangen af {0}. De næste: {1}.", "Rien dans votre cave ne ferme sa fenêtre avant la fin de {0}. Ensuite : {1}.", "Nichts in Ihrem Keller schließt sein Fenster vor Ende {0}. Als Nächstes: {1}."],
  pastList: ["Past their drink window ({0}). Open these first:", "Forbi deres drikkevindue ({0}). Åbn dem først:", "Après leur fenêtre ({0}). À ouvrir en premier :", "Über ihrem Trinkfenster ({0}). Diese zuerst öffnen:"],
  pastNone: ["Nothing in your cellar is past its drink window. The first to close: {0}.", "Intet i din kælder er forbi sit drikkevindue. De første, der lukker: {0}.", "Rien dans votre cave n'a dépassé sa fenêtre. Les premiers à fermer : {0}.", "Nichts in Ihrem Keller ist über seinem Trinkfenster. Als Erste schließen: {0}."],
  closes: ["window closes {0}", "vinduet lukker {0}", "fenêtre jusqu'en {0}", "Fenster bis {0}"],
  pastSince: ["past its window since {0}", "forbi vinduet siden {0}", "fenêtre passée depuis {0}", "Fenster seit {0} vorbei"],
  mostOf: ["Most of your cellar, by {0}:", "Det meste i din kælder, efter {0}:", "Le plus représenté dans votre cave, par {0} :", "Am meisten in Ihrem Keller, nach {0}:"],
  dimProducer: ["producer", "producent", "producteur", "Erzeuger"], dimRegion: ["region", "område", "région", "Region"], dimGrape: ["grape", "drue", "cépage", "Rebsorte"],
  dimCountry: ["country", "land", "pays", "Land"], dimVintage: ["vintage", "årgang", "millésime", "Jahrgang"],
  valuable: ["Your most valuable bottles (by value, else by what you paid):", "Dine mest værdifulde flasker (efter værdi, ellers købspris):", "Vos bouteilles les plus précieuses (selon la valeur, sinon le prix payé) :", "Ihre wertvollsten Flaschen (nach Wert, sonst nach Kaufpreis):"],
  valuePicks: ["Good-value bottles worth looking for:", "Gode køb, der er værd at kigge efter:", "Bonnes affaires à chercher :", "Preiswerte Flaschen, nach denen sich die Suche lohnt:"],
  matYoung: ["{0} is probably still too young: it should be at its best about <b>{1}–{2}</b>.", "{0} er nok stadig for ung: den bør være bedst omkring <b>{1}–{2}</b>.", "{0} est sans doute encore trop jeune : il devrait être à son meilleur vers <b>{1}–{2}</b>.", "{0} ist wohl noch zu jung: am besten etwa <b>{1}–{2}</b>."],
  matNow: ["{0} should be in its window now, about <b>{1}–{2}</b>.", "{0} bør være i sit vindue nu, omkring <b>{1}–{2}</b>.", "{0} devrait être dans sa fenêtre maintenant, vers <b>{1}–{2}</b>.", "{0} dürfte jetzt im Trinkfenster sein, etwa <b>{1}–{2}</b>."],
  matPast: ["{0} is probably past its best: its window was about <b>{1}–{2}</b>. A great bottle, well stored, can still surprise.", "{0} er nok forbi sit bedste: vinduet var omkring <b>{1}–{2}</b>. En stor flaske, godt opbevaret, kan stadig overraske.", "{0} a sans doute passé son apogée : sa fenêtre était vers <b>{1}–{2}</b>. Une grande bouteille bien conservée peut encore surprendre.", "{0} hat seinen Höhepunkt wohl überschritten: das Fenster lag etwa bei <b>{1}–{2}</b>. Eine große, gut gelagerte Flasche kann noch überraschen."],
  inCellar: ["In your cellar: {0}.", "I din kælder: {0}.", "Dans votre cave : {0}.", "In Ihrem Keller: {0}."],
  bottles: ["{0} bottles", "{0} flasker", "{0} bouteilles", "{0} Flaschen"], bottle1: ["1 bottle", "1 flaske", "1 bouteille", "1 Flasche"],
  wines: ["{0} wines", "{0} vine", "{0} vins", "{0} Weine"], wine1: ["1 wine", "1 vin", "1 vin", "1 Wein"],
  gc: ["grand cru", "grand cru", "grand cru", "Grand Cru"], pc: ["premier cru", "premier cru", "premier cru", "Premier Cru"], vc: ["village climat", "village-climat", "climat de village", "Village-Climat"],
  climatIs: ["<b>{0}</b> is a {1} in {2}, {3} ha.", "<b>{0}</b> er en {1} i {2}, {3} ha.", "<b>{0}</b> est un {1} de {2}, {3} ha.", "<b>{0}</b> ist ein {1} in {2}, {3} ha."],
  climatMany: ["Several vineyards are called <b>{0}</b>:", "Flere marker hedder <b>{0}</b>:", "Plusieurs climats s'appellent <b>{0}</b> :", "Mehrere Lagen heißen <b>{0}</b>:"],
  owners: ["Largest listed owners: {0}.", "Største ejere på listen: {0}.", "Principaux propriétaires listés : {0}.", "Größte aufgeführte Besitzer: {0}."],
  monopole: ["A monopole of {0}.", "En monopole tilhørende {0}.", "Un monopole de {0}.", "Ein Monopol von {0}."],
  openAtlas: ["Open it in the atlas ↗", "Åbn i atlasset ↗", "Ouvrir dans l'atlas ↗", "Im Atlas öffnen ↗"],
  producerIs: ["<b>{0}</b>", "<b>{0}</b>", "<b>{0}</b>", "<b>{0}</b>"],
  holdings: ["Holdings on the atlas: {0}.", "Besiddelser i atlasset: {0}.", "Parcelles dans l'atlas : {0}.", "Besitz im Atlas: {0}."],
  vintBurg: ["<b>{0} {1}</b>: {2}/100 — {3}.", "<b>{0} {1}</b>: {2}/100 — {3}.", "<b>{0} {1}</b> : {2}/100 — {3}.", "<b>{0} {1}</b>: {2}/100 – {3}."],
  vintStars: ["<b>{0} {1}</b>: {2} — {3}.", "<b>{0} {1}</b>: {2} — {3}.", "<b>{0} {1}</b> : {2} — {3}.", "<b>{0} {1}</b>: {2} – {3}."],
  drinking: ["Drinking: {0}.", "Drikkes: {0}.", "À boire : {0}.", "Trinkreife: {0}."],
  basis: ["AllWine's consensus of {0} published charts{1}.", "AllWines konsensus af {0} offentliggjorte årgangstabeller{1}.", "Consensus AllWine de {0} tableaux publiés{1}.", "AllWines Konsens aus {0} veröffentlichten Jahrgangstabellen{1}."],
  estimate: [" (an estimate)", " (et skøn)", " (une estimation)", " (eine Schätzung)"],
  roughChart: ["A rough consensus of the published charts (1–5 stars): a guide to the year, not to every bottle.", "En grov konsensus af de offentliggjorte årgangstabeller (1–5 stjerner): en guide til året, ikke til hver flaske.", "Un consensus approximatif des tableaux publiés (1 à 5 étoiles) : un guide de l'année, pas de chaque bouteille.", "Ein grober Konsens der veröffentlichten Tabellen (1–5 Sterne) – ein Hinweis auf das Jahr, nicht auf jede Flasche."],
  notRated: ["I have no rating for {0} {1}.", "Jeg har ingen vurdering af {0} {1}.", "Je n'ai pas de note pour {0} {1}.", "Für {0} {1} habe ich keine Bewertung."],
  notDeclared: ["{0} was not a general declaration year for Vintage Port.", "{0} var ikke et generelt deklareret år for vintage port.", "{0} n'a pas été une année de déclaration générale pour le Porto Vintage.", "{0} war kein allgemeines Deklarationsjahr für Vintage Port."],
  yearSummary: ["<b>{0}</b> around the wine world:", "<b>{0}</b> rundt i vinverdenen:", "<b>{0}</b> dans le monde du vin :", "<b>{0}</b> in der Weinwelt:"],
  q5: ["outstanding", "fremragende", "exceptionnel", "herausragend"], q4: ["very good", "meget god", "très bon", "sehr gut"], q3: ["good", "god", "bon", "gut"],
  q2: ["mixed", "svingende", "irrégulier", "durchwachsen"], q1: ["poor", "svag", "faible", "schwach"],
  b96: ["outstanding", "fremragende", "exceptionnel", "herausragend"], b92: ["excellent", "fremragende", "excellent", "ausgezeichnet"], b88: ["very good", "meget god", "très bon", "sehr gut"],
  b84: ["good", "god", "bon", "gut"], b80: ["mixed", "svingende", "irrégulier", "durchwachsen"], b0: ["weak", "svag", "faible", "schwach"],
  nuitsRed: ["red Côte de Nuits", "rød Côte de Nuits", "Côte de Nuits rouge", "rote Côte de Nuits"], beauneRed: ["red Côte de Beaune", "rød Côte de Beaune", "Côte de Beaune rouge", "rote Côte de Beaune"],
  beauneWhite: ["white Côte de Beaune", "hvid Côte de Beaune", "Côte de Beaune blanc", "weiße Côte de Beaune"],
  nuitsWhiteNote: ["The chart rates the Côte de Nuits for red only: its few whites follow the Côte de Beaune whites closely.", "Tabellen vurderer kun Côte de Nuits for rødvin: de få hvidvine følger Côte de Beaunes hvide tæt.", "Le tableau ne note la Côte de Nuits qu'en rouge : ses rares blancs suivent de près ceux de la Côte de Beaune.", "Die Tabelle bewertet die Côte de Nuits nur für Rotwein – ihre wenigen Weißen folgen eng den Weißen der Côte de Beaune."],
  yourWines: ["Your {0} wines from {1}:", "Dine {0}-vine fra {1}:", "Vos vins de {0} en {1} :", "Ihre Weine aus {0}, Jahrgang {1}:"],
  serveTitle: ["Serving temperatures:", "Serveringstemperaturer:", "Températures de service :", "Trinktemperaturen:"],
  serveFor: ["Serve {0} at <b>{1}</b> ({2}).", "Servér {0} ved <b>{1}</b> ({2}).", "Servez {0} à <b>{1}</b> ({2}).", "{0} bei <b>{1}</b> servieren ({2})."],
  serveTip: ["A bottle warms about 1–2 °C every 10 minutes in a warm room; better slightly too cold than too warm.", "En flaske bliver ca. 1–2 °C varmere hvert 10. minut i en varm stue; hellere lidt for kold end for varm.", "Une bouteille se réchauffe de 1 à 2 °C toutes les 10 minutes dans une pièce chaude ; mieux vaut un peu trop frais que trop chaud.", "Eine Flasche erwärmt sich im warmen Raum um etwa 1–2 °C alle 10 Minuten; lieber etwas zu kalt als zu warm."],
  decantYoung: ["Young, firm reds ({0}) open up with 1–3 hours in a decanter.", "Unge, faste rødvine ({0}) åbner sig med 1–3 timer i karaffel.", "Les rouges jeunes et fermes ({0}) s'ouvrent après 1 à 3 heures en carafe.", "Junge, feste Rote ({0}) öffnen sich mit 1–3 Stunden in der Karaffe."],
  decantPinot: ["Pinot Noir and red Burgundy rarely need it: at most a short decant for a young, closed bottle; pour carefully instead.", "Pinot Noir og rød Bourgogne har sjældent brug for det: højst en kort tur i karaffel for en ung, lukket flaske; skænk hellere forsigtigt.", "Le Pinot Noir et le bourgogne rouge en ont rarement besoin : au plus une courte aération pour une bouteille jeune et fermée ; versez plutôt avec soin.", "Pinot Noir und roter Burgunder brauchen es selten: höchstens kurz für eine junge, verschlossene Flasche – lieber vorsichtig einschenken."],
  decantOld: ["Old bottles (20+ years): stand the bottle upright a day ahead, decant just before serving to leave the sediment behind, and drink soon; the fragile aromas fade.", "Gamle flasker (20+ år): stil flasken op en dag i forvejen, dekantér lige før servering for at efterlade bundfaldet, og drik den snart; de skrøbelige aromaer forsvinder.", "Vieilles bouteilles (20 ans et plus) : redressez la bouteille la veille, décantez juste avant de servir pour laisser le dépôt, et buvez vite ; les arômes fragiles s'estompent.", "Alte Flaschen (20+ Jahre): einen Tag vorher aufrecht stellen, kurz vor dem Servieren dekantieren, um das Depot zurückzulassen, und bald trinken – die zarten Aromen verfliegen."],
  decantPort: ["Vintage Port and unfiltered wines throw a heavy sediment: always decant.", "Vintage port og ufiltrerede vine har meget bundfald: dekantér altid.", "Le Porto Vintage et les vins non filtrés ont un dépôt important : toujours décanter.", "Vintage Port und unfiltrierte Weine haben viel Depot: immer dekantieren."],
  decantWhite: ["Whites seldom need it, though a young, tight white Burgundy or Chenin can gain from 30 minutes.", "Hvidvin har sjældent brug for det, men en ung, stram hvid Bourgogne eller Chenin kan vinde ved 30 minutter.", "Les blancs en ont rarement besoin, mais un jeune bourgogne blanc ou un Chenin serré peut gagner 30 minutes d'aération.", "Weißweine brauchen es selten, aber ein junger, straffer weißer Burgunder oder Chenin kann von 30 Minuten profitieren."],
  storage: ["Keep wine at a steady 10–14 °C, 60–75 % humidity, dark and still, bottles with corks lying down. Steadiness matters more than the exact degree.", "Opbevar vin ved stabile 10–14 °C, 60–75 % luftfugtighed, mørkt og roligt, flasker med prop liggende. Stabilitet betyder mere end den præcise grad.", "Gardez le vin à 10–14 °C constants, 60–75 % d'humidité, dans le noir et sans vibrations, les bouteilles bouchées couchées. La stabilité compte plus que le degré exact.", "Wein bei gleichmäßigen 10–14 °C, 60–75 % Luftfeuchte, dunkel und ruhig lagern, Flaschen mit Korken liegend. Gleichmäßigkeit zählt mehr als das genaue Grad."],
  opened: ["After opening, with the cork back in and in the fridge: sparkling 1–3 days (with a stopper), whites and rosé 3–5 days, reds 3–5 days (take them out an hour before), sweet wines about a week, Port and sherry: fino 2–3 days, tawny and oloroso several weeks.", "Efter åbning, med proppen i og i køleskabet: mousserende 1–3 dage (med champagneprop), hvidvin og rosé 3–5 dage, rødvin 3–5 dage (tag den ud en time før), søde vine omkring en uge, portvin og sherry: fino 2–3 dage, tawny og oloroso flere uger.", "Après ouverture, rebouché et au réfrigérateur : effervescents 1 à 3 jours (avec un bouchon adapté), blancs et rosés 3 à 5 jours, rouges 3 à 5 jours (sortez-les une heure avant), liquoreux environ une semaine ; fino 2 à 3 jours, tawny et oloroso plusieurs semaines.", "Nach dem Öffnen, verschlossen im Kühlschrank: Schaumwein 1–3 Tage (mit Verschluss), Weiß und Rosé 3–5 Tage, Rot 3–5 Tage (eine Stunde vorher herausnehmen), Süßwein etwa eine Woche; Fino 2–3 Tage, Tawny und Oloroso mehrere Wochen."],
  pairFor: ["With {0}: {1}.", "Til {0}: {1}.", "Avec {0} : {1}.", "Zu {0}: {1}."],
  pairCellar: ["From your cellar, ready now:", "Fra din kælder, klar nu:", "De votre cave, prêt à boire :", "Aus Ihrem Keller, jetzt trinkreif:"],
  pairCellarAny: ["From your cellar:", "Fra din kælder:", "De votre cave :", "Aus Ihrem Keller:"],
  pairWhich: ["Which dish? I know beef, lamb, game, duck, roast pork, chicken, fish, salmon, shellfish, sushi, spicy food, pasta, mushrooms, vegetarian dishes, charcuterie, cheese, blue cheese, desserts and Christmas dinner.", "Hvilken ret? Jeg kender oksekød, lam, vildt, and, flæskesteg, kylling, fisk, laks, skaldyr, sushi, stærk mad, pasta, svampe, vegetarretter, pålæg, ost, blåskimmelost, dessert og julemiddag.", "Quel plat ? Je connais le bœuf, l'agneau, le gibier, le canard, le porc, le poulet, le poisson, le saumon, les fruits de mer, les sushis, l'épicé, les pâtes, les champignons, les plats végétariens, la charcuterie, le fromage, le bleu, les desserts et Noël.", "Welches Gericht? Ich kenne Rind, Lamm, Wild, Ente, Schweinebraten, Huhn, Fisch, Lachs, Meeresfrüchte, Sushi, Scharfes, Pasta, Pilze, vegetarische Gerichte, Aufschnitt, Käse, Blauschimmelkäse, Desserts und das Weihnachtsessen."],
  drinkNow: ["Ready to drink from your cellar ({0}):", "Klar til at drikke fra din kælder ({0}):", "Prêts à boire dans votre cave ({0}) :", "Jetzt trinkreif aus Ihrem Keller ({0}):"],
  pastPeak: ["past its window", "forbi vinduet", "après sa fenêtre", "über dem Fenster"], soon: ["drink soon", "drik snart", "à boire bientôt", "bald trinken"],
  nothingReady: ["Nothing is in its drinking window right now. The next to open: {0}.", "Intet er i sit drikkevindue lige nu. De næste at åbne: {0}.", "Rien n'est dans sa fenêtre en ce moment. Les prochains à ouvrir : {0}.", "Gerade ist nichts im Trinkfenster. Als Nächstes: {0}."],
  fromYear: ["from {0}", "fra {0}", "à partir de {0}", "ab {0}"],
  count: ["You have <b>{0}</b> ({1}){2}.", "Du har <b>{0}</b> ({1}){2}.", "Vous avez <b>{0}</b> ({1}){2}.", "Sie haben <b>{0}</b> ({1}){2}."],
  countOf: [" — {0}", " — {0}", " — {0}", " – {0}"],
  byStyle: ["By style: {0}.", "Fordelt på stil: {0}.", "Par style : {0}.", "Nach Stil: {0}."],
  where: ["Here's where they are:", "Her er de:", "Voici où ils sont :", "Hier liegen sie:"],
  // Storage (ctx.storage: the planner's fridges, racks and rooms)
  stNone: ["You haven't set up Storage yet. Open Storage to draw your fridges and racks, and I can tell you where every bottle is and where there's room.", "Du har ikke sat dit lager op endnu. Åbn Lager og tegn dine vinkøleskabe og reoler, så kan jeg fortælle, hvor hver flaske står, og hvor der er plads.", "Vous n'avez pas encore configuré votre rangement. Ouvrez Rangement pour dessiner vos armoires à vin et casiers ; je pourrai alors vous dire où se trouve chaque bouteille et où il reste de la place.", "Sie haben Ihr Lager noch nicht eingerichtet. Öffnen Sie Lager und zeichnen Sie Ihre Weinkühlschränke und Regale, dann kann ich Ihnen sagen, wo jede Flasche liegt und wo Platz ist."],
  stFull: ["Every place in your storage is taken. Add a rack or a box in Storage, or make a section bigger.", "Alle pladser på dit lager er optaget. Tilføj en reol eller en kasse på Lager, eller gør en sektion større.", "Toutes les places de votre rangement sont prises. Ajoutez un casier ou une caisse dans Rangement, ou agrandissez une section.", "Alle Plätze in Ihrem Lager sind belegt. Fügen Sie unter Lager ein Regal oder eine Kiste hinzu, oder vergrößern Sie einen Bereich."],
  stFor: ["For {0}:", "Til {0}:", "Pour {0} :", "Für {0}:"],
  stSame: ["next to its own bottles: {0}", "ved siden af sine egne flasker: {0}", "à côté de ses bouteilles : {0}", "neben den eigenen Flaschen: {0}"],
  stFit: ["room in {0} ({1} free)", "plads i {0} ({1} ledige)", "de la place dans {0} ({1} libres)", "Platz in {0} ({1} frei)"],
  stNoFit: ["No section has {0} free places together; the most is in {1} ({2} free).", "Ingen sektion har {0} ledige pladser samlet; flest er der i {1} ({2} ledige).", "Aucune section n'a {0} places libres d'un seul tenant ; le plus est dans {1} ({2} libres).", "Kein Bereich hat {0} freie Plätze zusammen; die meisten hat {1} ({2} frei)."],
  stRoom: ["Room for {0} bottles together:", "Plads til {0} flasker samlet:", "De la place pour {0} bouteilles ensemble :", "Platz für {0} Flaschen zusammen:"],
  stOutK: ["{0} without a place", "{0} uden plads", "{0} sans place", "{0} ohne Platz"],
  stFree1: ["{0} free", "{0} ledige", "{0} libres", "{0} frei"],
  stFreeAll: ["Free places in your storage:", "Ledige pladser på dit lager:", "Places libres dans votre rangement :", "Freie Plätze in Ihrem Lager:"],
  stFreeOf: ["{0} free of {1}", "{0} ledige af {1}", "{0} libres sur {1}", "{0} frei von {1}"],
  stOut: ["Not placed in Storage yet, {0} in all:", "Endnu ikke placeret på lageret, {0} i alt:", "Pas encore placées dans le rangement, {0} en tout :", "Noch nicht im Lager platziert, insgesamt {0}:"],
  stOutN: ["{0} still wait for a place; ask me “what is not placed?”", "{0} venter stadig på en plads; spørg mig “hvad er ikke placeret?”", "{0} attendent encore une place ; demandez-moi « qu'est-ce qui n'est pas placé ? »", "{0} warten noch auf einen Platz; fragen Sie mich „was ist nicht platziert?“"],
  stOutNone: ["Every bottle in your cellar has a place in Storage.", "Alle flasker i din kælder har en plads på lageret.", "Chaque bouteille de votre cave a sa place dans le rangement.", "Jede Flasche Ihres Kellers hat einen Platz im Lager."],
  stHow: ["To put one there: in Storage, tap a free place and type the wine's name.", "Sådan lægger du den der: tryk på en ledig plads på Lager, og skriv vinens navn.", "Pour l'y mettre : dans Rangement, touchez une place libre et tapez le nom du vin.", "So legen Sie sie dorthin: Tippen Sie unter Lager auf einen freien Platz und geben Sie den Namen des Weins ein."],
  noLoc: ["no location set", "ingen placering", "pas d'emplacement", "kein Lagerort"],
  haveYes: ["Yes, {0}:", "Ja, {0}:", "Oui, {0} :", "Ja, {0}:"],
  pkTop: ["I'd open this one:", "Jeg ville åbne denne:", "J'ouvrirais celle-ci :", "Ich würde diese öffnen:"],
  pkFor: ["With {0}, I'd open this one:", "Til {0} ville jeg åbne denne:", "Avec {0}, j'ouvrirais celle-ci :", "Zu {0} würde ich diese öffnen:"],
  cmFor: ["With {1} I'd open {0}.", "Til {1} ville jeg åbne {0}.", "Avec {1}, j'ouvrirais {0}.", "Zu {1} würde ich {0} öffnen."],
  cmTop: ["I'd open {0}.", "Jeg ville åbne {0}.", "J'ouvrirais {0}.", "Ich würde {0} öffnen."],
  cmMid: ["in the middle of its window ({0}).", "midt i sit vindue ({0}).", "au milieu de sa fenêtre ({0}).", "mitten im Trinkfenster ({0})."],
  cmEarly: ["only just coming into its window ({0}): good now, better with a few more years.", "lige på vej ind i sit vindue ({0}): god nu, bedre om nogle år.", "à peine dans sa fenêtre ({0}) : bon maintenant, meilleur dans quelques années.", "gerade erst im Trinkfenster ({0}): jetzt gut, in ein paar Jahren besser."],
  cmLate: ["near the end of its window ({0}): the one that shouldn't wait.", "sidst i sit vindue ({0}): den, der ikke skal vente.", "en fin de fenêtre ({0}) : celui qui ne doit pas attendre.", "am Ende des Trinkfensters ({0}): Der sollte nicht warten."],
  cmYoung: ["too young still ({0}).", "stadig for ung ({0}).", "encore trop jeune ({0}).", "noch zu jung ({0})."],
  cmPast: ["past its window ({0}).", "forbi sit vindue ({0}).", "sa fenêtre est passée ({0}).", "über das Trinkfenster hinaus ({0})."],
  cmFit: ["A classic match for the dish.", "Et klassisk match til retten.", "Un accord classique avec le plat.", "Ein klassischer Begleiter zum Gericht."],
  cmOk: ["Goes well with the dish.", "Går fint til retten.", "S'accorde bien avec le plat.", "Passt gut zum Gericht."],
  cmNoFit: ["Not what the dish asks for.", "Ikke det, retten kalder på.", "Pas ce que le plat demande.", "Nicht das, was das Gericht verlangt."],
  cmSauce0: ["Its acidity cuts through the butter sauce.", "Syren skærer igennem smørsaucen.", "Son acidité tranche avec la sauce au beurre.", "Die Säure schneidet durch die Buttersauce."],
  cmSauce1: ["Its earthy side suits the sauce.", "Dens jordede side klæder saucen.", "Son côté terreux convient à la sauce.", "Seine erdige Seite passt zur Sauce."],
  cmSauce2: ["Its own spice suits the pepper.", "Dens eget krydderi klæder peberet.", "Ses épices s'accordent au poivre.", "Seine Würze passt zum Pfeffer."],
  cmBoth: ["You could also open both and compare them side by side.", "Du kan også åbne begge og smage dem ved siden af hinanden.", "Vous pouvez aussi ouvrir les deux et les comparer.", "Sie können auch beide öffnen und nebeneinander probieren."],
  cmAllYoung: ["None of them is ready yet: give it an hour or two in a decanter.", "Ingen af dem er klar endnu: giv den en time eller to i karaffel.", "Aucun n'est encore prêt : une heure ou deux en carafe.", "Noch ist keiner reif: ein bis zwei Stunden in die Karaffe."],
  luBring: ["I'd bring these:", "Jeg ville tage disse med:", "J'apporterais ceux-ci :", "Ich würde diese mitbringen:"],
  luOpen: ["I'd open these:", "Jeg ville åbne disse:", "J'ouvrirais ceux-ci :", "Ich würde diese öffnen:"],
  luS: ["Bubbles", "Bobler", "Bulles", "Schaumwein"], luW: ["White", "Hvid", "Blanc", "Weiß"], luP: ["Rosé", "Rosé", "Rosé", "Rosé"], luR: ["Red", "Rød", "Rouge", "Rot"], luF: ["Fortified", "Hedvin", "Vin muté", "Likörwein"],
  luNone: ["nothing ready in your cellar", "intet klart i din kælder", "rien de prêt dans votre cave", "nichts Trinkreifes im Keller"],
  yrLight: ["(a year that gains little by waiting)", "(en årgang, der ikke vinder ved at vente)", "(une année qui gagne peu à attendre)", "(ein Jahr, das durch Warten kaum gewinnt)"],
  yrOld: ["(past its best for most wines)", "(forbi toppen for de fleste vine)", "(passée pour la plupart des vins)", "(für die meisten Weine über dem Höhepunkt)"],
  yrLong: ["(a year that rewards waiting)", "(en årgang, der belønner tålmodighed)", "(une année qui récompense la patience)", "(ein Jahr, das Geduld belohnt)"],
  odGrape: ["entered as {0}, but usually {1}: worth checking", "indtastet som {0}, men er normalt {1}: tjek den", "saisi comme {0}, mais c'est d'ordinaire {1} : à vérifier", "als {0} eingetragen, normalerweise aber {1}: bitte prüfen"],
  odColor: ["entered as red, but {0} is a white grape: worth checking", "indtastet som rød, men {0} er en hvid drue: tjek den", "saisi comme rouge, mais {0} est un cépage blanc : à vérifier", "als rot eingetragen, {0} ist aber eine weiße Rebsorte: bitte prüfen"],
  odBought: ["bought in {0} according to the entry, before it was made: check the date", "købt i {0} ifølge indtastningen, før den blev lavet: tjek datoen", "acheté en {0} d'après la saisie, avant d'être fait : date à vérifier", "laut Eintrag {0} gekauft, bevor er gemacht wurde: bitte das Datum prüfen"],
  odClsV: ["entered as {0}, but the vineyard is village level", "indtastet som {0}, men marken er på landsbyniveau", "saisi comme {0}, mais le lieu-dit est au niveau village", "als {0} eingetragen, die Lage ist aber Ortslage"],
  odCls1: ["entered as {0}, but the vineyard is premier cru", "indtastet som {0}, men marken er premier cru", "saisi comme {0}, mais le climat est premier cru", "als {0} eingetragen, die Lage ist aber Premier Cru"],
  odHead: ["These entries look odd. Click Tidy up in your cellar to go through them:", "De her ser forkerte ud. Klik Ryd op i din kælder for at gå dem igennem:", "Ces entrées semblent étranges. Cliquez sur Ranger dans votre cave pour les revoir :", "Diese Einträge sehen seltsam aus. In Ihrem Keller auf Aufräumen klicken, um sie durchzugehen:"],
  odNone: ["I see nothing odd: the grapes fit the places, and no Burgundy is classed above its vineyard as far as I know.", "Jeg ser intet mærkeligt: druerne passer til stederne, og ingen Bourgogne er klassificeret over sin mark, så vidt jeg ved.", "Je ne vois rien d'étrange : les cépages correspondent aux lieux, et aucun bourgogne n'est classé au-dessus de son climat, à ma connaissance.", "Mir fällt nichts auf: Die Rebsorten passen zu den Orten, und kein Burgunder ist meines Wissens über seiner Lage klassifiziert."],
  plHead: ["Your {0}, {1}, the one to drink first at the top:", "Dine {0}, {1}, med den, der skal drikkes først, øverst:", "Vos {0}, {1}, à boire dans cet ordre :", "Ihre {0}, {1}, die zuerst zu trinkende oben:"],
  plPast: ["past its window ({0}): open it at home soon", "forbi sit vindue ({0}): åbn den snart derhjemme", "fenêtre passée ({0}) : à ouvrir bientôt chez vous", "über dem Fenster ({0}): bald zu Hause öffnen"],
  plBy: ["drink it by {0}", "drik den senest i {0}", "à boire d'ici {0}", "bis {0} trinken"],
  plNow: ["drink it now rather than wait (window to {0})", "drik den nu frem for at vente (vindue til {0})", "à boire maintenant plutôt que d'attendre (fenêtre jusqu'en {0})", "lieber jetzt trinken als warten (Fenster bis {0})"],
  plReady: ["ready, no hurry (to {0})", "klar, ingen hast (til {0})", "prête, rien ne presse (jusqu'en {0})", "trinkreif, keine Eile (bis {0})"],
  plWait: ["can wait (to {0})", "kan vente (til {0})", "peut attendre (jusqu'en {0})", "kann warten (bis {0})"],
  plYoung: ["too young, from {0}", "for ung, fra {0}", "trop jeune, à partir de {0}", "zu jung, ab {0}"],
  plNone: ["no window to go by", "intet drikkevindue at gå efter", "pas de fenêtre connue", "kein Trinkfenster bekannt"],
  luCrowd: ["{0} people get about {1} cl each from a bottle, so I've gone for good value and kept the rare ones at home:", "{0} personer får cirka {1} cl hver af en flaske, så jeg er gået efter værdi for pengene og lader de sjældne blive hjemme:", "À {0}, une bouteille fait environ {1} cl chacun : je mise sur le bon rapport qualité-prix et garde les rares à la maison :", "Bei {0} Personen gibt eine Flasche etwa {1} cl pro Kopf, also gute Werte, und die seltenen bleiben zu Hause:"],
  luPrice: ["With price in mind I'd bring these:", "Med prisen i baghovedet ville jeg tage disse med:", "En tenant compte du prix, j'apporterais ceux-ci :", "Mit Blick auf den Preis würde ich diese mitbringen:"],
  luTotal: ["The first picks come to about {0} by your prices.", "Førstevalgene løber op i cirka {0} efter dine priser.", "Les premiers choix font environ {0} selon vos prix.", "Die ersten Vorschläge kommen nach Ihren Preisen auf etwa {0}."],
  luTwo: ["Save these for a dinner for two, and soon:", "Gem disse til en middag for to, og gerne snart:", "Gardez ceux-ci pour un dîner à deux, bientôt :", "Diese für ein Essen zu zweit aufheben, und zwar bald:"],
  rvHead: ["{0} bottles of {1} wines. Yes, there's plenty to like, and a few things I'd change.", "{0} flasker fordelt på {1} vine. Ja, der er meget at glæde sig over, og et par ting, jeg ville ændre.", "{0} bouteilles de {1} vins. Oui, il y a de quoi se réjouir, et deux ou trois choses à changer.", "{0} Flaschen von {1} Weinen. Ja, da gibt es viel Schönes, und ein paar Dinge würde ich ändern."],
  rvGood: ["What I like", "Det kan jeg lide", "Ce qui me plaît", "Was mir gefällt"], rvBad: ["What I'd change", "Det ville jeg ændre", "Ce que je changerais", "Was ich ändern würde"],
  rvRegion: ["It has a clear personality: {0} is {1} % of the bottles.", "Den har en klar profil: {0} er {1} % af flaskerne.", "Elle a une vraie personnalité : {0} représente {1} % des bouteilles.", "Er hat ein klares Profil: {0} macht {1} % der Flaschen aus."],
  rvStars: ["Serious names: {0}.", "Store navne: {0}.", "De grands noms : {0}.", "Große Namen: {0}."],
  rvValue: ["Your best value: {0}, which you gave {1}/10 at {2}", "Mest for pengene: {0}, som du gav {1}/10 til {2}", "Votre meilleur rapport qualité-prix : {0}, noté {1}/10 à {2}", "Ihr bestes Preis-Leistungs-Verhältnis: {0}, {1}/10 bei {2}"],
  rvOnes: ["{0} % of the wines are single bottles, so you never get to follow one as it ages. Three of one tells you more than one of three.", "{0} % af vinene er enkeltflasker, så du kan ikke følge en vin, mens den udvikler sig. Tre af én siger mere end én af tre.", "{0} % des vins sont des bouteilles uniques : impossible d'en suivre un dans le temps. Trois du même en disent plus qu'un de chaque.", "{0} % der Weine sind Einzelflaschen, so lässt sich keiner in der Entwicklung verfolgen. Drei von einem sagen mehr als einer von dreien."],
  rvConc: ["Single-name exposure: {0} is {1} % of the bottles. You have {2} producers, but it's as concentrated as an even spread over {3}.", "Stor enkelteksponering: {0} er {1} % af flaskerne. Du har {2} producenter, men koncentrationen svarer til en jævn fordeling på {3}.", "Forte concentration : {0} représente {1} % des bouteilles. Vous avez {2} producteurs, mais c'est aussi concentré qu'une répartition égale sur {3}.", "Klumpenrisiko: {0} macht {1} % der Flaschen aus. Sie haben {2} Erzeuger, die Konzentration entspricht aber einer gleichmäßigen Verteilung auf {3}."],
  rvMid: ["A gap in the middle: only {0} bottles ready now between {1} and {2} for a good Friday.", "Et hul i midten: kun {0} flasker klar nu mellem {1} og {2} til en god fredag.", "Un creux au milieu : seulement {0} bouteilles prêtes entre {1} et {2} pour un bon vendredi.", "Eine Lücke in der Mitte: nur {0} trinkreife Flaschen zwischen {1} und {2} für einen guten Freitag."],
  rvNv: ["Champagne and other bubbles without a vintage have waited six years or more ({0} bottles). A Tuesday is occasion enough.", "Bobler uden årgang har ventet seks år eller mere ({0} flasker). En tirsdag er anledning nok.", "Des bulles sans millésime attendent depuis six ans ou plus ({0} bouteilles). Un mardi suffit comme occasion.", "Schaumweine ohne Jahrgang warten seit sechs Jahren oder länger ({0} Flaschen). Ein Dienstag ist Anlass genug."],
  rvPast: ["Held past maturity: {0} bottles are past their estimated window.", "Holdt ud over udløb: {0} flasker er forbi deres anslåede vindue.", "Gardées au-delà de l'échéance : {0} bouteilles ont dépassé leur fenêtre estimée.", "Über die Fälligkeit hinaus gehalten: {0} Flaschen haben ihr geschätztes Trinkfenster überschritten."],
  rvBest: ["If I could steal one, it would be {0}. Which one are you most looking forward to?", "Hvis jeg kunne stjæle én, var det {0}. Hvilken glæder du dig mest til?", "Si je pouvais en voler une, ce serait {0}. Laquelle vous fait le plus envie ?", "Wenn ich eine stehlen könnte, dann {0}. Auf welche freuen Sie sich am meisten?"],
  odCls0: ["entered as {0}, but the vineyard is {1}", "indtastet som {0}, men marken er {1}", "saisi comme {0}, mais le climat est {1}", "als {0} eingetragen, die Lage ist aber {1}"],
  bgTake: ["Good, those are in.", "Godt, de er med.", "Très bien, c'est noté.", "Gut, die sind dabei."],
  bgOld: ["The {0} has been with you since {1}, so its time is now. Open it early, as the aperitif, rather than at midnight:", "{0} har ligget hos dig siden {1}, så dens tid er nu. Åbn den tidligt som aperitif frem for ved midnat:", "{0} est chez vous depuis {1} : c'est le moment. Ouvrez-le tôt, à l'apéritif, plutôt qu'à minuit :", "{0} liegt seit {1} bei Ihnen, die Zeit ist also jetzt. Früh öffnen, als Aperitif, nicht erst um Mitternacht:"],
  bgOldOk: ["Nutty, toasty and still lively: you've rescued it. Softer bubbles are normal at this age.", "Nøddet, ristet og stadig livlig: så har du reddet den. Blødere bobler er normalt i den alder.", "Noisette, grillé et encore vif : vous l'avez sauvé. Des bulles plus douces sont normales à cet âge.", "Nussig, röstig und noch lebendig: gerettet. Weichere Perlen sind in dem Alter normal."],
  bgOldBad: ["Flat, brown or smelling of bruised apple: thank it for its service and open the {0}.", "Flad, brun eller med duft af stødt æble: tak den for indsatsen, og åbn {0}.", "Plat, brun ou à l'odeur de pomme blette : remerciez-le et ouvrez {0}.", "Schal, braun oder mit Geruch nach angestoßenem Apfel: für den Einsatz danken und {0} öffnen."],
  bgOldBad0: ["Flat, brown or smelling of bruised apple: it's past it, so have something else cold.", "Flad, brun eller med duft af stødt æble: så er den forbi, så hav noget andet på køl.", "Plat, brun ou à l'odeur de pomme blette : il est passé, gardez autre chose au frais.", "Schal, braun oder mit Geruch nach angestoßenem Apfel: vorbei, also etwas anderes kalt stellen."],
  bgFresh: ["The {0} is down as bought in {1}, so it can wait if you don't need it.", "{0} står som købt i {1}, så den kan sagtens vente, hvis du ikke får brug for den.", "{0} est noté comme acheté en {1} : il peut attendre s'il ne sert pas.", "{0} ist als {1} gekauft eingetragen und kann warten, falls er nicht gebraucht wird."],
  bgSwap: ["Good shout: take {0} instead of {1}.", "God idé: tag {0} i stedet for {1}.", "Bonne idée : prenez {0} plutôt que {1}.", "Gute Idee: {0} statt {1} mitnehmen."],
  bgRescue: ["Yes, take {0} now while it still has something to give, and keep {1} in reserve.", "Ja, tag {0} nu, mens den stadig har noget at give, og hold {1} i reserve.", "Oui, prenez {0} tant qu'il a encore quelque chose à offrir, et gardez {1} en réserve.", "Ja, {0} jetzt mitnehmen, solange er noch etwas zu geben hat, und {1} in Reserve halten."],
  bgKeep: ["I'd stay with {0} and leave {1} at home.", "Jeg ville holde fast i {0} og lade {1} blive hjemme.", "Je resterais sur {0} et laisserais {1} à la maison.", "Ich würde bei {0} bleiben und {1} zu Hause lassen."],
  bgIn: ["{0} is already in the bag.", "{0} er allerede i tasken.", "{0} est déjà dans le sac.", "{0} ist schon in der Tasche."],
  bgAdd: ["Yes, there's room for {0}.", "Ja, der er plads til {0}.", "Oui, il y a de la place pour {0}.", "Ja, für {0} ist noch Platz."],
  bgGc: ["better origin: from a grand cru village, whose wines tend to cope well with age", "bedre ophav: fra en grand cru-by, hvis vine som regel klarer alderen godt", "meilleure origine : d'un village grand cru, dont les vins vieillissent en général bien", "bessere Herkunft: aus einem Grand-Cru-Dorf, dessen Weine meist gut altern"],
  bgPn: ["Pinot Noir, which generally ages better than Meunier", "Pinot Noir, som generelt ældes bedre end Meunier", "du Pinot Noir, qui vieillit en général mieux que le Meunier", "Pinot Noir, der meist besser altert als Meunier"],
  bgLater: ["probably younger: bought in {0}, against {1} (if the dates are right; look for a disgorgement date on the back label)", "sandsynligvis yngre: købt i {0} mod {1} (hvis datoerne passer; se efter en dégorgement-dato på bagetiketten)", "sans doute plus jeune : acheté en {0}, contre {1} (si les dates sont justes ; cherchez la date de dégorgement au dos)", "vermutlich jünger: {0} gekauft, gegenüber {1} (falls die Daten stimmen; Degorgierdatum auf dem Rückenetikett suchen)"],
  bgCheaper: ["cheaper: {0} against {1}", "billigere: {0} mod {1}", "moins cher : {0} contre {1}", "günstiger: {0} gegenüber {1}"],
  bgPlenty: ["you have {0} of it", "du har {0} af den", "vous en avez {0}", "Sie haben {0} davon"],
  bgYoung: ["{0} still has its best years ahead", "{0} har stadig sine bedste år foran sig", "{0} a encore ses meilleures années devant lui", "{0} hat die besten Jahre noch vor sich"],
  bgLoser: ["{0} is then one to open at home in the next few days. If it's dead, it goes in a sauce and you've lost nothing on the big night.", "{0} er så en til at åbne hjemme en af de nærmeste dage. Er den død, ryger den i en sauce, og intet er tabt på den store aften.", "{0} sera alors à ouvrir chez vous ces jours-ci. S'il est mort, il finira en sauce et la grande soirée est sauve.", "{0} dann in den nächsten Tagen zu Hause öffnen. Ist er hinüber, kommt er in die Sauce, und am großen Abend ist nichts verloren."],
  bgHome: ["No, that one stays home:", "Nej, den bliver hjemme:", "Non, celui-ci reste à la maison :", "Nein, der bleibt zu Hause:"],
  bgHomeAll: ["No, they stay home:", "Nej, de bliver hjemme:", "Non, ils restent à la maison :", "Nein, die bleiben zu Hause:"],
  bgOut: ["Fine, out it goes:", "Fint, så ryger den ud:", "D'accord, on l'enlève :", "Gut, dann fliegt er raus:"],
  bgWait: ["too young to be at its best, so leave it until around {0}", "for ung til at være på toppen, så lad den ligge til omkring {0}", "trop jeune pour être à son mieux, attendez {0} environ", "zu jung, um am besten zu sein, also bis etwa {0} liegen lassen"],
  bgReady: ["ready, and good until about {0}", "klar, og god til omkring {0}", "prêt, et bon jusque vers {0}", "trinkreif und gut bis etwa {0}"],
  bgClose: ["a real contender, ready until about {1}; I'd just find {0} more of an occasion", "en reel kandidat, klar til omkring {1}; jeg synes bare, {0} er mere en begivenhed", "un vrai candidat, prêt jusque vers {1} ; {0} fait simplement plus d'effet", "ein echter Kandidat, trinkreif bis etwa {1}; {0} ist nur eher etwas Besonderes"],
  bgIfRich: ["Swap in {0} if dinner is rich, tomato-based or very meaty: its acidity handles that better.", "Byt til {0}, hvis maden er fed, med tomat eller meget kød: syren klarer det bedre.", "Passez à {0} si le repas est riche, à la tomate ou très carné : son acidité s'en sort mieux.", "Zu {0} wechseln, wenn das Essen üppig, mit Tomate oder sehr fleischig ist: Die Säure kommt damit besser zurecht."],
  bgIfMany: ["{0} is also the one if the bottle goes quickly round the table, as you'd have {1} more at home.", "{0} er også den rigtige, hvis flasken går hurtigt rundt om bordet, for du har {1} mere derhjemme.", "{0} convient aussi si la bouteille fait vite le tour de la table : il vous en resterait {1}.", "{0} passt auch, wenn die Flasche schnell die Runde macht: Zu Hause wären noch {1}."],
  bgIt: ["It", "Den", "Il", "Er"],
  bgBag: ["In the bag", "I tasken", "Dans le sac", "In der Tasche"], bgSweet: ["Dessert", "Dessert", "Dessert", "Dessert"], bgSpare: ["In reserve, only if needed", "I reserve, kun hvis der er brug for den", "En réserve, si besoin", "In Reserve, nur bei Bedarf"],
  bgSum: ["That's about {0} by your prices.", "Det er cirka {0} efter dine priser.", "Cela fait environ {0} selon vos prix.", "Das sind nach Ihren Preisen etwa {0}."],
  bgSum2: ["That's about {0} by your prices, or {1} if the reserve gets opened.", "Det er cirka {0} efter dine priser, eller {1} hvis reserven bliver åbnet.", "Cela fait environ {0} selon vos prix, ou {1} si la réserve est ouverte.", "Das sind nach Ihren Preisen etwa {0}, oder {1}, wenn die Reserve geöffnet wird."],
  bgStand: ["Stand {0} up the night before, open it just before serving and pour gently: no long decant for an old red.", "Stil {0} op aftenen før, åbn den lige før servering, og skænk forsigtigt: ingen lang dekantering til en gammel rødvin.", "Mettez {0} debout la veille, ouvrez-le juste avant de servir et versez doucement : pas de long carafage pour un vieux rouge.", "{0} am Vorabend aufstellen, kurz vor dem Servieren öffnen und vorsichtig einschenken: kein langes Dekantieren bei altem Rotwein."],
  luRate: ["you gave it {0}/10", "du gav den {0}/10", "votre note : {0}/10", "Ihre Note: {0}/10"],
  luHouse: ["{0} bottles from this producer", "{0} flasker fra producenten", "{0} bouteilles de ce producteur", "{0} Flaschen von diesem Erzeuger"],
  luPremox: ["old white Burgundy can be oxidised: have a backup", "ældre hvid Bourgogne kan være oxideret: hav en reserve", "un vieux bourgogne blanc peut être oxydé : prévoyez une réserve", "alter weißer Burgunder kann oxidiert sein: Ersatz bereithalten"],
  luHome: ["Leave these at home, their best years are ahead:", "Lad disse blive hjemme, de har deres bedste år foran sig:", "Laissez ceux-ci à la maison, leurs plus belles années sont devant eux :", "Diese zu Hause lassen, ihre besten Jahre kommen noch:"],
  luElse: ["Or:", "Ellers:", "Sinon :", "Oder:"],
  luRisk: ["Open soon at home, with a backup ready (past, or near the end of, their estimated window):", "Åbn snart derhjemme, og hav en reserve klar (forbi eller sidst i deres anslåede vindue):", "À ouvrir bientôt chez vous, avec une réserve (au-delà ou en fin de leur fenêtre estimée) :", "Bald zu Hause öffnen, mit Ersatz (über oder am Ende des geschätzten Trinkfensters):"],
  pkMany: ["You have more than one of these:", "Dem her har du flere af:", "Vous en avez plusieurs de ceux-ci :", "Davon haben Sie mehrere:"],
  pkManyNo: ["You don't have that many of the same. These come closest:", "Så mange har du ikke af den samme. Tættest på:", "Vous n'en avez pas autant de la même. Au plus proche :", "So viele haben Sie von keinem davon. Am nächsten dran:"],
  pkOther: ["Then one of these:", "Så en af disse:", "Alors l'un de ceux-ci :", "Dann einen von diesen:"],
  pkNoMore: ["Nothing more in your cellar fits that.", "Der er ikke mere i din kælder, der passer til det.", "Rien d'autre dans votre cave ne correspond.", "Mehr Passendes ist nicht in Ihrem Keller."],
  pkBest: ["Your finest:", "Din fineste:", "Votre plus belle bouteille :", "Ihre feinste Flasche:"],
  pkAlso: ["Also good:", "Også gode:", "Également :", "Ebenfalls gut:"],
  pkYoung: ["None of them is quite ready yet. The nearest:", "Ingen af dem er helt klar endnu. Tættest på:", "Aucune n'est tout à fait prête. Les plus proches :", "Noch ist keine ganz so weit. Am nächsten dran:"],
  pkNone: ["I can't find that in your cellar. Ready now, and closest to it:", "Det kan jeg ikke finde i din kælder. Klar nu og tættest på:", "Je ne trouve pas cela dans votre cave. Prêt à boire, et le plus proche :", "Das finde ich in Ihrem Keller nicht. Trinkreif und am nächsten dran:"],
  pkNy: ["For New Year's Eve. Bubbles for midnight:", "Til nytårsaften. Bobler til midnat:", "Pour la Saint-Sylvestre. Des bulles pour minuit :", "Für Silvester. Schaumwein für Mitternacht:"],
  pkNyDin: ["And with dinner:", "Og til maden:", "Et à table :", "Und zum Essen:"],
  pkReady: ["ready now", "klar nu", "prête à boire", "jetzt trinkreif"], pkYoungW: ["too young", "for ung", "trop jeune", "zu jung"],
  pkWait: ["Leave these for now:", "Lad disse ligge lidt endnu:", "À laisser dormir encore :", "Diese noch liegen lassen:"],
  pkWaitNo: ["Nothing you have needs to wait: it can all be opened.", "Du har intet, der skal vente: det hele kan åbnes.", "Rien n'a besoin d'attendre : tout peut s'ouvrir.", "Nichts muss warten: Alles kann geöffnet werden."],
  haveNo: ["No, I can't find {0} in your cellar.", "Nej, jeg kan ikke finde {0} i din kælder.", "Non, je ne trouve pas {0} dans votre cave.", "Nein, {0} finde ich in Ihrem Keller nicht."],
  noCellar: ["Log in to your cellar and I can answer about your own bottles.", "Log ind i din kælder, så kan jeg svare om dine egne flasker.", "Connectez-vous à votre cave et je pourrai parler de vos bouteilles.", "Melden Sie sich in Ihrem Keller an, dann kann ich über Ihre Flaschen sprechen."],
  emptyCellar: ["Your cellar is empty so far.", "Din kælder er tom indtil videre.", "Votre cave est vide pour l'instant.", "Ihr Keller ist noch leer."],
  priciest: ["Your most expensive bottles:", "Dine dyreste flasker:", "Vos bouteilles les plus chères :", "Ihre teuersten Flaschen:"],
  oldest: ["Your oldest vintages:", "Dine ældste årgange:", "Vos plus vieux millésimes :", "Ihre ältesten Jahrgänge:"],
  worth: ["Your cellar holds {0} bottles; at what you paid that is {1}{2}.", "Din kælder rummer {0} flasker; til købsprisen er det {1}{2}.", "Votre cave compte {0} bouteilles ; au prix d'achat, cela fait {1}{2}.", "Ihr Keller hat {0} Flaschen; zum Kaufpreis sind das {1}{2}."],
  ageFor: ["<b>{0}</b>: typically at its best <b>{1}–{2} years</b> after the vintage.", "<b>{0}</b>: typisk bedst <b>{1}–{2} år</b> efter høståret.", "<b>{0}</b> : en général à son meilleur <b>{1} à {2} ans</b> après le millésime.", "<b>{0}</b>: typischerweise <b>{1}–{2} Jahre</b> nach dem Jahrgang am besten."],
  ageYoung: ["<b>{0}</b>: best young, within <b>{1} years</b> of the vintage.", "<b>{0}</b>: bedst ung, inden for <b>{1} år</b> efter høståret.", "<b>{0}</b> : meilleur jeune, dans les <b>{1} ans</b> qui suivent le millésime.", "<b>{0}</b>: am besten jung, binnen <b>{1} Jahren</b> nach dem Jahrgang."],
  ageYear: ["A {0} would be at its best about <b>{1}–{2}</b>.", "En {0}'er er bedst omkring <b>{1}–{2}</b>.", "Un {0} serait à son meilleur vers <b>{1}–{2}</b>.", "Ein {0}er ist etwa <b>{1}–{2}</b> am besten."],
  ageTip: ["That is a typical good bottle: the best producers and years keep longer, and whether you like young fruit or mature flavours matters as much.", "Det gælder en typisk god flaske: de bedste producenter og år holder længere, og om du kan lide ung frugt eller modne smage betyder lige så meget.", "C'est vrai d'une bonne bouteille typique : les meilleurs domaines et millésimes vont plus loin, et votre goût pour le fruit jeune ou les arômes évolués compte autant.", "Das gilt für eine typische gute Flasche: die besten Erzeuger und Jahre halten länger, und ob Sie junge Frucht oder gereifte Aromen mögen, zählt ebenso."],
  ageTiers: ["Burgundy keeps by level: regional wines 2–6 years, village 4–12 (whites 3–10), premier cru 7–20 (5–15), grand cru 10–30 (8–20).", "Bourgogne holder efter niveau: regionale vine 2–6 år, landsby 4–12 (hvide 3–10), premier cru 7–20 (5–15), grand cru 10–30 (8–20).", "La Bourgogne se garde selon le niveau : régionales 2 à 6 ans, villages 4 à 12 (blancs 3 à 10), premiers crus 7 à 20 (5 à 15), grands crus 10 à 30 (8 à 20).", "Burgund hält je nach Stufe: regionale Weine 2–6 Jahre, Village 4–12 (Weiße 3–10), Premier Cru 7–20 (5–15), Grand Cru 10–30 (8–20)."],
  ageYours: ["Your bottles and their drink windows:", "Dine flasker og deres drikkevinduer:", "Vos bouteilles et leurs fenêtres de dégustation :", "Ihre Flaschen und ihre Trinkfenster:"],
  ageWhich: ["Which wine? Name an appellation, a grape or one of your bottles: for example \"How long can I keep Barolo?\"", "Hvilken vin? Nævn en appellation, en drue eller en af dine flasker: fx \"Hvor længe kan jeg lagre Barolo?\"", "Quel vin ? Citez une appellation, un cépage ou une de vos bouteilles : par exemple « Combien de temps garder un Barolo ? »", "Welcher Wein? Nennen Sie eine Appellation, eine Rebsorte oder eine Ihrer Flaschen – etwa „Wie lange kann ich Barolo lagern?“"],
  keeps: ["Keeps: typically {0}–{1} years.", "Holdbarhed: typisk {0}–{1} år.", "Garde : en général {0} à {1} ans.", "Lagerfähig: typischerweise {0}–{1} Jahre."],
  bestFor: ["The best vintages for {0}:", "De bedste årgange for {0}:", "Les meilleurs millésimes pour {0} :", "Die besten Jahrgänge für {0}:"],
  windowTo: ["drink {0}–{1}", "drik {0}–{1}", "à boire {0}–{1}", "trinken {0}–{1}"],
  worthNow: [", and {0} at the values you've set", ", og {0} efter de værdier, du har sat", ", et {0} selon les valeurs que vous avez indiquées", ", und {0} nach den von Ihnen gesetzten Werten"],
  recCellar: ["From your own cellar, ready to drink:", "Fra din egen kælder, klar til at drikke:", "De votre propre cave, prêts à boire :", "Aus Ihrem eigenen Keller, trinkreif:"],
  recBuy: ["Worth buying{0}:", "Værd at købe{0}:", "À acheter{0} :", "Kaufenswert{0}:"],
  recUpTo: [" for up to {0} a bottle", " til højst {0} flasken", " jusqu'à {0} la bouteille", " bis {0} pro Flasche"],
  recOne: ["For {0} I'd buy one great bottle:", "For {0} ville jeg købe én stor flaske:", "Avec {0}, j'achèterais une grande bouteille :", "Für {0} würde ich eine große Flasche kaufen:"],
  recSix: ["Or make it six bottles at about {0} each:", "Eller gør det til seks flasker til ca. {0} stykket:", "Ou six bouteilles à environ {0} chacune :", "Oder sechs Flaschen zu je etwa {0}:"],
  recTaste: ["You drink a lot of {0}, so I started there.", "Du drikker meget {0}, så jeg startede der.", "Vous buvez beaucoup de {0}, j'ai donc commencé par là.", "Sie trinken viel {0}, also habe ich dort angefangen."],
  recNone: ["I have no picks for that yet. Try a region (Burgundy, Barolo, Champagne, Rioja, Mosel …), a grape or a budget.", "Jeg har ingen forslag til det endnu. Prøv et område (Bourgogne, Barolo, Champagne, Rioja, Mosel …), en drue eller et budget.", "Je n'ai pas encore de suggestion pour cela. Essayez une région (Bourgogne, Barolo, Champagne, Rioja, Moselle …), un cépage ou un budget.", "Dafür habe ich noch keine Empfehlung. Versuchen Sie eine Region (Burgund, Barolo, Champagne, Rioja, Mosel …), eine Rebsorte oder ein Budget."],
  recPrices: ["Rough shop prices for a recent vintage; older vintages and magnums cost more, and prices move.", "Cirka butikspriser for en nyere årgang; ældre årgange og magnummer koster mere, og priserne flytter sig.", "Prix indicatifs en boutique pour un millésime récent ; les vieux millésimes et les magnums coûtent plus, et les prix bougent.", "Ungefähre Ladenpreise für einen jüngeren Jahrgang; ältere Jahrgänge und Magnums kosten mehr, und Preise ändern sich."],
  prefPick: ["If I had to choose: <b>{0}</b>.", "Hvis jeg skulle vælge: <b>{0}</b>.", "S'il fallait choisir : <b>{0}</b>.", "Wenn ich wählen müsste: <b>{0}</b>."],
  prefDeeper: ["It has more depth, and it keeps far longer.", "Den har mere dybde, og den holder meget længere.", "Il a plus de profondeur et se garde bien plus longtemps.", "Er hat mehr Tiefe und hält viel länger."],
  vsFar: ["<b>{0}</b>, by far: {1} against {2}.", "<b>{0}</b>, med længder: {1} mod {2}.", "<b>{0}</b>, de loin : {1} contre {2}.", "<b>{0}</b>, mit Abstand: {1} gegen {2}."],
  vsClear: ["<b>{0}</b>, clearly: {1} against {2}.", "<b>{0}</b>, tydeligt: {1} mod {2}.", "<b>{0}</b>, nettement : {1} contre {2}.", "<b>{0}</b>, deutlich: {1} gegen {2}."],
  vsClose: ["A close call: {0} and {1} are both {2}, so choose by style.", "Tæt løb: {0} og {1} er begge {2}, så vælg efter stil.", "Très proches : {0} et {1} sont tous deux {2}, alors choisissez selon le style.", "Knapp: {0} und {1} sind beide {2}, also wählen Sie nach Stil."],
  vsHats: ["{0} is the harder year, and in a year like that the producer matters more than the vintage: if someone made a fine {0}, hats off to them. Those wines are often ready sooner, too.",
    "{0} er det sværere år, og i et år som det betyder producenten mere end årgangen: hvis nogen har lavet en fin {0}, så hatten af for dem. De vine er også ofte klar tidligere.",
    "{0} est l'année la plus difficile, et dans une telle année le producteur compte plus que le millésime : si quelqu'un a réussi un beau {0}, chapeau. Ces vins sont souvent prêts plus tôt.",
    "{0} ist das schwierigere Jahr, und in so einem Jahr zählt der Erzeuger mehr als der Jahrgang: Wer einen feinen {0}er gemacht hat, Hut ab. Solche Weine sind oft auch früher trinkreif."],
  vsYours: ["Your bottles from these years:", "Dine flasker fra de år:", "Vos bouteilles de ces millésimes :", "Ihre Flaschen aus diesen Jahren:"],
  prefClose: ["A close call: both are among the world's great wines. Your cellar tips it.", "Tæt løb: begge hører til verdens store vine. Din kælder afgør det.", "Match serré : tous deux comptent parmi les grands vins du monde. Votre cave fait pencher la balance.", "Knappe Sache: beide gehören zu den großen Weinen der Welt. Ihr Keller gibt den Ausschlag."],
  prefCloseNo: ["A close call: both are among the world's great wines.", "Tæt løb: begge hører til verdens store vine.", "Match serré : tous deux comptent parmi les grands vins du monde.", "Knappe Sache: beide gehören zu den großen Weinen der Welt."],
  prefOther: ["{0} has its moments too: {1}", "{0} har også sine øjeblikke: {1}", "{0} a aussi ses moments : {1}", "Auch {0} hat seine Momente: {1}"],
  prefKeeps: ["keeps {0}–{1} years", "holder {0}–{1} år", "se garde {0} à {1} ans", "hält {0}–{1} Jahre"],
  prefPrice: ["about {0}–{1} a bottle", "ca. {0}–{1} flasken", "environ {0} à {1} la bouteille", "etwa {0}–{1} pro Flasche"],
  prefYours: ["In your cellar: {0}.", "I din kælder: {0}.", "Dans votre cave : {0}.", "In Ihrem Keller: {0}."],
  prefTaste: ["In the end it's your glass: taste them side by side.", "I sidste ende er det dit glas: smag dem side om side.", "Au fond, c'est votre verre : goûtez-les côte à côte.", "Am Ende ist es Ihr Glas: probieren Sie sie nebeneinander."],
  prefOne: ["Name two and I'll pick one: for example \"Barolo or Barbaresco?\"", "Nævn to, så vælger jeg: fx \"Barolo eller Barbaresco?\"", "Citez-en deux et je choisis: par exemple « Barolo ou Barbaresco ? »", "Nennen Sie zwei, und ich wähle – etwa „Barolo oder Barbaresco?“"],
};
const say = (lang, key, ...a) => { const v = SAY[key]; const s = v ? (v[Math.max(0, L.indexOf(lang))] || v[0]) : key;
  return String(s).replace(/\{(\d)\}/g, (m, i) => a[i] == null ? "" : a[i]).replace(/\.\.$/, "."); };
const sayArr = (lang, key) => SAY[key][Math.max(0, L.indexOf(lang))];
const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const kr = n => Math.round(n).toLocaleString("da-DK") + " kr.";

// ── words that tell what is asked (normalised; any of the four languages) ──
const W = {
  vintage: ["vintage", "vintages", "good year", "great year", "bad year", "argang", "argange", "godt ar", "gode ar", "millesime", "millesimes", "annee", "bonne annee", "jahrgang", "jahrgange", "gutes jahr", "how was", "hvordan var", "comment etait", "wie war"],
  temp: ["temperature", "temp", "serve", "serving", "servere", "servering", "serveringstemperatur", "temperatur", "servir", "service", "servieren", "trinktemperatur", "how cold", "how warm", "hvor kold", "hvor varm", "chill", "kold", "kolde"],
  decant: ["decant", "decanting", "decanter", "dekanter", "dekantere", "dekantering", "karaffel", "carafe", "carafer", "decanter", "dekantieren", "karaffe", "breathe", "lufte", "aerate", "aerer", "aerer"],
  storage: ["store", "storing", "storage", "cellar temperature", "opbevar", "opbevare", "opbevaring", "conserver", "conservation", "stocker", "lagern", "lagerung", "aufbewahren", "humidity", "luftfugtighed", "humidite", "luftfeuchtigkeit"],
  opened: ["opened", "open bottle", "after opening", "keep after", "abnet", "abnede", "efter abning", "ouverte", "ouvert", "entamee", "geoffnet", "angebrochen", "nach dem offnen", "how long does", "how long will", "hvor laenge", "combien de temps", "wie lange"],
  pair: ["goes with", "go with", "goes well", "go well", "well with", "what wine with", "wine with", "vin til", "vin avec", "wein zu", "pair", "pairing", "match with", "with dinner", "eat with", "drink with", "serve with", "passer til", "passer med", "til maden", "drikke til", "avec", "accord", "accorder", "accompagner", "passt zu", "passen zu", "dazu", "zum essen", "trinken zu"],
  drinkNow: ["drink now", "tonight", "this evening", "ce soir", "ready", "drinkable", "ready to drink", "open tonight", "should i open", "should i drink", "what to drink", "what to open", "drikke nu", "drikkeklar", "drikkeklare", "klar til", "klar", "parat", "skal jeg abne", "skal jeg drikke", "i aften", "a boire", "pret a boire", "pret", "prete", "que boire", "quoi ouvrir", "ouvrir ce soir", "trinkreif", "trinkbereit", "jetzt trinken", "soll ich offnen", "soll ich trinken", "heute abend"],
  howMany: ["how many", "how much", "hvor mange", "hvor meget", "combien", "wie viele", "wie viel", "number of", "antal", "count"],
  stFree: ["free space", "free places", "free spots", "room for", "space for", "where can i put", "where should i put", "where do i put", "where to put", "plads til", "ledig plads", "ledige pladser", "fri plads", "hvor skal jeg laegge", "hvor skal jeg placere", "hvor skal jeg stille", "hvor kan jeg laegge", "hvor kan jeg stille", "de la place", "place libre", "places libres", "ou ranger", "ou mettre", "ou placer", "platz fur", "freie platze", "freier platz", "wohin mit", "wohin soll ich", "wo kann ich"],
  stOut: ["not placed", "unplaced", "without a place", "have no place", "ikke placeret", "ikke placerede", "uden plads", "non place", "non places", "non placees", "sans place", "nicht platziert", "ohne platz"],
  where: ["where is", "where are", "where s", "wheres", "hvor er", "hvor star", "hvor ligger", "ou est", "ou sont", "wo ist", "wo sind", "wo liegt", "wo liegen", "wo steht", "find my", "find min", "find mine"],
  have: ["vis mine", "vis alle mine", "show my", "show me my", "list my", "montre mes", "montre moi mes", "zeig meine", "zeig mir meine", "do i have", "have i got", "have i", "har jeg", "ai je", "est ce que j ai", "habe ich", "hab ich"],
  pricey: ["most expensive", "priciest", "dyreste", "plus cher", "plus chers", "plus chere", "teuerste", "teuersten"],
  oldest: ["oldest", "aeldste", "plus vieux", "plus vieille", "alteste", "altesten"],
  worth: ["worth", "value of my", "vaerdi", "vaerd", "valeur", "wert", "what is my cellar"],
  // "I'd like one of…", "find me…", "open something nice": a bottle is wanted
  wish: ["i d like", "i would like", "i want", "i fancy", "in the mood for", "feel like", "give me", "find me", "find a", "find an", "pick", "choose", "open something", "open a", "something nice", "something special", "something good",
    "vil gerne have", "vil gerne drikke", "vil gerne abne", "kunne taenke mig", "lyst til", "giv mig", "find en", "find noget", "find mig", "vaelg", "abn", "abne noget", "abne en",
    "je voudrais", "j aimerais", "envie de", "envie d un", "donne moi", "trouve moi", "choisis", "ouvrir un", "ouvrir une", "ich mochte", "ich hatte gern", "lust auf", "gib mir", "such mir", "wahle", "einen aufmachen"],
  fine: ["good", "nice", "fine", "finer", "great", "special", "best", "better", "finest", "god", "gode", "godt", "fin", "fine", "fint", "flot", "flotte", "laekker", "laekre", "laekkert", "saerlig", "saerligt", "speciel", "specielt", "bedste", "fineste",
    "bon", "bons", "bonne", "bonnes", "beau", "belle", "belles", "grand", "grande", "special", "speciale", "meilleur", "meilleure", "meilleurs", "meilleures", "gut", "gute", "guten", "guter", "gutes", "besonderes", "besondere", "beste", "besten", "bester", "feine", "feinen", "feinste", "feinsten"],
  finest: ["best", "finest", "bedste", "fineste", "flotteste", "meilleur", "meilleure", "meilleurs", "meilleures", "beste", "besten", "bester", "feinste", "feinsten"],
  plain: ["cheap", "everyday", "weekday", "weeknight", "simple", "inexpensive", "billig", "billigt", "billige", "hverdag", "hverdagsvin", "hverdagsrod", "hverdags", "til hverdag", "enkel", "simpel", "pas cher", "pas chere", "tous les jours", "quotidien", "simple", "einfach", "einfachen", "einfacher", "gunstig", "gunstigen", "alltag", "alltagswein"],
  newYear: ["new year", "new years", "new year s", "new year s eve", "midnight", "nytar", "nytarsaften", "nytarsmiddag", "midnat", "nouvel an", "reveillon", "saint sylvestre", "minuit", "silvester", "neujahr", "mitternacht"],
  wait: ["vente med", "gemme lidt", "lade ligge", "skal ligge", "for unge", "for ung", "too young", "wait", "waiting", "hold on to", "keep longer", "not ready", "ikke klar", "attendre", "trop jeune", "trop jeunes", "laisser vieillir", "warten", "zu jung", "liegen lassen", "nicht reif"],
  help: ["help", "hjaelp", "aide", "hilfe", "hello", "hi", "hej", "bonjour", "hallo", "what can you", "hvad kan du", "que sais tu", "que peux tu", "was kannst du"],
  my: ["my", "mine", "min", "mit", "mine", "mon", "ma", "mes", "mein", "meine", "meinen", "i have", "jeg har", "j ai", "ich habe", "cellar", "kaelder", "cave", "keller"],
  red: ["red", "reds", "rod", "rode", "rodvin", "rodvine", "rodt", "rouge", "rouges", "rot", "rote", "roten", "rotwein", "rotweine", "rotweinen", "roter", "rotes", "rosso", "tinto"],
  white: ["white", "whites", "hvid", "hvide", "hvidvin", "hvidvine", "hvidt", "blanc", "blancs", "weiss", "weisse", "weissen", "weisswein", "weissweine", "weisser", "blanche", "blanches", "bianco", "blanco"],
  sparkling: ["sparkling", "bubbles", "mousserende", "bobler", "effervescent", "petillant", "schaumwein", "sekt", "champagne", "boblevand", "bulles", "champagner", "crement", "cremant"],
  rose: ["rose", "rosé", "rosevin"],
  sweet: ["sweet", "dessert wine", "sod", "sode", "dessertvin", "liquoreux", "moelleux", "suss", "susswein"],
  oldW: ["old", "aged", "mature", "gammel", "gamle", "moden", "vieux", "vieille", "alt", "alte", "gereift"],
  age: ["how long can i keep", "how long should i keep", "how long to keep", "how long will it keep", "how long can i age", "how long to age", "how long can it age", "how long can you keep",
    "how long does it keep", "how long can", "how long should", "how long to", "keep for", "age for", "ageing potential", "aging potential", "ageing", "aging", "ageworthy", "age worthy", "cellar for", "can i cellar", "when to drink",
    "when should i drink", "when should i open", "lagre", "lagres", "lagring", "lagringspotentiale", "holdbar", "holdbarhed", "hvor laenge kan", "hvor laenge skal", "hvor laenge holder", "hvornar skal jeg drikke",
    "hvornar skal jeg abne", "potentiel de garde", "garde", "garder", "vieillir", "vieillissement", "combien de temps garder", "combien de temps se garde", "quand boire", "quand ouvrir",
    "lagern", "lagerfahig", "lagerpotenzial", "lagerfahigkeit", "wie lange lagern", "wie lange halt", "wie lange kann", "reifepotenzial", "wann trinken", "wann offnen"],
  openedStrong: ["opened", "open bottle", "after opening", "once open", "abnet", "abnede", "abnede flaske", "efter abning", "ouverte", "ouvert", "entamee", "entame", "geoffnet", "geoffnete", "geoffneter", "geoffneten",
    "angebrochen", "angebrochene", "angebrochener", "nach dem offnen"],
  best: ["best vintage", "best vintages", "best year", "best years", "greatest vintages", "great vintages", "top vintages", "good vintages", "best recent vintages", "bedste argang", "bedste argange", "bedste ar",
    "gode argange", "store argange", "meilleur millesime", "meilleurs millesimes", "meilleures annees", "grands millesimes", "beste jahrgang", "beste jahrgange", "beste jahre", "gute jahrgange", "grosse jahrgange"],
  compare: ["difference", "differences", "vs", "versus", "compare", "compared", "comparison", "forskel", "forskellen", "forskellene", "sammenlign", "sammenligne", "comparer", "comparaison",
    "unterschied", "unterschiede", "vergleich", "vergleichen"],
  recommend: ["recommend", "recommendation", "recommendations", "suggest", "suggestion", "suggestions", "which wine should", "what wine should", "would you buy", "should i buy", "what to buy", "worth buying", "buy", "buying",
    "give me a wine", "a good wine", "a nice wine", "pick a wine", "pick me", "anbefal", "anbefale", "anbefaling", "anbefalinger", "foresla", "forslag", "hvilken vin skal", "hvad skal jeg kobe", "kobe", "kob",
    "en god vin", "recommande", "recommander", "conseille", "conseiller", "conseil", "suggere", "acheter", "quel vin acheter", "un bon vin", "empfehlen", "empfiehl", "empfehlung", "vorschlag", "kaufen",
    "welchen wein", "einen guten wein"],
  prefer: ["prefer", "do you like", "which is better", "what is better", "whats better", "better", "favourite", "favorite", "which one would you", "would you rather", "foretraekker", "kan du bedst lide",
    "hvad er bedst", "hvilken er bedst", "bedre", "yndlings", "prefere", "preferes", "preferez", "prefereriez", "mieux", "lequel", "laquelle", "lieber", "bevorzugst", "bevorzugen", "besser", "liebsten", "welcher ist"],
  urgent: ["past their peak", "past its peak", "past peak", "past their best", "over the hill", "too old", "forbi deres bedste", "forbi sit bedste", "for gamle", "for gammel", "passe", "trop vieux", "trop vieilles", "apogee passee", "uber dem hohepunkt", "zu alt",
    "this year", "next year", "before the end of the year", "need drinking", "needs drinking", "must be drunk", "should be drunk", "have to drink", "need to drink", "drink soon", "drink up", "drink first",
    "running out of time", "before it s too late", "too late", "i ar", "naeste ar", "inden nytar", "skal drikkes", "bor drikkes", "skal drikkes forst", "drikkes snart", "drikke forst", "for sent", "inden det er for sent",
    "cette annee", "l annee prochaine", "a boire vite", "a boire en premier", "avant qu il soit trop tard", "trop tard", "dieses jahr", "nachstes jahr", "bald trinken", "zuerst trinken", "zu spat", "bevor es zu spat ist"],
  mostOf: ["most of", "the most of", "most bottles of", "most common", "flest", "flest af", "mest af", "mest af hvilken", "le plus de", "le plus souvent", "am meisten", "die meisten", "am haufigsten"],
  valuable: ["most valuable", "valuable", "worth the most", "mest vaerdifulde", "mest vaerdifuld", "mest vaerd", "vaerdifulde", "plus de valeur", "plus precieuse", "plus precieuses", "plus precieux", "wertvollste", "wertvollsten", "am meisten wert"],
  value: ["good value", "value for money", "best value", "bargain", "bargains", "cheap", "cheaper", "affordable", "inexpensive", "budget", "prisvenlig", "prisvenlige", "billig", "billige", "billigere", "godt kob", "gode kob", "rovkob",
    "bon rapport qualite prix", "bonne affaire", "bonnes affaires", "pas cher", "abordable", "preiswert", "preiswerte", "gunstig", "gunstige", "schnappchen", "preis leistung", "preiswerter"],
  classif: ["classification", "classified", "classement", "klassifikation", "klassifizierung", "klassificering", "classified growth"],
  soil: ["soil", "soils", "geology", "jord", "jordbund", "jordbunden", "jordtype", "jordtyper", "sol", "sols", "geologie", "terre", "terres", "boden", "boeden", "untergrund"],
};
const hasW = (t, key) => W[key].some(p => (" " + t + " ").includes(" " + p + " "));

// ── an index of everything that can be named ──
let IDX = null, IDX_FOR = null, IDX_NOTES = -1;
const NOMATCH = new Set(["ghemme", "langhe", "rolle", "steen", "melon", "breton", "bouchet", "cot", "morillon", "favorita", "pigato", "listan", "mansois", "jaen", "calabrese", "auxerrois", "naturé", "nature", "meunier", "macabeu", "malvoisie", "sercial", "boal", "bual",
  "port", "porto", "sherry", "asti", "toro", "etna", "cava", "nahe", "ahr", "wien", "graves", "baden", "franken", "jura", "corse", "marche", "puglia", "vaud", "washington", "oregon", "santorini", "madeira", "navarra", "alsace", "loire", "rioja", "mosel", "douro", "napa"]);
// "Danish white", "dansk hvidvin", "vin danois": a country by its adjective
const ADJ = { Danmark: ["danish", "dansk", "danske", "danois", "danoise", "danish wine", "danischer", "danisch", "danische"],
  Frankrig: ["french", "fransk", "franske", "francais", "francaise", "franzosisch", "franzosischer", "franzosische"],
  Italien: ["italian", "italiensk", "italienske", "italien", "italienne", "italienisch", "italienischer", "italienische"],
  Spanien: ["spanish", "spansk", "spanske", "espagnol", "espagnole", "spanisch", "spanischer", "spanische"],
  Tyskland: ["german", "tysk", "tyske", "allemand", "allemande", "deutsch", "deutscher", "deutsche"],
  Portugal: ["portuguese", "portugisisk", "portugisiske", "portugais", "portugaise", "portugiesisch", "portugiesischer"],
  "Østrig": ["austrian", "ostrigsk", "ostrigske", "autrichien", "autrichienne", "osterreichisch", "osterreichischer"],
  England: ["english", "engelsk", "engelske", "anglais", "anglaise", "englisch", "englischer"] };
function buildIndex(burg, notes) {
  const entries = [];
  const add = (name, type, ref, opts) => { const k = norm(name); if (!k || k.length < 3) return; entries.push({ k, n: k.split(" ").length, type, ref, fuzzy: !(opts && opts.exact) && !NOMATCH.has(k) && k.length >= 6 }); };
  KB.apps.forEach(a => add(a.n, "app", a));
  // "bourgogner", "Burgunder": the wines, for the place
  { const r = KB.regions.find(x => x.n === "Bourgogne"); if (r) ["burgunder", "burgundere", "burgundies", "bourgogner", "bourgognes", "burgunderwein"].forEach(x => add(x, "region", r, { exact: true })); }
  // everyday short names for appellations: "Brunello", "Amarone", "Vino Nobile"
  [["brunello", "Brunello di Montalcino"], ["amarone", "Amarone della Valpolicella"], ["vino nobile", "Vino Nobile di Montepulciano"], ["chateauneuf", "Châteauneuf-du-Pape"],
    ["chambolle", "Chambolle-Musigny"], ["gevrey", "Gevrey-Chambertin"], ["vosne", "Vosne-Romanée"], ["morey", "Morey-Saint-Denis"], ["puligny", "Puligny-Montrachet"], ["chassagne", "Chassagne-Montrachet"], ["aloxe", "Aloxe-Corton"], ["pernand", "Pernand-Vergelesses"], ["savigny", "Savigny-lès-Beaune"], ["auxey", "Auxey-Duresses"], ["pouilly fuisse", "Pouilly-Fuissé"], ["crozes", "Crozes-Hermitage"]]
    .forEach(([al, n]) => { const a = KB.apps.find(x => x.n === n); if (a) add(al, "app", a, { exact: true }); });
  KB.grapes.forEach(g => { add(g.n, "grape", g); g.syn.forEach(s => add(s, "grape", g, { exact: NOMATCH.has(norm(s)) })); });
  KB.regions.forEach(r => { add(r.n, "region", r); Object.values(r.names).forEach(x => add(x, "region", r)); r.alias.forEach(x => add(x, "region", r)); });
  KB.countries.forEach(c => { Object.values(c.names).forEach(x => add(x, "country", c, { exact: true })); c.alias.forEach(x => add(x, "country", c, { exact: true }));
    (ADJ[c.n] || []).forEach(x => add(x, "country", c, { exact: true })); });
  D.glossary.forEach(g => g.alias.forEach(a => add(a, "term", g, { exact: a.length < 6 })));
  WD.terms.forEach(g => g.alias.forEach(a => add(a, "term", g, { exact: a.length < 6 })));
  WD.producers.forEach(pr => { add(pr.n, "wproducer", pr); pr.alias.forEach(a => add(a, "wproducer", pr, { exact: a.length < 8 })); });
  const known = new Set(WD.producers.flatMap(pr => [norm(pr.n), ...pr.alias.map(norm)]));
  Object.keys(notes || {}).forEach(k => { const kk = norm(k); if (kk.length >= 5 && !known.has(kk)) add(k, "nproducer", { n: k, note: notes[k][1] }, { exact: true }); });
  if (burg) {
    (burg.climats || []).forEach(c => { add(c.n, "climat", c); const bare = c.n.replace(/^(Les|La|Le|L'|Aux|Au|En) /, ""); if (bare !== c.n && norm(bare).length >= 5) add(bare, "climat", c); });
    (burg.villages || []).forEach(v => String(v.n).split(" · ").forEach(n => add(n, "village", v)));
    (D.producerAlias || []).forEach(pa => { const key = Object.keys(burg.producers || {}).find(k => burg.producers[k] === pa.n); if (key) pa.alias.forEach(x => add(x, "producer", { key, n: pa.n }, { exact: true })); });
    Object.entries(burg.producers || {}).forEach(([key, n]) => { add(n, "producer", { key, n }); const bare = n.replace(/^(Domaine|Maison|Château|Clos) (des |du |de la |de l'|de |d')?/, ""); if (bare !== n && norm(bare).length >= 5) add(bare, "producer", { key, n }); });
  }
  entries.sort((a, b) => b.n - a.n || b.k.length - a.k.length);
  return entries;
}
function osa(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) { let best = 1e9;
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      if (d[i][j] < best) best = d[i][j]; }
    if (best > max) return max + 1; }
  return d[a.length][b.length];
}
// every named thing in the question: exact matches first (longest wins), then near misses for what's left
// everyday words one letter from a place or a grape ("prices" is not Les Procès, "i morgen" not Morgon)
const PLAIN = new Set(["price", "prices", "priced", "market", "grill", "grille", "morgen", "un blanc", "du blanc", "vin blanc", "le blanc", "en blanc"]);
function findEntities(text, idx) {
  const words = text.split(" ").filter(Boolean), used = new Array(words.length).fill(false), out = [];
  const take = (i, n, e, exact) => { for (let j = i; j < i + n; j++) used[j] = true; out.push({ type: e.type, ref: e.ref, at: i, n, exact }); };
  for (const e of idx) for (let i = 0; i + e.n <= words.length; i++) {
    if (used.slice(i, i + e.n).some(Boolean)) continue;
    if (words.slice(i, i + e.n).join(" ") === e.k) { take(i, e.n, e, true); }
  }
  for (const e of idx) { if (!e.fuzzy) continue; const max = e.k.length >= 10 ? 2 : 1;
    for (let i = 0; i + e.n <= words.length; i++) {
      if (used.slice(i, i + e.n).some(Boolean)) continue;
      const w = words.slice(i, i + e.n).join(" ");
      if (w.length < 5 || w[0] !== e.k[0] || PLAIN.has(w)) continue;
      if (osa(w, e.k, max) <= max) take(i, e.n, e, false);
    } }
  return out.sort((a, b) => a.at - b.at);
}

// ── small helpers ──
const regionName = (lang, siteName) => { const r = KB.regions.find(x => x.n === siteName); if (r) return r.names[lang] || r.n; const c = KB.countries.find(x => x.n === siteName); return c ? (c.names[lang] || c.n) : siteName; };
const countryOfRegion = n => { const r = KB.regions.find(x => x.n === n); return r ? r.country : (KB.countries.find(c => c.n === n) ? n : ""); };
const colourWord = (lang, c) => say(lang, { r: "red", w: "white", p: "rose", s: "sparkling", d: "sweet", f: "fortified" }[c]);
const listJoin = (lang, arr) => { if (arr.length < 2) return arr.join(""); const and = { en: " and ", da: " og ", fr: " et ", de: " und " }[lang] || " and "; return arr.slice(0, -1).join(", ") + and + arr[arr.length - 1]; };
const bottlesTxt = (lang, n) => n === 1 ? say(lang, "bottle1") : say(lang, "bottles", n);
const winesTxt = (lang, n) => n === 1 ? say(lang, "wine1") : say(lang, "wines", n);
const left = w => (w.left != null ? w.left : (Number(w.qty) || 0) - (Number(w.drunk) || 0));
const wineLine = (lang, w, withLoc) => `<b>${esc(w.producer)}</b> ${esc([w.name, w.vintage].filter(Boolean).join(" "))} <span class="sm-m">· ${esc(bottlesTxt(lang, left(w)))}${withLoc ? " · " + esc(w.location || say(lang, "noLoc")) : (w.location ? " · " + esc(w.location) : "")}</span>`;
const ul = items => `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
const p = s => `<p>${s}</p>`;
const villageCote = (burg, vid) => { if (!burg || !burg.villages || !burg.cotes) return null; let cur = burg.cotes[0].id;
  for (const v of burg.villages) { const k = burg.cotes.find(x => x.first === v.id); if (k) cur = k.id; if (v.id === vid) return cur; } return null; };
const appVillage = (burg, appName) => { if (!burg) return null; const k = norm(appName);
  const v = (burg.villages || []).find(x => String(x.n).split(" · ").some(n => norm(n) === k || k.startsWith(norm(n)) || norm(n).startsWith(k.split(" ")[0])));
  return v ? v.id : null; };

// ── answers ──
function aboutApp(lang, a, ctx) {
  const reg = a.region, ctry = countryOfRegion(reg);
  const where = reg === ctry || !ctry ? regionName(lang, reg) : `${regionName(lang, reg)}, ${regionName(lang, ctry)}`;
  const lines = a.wines.map(w => say(lang, "madeFrom", w.cols.map(c => colourWord(lang, c)).join(" / ").replace(/^./, m => m.toUpperCase()), listJoin(lang, w.grapes)));
  let html = p(say(lang, "appIs", esc(a.n), esc(where))) + ul(lines.map(esc));
  const note = D.appNotes && D.appNotes[a.n]; if (note) html += p(esc(note[lang] || note.en));
  const ag = ageOf([{ type: "app", ref: a }], "", ctx); if (ag && !ag.tiers) html += p(`<span class="sm-m">${esc(say(lang, "keeps", ag.lo, ag.hi))}</span>`);
  const vid = reg === "Bourgogne" && appVillage(ctx.burg, a.n);
  const V = vid && ctx.burg.villages.find(v => v.id === vid);
  if (V) { const tx = (ctx.burgI18n && ctx.burgI18n.villages && ctx.burgI18n.villages[vid]) || {}; html += p(esc(tx.note || V.note || "")) + p(`<span class="sm-m">${esc(tx.aoc || V.aoc || "")}</span> <a href="atlas.html#r=cotedor&v=${esc(vid)}" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`); }
  return html + cellarLine(lang, ctx, w => norm(w.commune) === norm(a.n) || norm(w.name).startsWith(norm(a.n)));
}
function aboutGrape(lang, g, ctx) {
  const pr = D.profiles.find(x => x.n === g.n);
  const col = say(lang, g.col === "r" ? "redG" : "whiteG");
  let html = p(pr ? say(lang, "grapeIs", esc(g.n), col, esc(regionName(lang, pr.home))) : say(lang, "grapeIsNoHome", esc(g.n), col));
  if (pr) {
    const i = Math.max(0, L.indexOf(lang));
    const st = [SAY.body[i][pr.b - 1], SAY.acid[i][pr.a - 1], pr.t ? SAY.tannin[i][pr.t] : ""].filter(Boolean).join(", ");
    html += p(say(lang, "style", esc(st)) + " " + say(lang, "aromas", esc(pr.ar.map(k => (D.AROMA[k] || {})[lang] || k).join(", "))));
  }
  if (g.syn.length) html += p(say(lang, "alsoCalled", esc(listJoin(lang, g.syn.slice(0, 5)))));
  const apps = KB.apps.filter(a => a.wines.some(w => w.grapes.some(x => x === g.n || g.syn.includes(x)))).map(a => a.n);
  if (apps.length) html += p(say(lang, "grownIn", esc(listJoin(lang, apps.slice(0, 8)))));
  return html + cellarLine(lang, ctx, w => String(w.grape || "").split(/,\s*|\s*\/\s*/).some(x => norm(x) === norm(g.n) || g.syn.some(s => norm(s) === norm(x))));
}
function aboutRegion(lang, r, ctx) {
  let html = p(say(lang, "regionIs", esc(r.names[lang] || r.n), esc(regionName(lang, r.country))));
  const apps = KB.apps.filter(a => a.region === r.n);
  if (apps.length) html += p(say(lang, "mainApps", esc(listJoin(lang, apps.slice(0, 12).map(a => a.n)))));
  const cnt = new Map(); apps.forEach(a => a.wines.forEach(w => w.grapes.forEach(g => cnt.set(g, (cnt.get(g) || 0) + 1))));
  const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
  if (top.length) html += p(say(lang, "mainGrapes", esc(listJoin(lang, top))));
  return html + cellarLine(lang, ctx, w => w.region === r.n);
}
function aboutClimat(lang, cs, ctx) {
  const B = ctx.burg, P = B.producers || {};
  const one = c => {
    const v = (B.villages || []).find(x => x.id === c.v), cls = c.c === "GC" ? say(lang, "gc") : c.c === "1er" ? say(lang, "pc") : say(lang, "vc");
    let html = p(say(lang, "climatIs", esc(c.n), cls, esc(v ? v.n : c.v), String(c.ha).replace(".", lang === "en" ? "." : ",")));
    const cols = [c.col.includes("R") ? colourWord(lang, "r") + ": Pinot Noir" : "", c.col.includes("W") ? colourWord(lang, "w") + ": Chardonnay" : ""].filter(Boolean);
    html += ul(cols.map(x => esc(x.replace(/^./, m => m.toUpperCase()))));
    const d = (ctx.burgI18n && ctx.burgI18n.climats && ctx.burgI18n.climats[c.id]) || c.d;
    if (d) html += p(esc(d));
    const own = (c.p || []).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]);
    if ((c.p || []).length === 1) html += p(say(lang, "monopole", esc(P[c.p[0][0]] || c.p[0][0])));
    else if (own.length) html += p(say(lang, "owners", esc(own.slice(0, 5).map(x => `${P[x[0]] || x[0]} ${String(x[1]).replace(".", lang === "en" ? "." : ",")} ha`).join(", "))));
    return html + p(`<a href="atlas.html#r=cotedor&c=${esc(c.id)}" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`);
  };
  if (cs.length === 1) return one(cs[0]) + cellarLine(lang, ctx, w => norm(w.name).includes(norm(cs[0].n.replace(/^(Les|La|Le|L'|Aux|Au|En) /, ""))));
  const vn = id => ((B.villages || []).find(x => x.id === id) || {}).n || id;
  return p(say(lang, "climatMany", esc(cs[0].n))) + ul(cs.map(c => `${esc(vn(c.v))} — ${c.c === "GC" ? say(lang, "gc") : c.c === "1er" ? say(lang, "pc") : say(lang, "vc")}, ${String(c.ha)} ha · <a href="atlas.html#r=cotedor&c=${esc(c.id)}" target="_blank" rel="noopener">atlas ↗</a>`));
}
function aboutProducer(lang, pr, ctx) {
  const B = ctx.burg, prof = (B.profiles || {})[pr.key] || {}, tx = (ctx.burgI18n && ctx.burgI18n.profiles && ctx.burgI18n.profiles[pr.key]) || {};
  let html = p(say(lang, "producerIs", esc(pr.n)) + (prof.kind ? ` <span class="sm-m">· ${esc(tx.kind || prof.kind)}</span>` : ""));
  if (tx.note || prof.note) html += p(esc(tx.note || prof.note));
  const notes = ctx.notes || {}; const nk = Object.keys(notes).find(k => norm(k) === norm(pr.n) || norm(pr.n).includes(norm(k)));
  if (nk && !(tx.note || prof.note)) html += p(esc(notes[nk][1]));
  const held = (B.climats || []).map(c => { const h = (c.p || []).find(x => x[0] === pr.key); return h ? [c, h[1]] : null; }).filter(Boolean)
    .sort((a, b) => (b[0].c === "GC") - (a[0].c === "GC") || (b[1] || 0) - (a[1] || 0));
  if (held.length) html += p(say(lang, "holdings", esc(held.slice(0, 8).map(([c, h]) => c.n + (h ? ` ${String(h).replace(".", lang === "en" ? "." : ",")} ha` : "")).join(", ") + (held.length > 8 ? " …" : ""))))
    + p(`<a href="atlas.html#r=cotedor&p=${esc(pr.key)}" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`);
  const key = norm(pr.n).replace(/^(domaine|maison|chateau) /, "");
  return html + cellarLine(lang, ctx, w => norm(w.producer).includes(key) || key.includes(norm(w.producer).replace(/^(domaine|maison|chateau) /, "")), true);
}
function cellarLine(lang, ctx, test, list) {
  const ws = (ctx.wines || []).filter(w => left(w) > 0 && test(w));
  if (!ws.length) return "";
  const b = ws.reduce((s, w) => s + left(w), 0);
  return p(say(lang, "inCellar", esc(bottlesTxt(lang, b) + " · " + winesTxt(lang, ws.length)))) + (list ? ul(ws.slice(0, 6).map(w => wineLine(lang, w))) : "");
}

// vintages
const qWord = (lang, s) => say(lang, "q" + s);
const bWord = (lang, n) => say(lang, n >= 96 ? "b96" : n >= 92 ? "b92" : n >= 88 ? "b88" : n >= 84 ? "b84" : n >= 80 ? "b80" : "b0");
const stars = s => "★".repeat(s) + "☆".repeat(5 - s);
function burgundyVintage(lang, y, cats, ctx) {
  const V = ctx.vint; if (!V || !V.years || !V.years[y]) return null;
  const tx = s => ((V.i18n || {})[lang] || {})[s] || s;
  const name = { nuits_red: "nuitsRed", beaune_red: "beauneRed", beaune_white: "beauneWhite" };
  const out = cats.map(cat => {
    const r = V.years[y][cat];
    if (!r) return p(say(lang, "notRated", esc(say(lang, name[cat])), y));
    const [score, est, note, drink, src] = r;
    return p(say(lang, "vintBurg", esc(cap(say(lang, name[cat]))), y, score, esc(bWord(lang, score))) + " " + esc(tx(note)))
      + p(say(lang, "drinking", esc(tx(drink))) + ` <span class="sm-m">${esc(say(lang, "basis", (src || []).length, est ? say(lang, "estimate") : ""))}</span>`);
  });
  return out.join("") + p(`<a href="atlas.html#r=cotedor&color=vintage&amp;y=${y}" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`);
}
function chartVintage(lang, y, ids) {
  return ids.map(id => { const c = D.charts.find(x => x.id === id), s = c.years[y];
    if (!s) return p(id === "port" ? say(lang, "notDeclared", y) : say(lang, "notRated", esc(c.names[lang]), y));
    return p(say(lang, "vintStars", esc(cap(c.names[lang])), y, `<span class="sm-st">${stars(s)}</span>`, esc(qWord(lang, s)))); }).join("") + p(`<span class="sm-m">${esc(say(lang, "roughChart"))}</span>`);
}
const RIGHT = ["Saint-Émilion", "Pomerol", "Lalande-de-Pomerol", "Fronsac", "Castillon"], SWEETB = ["Sauternes", "Barsac"];
const NRHONE = ["Côte-Rôtie", "Condrieu", "Château-Grillet", "Saint-Joseph", "Crozes-Hermitage", "Hermitage", "Cornas", "Saint-Péray"];
function chartsFor(ents, text) {
  for (const e of ents) {
    const app = e.type === "app" ? e.ref : null, reg = e.type === "region" ? e.ref.n : app ? app.region : null;
    if (app && RIGHT.includes(app.n)) return ["bdx_right"];
    if (app && SWEETB.includes(app.n)) return ["sauternes"];
    if (reg === "Bordeaux") return app ? ["bdx_left"] : ["bdx_left", "bdx_right"];
    if (reg === "Champagne") return ["champagne"];
    if (reg === "Rhône") return app ? [NRHONE.includes(app.n) ? "rhone_n" : "rhone_s"] : ["rhone_n", "rhone_s"];
    if (reg === "Piemonte") return ["barolo"];
    if (reg === "Toscana") return ["tuscany"];
    if (reg === "Rioja") return ["rioja"];
    if (["Mosel", "Rheingau", "Nahe", "Pfalz", "Rheinhessen"].includes(reg) || (e.type === "country" && e.ref.n === "Tyskland")) return ["riesling_de"];
    if (["Napa Valley", "Californien", "Sonoma"].includes(reg)) return ["napa"];
    if (reg === "Douro" || (app && /^Port/.test(app.n))) return ["port"];
  }
  if (/\bport\b|\bportvin\b|\bporto\b/.test(text)) return ["port"];
  return null;
}
function burgundyCats(ents, text) {
  const red = hasW(text, "red"), white = hasW(text, "white");
  let cote = /cote de nuits|nuits/.test(text) && !/nuits saint georges/.test(text) ? "nuits" : /cote de beaune/.test(text) ? "beaune" : null;
  let isBurg = !!cote || ents.some(e => (e.type === "region" && e.ref.n === "Bourgogne") || (e.type === "app" && e.ref.region === "Bourgogne") || e.type === "climat" || e.type === "village");
  if (!isBurg) return null;
  let cols = null;
  for (const e of ents) {
    if (cote) break;
    const vid = e.type === "climat" ? e.ref.v : e.type === "village" ? e.ref.id : e.type === "app" ? e.__vid : null;
    if (vid) cote = e.__cote || null;
    // an appellation's main wine decides (Meursault: white, though it makes a little red)
    if (e.type === "climat") cols = e.ref.col; if (e.type === "app") cols = e.ref.wines[0].cols.join("").toUpperCase();
  }
  const wantR = red || (!white && (!cols || /R/.test(cols))), wantW = white || (!red && cols && /W/.test(cols) && !/R/.test(cols));
  const cats = [];
  if (cote !== "beaune" && wantR) cats.push("nuits_red");
  if (cote !== "nuits" && wantR) cats.push("beaune_red");
  if (cote !== "nuits" && (wantW || (!red && !white && !cols))) cats.push("beaune_white");
  if (cote === "nuits" && white && !red) cats.push("__nuits_white");
  return cats;
}

// the years asked about: 2015, and in pairs also the short way, "15 or 13", "'15 vs '13" (not "under 50 euros")
function yearsOf(q) {
  const t = String(q), out = [...t.matchAll(/\b(19[4-9]\d|20[0-3]\d)\b/g)].map(m => Number(m[1]));
  const full = n => { n = Number(n); return n <= 40 ? 2000 + n : 1900 + n; };
  const pair = t.match(/(?:^|[\s(])'?(\d{2})\s*(?:or|vs\.?|versus|eller|ou|oder|and|og|et|und|,|\/|-|–)\s*'?(\d{2})(?![\d.,]*\s*(?:€|eur|kr|dkk|\$|%|cl|ml))\b/i);
  if (pair && out.length < 2) { [pair[1], pair[2]].map(full).forEach(y => { if (!out.includes(y)) out.push(y); }); }
  t.replace(/(?:^|\s)'(\d{2})\b/g, (m, n) => { const y = full(n); if (!out.includes(y)) out.push(y); return m; });
  return out;
}
// "red Côte de Nuits, 2015 or 2013?": which year, by how much, and what each is like
function compareVintages(lang, ys, ents, text, ctx) {
  const [y1, y2] = ys, bc = burgundyCats(ents, text), V = ctx.vint && ctx.vint.years;
  const tx = s => ((ctx.vint && ctx.vint.i18n || {})[lang] || {})[s] || s;
  const verdict = (a, b, sa, sb, unit, far, hard, word) => {
    const [hi, lo, shi, slo] = sa >= sb ? [a, b, sa, sb] : [b, a, sb, sa], gap = shi - slo;
    if (gap >= far) return { html: p(say(lang, "vsFar", hi, unit(shi), unit(slo))), hats: slo <= hard ? lo : null };
    if (gap >= far / 2) return { html: p(say(lang, "vsClear", hi, unit(shi), unit(slo))), hats: slo <= hard ? lo : null };
    return { html: p(say(lang, "vsClose", Math.max(a, b), Math.min(a, b), esc(word(shi)))), hats: null };
  };
  let html = "";
  if (bc && V) {
    const name = { nuits_red: "nuitsRed", beaune_red: "beauneRed", beaune_white: "beauneWhite" };
    const cats = bc.filter(c => !c.startsWith("__")); if (!cats.length) cats.push("beaune_white");
    cats.forEach(cat => {
      const r1 = V[y1] && V[y1][cat], r2 = V[y2] && V[y2][cat];
      if (cats.length > 1) html += p(`<b>${esc(cap(say(lang, name[cat])))}</b>`);
      if (!r1 || !r2) { html += p(say(lang, "notRated", esc(say(lang, name[cat])), !r1 ? y1 : y2)); return; }
      const v = verdict(y1, y2, r1[0], r2[0], n => n + "/100", 6, 91, n => bWord(lang, n));
      const [first, second] = r1[0] >= r2[0] ? [[y1, r1], [y2, r2]] : [[y2, r2], [y1, r1]];
      html += v.html + ul([first, second].map(([y, r]) => `<b>${y}</b>: ${esc(tx(r[2]))} <span class="sm-m">· ${esc(say(lang, "drinking", tx(r[3])).replace(/\.$/, ""))}</span>`));
      if (v.hats) html += p(esc(say(lang, "vsHats", v.hats)));
    });
    return html + yourYears(lang, ctx, ys, w => w.region === "Bourgogne");
  }
  const ch = chartsFor(ents, text); if (!ch) return null;
  ch.forEach(id => { const c = D.charts.find(x => x.id === id), a = c.years[y1], b = c.years[y2];
    if (ch.length > 1) html += p(`<b>${esc(cap(c.names[lang]))}</b>`);
    if (!a || !b) { html += p(say(lang, "notRated", esc(c.names[lang]), !a ? y1 : y2)); return; }
    const v = verdict(y1, y2, a, b, n => `<span class="sm-st">${stars(n)}</span>`, 2, 3, n => qWord(lang, n));
    html += v.html + (v.hats ? p(esc(say(lang, "vsHats", v.hats))) : ""); });
  return html + p(`<span class="sm-m">${esc(say(lang, "roughChart"))}</span>`) + yourYears(lang, ctx, ys, () => true);
}
function yourYears(lang, ctx, ys, test) {
  const ws = (ctx.wines || []).filter(w => left(w) > 0 && ys.includes(w.vintage) && test(w));
  return ws.length ? p(say(lang, "vsYours")) + ul(ws.slice(0, 6).map(w => wineLine(lang, w))) : "";
}

// ── the question → an answer ──
function ensureIdx(ctx) {
  const nKey = Object.keys(ctx.notes || {}).length;
  if (IDX_FOR !== ctx.burg || IDX_NOTES !== nKey || !IDX) { IDX = buildIndex(ctx.burg, ctx.notes); IDX_FOR = ctx.burg; IDX_NOTES = nKey; }
  return IDX;
}
function answer(q, ctx) {
  ctx = ctx || {}; ASKED_KR = false;
  const lang = L.includes(ctx.lang) ? ctx.lang : "en";
  const text = norm(q).replace(/\b(st|ste)\b/g, "saint");
  ensureIdx(ctx);
  // "aus meinem Keller" is the cellar, not the grower Keller
  const ents = findEntities(text, IDX).filter(e => !(e.n === 1 && / (meinem|meinen|mein|unserem|im|dem|den) keller /.test(" " + text + " ") && text.split(" ")[e.at] === "keller"));
  // "Bourgogne" on its own is the whole region, not only its regional appellation
  const bourg = KB.regions.find(r => r.n === "Bourgogne");
  if (bourg && !/ (rouge|blanc|appellation|aoc|regional\w*) /.test(" " + text + " ")) ents.forEach(e => { if (e.type === "app" && e.ref.n === "Bourgogne") { e.type = "region"; e.ref = bourg; } });
  ents.forEach(e => { if (e.type === "app" && ctx.burg) { e.__vid = appVillage(ctx.burg, e.ref.n); e.__cote = e.__vid && villageCote(ctx.burg, e.__vid); }
    if (e.type === "climat" && ctx.burg) e.__cote = villageCote(ctx.burg, e.ref.v); if (e.type === "village" && ctx.burg) e.__cote = villageCote(ctx.burg, e.ref.id); });
  const years = yearsOf(q);
  const wines = ctx.wines || null;
  const res = (html, kind) => ({ html, kind: kind || "about", chips: chips(lang, ctx), subject: subjectOf(ents), year: years[0] || null });
  if (!text) return res(help(lang, ctx), "help");
  // Storage: room for bottles, where to put a wine, what has no place yet (ctx.storage, from the planner's layout)
  if ((hasW(text, "stFree") || hasW(text, "stOut")) && wines) return res(ctx.storage ? stAnswer(lang, text, ents, years, wines, ctx.storage, hasW(text, "stOut")) : p(say(lang, "stNone")), "cellar");
  // "how much wine for 10 people": the sum, for that many
  const party = text.match(/\b(how much wine|how many bottles|hvor meget vin|hvor mange flasker|combien de (bouteilles|vin)|wie viel wein|wie viele flaschen)\b.*?\b(\d{1,3})\b/);
  if (party) { const n = Number(party[3]); if (n >= 2 && n <= 500) return Object.assign(res(p(esc(say(lang, "party", n, n % 2 ? `${Math.ceil(n / 2)}–${Math.ceil(n * .6)}` : `${n / 2}–${Math.ceil(n * .6)}`, Math.max(1, Math.round(n / 6))))), "serve"), { noLead: true }); }
  // a Burgundy appellation that is also a grand cru (Musigny, Chambertin) is the vineyard
  if (ctx.burg) ents.forEach(e => { if (e.type !== "app" || e.ref.region !== "Bourgogne") return;
    const k = norm(e.ref.n), c = ctx.burg.climats.find(x => norm(x.n) === k || norm(x.n.replace(/^(Les|La|Le|L'|Aux|Au|En) /, "")) === k);
    if (c && c.c === "GC") { e.type = "climat"; e.ref = c; } });
  const named = ents.filter(e => ["climat", "app", "producer", "wproducer", "nproducer", "grape", "region", "term", "village", "country"].includes(e.type));
  // a dish named with the question (and no budget): the pairing, with your bottles that suit it — before "tonight" or "recommend"
  const food0 = foodOf(text);
  // one of your own bottles: "Vil gerne have en af mine gode flasker Bourgogne", "something white from my cellar"
  SHOWED = []; const own = wines && pickOwn(lang, text, ents, years, q, ctx, food0);
  if (own) return Object.assign(res(own, "cellar"), { noLead: true, picked: true, crit: critOf(lang, text, ents, q, ctx, food0, SHOWED) });
  if (food0 && !budgetOf(q) && !hasW(text, "decant") && !(hasW(text, "temp") && !hasW(text, "pair"))) return Object.assign(res(pairing(lang, food0, ctx, ents, text, q), "food"), wines ? { crit: critOf(lang, text, ents, q, ctx, food0, SHOWED) } : {});
  // "a good-value Burgundy", "billig Bordeaux"
  if (hasW(text, "value") && !hasW(text, "worth") && !/\b(my|min|mine|mon|ma|mes|mein|meine)\b/.test(text)) { const v = valueAnswer(lang, ents, text, ctx); if (v) return res(v, "recommend"); }
  // "what is the Bordeaux 1855 classification": the term, not the place
  const termC = ents.find(e => e.type === "term" && e.exact);
  if (termC && hasW(text, "classif")) return res(p(esc(termC.ref.text[lang] || termC.ref.text.en)), "term");
  // "is 2019 Barolo ready?" about a wine in general, not one of yours
  const mineQ0 = / (my|mine|min|mit|mon|ma|mes|mein|meine|meinen) /.test(" " + text + " ");
  if (hasW(text, "drinkNow") && years.length && !mineQ0 && named.some(e => ["app", "climat", "region", "grape", "village"].includes(e.type))) {
    const m = maturity(lang, [...ents].sort((x, y) => (y.exact ? 1 : 0) - (x.exact ? 1 : 0)), text, years[0], ctx); if (m) return res(m, "age"); }

  // "I'm drinking a Barolo tonight", "vi åbner en Chablis": how to serve it and what to eat with it, not the cellar
  const opening = OPENING(text);
  if (opening && named.length) { const e = named[0], sv = serve(lang, [e], text), fd = ["app", "grape", "region", "climat", "village"].includes(e.type) ? foodsFor(lang, e, ctx) : "";
    if (sv || fd) return Object.assign(res(p(esc(say(lang, "tonight"))) + (sv || "") + (fd || ""), "serve"), { noLead: true }); }
  // "difference between Pinot Noir and Merlot", "Barolo vs Barbaresco": each in short, side by side
  // (a plain "or" is a choice: "Barolo or Barbaresco?" gets a pick, further down)
  if (/\b(difference|differences|differ|vs|versus|compared|compare|forskel|forskellen|sammenlign\w*|unterschied\w*|vergleich\w*)\b/.test(text)) {
    const two = named.filter(e => ["app", "grape", "region", "climat", "village"].includes(e.type)).filter((e, k, a) => a.findIndex(x => x.ref === e.ref) === k);
    if (two.length >= 2 && !/\b(prefer|rather|foretraekker|hellere|prefere|lieber)\b/.test(text)) { const parts = two.slice(0, 3).map(e => short(lang, e, ctx)).filter(Boolean);
      if (parts.length >= 2) return Object.assign(res(p(`<b>${esc(say(lang, "compare"))}</b>`) + parts.join("<hr>"), "about"), { noLead: true }); }
  }
  // "do you prefer white Burgundy or Danish white?" — an opinion, with reasons
  const either = named.length >= 2 && / (or|eller|ou|oder) /.test(" " + text + " ") && text.split(" ").length <= 9; // "Barolo or Barbaresco?"
  // two producers: what each is, side by side (a taste is the drinker's to choose)
  const PROD = ["wproducer", "nproducer"], prods = named.filter(e => PROD.includes(e.type));
  if ((hasW(text, "prefer") || either || hasW(text, "compare")) && prods.length >= 2)
    return res(prods.slice(0, 2).map(e => e.type === "wproducer" ? aboutWorldProducer(lang, e.ref, ctx) : aboutNoteProducer(lang, e.ref, ctx)).join(""), "about");
  if ((hasW(text, "prefer") || either) && named.length >= 2 && !named.some(e => PROD.includes(e.type))) { const pr = prefer(lang, named, text, ctx); if (pr) return res(pr, "opinion"); }
  // "recommend a wine from Piemonte", "a white Burgundy under 50 €", "what would you buy for 1000 euros?"
  if (hasW(text, "recommend") || (budgetOf(q) && /wine|vin|wein|bottle|flaske|bouteille|flasche/.test(text))) return res(recommend(lang, ents, text, q, ctx), "recommend");
  // "what's the difference between premier cru and grand cru" — both, one after the other
  if (hasW(text, "compare")) { const two = [];
    named.forEach(e => { if (two.length < 2 && !two.some(x => x.ref === e.ref)) two.push(e); });
    if (two.length === 2) return res(two.map(e => short(lang, e, ctx)).join(""), "about"); }
  // the best years for a place
  if (!years.length && (hasW(text, "best") || (hasW(text, "vintage") && named.length))) { const b = bestVintages(lang, ents, text, ctx); if (b) return res(b, "vintage"); }
  // how long it keeps
  // "how long can I keep Barolo", and "how long does Meursault keep" — a named wine and no opened bottle
  if ((hasW(text, "age") || (hasW(text, "opened") && named.some(e => e.type !== "term"))) && !hasW(text, "openedStrong")) {
    const a = ageAnswer(lang, [...ents].sort((x, y) => (y.exact ? 1 : 0) - (x.exact ? 1 : 0)), text, years, ctx); if (a) return res(a, "age"); }
  // "how many glasses in a bottle", "what is a magnum": a term asked about, not the cellar
  const term0 = ents.find(e => e.type === "term");
  const mineQ = hasW(text, "have") || / (my|mine|min|mit|mon|ma|mes|mein|meine|meinen) /.test(" " + text + " ");

  // about your cellar
  const cellarQ = hasW(text, "drinkNow") || hasW(text, "howMany") || hasW(text, "where") || hasW(text, "have") || hasW(text, "pricey") || hasW(text, "oldest") || (hasW(text, "worth") && hasW(text, "my"))
    || hasW(text, "valuable") || (hasW(text, "urgent") && !named.some(e => e.type !== "term")) || (hasW(text, "mostOf") && (hasW(text, "my") || hasW(text, "have")));
  if (cellarQ && term0 && !mineQ) return res(p(esc(term0.ref.text[lang] || term0.ref.text.en)), "term");
  const geo = named.find(e => ["app", "region", "climat", "village", "country"].includes(e.type));
  if (cellarQ && !(hasW(text, "pair") && foodOf(text))) {
    if (!wines) return res(p(say(lang, "noCellar")), "cellar");
    const inCellar = wines.filter(w => left(w) > 0);
    if (!inCellar.length) return res(p(say(lang, "emptyCellar")), "cellar");
    if (hasW(text, "urgent")) return res(urgentList(lang, ctx, inCellar, text), "cellar");
    if (hasW(text, "mostOf")) return res(mostOf(lang, text, inCellar), "cellar");
    if (hasW(text, "valuable")) return res(p(say(lang, "valuable")) + ul(inCellar.filter(w => w.value || w.price).sort((a, b) => (b.value || b.price) - (a.value || a.price)).slice(0, 5)
      .map(w => wineLine(lang, w) + ` <span class="sm-m">· ${kr(w.value || w.price)}</span>`)), "cellar");
    if (hasW(text, "drinkNow")) return res(drinkNow(lang, ctx, inCellar), "cellar");
    if (hasW(text, "pricey")) return res(p(say(lang, "priciest")) + ul(inCellar.filter(w => w.price).sort((a, b) => b.price - a.price).slice(0, 5).map(w => wineLine(lang, w) + ` <span class="sm-m">· ${kr(w.price)}</span>`)), "cellar");
    if (hasW(text, "oldest")) return res(p(say(lang, "oldest")) + ul(inCellar.filter(w => typeof w.vintage === "number").sort((a, b) => a.vintage - b.vintage).slice(0, 5).map(w => wineLine(lang, w))), "cellar");
    if (hasW(text, "worth")) { const b = inCellar.reduce((s, w) => s + left(w), 0), paid = inCellar.reduce((s, w) => s + (w.price || 0) * left(w), 0), val = inCellar.reduce((s, w) => s + (w.value || w.price || 0) * left(w), 0);
      return res(p(say(lang, "worth", b, kr(paid), inCellar.some(w => w.value) ? say(lang, "worthNow", kr(val)) : "")), "cellar"); }
    const sel = selectWines(text, ents, years, inCellar, lang);
    if (hasW(text, "howMany")) {
      const b = sel.list.reduce((s, w) => s + left(w), 0);
      let html = p(say(lang, "count", esc(bottlesTxt(lang, b)), esc(winesTxt(lang, sel.list.length)), sel.label ? say(lang, "countOf", esc(sel.label)) : ""));
      if (!sel.label) { const by = {}; sel.list.forEach(w => { const k = w.style || "?"; by[k] = (by[k] || 0) + left(w); });
        html += p(say(lang, "byStyle", esc(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${styleWord(lang, k)} ${n}`).join(", ")))); }
      return res(html, "cellar");
    }
    // "where is Chablis" with no Chablis in the cellar: where the place is
    if (!sel.list.length && hasW(text, "where") && !mineQ && geo) return res(short(lang, geo, ctx), "about");
    if (!sel.label) return res(p(say(lang, "haveNo", esc(q.replace(/^.*?\b(my|min|mine|mon|ma|mes|mein|meine)\b\s*/i, "").replace(/[?!.]+$/, "") || "…"))), "cellar");
    if (!sel.list.length) return res(p(say(lang, "haveNo", esc(sel.label))), "cellar");
    return res(p(hasW(text, "where") ? say(lang, "where") : say(lang, "haveYes", esc(winesTxt(lang, sel.list.length)))) + ul(sel.list.slice(0, 10).map(w => wineLine(lang, w, true))), "cellar");
  }

  // vintages
  if (years.length && (hasW(text, "vintage") || ents.some(e => ["app", "region", "climat", "village", "country"].includes(e.type)) || /nuits|beaune|bordeaux|burgund|bourgogne|barolo|rioja/.test(text))) {
    if (years.length >= 2 && years[0] !== years[1]) { const c = compareVintages(lang, years, ents, text, ctx); if (c) return res(c, "vintage"); }
    const y = years[0], bc = burgundyCats(ents, text);
    if (bc) { const note = bc.includes("__nuits_white") ? p(say(lang, "nuitsWhiteNote")) : "";
      const cats = bc.filter(c => !c.startsWith("__")); const r = burgundyVintage(lang, y, cats.length ? cats : ["beaune_white"], ctx);
      if (r) return res(note + r + yourVintage(lang, ctx, y, w => w.region === "Bourgogne", regionName(lang, "Bourgogne")), "vintage"); }
    const ch = chartsFor(ents, text);
    if (ch) return res(chartVintage(lang, y, ch), "vintage");
    return res(yearSummary(lang, y, ctx), "vintage");
  }

  if (hasW(text, "decant")) return res(decant(lang, ents, text, years), "serve");
  if (hasW(text, "temp") && !hasW(text, "storage")) return res(serve(lang, ents, text), "serve");
  if (hasW(text, "opened")) return res(p(say(lang, "opened")), "serve");
  if (hasW(text, "storage")) return res(p(say(lang, "storage")), "serve");
  const food = foodOf(text);
  if (!food && hasW(text, "pair")) { const fw = named.find(e => ["app", "grape", "region"].includes(e.type)); const h = fw && foodsFor(lang, fw, ctx); if (h) return res(h, "food"); }
  if (food || hasW(text, "pair")) return res(pairing(lang, food, ctx), "food");

  // something named
  const pick = t => ents.filter(e => e.type === t);
  // the soil of a place
  if (hasW(text, "soil")) { const a = pick("app")[0]; const nt = a && D.appNotes[a.ref.n]; if (nt) return res(p(`<b>${esc(a.ref.n)}</b>`) + p(esc(nt[lang] || nt.en)), "about"); }
  // "what glass for Burgundy", "kimmeridgian soil in Chablis": a term named before anything else is the question
  if (term0 && named.every(e => e === term0 || e.at > term0.at)) return res(p(esc(term0.ref.text[lang] || term0.ref.text.en)), "term");
  const climats = pick("climat").map(e => e.ref);
  if (climats.length && ctx.burg) { const name = norm(climats[0].n.replace(/^(Les|La|Le|L'|Aux|Au|En) /, ""));
    const same = ctx.burg.climats.filter(c => norm(c.n.replace(/^(Les|La|Le|L'|Aux|Au|En) /, "")) === name);
    const inVillage = same.filter(c => ents.some(e => (e.type === "village" && e.ref.id === c.v) || (e.type === "app" && e.__vid === c.v)));
    return res(aboutClimat(lang, inVillage.length ? inVillage : same, ctx), "about"); }
  const wprod = pick("wproducer")[0]; if (wprod) return res(aboutWorldProducer(lang, wprod.ref, ctx), "about");
  const app = pick("app")[0]; if (app) return res(aboutApp(lang, app.ref, ctx), "about");
  const prod = pick("producer")[0]; if (prod && ctx.burg) return res(aboutProducer(lang, prod.ref, ctx), "about");
  const nprod = pick("nproducer")[0]; if (nprod) return res(aboutNoteProducer(lang, nprod.ref, ctx), "about");
  const grape = pick("grape")[0]; if (grape) return res(aboutGrape(lang, grape.ref, ctx), "about");
  const region = pick("region")[0]; if (region) return res(aboutRegion(lang, region.ref, ctx), "about");
  const term = pick("term")[0]; if (term) return res(p(esc(term.ref.text[lang] || term.ref.text.en)), "term");
  const village = pick("village")[0];
  if (village && ctx.burg) { const v = village.ref, tx = (ctx.burgI18n && ctx.burgI18n.villages && ctx.burgI18n.villages[v.id]) || {};
    return res(p(`<b>${esc(v.n)}</b>`) + p(esc(tx.note || v.note || "")) + p(`<span class="sm-m">${esc(tx.aoc || v.aoc || "")}</span> <a href="atlas.html#r=cotedor&v=${esc(v.id)}" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`), "about"); }
  if (hasW(text, "help")) return res(help(lang, ctx), "help");
  const uk = SAY.unknown[Math.max(0, L.indexOf(lang))], pick2 = hash(text) % uk.length;
  return res(p(esc(uk[pick2])) + p(say(lang, "tryAsk")) + ul(rotate(examples(lang, ctx), (ctx.turn || 0) + pick2).slice(0, 2).map(esc)), "unknown");
}

// ── a bottle from your own cellar ──
const OPENING = text => /\b(i m|im|i am|we re|were|we are|jeg|vi|je|j|nous|on|ich|wir)\b.*\b(drinking|opening|having|drink|open|drikker|abner|bois|ouvre|ouvrons|buvons|trinke|trinken|offne|offnen|aufmachen)\b/.test(text) && !/\b(should|what|which|skal|hvad|hvilken|dois|quel|que|soll|was|welch)\b/.test(text);
const MINE = / (my|mine|min|mit|mon|ma|mes|mein|meine|meinen|meiner|meines|meinem|vores|our|notre|nos|unser\w*) | kaelder\w* | cellar | cave | (im|dem|den|unserem|meinem) keller /;
// not a wish for a bottle, but a question with an answer of its own further down
const OTHER = ["howMany", "where", "pricey", "oldest", "valuable", "mostOf", "stFree", "stOut", "temp", "decant", "storage", "opened", "age", "compare", "soil", "classif", "urgent", "best"];
const BUY = /\b(buy|buying|kobe|kob|kobt|acheter|achat|kaufen|shop|butik)\b/, LEARN = /\b(know|learn|tell me|explain|vide|fortael|forklar|savoir|parle|explique|wissen|erzahl\w*|erklar\w*)\b/;
const RATHER = /\b(rather|instead|prefer|hellere|istedet|i stedet|skal vaere|det skal|plutot|prefere|lieber|stattdessen)\b/;
const notesTier = (ctx, w) => { const n = ctx.notes && ctx.notes[w.producer]; return n ? { legend: 1.2, top: .8, solid: .3 }[n[0]] || 0 : 0; };
// how fine a bottle is: what it cost or is worth, its cru, its producer's name
const fineness = (ctx, w) => Math.log((w.value || w.price || 150) + 1) + notesTier(ctx, w) + (/grand/i.test(w.classification || "") ? .5 : /1er|premier/i.test(w.classification || "") ? .25 : 0);
const state = (ctx, w) => { const r = ctx.readiness ? ctx.readiness(w) : null; return r ? r.k : "now"; };
const isSoon = (ctx, w) => { const r = ctx.readiness ? ctx.readiness(w) : null; return !!(r && (r.soon && r.k === "now")); };
function pickLine(lang, ctx, w) {
  SHOWED.push(w);
  const k = state(ctx, w), win = ctx.window && ctx.window(w), tag = k === "young" ? say(lang, "pkYoungW") : k === "past" ? say(lang, "pastPeak") : isSoon(ctx, w) ? say(lang, "soon") : say(lang, "pkReady");
  return wineLine(lang, w) + ` <span class="${k === "past" ? "sm-warn" : "sm-m"}">· ${esc(tag)}${win && win.from && win.to ? ` (${win.from}–${win.to})` : ""}</span>`;
}
const ownStyle = text => hasW(text, "red") && hasW(text, "white") ? null : hasW(text, "sparkling") ? "Bobler" : hasW(text, "red") ? "Rød" : hasW(text, "white") ? "Hvid" : hasW(text, "rose") ? "Rosé" : /\b(port|portvin|porto|portwein|sherry|madeira|hedvin)\b/.test(text) ? "Hedvin" : null;
let SHOWED = []; // the bottles the last pick named, for critOf()
const PLACES = ["app", "region", "country", "climat", "village", "grape", "producer", "wproducer", "nproducer"];
function pickOwn(lang, text, ents, years, q, ctx, food) {
  const t = " " + text + " ", mine = MINE.test(t), wish = hasW(text, "wish"), fine = hasW(text, "fine"), plain = hasW(text, "plain"), ny = hasW(text, "newYear") && !food, now = hasW(text, "drinkNow");
  const named = ents.filter(e => PLACES.includes(e.type)), style = ownStyle(text), budget = budgetOf(q), scoped = named.length > 0 || !!style, one = /\b(bottle|wine|flaske|flasker|vin|vine|bouteilles?|flaschen?|wein|\w+vin|\w+wein)\b/.test(text);
  const cellar = ctx.wines.filter(w => left(w) > 0); if (!cellar.length || BUY.test(text)) return null;
  if (/^(vis|show|list|montre\w*|zeig\w*|liste)\b/.test(text) && !fine) return null; // a list, not a choice
  if (OPENING(text) && !wish) return null; // "I'm drinking a Barolo tonight" is answered further down
  // "hvilke vine skal jeg vente med"
  if (hasW(text, "wait") && !food && !named.length && (mine || one || /\b(jeg|i|je|ich)\b/.test(text))) {
    const y = cellar.filter(w => state(ctx, w) === "young").sort((a, b) => fineness(ctx, b) - fineness(ctx, a)).slice(0, 8);
    return y.length ? p(say(lang, "pkWait")) + ul(y.map(w => pickLine(lang, ctx, w))) : p(say(lang, "pkWaitNo")); }
  if (OTHER.some(k => hasW(text, k)) || (hasW(text, "worth") && !fine) || (LEARN.test(text) && !mine) || (years.length && !mine && !wish)) return null;
  // "can I drink my Rousseau now?": what is in the cellar by that name, and whether it's ready
  const can = mine && /\b(can|kan|er|is|are|peut|puis|est|kann|ist|sind|should|skal|dois|soll)\b/.test(text) && (now || /\b(drink|drikke|drikkes|open|opened|abne|abnes|klar|moden|ready|boire|ouvrir|prete?|trinken|offnen|reif)\b/.test(text));
  if (can && !scoped && !fine && !plain) { const words = text.split(" "), at = words.findIndex(w => /^(my|mine|min|mit|mon|ma|mes|mein\w*)$/.test(w));
    const rest = words.slice(at + 1).filter(w => w.length > 2 && !hasW(w, "drinkNow") && !/^(now|nu|yet|endnu|allerede|already|tonight|aften|nok|enough|ready|drikke|drikkes|abne|open|drink|wine|wines|vin|vine|bottle|bottles|flaske|flasker|cellar|kaelder\w*|cave|keller|maintenant|jetzt|schon|trinken|offnen|boire|ouvrir|weine?|vins?)$/.test(w));
    const hay = w => norm([w.producer, w.name, w.commune].join(" ")).split(" "), hits = rest.length ? cellar.filter(w => rest.every(x => hay(w).some(h => h === x || (x.length > 4 && h.startsWith(x)) || (x.length > 5 && osa(h, x, 1) <= 1)))) : [];
    if (hits.length) return ul(hits.slice(0, 8).map(w => pickLine(lang, ctx, w)));
    return null; }
  const prev = ctx.prev && norm(ctx.prev), rather = RATHER.test(text) || ctx.again;
  const want = ny && (now || scoped || one || wish || mine || /\b(drikke|drink|open|abne|boire|ouvrir|trinken|offnen)\b/.test(text))
    || (wish && !food && (mine || scoped || fine || plain || budget)) || (mine && !food && (fine || plain || budget || (scoped && (now || !hasW(text, "have"))))) || (now && !food && (scoped || fine || plain))
    || (rather && scoped && !food && prev && !hasW(text, "vintage")) || (food && (mine || wish) && scoped) || (fine && one && !food && !named.length && /\b(til mig|for me|pour moi|fur mich|i aften|tonight)\b/.test(text));
  if (!want) return null;
  if (hasW(text, "recommend") && !mine && !now && !ny) return null;
  if (hasW(text, "prefer") && named.length >= 2) return null;
  // the dish: named now, or in the question just before ("Rødvin til mørbrad?" … "hellere en Bourgogne")
  const dish = food || (prev && !ny && !ctx.noDish ? foodOf(prev) : null), sf = dish && !style ? { R: "Rød", W: "Hvid", S: "Bobler", P: "Rosé" }[dish.match.s] : null;
  let list = cellar;
  if (named.length) list = selectWines(named.map(e => norm(e.ref.n)).join(" "), named, years, list, lang).list;
  else if (years.length) list = list.filter(w => w.vintage === years[0]);
  if (style) list = list.filter(w => w.style === style);
  if (budget) list = list.filter(w => (w.value || w.price) && (w.value || w.price) <= budget * EUR_DKK * 1.02);
  const ok = l => { if (!sf) return l; const m = l.filter(w => w.style === sf); return m.length ? m : l; };
  const best = (a, b) => fineness(ctx, b) - fineness(ctx, a), rank = plain ? (a, b) => -best(a, b) : fine || ny ? best : (a, b) => (isSoon(ctx, b) ? 1 : 0) - (isSoon(ctx, a) ? 1 : 0) || best(a, b);
  const ready = l => { const n = l.filter(w => state(ctx, w) === "now"); return (n.length ? n : l.filter(w => state(ctx, w) === "past")).sort(rank); };
  const show = (l, head) => p(say(lang, ...head)) + ul([pickLine(lang, ctx, l[0])]) + (l.length > 1 ? p(say(lang, "pkAlso")) + ul(l.slice(1, 4).map(w => pickLine(lang, ctx, w))) : "");
  const head = dish ? ["pkFor", esc(dishLabel(lang, dish, food ? q : ctx.prev))] : ["pkTop"];
  if (ny && !scoped && !budget) { const f = ready(list.filter(w => w.style === "Bobler")).slice(0, 2), d = ready(list.filter(w => w.style === "Rød" || w.style === "Hvid")).slice(0, 3);
    if (f.length || d.length) return (f.length ? p(say(lang, "pkNy")) + ul(f.map(w => pickLine(lang, ctx, w))) : "") + (d.length ? p(say(lang, f.length ? "pkNyDin" : "pkTop")) + ul(d.map(w => pickLine(lang, ctx, w))) : ""); }
  if (!list.length) { if (!mine && !wish && !rather && !now) return null;
    const near = ready(ok(cellar.filter(w => (!style || w.style === style) && (!budget || (w.value || w.price || 1e9) <= budget * EUR_DKK * 1.02)))).slice(0, 3); 
    return near.length ? p(say(lang, "pkNone")) + ul(near.map(w => pickLine(lang, ctx, w))) : p(say(lang, "haveNo", esc(named.map(e => regionName(lang, e.ref.n)).concat(style ? styleWord(lang, style) : []).join(" ") || "…"))); }
  // "my best bottle" is the finest there is, ready or not (it says which)
  if (hasW(text, "finest") && !dish && !now) return show(list.slice().sort(best), ["pkBest"]);
  const r = ready(ok(list)); if (r.length) return show(r, head);
  const from = w => ((ctx.window && ctx.window(w)) || {}).from || 9999;
  return p(say(lang, "pkYoung")) + ul(ok(list).slice().sort((a, b) => from(a) - from(b) || best(a, b)).slice(0, 3).map(w => pickLine(lang, ctx, w)));
}

// ── a pick, narrowed: "Champagne til nytår?" … "Rødvine? Og gerne en jeg har flere af" … "noget billigere?" ──
// What was asked for is carried along (ctx.crit: the dish, the colour, the place, the price, how many, what was shown),
// and the next message changes only what it names. crit is made here and by critOf(), and handed back by the page.
const MOST = / (mest af|flest af|most of|le plus de|am meisten) /;
const NUM = { to: 2, tre: 3, fire: 4, fem: 5, seks: 6, two: 2, three: 3, four: 4, five: 5, six: 6, deux: 2, trois: 3, quatre: 4, cinq: 5, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6 };
// "two bottles", "6 flasker": how many of the same are wanted
const countOf = t => { const m = t.match(/ (\d{1,2}|[a-z]+) (flasker|bottles|bouteilles|flaschen) /), n = m ? Number(m[1]) || NUM[m[1]] || 0 : 0; return n > 1 ? n : 0; };
const MANY = / (flere af|flere flasker|flere ens|mere end (en|1|to|2)|mindst (to|tre|2|3)|et par af|(more|other) than (one|1)|several|multiple|a few of|a couple of|at least (two|three|2|3)|plusieurs|plus d une|au moins (deux|2)|mehrere\w*|mehr als (eine|einen|1)|mindestens (zwei|2)) /;
const ANOTHER = / ((ikke|not|pas|nicht) (den|det|dem|that|those|this|celui\w*|celle\w*|ca|diesen?|die)( one| der)?|andre|andet|anden|flere forslag|flere ideer|another|something else|others?|different|more (ideas|suggestions)|autres?|andere\w*|weitere\w*) |^(flere|more|mehr)$/;
const LESS = / ((ikke|not|pas|nicht)( \w+){0,2} (for|too|trop|zu|so) (dyr|dyre|expensive|pricey|chere?|teuer)|billigere|mindre dyr\w*|cheaper|less expensive|moins cher\w*|gunstiger\w*|billiger\w*) /, MORE = / (finere|bedre|dyrere|flottere|better|nicer|fancier|finer|pricier|mieux|plus chere?|besser\w*|feiner\w*|teurer\w*) /;
const OLDER = / (aeldre|older|more mature|plus (vieux|vieille|age|agee|ancien\w*|mur)|alter(e|en|er|es)?|reifer\w*) /, YOUNGER = / (yngre|younger|plus jeune|junger\w*) /;
// a question of its own, whatever was picked before ("hvilken drue er Sancerre?", "how long does it keep?")
const ASKS = /^(og |and |et |und )?(what (is|are|does|grape|temperature)|which (grape|vintage)|why|how (?!about)|when|who|where|hvad (er|koster|betyder)|hvilken (drue|argang)|hvorfor|hvordan|hvornar|hvem|hvor|qu est|quel (cepage|est)|pourquoi|comment|combien|quand|qui|ou |was (ist|bedeutet)|welche (rebsorte|traube)|warum|wie |wann|wer|wo |is |er \d|est ce)/;
const worth = w => w.value || w.price || 0;
const sweet = w => w.style === "Hedvin" || /\b(sauternes|barsac|tokaji?|aszu|auslese|beerenauslese|trockenbeerenauslese|eiswein|vendanges? tardives?|moelleux|doux|passito|recioto|moscato|brachetto|vin santo|demi sec)\b/.test(norm([w.name, w.commune, w.classification].join(" ")));
const DISH_STYLE = { R: "Rød", W: "Hvid", S: "Bobler", P: "Rosé" };
function critOf(lang, text, ents, q, ctx, food, rows) {
  const prev = !food && !hasW(text, "newYear") && ctx.prev && !ctx.noDish ? foodOf(norm(ctx.prev)) : null, dish = food || prev;
  return { dish, label: dish ? dishLabel(lang, dish, food ? q : ctx.prev) : "", style: ownStyle(text), places: ents.filter(e => PLACES.includes(e.type)), budget: budgetOf(q), many: countOf(" " + text + " ") || (MANY.test(" " + text + " ") ? 2 : 0), shown: rows || [], top: (rows || [])[0] || null };
}
function refine(lang, text, ents, years, q, ctx) {
  const t = " " + text + " ", c0 = ctx.crit || {}, style = ownStyle(text), places = ents.filter(e => PLACES.includes(e.type)), budget = budgetOf(q), most = MOST.test(t), many = countOf(t) || (most || MANY.test(t) ? 2 : 0), other = !many && ANOTHER.test(t),
    less = LESS.test(t), more = MORE.test(t), older = OLDER.test(t), younger = YOUNGER.test(t), step = other || less || more || older || younger;
  if (!(style || places.length || budget || many || step) || BUY.test(text) || LEARN.test(text) || ASKS.test(text) || foodOf(text) || years.length || OTHER.some(k => hasW(text, k) && !(more && k === "best") && !(most && k === "mostOf" && ctx.crit))) return null;
  const cellar = ctx.wines.filter(w => left(w) > 0); if (!cellar.length) return null;
  const c = { dish: c0.dish || null, label: c0.label || "", style: style || c0.style || null, places: places.length ? places : c0.places || [], budget: budget || (less || more ? null : c0.budget) || null, many: many || c0.many || 0 };
  // a new place frees the colour the old one stood for (Champagne), a new colour the place that hasn't got it
  if (places.length && !style && (c0.places || []).some(e => e.ref.n === "Champagne")) c.style = null;
  const pick = () => { let l = cellar; if (c.places.length) l = selectWines(c.places.map(e => norm(e.ref.n)).join(" "), c.places, [], l, lang).list; return c.style ? l.filter(w => w.style === c.style) : l; };
  let l = pick();
  if (!l.length && style && !places.length && c.places.length) { c.places = []; l = pick(); }
  if (!l.length && places.length && !style && c.style) { c.style = null; l = pick(); }
  if (!l.length) return { html: p(say(lang, "haveNo", esc(c.places.map(e => regionName(lang, e.ref.n)).concat(c.style ? styleWord(lang, c.style) : []).join(" ") || "…"))), crit: c0.top ? c0 : null };
  const m = c.dish && !c.style && !c.places.length && c.dish.match ? c.dish.match.s : null, fits = m === "D" ? l.filter(sweet) : DISH_STYLE[m] ? l.filter(w => w.style === DISH_STYLE[m]) : l;
  if (fits.length || m === "D") l = fits; // a dessert never falls back on a dry red
  if (c.budget) l = l.filter(w => worth(w) && worth(w) <= c.budget * EUR_DKK * 1.02);
  const top = c0.top, seen = new Set((c0.shown || []).map(w => w.row));
  if (other) { const fresh = x => x.filter(w => !seen.has(w.row) && state(ctx, w) === "now"); // nothing else from there: the same colour from elsewhere
    if (!fresh(l).length && c.places.length && !places.length) { c.places = []; l = pick(); } l = fresh(l); }
  if (top && less) l = l.filter(w => worth(w) && worth(w) < (worth(top) || 1e9)); if (top && more) l = l.filter(w => w.row !== top.row && fineness(ctx, w) > fineness(ctx, top));
  if (top && older) l = l.filter(w => w.vintage < top.vintage); if (top && younger) l = l.filter(w => w.vintage > top.vintage);
  const plain = hasW(text, "plain"), best = (a, b) => fineness(ctx, b) - fineness(ctx, a), rank = plain ? (a, b) => -best(a, b) : (a, b) => (isSoon(ctx, b) ? 1 : 0) - (isSoon(ctx, a) ? 1 : 0) || best(a, b);
  const now = l.filter(w => state(ctx, w) === "now"), past = l.filter(w => state(ctx, w) === "past"), open = (now.length || step ? now : past).sort((a, b) => most && left(b) - left(a) || rank(a, b));
  const several = open.filter(w => left(w) >= c.many), lone = c.many && !several.length && open.length, show = (c.many && several.length ? several : open).slice(0, 4);
  const keep = rows => ({ ...c, many: lone ? 0 : c.many, shown: step ? (c0.shown || []).concat(rows) : rows, top: rows[0] || top || null });
  if (!show.length) return l.length && !step ? { html: p(say(lang, "pkYoung")) + ul(l.slice(0, 3).map(w => pickLine(lang, ctx, w))), crit: keep(l.slice(0, 3)) } : { html: p(say(lang, "pkNoMore")), crit: { ...c0 } };
  const head = lone ? ["pkManyNo"] : c.dish ? ["pkFor", esc(c.label)] : c.many ? ["pkMany"] : step ? ["pkOther"] : ["pkTop"], flat = lone || head[0] === "pkMany" || head[0] === "pkOther" || show.length === 1, line = w => pickLine(lang, ctx, w);
  return { html: p(say(lang, ...head)) + (flat ? ul(show.map(line)) : ul([line(show[0])]) + p(say(lang, "pkAlso")) + ul(show.slice(1).map(line))), crit: keep(show) };
}

// ── "which of these for the chateaubriand?": the wines named in the question weighed against each other ──
// Each is found in the cellar, or, if it isn't there, made up from its name and year; then scored on how ready it is and
// how it suits the dish, and the answer says why.
const GENERIC = new Set("domaine chateau maison pere fils et cie de la le les du des d l di del della vigna vin wine vino rouge blanc red white rod hvid weingut tenuta cantina the of af min mine my mon ma mein meine and og und or eller ou oder saint clos cru grand premier 1er".split(" "));
const SAUCE = [[/\b(bearnaise|hollandaise|choron|smorsauce|beurre blanc|butter sauce)\b/, ["Barbera", "Nebbiolo", "Sangiovese", "Cabernet Franc", "Chardonnay"], 0],
  [/\b(truffle|trufles?|truffel\w*|troffel\w*|truffe\w*|mushroom\w*|svampe\w*|champignons?|pilz\w*|rodvinssauce|red wine sauce|sauce au vin|rotweinsauce)\b/, ["Pinot Noir", "Nebbiolo", "Sangiovese"], 1],
  [/\b(pepper\w*|peber\w*|poivre|pfeffer\w*)\b/, ["Syrah", "Grenache", "Cabernet Sauvignon", "Mourvèdre"], 2]];
const CHOOSE = / (or|eller|ou|oder|vs|versus|which|what|hvilken|hvad|quel|quelle|que|welche\w*|was|should|skal|dois|soll|i have|jeg har|j ai|ich habe) /;
const wordsOf = x => norm(x).split(" ").filter(w => w.length > 2 && !GENERIC.has(w) && !/^\d+$/.test(w));
const alike = (a, b) => a === b || (a.length > 5 && b.length > 4 && osa(a, b, 1) <= 1);
function namedBottles(q, ctx) {
  // the parts of the question, cut at commas and "and/or" ("Père et Fils" kept whole), and before each new year
  const s = String(q).replace(/\b(p[eè]re|m[eè]re)\s*(et|&|and|og)\s*(fils|filles?)\b/gi, "$1 $3").replace(/\bet cie\b/gi, "cie");
  const parts = s.split(/[?!;,:\n]+|\.\s|\s(?:and|og|or|eller|et|ou|und|oder|vs\.?|versus|samt|mod|\+|&)\s/i).flatMap(x => { const ys = x.match(/\b(19|20)\d\d\b/g) || []; if (ys.length < 2) return [x];
    return /^\D{0,14}(\d{1,3}\D{0,12})?(19|20)\d\d\b/.test(x) ? x.split(/(?=(?:\b\d{1,3}\s+(?:x\s+|of\s+|af\s+|stk\.?\s+|de\s+|von\s+)?)?\b(?:19|20)\d\d\b)/) : x.split(/(?<=\b(?:19|20)\d\d\b)/); });
  const out = [], cellar = (ctx.wines || []).filter(w => left(w) > 0);
  for (const part of parts) { const t = norm(part).replace(/\b(st|ste)\b/g, "saint"), y = (t.match(/\b(19[4-9]\d|20[0-3]\d)\b/) || [])[1], ws = wordsOf(t); if (!ws.length) continue;
    // in the cellar: the row that shares most words, its producer's or its name's among them; a year given has to agree
    let best = null, top = 0;
    for (const w of cellar) { if (y && String(w.vintage) !== y) continue; const pr = wordsOf(w.producer), nm = wordsOf([w.name, w.commune].join(" ")), hit = l => [...new Set(l)].filter(h => ws.some(x => alike(x, h))).length, a = hit(pr), b = hit(nm), n = a * 1.5 + b, last = pr[pr.length - 1] || "", sur = last.length > 4 && ws.some(x => alike(x, last));
      if ((a && (b || y || a === pr.length || sur)) || (b > 1) || (b && y)) if (n > top) { top = n; best = w; } }
    if (best) { if (!out.includes(best)) out.push(best); continue; }
    if (!y) continue; // not there, and no year to go by
    const es = findEntities(t, IDX), app = es.find(e => e.type === "app" && e.ref.wines) || null, vil = es.find(e => e.type === "village" || e.type === "climat"), gr = es.find(e => e.type === "grape"), rg = es.find(e => e.type === "region"), vw = vil && !app ? KB.apps.find(a => norm(a.n) === norm(vil.ref.n)) : null, a = app ? app.ref : vw;
    if (!a && !gr && !rg && !vil) continue;
    const ask = ownStyle(t), COL = { r: "Rød", w: "Hvid", s: "Bobler", p: "Rosé", d: "Hvid", f: "Hedvin" }, kind = a && (a.wines.find(x => ask && x.cols.some(c => COL[c] === ask)) || a.wines[0]);
    const notes = Object.keys(ctx.notes || {}), producer = notes.find(k => { const kw = wordsOf(k); return kw.length && kw.every(h => ws.some(x => alike(x, h))); }) || "";
    const label = part.replace(/^.*\b(i have|i've got|jeg har|j'ai|ich habe|min|my|mine|mon|ma|mein|meine|meinen)\b/i, "").replace(/\b(19|20)\d\d\b/g, " ").replace(/^\s*\d{1,3}\s*(x|stk\.?|flasker|bottles|bouteilles|flaschen)?\s*(of|af|de|von)?\s+/i, "").replace(/^\s*(of|af|de|von)\s+/i, "").replace(/\s(til|with|for|to|zum?|zur|mit|avec|pour)\s.*$/i, "").replace(/\s+/g, " ").trim().replace(/(^|\s)\p{Ll}(?=\p{L}{3})/gu, c => c.toUpperCase());
    const n = Number((part.match(/(?:^|\s)(\d{1,3})\s*(?:x|stk\.?|flasker|bottles|bouteilles|flaschen)?\s*(?:of|af|de|von)?\s+(?=(?:19|20)\d\d\b)/i) || [])[1]) || 0;
    out.push({ row: null, named: true, producer, label, name: label, commune: a && KB.regions.some(r => r.n === a.n) ? "" : a ? a.n : vil ? vil.ref.n : "", region: a ? a.region : rg ? rg.ref.n : "Bourgogne", country: "", classification: "", vintage: Number(y),
      style: kind ? COL[kind.cols[0]] : ask || "Rød", grape: gr ? gr.ref.n : kind ? kind.grapes.join(", ") : "", qty: n, drunk: 0, left: n }); }
  return out;
}
function weigh(ctx, w, dish, sauce) {
  const Y = new Date().getFullYear(), win = ctx.window && ctx.window(w), k = state(ctx, w), pos = win && win.from != null && win.to > win.from ? (Y - win.from) / (win.to - win.from) : null;
  const when = k === "young" ? "Young" : k === "past" ? "Past" : pos == null ? "" : pos < .18 ? "Early" : pos > .85 ? "Late" : "Mid";
  const m = dish && dish.match, g = String(w.grape || "").split(/,\s*/).map(norm), has = l => l.some(x => g.slice(0, 2).includes(norm(x)));
  const fit = !m ? 0 : m.s === "D" ? (sweet(w) ? 2 : -3) : (m.s && !styleOk(m.s, w) ? -2.5 : 1) + (has(m.g || []) ? 1 : 0) + ((m.r || []).includes(w.region) ? .5 : 0), sc = sauce && has(sauce[1]) ? 1 : 0;
  return { w, win, when, fit, sc, score: ({ Young: win ? 1.4 - Math.min(2.5, Math.max(0, win.from - Y) * .4) : 0, Early: 2.1, Mid: 3.2, Late: 3.4, Past: -.5 }[when] ?? 2) + fit + sc * .9 + ({ light: .5, long: pos != null && pos < .55 ? -.8 : 0 }[(yearOf("en", ctx, w) || {}).k] || 0) };
}
function between(lang, cands, dish, label, sauceText, ctx) {
  const sauce = SAUCE.find(([re]) => re.test(sauceText || "")) || null, r = cands.map(w => weigh(ctx, w, dish, sauce)).sort((a, b) => b.score - a.score || fineness(ctx, b.w) - fineness(ctx, a.w)), a = r[0], b = r[1];
  const nm = w => w.named ? `<b>${esc(w.label)}</b> ${w.vintage}` : `<b>${esc(w.producer)}</b> ${esc([w.name, w.vintage].filter(Boolean).join(" "))}`;
  const why = x => [(y => y && (y.txt || y.base) + ".")(yearOf(lang, ctx, x.w)), oddTxt(lang, ctx, x.w) && cap(oddTxt(lang, ctx, x.w)) + ".", x.when && say(lang, "cm" + x.when, x.win && x.win.from ? `${x.win.from}–${x.win.to}` : ""), x.sc && say(lang, "cmSauce" + sauce[2]), dish && !x.sc && say(lang, x.fit >= 1.5 ? "cmFit" : x.fit < 0 ? "cmNoFit" : "cmOk")].filter(Boolean).map(esc).join(" ");
  const both = r.length === 2 && b.when !== "Young" && b.when !== "Past" && b.fit >= 0 && a.when !== "Young";
  return { html: p(say(lang, label ? "cmFor" : "cmTop", nm(a.w), esc(label || ""))) + ul(r.map(x => `${nm(x.w)}<span class="sm-m">: ${why(x)}</span>`)) + (a.when === "Young" ? p(say(lang, "cmAllYoung")) : both ? p(say(lang, "cmBoth")) : ""),
    crit: { dish, label: label || "", style: null, places: [], budget: null, many: 0, shown: r.map(x => x.w), top: a.w, between: cands } };
}
function chooseNamed(lang, q, t, ctx) {
  if (!ctx.wines || BUY.test(t) || !CHOOSE.test(" " + t + " ") || ["howMany", "where", "stFree", "stOut", "compare", "valuable", "oldest", "pricey", "temp", "storage", "soil", "classif"].some(k => hasW(t, k))) return null;
  const food = foodOf(t), c0 = ctx.crit; if (!food && !(hasW(t, "drinkNow") || hasW(t, "newYear") || (c0 && c0.dish) || / (drink|open|drikke|abne|boire|ouvrir|trinken|offnen|pour|skaenke) /.test(" " + t + " "))) return null;
  const c = namedBottles(q, ctx); if (c.length < 2) return null;
  const dish = food || (c0 && c0.dish) || null; return between(lang, c.slice(0, 5), dish, dish ? food ? dishLabel(lang, food, q) : c0.label : "", t, ctx);
}

// an entry that looks wrong (tidy.js, as "Tidy up" lists them), said beside the bottle
function oddTxt(lang, ctx, w) { const o = ctx.odd && ctx.odd(w); return !o ? "" : [o.color && say(lang, "odColor", w.grape), o.bought && say(lang, "odBought", o.bought), o.grape && say(lang, "odGrape", w.grape, o.grape), o.cls && (o.up ? say(lang, "odCls0", w.classification, o.cls === "GC" ? "grand cru" : "premier cru") : say(lang, o.cls === "V" ? "odClsV" : "odCls1", w.classification))].filter(Boolean).join(" · "); }
const ODDQ = / (clean up|tidy up|tidy|ryd op|rydde op|nettoyer|ranger|aufraumen|wrong|mistakes?|errors?|odd|incorrect|fejl|forkert\w*|erreurs?|fautes?|fehler|falsch\w*) /;
// ── what kind of year it was, for one bottle: the Burgundy chart's own note where there is one, else the stars ──
// { k: "light" (doesn't gain by waiting) | "old" (past its best for most) | "long" (still gaining) | "", txt }
const NUITS = /\b(marsannay|fixin|brochon|gevrey|morey|chambolle|vougeot|flagey|echezeaux|vosne|nuits|romanee|chambertin|musigny|clos de la roche|clos saint denis|clos de tart|bonnes mares|richebourg)\b/;
function yearOf(lang, ctx, w) {
  const y = Number(w.vintage), age = new Date().getFullYear() - y; if (!y || !["Rød", "Hvid", "Bobler", "Hedvin"].includes(w.style)) return null;
  const t = norm([w.name, w.commune, w.region].join(" ")).replace(/\bst\b/g, "saint"), win = ctx.window && ctx.window(w), span = win && win.to != null && win.from != null ? win.to - win.from : 0, keeps = span >= 18;
  if (norm(w.region) === "bourgogne" && /^(Rød|Hvid)$/.test(w.style) && !/\b(chablis|macon|beaujolais|chalon|mercurey|givry|rully|pouilly|saint veran|montagny)\b/.test(t)) {
    const V = ctx.vint, r = V && V.years && V.years[y] && V.years[y][w.style === "Hvid" ? "beaune_white" : NUITS.test(t) ? "nuits_red" : "beaune_red"]; if (!r) return null;
    const tx = s => ((V.i18n || {})[lang] || {})[s] || s, LT = /\b(light|lighter|early drinking|forward|fast maturing|soft|charming|low acid)\b/, cl = r[2].split(/[;:]/), ci = Math.max(0, cl.findIndex(s => LT.test(norm(s)))), cls = tx(r[2]).split(/[;:]/), note = cap((cls.length === cl.length ? cls[ci] : cls[0]).split("(")[0].trim()).replace(/[.\s]+$/, "");
    const k = /past peak|drink up/.test(r[3]) ? "old" : keeps && (r[3] === "hold" || /still developing/.test(r[3])) ? "long" : age >= 8 && r[0] <= 90 && LT.test(norm(r[2])) ? "light" : "";
    return { k, base: `${y}: ${r[0]}/100, ${tx(r[3])}`, txt: k && `${y}: ${note}${k === "light" ? " " + say(lang, "yrLight") : k === "old" ? " " + say(lang, "yrOld") : " " + say(lang, "yrLong")}` };
  }
  const id = chartsFor(findEntities(t, IDX).filter(e => ["app", "region"].includes(e.type)), t); if (!id || !id.length) return null;
  const c = D.charts.find(x => x.id === id[0]), s = c && c.years[y]; if (!s) return null;
  const k = s <= 2 && age >= 5 ? "light" : s === 5 && keeps && (age + 0) / (win.to - y) < .4 ? "long" : "";
  return { k, base: `${y}: ${stars(s)}`, txt: k && `${y}: ${stars(s)} ${k === "light" ? say(lang, "yrLight") : say(lang, "yrLong")}` };
}

// ── one of each: "which white, red and champagne should I bring? … ones I have many of, or getting too old" ──
// For each colour the bottle that makes most sense to open now: closing soon, several of it, and fine enough to bring.
const BRING = / (bring|bringing|take along|take with me|tage med|have med|medbringe|tager med|apporter|emmener|emporter|mitbringen|mitnehmen) /, PLENTY = / (many of|many off|a lot of|lots of|plenty of|mange af|masser af|beaucoup|viele von|viele|viel von) /;
const CLOSING = / (getting (too )?old|too old|going over|before it s too late|drink soon|soon|bliver? for gam\w*|for gam\w*|snart|skal drikkes|pa vej over|trop vieux|trop vieilles?|bientot|zu alt|bald) /;
const PRICEY = / (price|prices|value|cheap|cheaper|budget|pris|prisen|priser|billig\w*|okonomisk|prix|pas cher|moins cher|preis\w*|gunstig\w*) /, NUMW = { five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fem: 5, seks: 6, syv: 7, otte: 8, ni: 9, ti: 10, tolv: 12, cinq: 5, huit: 8, neuf: 9, dix: 10, douze: 12, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwolf: 12 };
const guests = t => { const m = / (?:(\w+) (?:people|persons|guests|of us|personer|mennesker|gaester|personnes|invites|personen|leute|gaste)|(?:we are|we re|vi er|vi bliver|nous sommes|wir sind) (\w+)) /.exec(" " + t + " "); const s = m && (m[1] || m[2]); return s ? Number(s) || NUMW[s] || 0 : 0; };
const KINDS = ["Bobler", "Hvid", "Rosé", "Rød", "Hedvin"];
const PAIR = / (me and my \w+|my (girl|girlfriend|wife|husband|boyfriend|partner) and (me|i)|(the )?two of us|us two|mig og min \w+|min \w+ og (mig|jeg)|os to|moi et m(a|on) \w+|nous deux|mich und meine?n? \w+|uns (beide|zwei)) /;
// how much sense each bottle makes to open or bring now, and the line that says why
function scorer(lang, ctx, all, { many, old, bring, ny, thrift, pair }) {
  const Y = new Date().getFullYear();
  const leftYears = w => { const v = ctx.window && ctx.window(w); return v && v.to != null ? v.to - Y : null; };
  // your own score, and how much of the cellar is one producer's, count as well; old white Burgundy may be oxidised
  const rate = w => Number(w.rating) || 0, house = w => all.filter(x => norm(x.producer) === norm(w.producer) && x.style === w.style).reduce((s, x) => s + left(x), 0), premox = w => w.style === "Hvid" && w.region === "Bourgogne" && Y - w.vintage >= 12;
  const why = w => [rate(w) && say(lang, "luRate", rate(w)), house(w) >= 6 && house(w) > left(w) && say(lang, "luHouse", house(w)), premox(w) && say(lang, "luPremox"), (yr(w) || {}).txt, oddTxt(lang, ctx, w)].filter(Boolean).join(" · "), line = w => pickLine(lang, ctx, w) + (why(w) ? ` <span class="sm-m">· ${esc(why(w))}</span>` : "");
  const yrs = new Map(), yr = w => { if (!yrs.has(w)) yrs.set(w, yearOf(lang, ctx, w)); return yrs.get(w); }, yk = w => (yr(w) || {}).k;
  const early = w => { if (yk(w) === "light" || yk(w) === "old" || w.style === "Rød" && Y - w.vintage >= 15 || isNV(w)) return false; const v = ctx.window && ctx.window(w); return state(ctx, w) === "young" || v && v.to - v.from >= 10 && (Y - v.from) / (v.to - v.from) < (yk(w) === "long" ? .55 : .4); };
  const sweetB = w => w.style === "Bobler" && /\b(brachetto|moscato|asti|lambrusco)\b/.test(norm([w.name, w.grape].join(" ")));
  let score = w => { const y = leftYears(w), u = sweetB(w) ? -2 : y == null ? 0 : y <= 1 ? 3 : y <= 3 ? 2 : y <= 6 ? 1 : 0, n = Math.min(2.1, Math.log2(left(w)) * .9); return u * (old ? 1.3 : .6) + n * (many ? 1.3 : .5) + fineness(ctx, w) * (bring || ny ? .8 : many || old ? .45 : 1) + (rate(w) ? (rate(w) - 7) * .8 : 0) + Math.min(1.2, Math.log2(house(w) || 1) * (many ? .25 : .1)) + ({ light: Y - w.vintage >= 15 ? 1.6 : 1.2, old: .6 }[yk(w)] || 0) * (old ? 1.3 : 1) - (premox(w) ? .8 : 0) - (bring && !thrift && oldNV(w) ? 1.6 : 0) - (bring && early(w) ? left(w) < 4 ? .9 : rate(w) >= 8 ? 0 : .6 : 0); };
  const price = w => Number(w.price) || Number(w.value) || 0;
  const base = score; if (thrift) score = w => base(w) - fineness(ctx, w) * .8 - (price(w) ? Math.max(0, Math.log2(price(w) / 150)) * .9 : .8) - (left(w) === 1 && price(w) >= 900 ? 1.5 : 0) - (k0(w) ? 1 : 0) + (w.style === "Bobler" && w.region === "Champagne" ? 1.5 : 0) - (thrift && left(w) === 1 && (leftYears(w) ?? 9) <= 1 ? 1 : 0) + notesTier(ctx, w) * .6 + (bring && oldNV(w) ? -1.6 : 0) + (pair && w.style === "Rød" && notesTier(ctx, w) >= .8 && Y - w.vintage >= 10 && price(w) && price(w) <= 700 ? 3.5 : 0); // for two at a big table: one mature treat
  const k0 = w => w.style === "Bobler" && Number(w.vintage) && Y - w.vintage >= 15; // an old champagne is a gamble in company
  return { score, line, early, leftYears, premox, yk, price, rate, house };
}
function lineup(lang, t, ctx) {
  const x = " " + t + " ", any = { Bobler: "sparkling", Hvid: "white", "Rosé": "rose", "Rød": "red" }, bring = BRING.test(x), ny = hasW(t, "newYear");
  let kinds = KINDS.filter(k => any[k] ? hasW(t, any[k]) : / (port|portvin|hedvin|dessertvin|dessert wine|portwein|porto) /.test(x));
  if (kinds.length < 2 && !(bring && !kinds.length)) return null;
  if (!kinds.length) kinds = ["Bobler", "Hvid", "Rød"];
  if (!(bring || ny || / (dinner|middag|diner|abendessen|dejeuner|frokost|lunch|for \d+|til \d+|pour \d+|fur \d+) /.test(x) || hasW(t, "drinkNow") || hasW(t, "wish") || / (drink|open|pick|choose|drikke|abne|vaelge|foresla|boire|ouvrir|choisir|trinken|offnen|auswahlen) /.test(x))) return null;
  if (foodOf(t) || BUY.test(t) || LEARN.test(t.replace(/\b(the knowledge|you know|all the knowledge)\b/g, "")) || ["howMany", "where", "compare", "temp", "storage", "soil", "classif", "stFree", "stOut"].some(k => hasW(t, k))) return null;
  if (!bring && !ny && / (red|white|rod|rodvin|hvid|hvidvin|rouge|blanc|rot|rotwein|weiss|weisswein)( wine)? (or|eller|ou|oder) /.test(x)) return null; // "red or white tonight?" is one bottle
  const places = findEntities(t, IDX).filter(e => PLACES.includes(e.type) && e.ref.n !== "Champagne"), cellar = ctx.wines.filter(w => left(w) > 0); if (!cellar.length) return null;
  const all = places.length ? selectWines(places.map(e => norm(e.ref.n)).join(" "), places, [], cellar, lang).list : cellar, Y = new Date().getFullYear(), many = MANY.test(x) || PLENTY.test(x), old = CLOSING.test(x) || hasW(t, "urgent");
  const g = guests(t), thrift = g >= 5 || PRICEY.test(x), pair = PAIR.test(x), sc = scorer(lang, ctx, all, { many, old, bring, ny, thrift, pair }), { score, line, early, leftYears, premox, yk, price } = sc, sum = () => shown.reduce((s, w) => s + price(w), 0);
  const rows = [], shown = [], risky = [], other = [];
  if (!all.some(w => kinds.includes(w.style))) return null; // nothing from the place named
  for (const k of kinds) { const l = all.filter(w => w.style === k), ok = l.filter(w => state(ctx, w) === "now").sort((a, b) => score(b) - score(a));
    const head = `<b>${esc(say(lang, "lu" + { Bobler: "S", Hvid: "W", "Rosé": "P", "Rød": "R", Hedvin: "F" }[k]))}</b>`;
    if (!ok.length) { rows.push(`${head}: <span class="sm-m">${esc(say(lang, "luNone"))}</span>`); continue; }
    shown.push(ok[0]); if (ok[1]) other.push(ok[1]); rows.push(`${head}: ${line(ok[0])}${thrift && price(ok[0]) ? ` <span class="sm-m">· ${esc(kroner(lang, price(ok[0])))}</span>` : ""}` + (ok[1] ? `<br><span class="sm-m">${esc(say(lang, "luElse"))}</span> ${line(ok[1])}` : "")); }
  risky.push(...all.filter(w => kinds.includes(w.style) && !shown.includes(w) && !other.includes(w) && state(ctx, w) !== "young" && (state(ctx, w) === "past" || (leftYears(w) ?? 9) <= 1 || premox(w) || yk(w) === "old")));
  risky.sort((a, b) => leftYears(b) - leftYears(a) || left(b) - left(a));
  // an old non-vintage champagne may be tired: never the only bubbles
  const o = shown.find(oldNV), spare = o && all.filter(b => b !== o && b.style === "Bobler" && b.region === "Champagne" && !oldNV(b) && !sweet(b) && state(ctx, b) === "now").sort((a, b) => left(b) - left(a) || score(b) - score(a))[0] || null, res = spare ? p(`${esc(say(lang, "bgSpare"))}: ${nameOf(spare)}`) : "";
  // the fine ones with their best years ahead stay at home
  const home = bring ? all.filter(w => kinds.includes(w.style) && !shown.includes(w) && !other.includes(w) && early(w)).sort((a, b) => fineness(ctx, b) - fineness(ctx, a)).slice(0, 3) : [];
  if (thrift) { const two = all.filter(w => left(w) === 1 && !shown.includes(w) && kinds.includes(w.style) && price(w) >= 500 && state(ctx, w) === "now" && (yk(w) === "light" || (leftYears(w) ?? 99) <= 5 || Y - w.vintage >= 18)).sort((a, b) => leftYears(a) - leftYears(b)).slice(0, 3);
    return { html: p(g >= 5 ? say(lang, "luCrowd", g, Math.round(75 / g)) : say(lang, "luPrice")) + ul(rows) + res + (sum() ? p(say(lang, "luTotal", esc(kroner(lang, sum())))) : "") + (two.length ? p(say(lang, "luTwo")) + ul(two.map(line)) : ""), crit: { dish: null, label: "", style: null, places, budget: null, many: 0, shown, top: shown[0] || null, bag: { items: shown, backup: spare, thrift, pair, g, q: t } } }; }
  return { html: p(say(lang, bring ? "luBring" : "luOpen")) + ul(rows) + res + (risky.length && (bring || many || old) ? p(say(lang, "luRisk")) + ul(risky.slice(0, 6).map(line)) : "") + (home.length ? p(say(lang, "luHome")) + ul(home.map(line)) : ""),
    crit: { dish: null, label: "", style: null, places, budget: null, many: 0, shown, top: shown[0] || null, bag: { items: shown, backup: spare, thrift, pair, g, q: t } } };
}

// ── the bag, kept from one message to the next: "I'm taking the Cholet and the 137 kr Mosel. And for red?", "what about
// my Busin?" (weighed against the bubbles in the bag, and swapped in if it's the better choice), "so no Conterno?" ──
const TAKE = / (taking|i ll (take|bring)|i will (take|bring)|going with|i can bring|jeg (tager|medbringer|snupper|vaelger)|vi tager|jeg kan tage|(kan|kunne) (jeg|vi) (tage|bruge)|(can|could) (i|we) (take|bring|use)|puis je prendre|kann ich nehmen|je (prends|prendrai|vais prendre|choisis)|j (apporte|emporte)|ich (nehme|bringe)|wir nehmen) /;
const NOT = / (no|not|without|skip|drop|ingen|ikke|uden|drop|pas (de|le|la)|sans|kein\w*|ohne|nicht) /, OLDW = / (old|older|oldest|gammel|gamle|aeldre|aeldste|vieux|vieille|vieil|alt|alte|alten|alter|altere\w*) /, GCV = /\b(ambonnay|avize|ay|bouzy|chouilly|cramant|louvois|mailly|le mesnil|mesnil sur oger|oger|oiry|puisieulx|sillery|verzenay|verzy|tours sur marne|beaumont sur vesle)\b/;
const isNV = w => w.style === "Bobler" && !/^(19|20)\d\d$/.test(String(w.vintage || "")), boughtY = w => Number(String(w.acquired || "").slice(0, 4)) || 0, oldNV = w => isNV(w) && boughtY(w) > 0 && new Date().getFullYear() - boughtY(w) >= 5;
const nameOf = w => `<b>${esc(w.producer)}</b> ${esc([w.name, w.vintage].filter(Boolean).join(" "))}`;
const byProducer = (cellar, ws) => cellar.filter(w => { const pr = wordsOf(w.producer), last = (pr[pr.length - 1] || "").replace(/s$/, ""); return last.length > 3 && ws.some(h => alike(h.replace(/s$/, ""), last)); });
// a non-vintage champagne kept for years: what speaks for it lasting (its village, its grapes, when it was bought)
const lasts = (ctx, w) => { const s = norm([w.name, w.commune, w.classification, w.grape, ((ctx.notes || {})[w.producer] || [])[1]].join(" ")); return { gc: GCV.test(s) || / grand cru /.test(" " + s + " "), pn: /\b(blanc de noirs|pinot noir)\b/.test(s) && !/\bmeunier\b/.test(s), pm: /\bmeunier\b/.test(s) && !/\bpinot noir\b/.test(s) }; };
function bagTalk(lang, q, t, ctx) {
  const x = " " + t + " ", c0 = ctx.crit, had = c0 && c0.bag; if (!ctx.wines || foodOf(t) || BUY.test(t) || ["howMany", "where", "temp", "decant", "storage", "worth", "stFree", "stOut"].some(k => W[k] && hasW(t, k))) return null;
  const take = TAKE.test(x), about = had && ABOUT.test(x), not = had && NOT.test(x) && t.split(" ").length <= 12; if (!take && !about && !not) return null;
  const cellar = ctx.wines.filter(w => left(w) > 0), g = (had && had.g) || guests(t), thrift = !!(had && had.thrift) || PRICEY.test(x), pair = !!(had && had.pair) || PAIR.test(x), S = scorer(lang, ctx, cellar, { bring: true, ny: true, thrift, pair, many: false, old: false }), { score, price } = S, Y = new Date().getFullYear();
  const age = w => { const l = lasts(ctx, w); return score(w) + (l.gc ? .8 : 0) + (l.pn ? .4 : 0) - (l.pm ? .3 : 0) + Math.min(.9, Math.max(0, boughtY(w) - (Y - 12)) * .15); }, best = l => l.slice().sort((a, b) => age(b) - age(a))[0];
  // one bottle out of a part of the question: by its price, its producer (and the rest of its name), or "the old NV"
  const find = part => { const s = norm(part), sx = " " + s + " ", ws = wordsOf(s), y = (s.match(/\b(19[4-9]\d|20[0-3]\d)\b/) || [])[1], ok = l => y ? l.filter(w => String(w.vintage) === y) : l;
    let l = ok(byProducer(cellar, ws)); const kr = (String(part).replace(/(\d)[.,](\d{3})\b/g, "$1$2").match(/\b(\d{2,5})\s*(?:kr|dkk|,-|kroner)/i) || [])[1];
    if (kr) { const m = (l.length ? l : cellar).filter(w => Math.abs(price(w) - kr) <= Math.max(1, kr * .01)), es = l.length ? [] : findEntities(s, IDX).filter(e => PLACES.includes(e.type)), in_ = es.length ? m.filter(w => es.some(e => norm([w.region, w.commune, w.name].join(" ")).includes(norm(e.ref.n)))) : []; if (in_.length || m.length === 1 || l.length && m.length) return { l: in_.length ? in_ : m }; }
    if (l.length) { const st = ownStyle(s), hit = w => wordsOf([w.name, w.commune, w.region].join(" ")).filter(h => ws.some(z => alike(z, h))).length, col = st ? l.filter(w => w.style === st) : l; if (col.length) l = col; const m = Math.max(...l.map(hit)); return { l: m ? l.filter(w => hit(w) === m) : l, vague: !m }; }
    if (/ (nv|non vintage|champagne|champagner|bubbles|bobler|boblerne|bulles|sekt|uden argang) /.test(sx) && (OLDW.test(sx) || CLOSING.test(sx))) { const o = cellar.filter(oldNV); if (o.length) return { l: o }; }
    return null; };
  const parts = String(q).split(/[?!;,:\n]+|\.\s|\s(?:and|og|or|eller|et|ou|und|oder|but|men|mais|aber|better with|instead of|i stedet for)\s/i).filter(Boolean), got = []; for (const part of parts) { const f = find(part); if (f && f.l.length) got.push(f); }
  if (!got.length) return null;
  const extra = [], kindsOf = l => l.map(w => w.style); let items = had ? had.items.slice() : [], backup = had ? had.backup : null, head = "";
  const young = w => state(ctx, w) === "young" || S.early(w), nextFor = (k, no) => cellar.filter(w => w.style === k && !sweet(w) && !no.includes(w) && state(ctx, w) === "now").sort((a, b) => score(b) - score(a))[0];
  // an old non-vintage champagne may be tired: opened early, with a younger one in reserve
  const spare = (w, l) => l.filter(b => b !== w && b.style === "Bobler" && !oldNV(b) && state(ctx, b) === "now" && !sweet(b) && b.region === "Champagne").sort((a, b) => left(b) - left(a) || score(b) - score(a))[0] || null;
  const oldPlan = w => { if (backup === w || !backup) backup = spare(w, items.concat(cellar)); items = items.filter(b => b !== backup); extra.push(p(say(lang, "bgOld", nameOf(w), boughtY(w))) + ul([esc(say(lang, "bgOldOk")), backup ? say(lang, "bgOldBad", nameOf(backup)) : esc(say(lang, "bgOldBad0"))])); };
  if (about && !take) {
    if (got.length !== 1 || got[0].l.length > 2 && got[0].vague || (t.match(/\b(19|20)\d\d\b/g) || []).length > 1) return null; // two years: compared with each other
    const w = best(got[0].l), cur = items.find(b => b.style === w.style && sweet(b) === sweet(w)), sure = items.includes(w);
    if (sure) head = p(say(lang, "bgIn", nameOf(w)));
    else if (!cur) { items.push(w); head = p(say(lang, "bgAdd", nameOf(w))); }
    else { const both = oldNV(w) && oldNV(cur), a = age(w), b = age(cur), rescue = oldNV(w) && !oldNV(cur), win = rescue || !young(w) && (both ? a > b : score(w) > score(cur)), [u, v] = win ? [w, cur] : [cur, w], lu = lasts(ctx, u), lv = lasts(ctx, v), why = [];
      if (both && lu.gc && !lv.gc) why.push(say(lang, "bgGc")); if (both && lu.pn && lv.pm) why.push(say(lang, "bgPn")); if (both && boughtY(u) > boughtY(v)) why.push(say(lang, "bgLater", boughtY(u), boughtY(v)));
      if (!both && !rescue && young(v)) why.push(say(lang, "bgYoung", nameOf(v))); if (price(u) && price(v) > price(u) * 1.03) why.push(say(lang, "bgCheaper", esc(kroner(lang, price(u))), esc(kroner(lang, price(v)))));
      if (S.rate(u) > S.rate(v)) why.push(say(lang, "luRate", S.rate(u))); if (left(u) >= 3 && left(u) > left(v)) why.push(say(lang, "bgPlenty", left(u)));
      head = p(say(lang, win ? rescue ? "bgRescue" : "bgSwap" : "bgKeep", nameOf(u), nameOf(v))) + (why.length ? ul(why.map(cap)) : "");
      if (win) { items = items.map(b => b === cur ? w : b); if (rescue && !backup && b !== null) backup = spare(w, [cur]) || null; if (both) extra.push(p(say(lang, "bgLoser", nameOf(cur)))); }
    }
    if (oldNV(w) && items.includes(w) && !(sure && backup)) oldPlan(w);
  } else if (not && !take) {
    const ws = [...new Set(got.map(f => best(f.l)))], out = ws.filter(w => items.includes(w) || w === backup), rows = []; if (ws.includes(backup)) backup = null;
    for (const w of ws) { const cur = items.find(b => b.style === w.style && b !== w), was = out.includes(w); if (was) { const n = nextFor(w.style, items.concat(ws)); items = items.flatMap(b => b === w ? n ? [n] : [] : [b]); }
      const v = ctx.window && ctx.window(w), info = [bottlesTxt(lang, left(w)), price(w) ? kroner(lang, price(w)) : "", S.rate(w) ? say(lang, "luRate", S.rate(w)) : ""].filter(Boolean).join(" · ");
      const why = young(w) && v && v.to != null ? say(lang, "bgWait", Math.max(Y + 1, Math.round(v.from + (v.to - v.from) * .25))) : state(ctx, w) === "past" ? say(lang, "plPast", v ? v.to : "") : was || !cur ? say(lang, "bgReady", v && v.to != null ? v.to : "") : say(lang, "bgClose", nameOf(cur), v && v.to != null ? v.to : "");
      rows.push(`${nameOf(w)} <span class="sm-m">· ${esc(info)}</span>: ${why}`);
      // the one to swap in when the food or the table calls for it
      const acid = /\b(barbera|sangiovese|nebbiolo)\b/.test(norm(w.grape)); if (!was && cur && !young(w) && state(ctx, w) === "now" && (acid || left(w) >= 4)) extra.push(p([acid && w.style === "Rød" && say(lang, "bgIfRich", nameOf(w)), left(w) >= 4 && say(lang, "bgIfMany", acid && w.style === "Rød" ? say(lang, "bgIt") : nameOf(w), left(w) - 1)].filter(Boolean).join(" "))); }
    head = p(say(lang, out.length ? "bgOut" : ws.length > 1 ? "bgHomeAll" : "bgHome")) + ul(rows);
    if (backup && !items.some(oldNV)) backup = null;
  } else {
    // locked in: the bottles named. Two sparkling ones, one of them old: the old one with the other in reserve
    let lock = [...new Set(got.map(f => best(f.l)))]; const fizz = lock.filter(w => w.style === "Bobler"), old = fizz.filter(oldNV), fresh = fizz.filter(w => !oldNV(w));
    if (old.length && fresh.length) { backup = fresh[0]; lock = lock.filter(w => !fresh.includes(w) && (w.style !== "Bobler" || w === best(old))); }
    const KW = { Bobler: "sparkling", Hvid: "white", "Rosé": "rose", "Rød": "red" }, want = KINDS.filter(k => KW[k] && hasW(t, KW[k]) || kindsOf(items).includes(k)).filter(k => !lock.some(w => w.style === k && !sweet(w)));
    if (!had && !want.length && lock.length < 2) return null;
    const fill = want.map(k => hasW(t, KW[k] || "red") ? nextFor(k, lock) : items.find(w => w.style === k && !sweet(w)) || nextFor(k, lock)).filter(Boolean);
    items = lock.concat(fill); const f0 = fill.filter(w => hasW(t, KW[w.style] || "red"));
    head = p(say(lang, "bgTake")) + (f0.length ? ul(f0.map(w => `<b>${esc(say(lang, KL[w.style]))}</b>: ${S.line(w)}`)) : "");
    const o = items.find(oldNV); if (o) { oldPlan(o); if (backup && boughtY(backup) && !oldNV(backup)) extra.push(p(say(lang, "bgFresh", nameOf(backup), boughtY(backup)))); }
  }
  return bagShow(lang, ctx, head + extra.join(""), items, backup, had, { thrift, pair, g });
}
// what's in the bag, with the total
function bagShow(lang, ctx, head, items, backup, had, more) {
  const Y = new Date().getFullYear(), price = w => Number(w.price) || Number(w.value) || 0;
  items = [...new Set(items)].sort((a, b) => (sweet(a) - sweet(b)) || KINDS.indexOf(a.style) - KINDS.indexOf(b.style)); if (backup && items.includes(backup)) backup = null;
  const kr = w => price(w) ? ` <span class="sm-m">· ${esc(kroner(lang, price(w)))}</span>` : "", sum = items.reduce((s, w) => s + price(w), 0), aged = items.find(w => w.style === "Rød" && Y - w.vintage >= 12);
  const list = p(`<b>${esc(say(lang, "bgBag"))}</b>`) + ul(items.map(w => `${esc(say(lang, sweet(w) && (w.style !== "Bobler" || w.region !== "Champagne") ? "bgSweet" : KL[w.style]))}: ${nameOf(w)}${kr(w)}`).concat(backup ? [`${esc(say(lang, "bgSpare"))}: ${nameOf(backup)}${kr(backup)}`] : []))
    + (sum ? p(say(lang, backup && price(backup) ? "bgSum2" : "bgSum", esc(kroner(lang, sum)), backup ? esc(kroner(lang, sum + price(backup))) : "")) : "") + (aged && !(had && had.items.includes(aged) && had.told) ? p(say(lang, "bgStand", nameOf(aged))) : "");
  return { html: head + list, crit: { dish: null, label: "", style: null, places: [], budget: null, many: 0, shown: items, top: items[0] || null, bag: { items, backup, ...more, told: !!aged } } };
}
// "we're 8 and the price counts a bit": the lot is weighed again. "And something for the cake": added to the bag
function bagMore(lang, q, t, ctx) {
  const had = ctx.crit && ctx.crit.bag, x = " " + t + " "; if (!had || !ctx.wines || t.split(" ").length > 14 || BUY.test(t) || LEARN.test(t)) return null;
  const f = foodOf(t), g = guests(t), cost = PRICEY.test(x) && !/ (what|how much|hvad|hvor|combien|was) /.test(x);
  if (f) { if (f.match.s !== "D" || !eve()) return null; const c = eve().choose(lang, ctx, { dish: f, q, lang, n: had.g }, ctx.wines.filter(w => left(w) > 0 && !had.items.includes(w))); return c && bagShow(lang, ctx, c.html, had.items.filter(w => !sweet(w)).concat(c.a), had.backup, had, { thrift: had.thrift, pair: had.pair, g: had.g }); }
  if (!g && !cost || ownStyle(t) || findEntities(t, IDX).some(e => PLACES.includes(e.type))) return null;
  if (had.q) return lineup(lang, had.q.replace(/ (?:(?:vi er|we are|we re|nous sommes|wir sind) \w+|(?:for|til|pour|fur) \d+)(?: (?:people|personer|personnes|personen))?/, "") + " " + t, ctx);
  return bagShow(lang, ctx, g ? p(say(lang, "luCrowd", g, Math.round(75 / g))) : "", had.items, had.backup, had, { thrift: had.thrift || cost || g >= 5, pair: had.pair, g: g || had.g });
}
const KL = { Bobler: "luS", Hvid: "luW", "Rosé": "luP", "Rød": "luR", Hedvin: "luF" };

// ── "you like my collection?", "what about my Mosel?", "what about my 2002 and 2010 Lafons?" ──
const REVIEW = / (like|love|think of|think about|rate|review|judge|opinion|synes om|synes du|vurder\w*|bedom\w*|anmeld\w*|kan du lide|penses? de|penses tu|pensez vous|tu penses|vous pensez|aimes? tu|aimez vous|avis|evalue\w*|haltst du|halten sie|gefallt|bewerte\w*|findest du) /, COLL = / (collection|cellar|samling|vinsamling|kaelder|vinkaelder|cave|sammlung|weinsammlung|keller|weinkeller) /;
const ABOUT = / (what about|how about|and what about|hvad med|hvad saa med|og hvad med|qu en est il de|et mes|et mon|et ma|was ist mit|wie steht es mit|und meine|und mein) /;
// what to do with a bottle, in a few words: [order, text]
function planOf(lang, ctx, w) {
  const Y = new Date().getFullYear(), v = ctx.window && ctx.window(w), k = state(ctx, w), y = yearOf(lang, ctx, w), yk = (y || {}).k;
  if (!v || v.to == null) return [5, say(lang, "plNone")];
  if (k === "past") return [0, say(lang, "plPast", v.to)];
  if (k === "young") return [4, say(lang, "plYoung", v.from)];
  if (v.to - Y <= 2) return [1, say(lang, "plBy", v.to)];
  if (yk === "light" || yk === "old") return [2, say(lang, "plNow", v.to)];
  const pos = v.to > v.from ? (Y - v.from) / (v.to - v.from) : .5;
  return pos < .4 || (yk === "long" && pos < .55) ? [4, say(lang, "plWait", v.to)] : [3, say(lang, "plReady", v.to)];
}
function planHtml(lang, ctx, ws, head) {
  const l = ws.map(w => ({ w, p: planOf(lang, ctx, w) })).sort((a, b) => a.p[0] - b.p[0] || ((ctx.window(a.w) || {}).to || 9999) - ((ctx.window(b.w) || {}).to || 9999));
  return p(head) + ul(l.slice(0, 12).map(({ w, p: [, s] }) => { const y = yearOf(lang, ctx, w), o = oddTxt(lang, ctx, w); return `${wineLine(lang, w)}: ${esc(s)}<span class="sm-m">${esc([y && (y.txt || y.base), o].filter(Boolean).map(x => " · " + x).join(""))}</span>`; }))
    + (l.length > 12 ? p(`<span class="sm-m">+ ${l.length - 12}</span>`) : "");
}
function aboutMine(lang, q, t, ctx) {
  const x = " " + t + " "; if (!ctx.wines || foodOf(t) || BUY.test(t) || !(ABOUT.test(x) || / (sure|sikker|sur|sicher) /.test(x)) || !hasW(t, "my") || ["howMany", "where", "compare", "temp", "decant", "storage", "worth", "stFree", "stOut"].some(k => W[k] && hasW(t, k))) return null;
  const cellar = ctx.wines.filter(w => left(w) > 0), ys = [...new Set((t.match(/\b(19[4-9]\d|20[0-3]\d)\b/g) || []).map(Number))], ws = wordsOf(t).map(w => w.replace(/s$/, ""));
  // a producer in the cellar ("my Lafons"), else a place or a grape
  const mine = cellar.filter(w => { const pr = wordsOf(w.producer), last = (pr[pr.length - 1] || "").replace(/s$/, ""); return last.length > 3 && ws.some(h => alike(h, last)); });
  let l = mine, name = [...new Set(mine.map(w => w.producer))].slice(0, 3).join(", ");
  if (!l.length) { const es = findEntities(t, IDX).filter(e => [...PLACES, "grape"].includes(e.type)); if (!es.length) return null; l = selectWines(es.map(e => norm(e.ref.n)).join(" "), es, [], cellar, lang).list; name = es[0].ref.n; }
  if (ys.length) l = l.filter(w => ys.includes(Number(w.vintage))); if (!l.length) return null;
  // two or three bottles by name and year: weighed against each other, as for the dish or the evening before
  if (mine.length && ys.length && l.length > 1 && l.length < 5) return between(lang, l, (ctx.crit || {}).dish || null, (ctx.crit || {}).label || "", t, ctx);
  let html = planHtml(lang, ctx, l, say(lang, "plHead", esc(name), esc(bottlesTxt(lang, l.reduce((s, w) => s + left(w), 0)))));
  if (hasW(t, "urgent") || CLOSING.test(x) || / (drunk soon|drikkes snart|snart) /.test(x)) html += urgentList(lang, ctx, cellar, "soon");
  return { html, crit: { dish: null, label: "", style: null, places: [], budget: null, many: 0, shown: l, top: l[0] } };
}
function review(lang, t, ctx) {
  const x = " " + t + " "; if (!ctx.wines || !REVIEW.test(x) || !COLL.test(x) || t.split(" ").length > 14) return null;
  const c = ctx.wines.filter(w => left(w) > 0); if (c.length < 5) return null;
  const Y = new Date().getFullYear(), N = c.reduce((s, w) => s + left(w), 0), by = f => { const m = new Map(); c.forEach(w => { const k = f(w); if (k) m.set(k, (m.get(k) || 0) + left(w)); }); return [...m].sort((a, b) => b[1] - a[1]); };
  const pct = n => Math.round(100 * n / N), regs = by(w => w.region), prods = by(w => w.producer), good = [], bad = [], nt = w => notesTier(ctx, w);
  if (regs.length) good.push(say(lang, "rvRegion", esc(regs[0][0]), pct(regs[0][1])));
  const stars = [...new Map(c.filter(w => nt(w) > 0).sort((a, b) => fineness(ctx, b) - fineness(ctx, a)).map(w => [w.producer, 1])).keys()].slice(0, 5); if (stars.length > 1) good.push(say(lang, "rvStars", esc(stars.join(", "))));
  const fav = c.filter(w => Number(w.rating) >= 8 && Number(w.price) > 0).sort((a, b) => a.price / a.rating - b.price / b.rating)[0]; if (fav) good.push(say(lang, "rvValue", `<b>${esc(fav.producer)}</b> ${esc([fav.name, fav.vintage].filter(Boolean).join(" "))}`, fav.rating, esc(kroner(lang, fav.price))));
  const ones = c.filter(w => left(w) === 1).length; if (ones / c.length >= .5) bad.push(say(lang, "rvOnes", Math.round(100 * ones / c.length)));
  if (prods.length > 1 && prods[0][1] / N >= .12) { const h = prods.reduce((s, [, n]) => s + (n / N) ** 2, 0); bad.push(say(lang, "rvConc", esc(prods[0][0]), pct(prods[0][1]), prods.length, Math.round(1 / h))); }
  const ready = c.filter(w => state(ctx, w) === "now"), mid = ready.filter(w => w.price >= 250 && w.price <= 500).reduce((s, w) => s + left(w), 0); if (N >= 40 && mid / N < .12) bad.push(say(lang, "rvMid", mid, esc(kroner(lang, 250)), esc(kroner(lang, 500))));
  const nv = c.filter(w => w.style === "Bobler" && typeof w.vintage !== "number" && Y - Number(String(w.acquired || "").slice(0, 4) || Y) >= 6); if (nv.length) bad.push(say(lang, "rvNv", nv.reduce((s, w) => s + left(w), 0)));
  const past = c.filter(w => state(ctx, w) === "past"); if (past.length) bad.push(say(lang, "rvPast", past.reduce((s, w) => s + left(w), 0)));
  const best = c.slice().sort((a, b) => fineness(ctx, b) - fineness(ctx, a))[0];
  return { html: p(say(lang, "rvHead", N, c.length)) + p(`<b>${esc(say(lang, "rvGood"))}</b>`) + ul(good) + (bad.length ? p(`<b>${esc(say(lang, "rvBad"))}</b>`) + ul(bad) : "") + p(say(lang, "rvBest", `<b>${esc(best.producer)}</b> ${esc([best.name, best.vintage].filter(Boolean).join(" "))}`)),
    crit: { dish: null, label: "", style: null, places: [], budget: null, many: 0, shown: [best], top: best, review: true } };
}
const kroner = (lang, n) => Math.round(n).toLocaleString({ en: "en-GB", da: "da-DK", fr: "fr-FR", de: "de-DE" }[lang]) + " kr.";

// ── the way it talks: a short opening for the kind of answer, and now and then a hint at what to ask next. Which
// one is picked follows the question (and how many answers came before), so the same chat reads the same way. ──
// a short, plain opening now and then (not every time: that read as put-on); never the same twice in a row
const LEAD = {
  cellar: [["From your cellar:", "Here's what you have."], ["Fra din kælder:", "Her er, hvad du har."], ["Dans votre cave :", "Voici ce que vous avez."], ["Aus Ihrem Keller:", "Das haben Sie da."]],
  food: [["Here's what I'd pour.", "Good matches:"], ["Det ville jeg skænke.", "Gode match:"], ["Voici ce que je servirais.", "De bons accords :"], ["Das würde ich einschenken.", "Gute Begleiter:"]],
  vintage: [["Here's how that year went."], ["Sådan gik det år."], ["Voici comment s'est passée l'année."], ["So lief das Jahr."]],
  age: [["Here's how it ages."], ["Sådan udvikler den sig."], ["Voici comment il évolue."], ["So entwickelt er sich."]],
  recommend: [["A few ideas:"], ["Et par idéer:"], ["Quelques idées :"], ["Ein paar Ideen:"]],
  about: [["In short:"], ["Kort fortalt:"], ["En bref :"], ["Kurz gesagt:"]],
  term: [["In short:"], ["Kort fortalt:"], ["En bref :"], ["Kurz gesagt:"]],
  serve: [["Here's how I'd do it."], ["Sådan ville jeg gøre."], ["Voici comment je ferais."], ["So würde ich es machen."]],
  unknown: [[""], [""], [""], [""]],
};
const HINT = {
  cellar: ["Want me to suggest what to open tonight?", "Skal jeg foreslå, hvad du skal åbne i aften?", "Voulez-vous que je vous propose quoi ouvrir ce soir ?", "Soll ich vorschlagen, was Sie heute Abend öffnen?"],
  food: ["Ask me how cold to serve it, or whether to decant.", "Spørg mig, hvor kold den skal serveres, eller om den skal dekanteres.", "Demandez-moi à quelle température la servir, ou s'il faut la carafer.", "Fragen Sie mich, wie kühl man ihn serviert oder ob man ihn dekantieren sollte."],
  vintage: ["Ask \u201cand 2013?\u201d to compare another year.", "Spørg \u201cog 2013?\u201d for at sammenligne med et andet år.", "Demandez « et 2013 ? » pour comparer une autre année.", "Fragen Sie \u201eund 2013?\u201c, um ein anderes Jahr zu vergleichen."],
  age: ["I can also tell you which of yours are ready now.", "Jeg kan også fortælle, hvilke af dine der er klar nu.", "Je peux aussi vous dire lesquels des vôtres sont prêts.", "Ich kann Ihnen auch sagen, welche Ihrer Weine jetzt trinkreif sind."],
  recommend: ["Give me a budget and I'll be more precise.", "Giv mig et budget, så bliver jeg mere præcis.", "Donnez-moi un budget et je serai plus précis.", "Nennen Sie mir ein Budget, dann werde ich genauer."],
  about: ["Ask \u201cwhat about …?\u201d and I'll do another.", "Spørg \u201chvad med …?\u201d, så tager jeg en til.", "Demandez « et … ? » et j'en présente un autre.", "Fragen Sie \u201eund …?\u201c, dann nehme ich den nächsten."],
};
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// the answer as the chat shows it: { html, chips, kind, asked, subject, offer } with the opening and hint added
function chat(q, ctx) {
  ctx = ctx || {};
  // a grape entered wrong gives the wrong window (a Riesling as Chardonnay): reckoned with the usual one
  if (ctx.odd && ctx.window && !ctx.fixed) { const fix = w => { const o = w && ctx.odd(w); return !o ? w : { ...w, ...(o.grape ? { grape: o.grape } : {}), ...(o.color ? { style: o.color } : {}), ...(o.cls ? { classification: { V: "AOC", "1er": "1er Cru", GC: "Grand Cru" }[o.cls] } : {}) }; }, { window: win, readiness: rd } = ctx; ctx = { ...ctx, fixed: true, fix, window: w => win(fix(w)), readiness: rd && (w => rd(fix(w))) }; }
  const r = answerWithFollowUp(q, ctx), lang = L.includes(ctx.lang) ? ctx.lang : "en";
  // one bottle put forward: what kind of year it was, and anything odd about the entry
  if (r.crit && r.crit.top && r.crit.shown && r.crit.shown.length === 1 && r.kind === "cellar" && !r.crit.review && ctx.wines) { const w = r.crit.top, x = [(yearOf(lang, ctx, w) || {}).txt, oddTxt(lang, ctx, w)].filter(s => s && !r.html.includes(esc(s))).map(s => cap(s) + "."); if (x.length) r.html += p(`<span class="sm-m">${esc(x.join(" "))}</span>`); }
  const i = Math.max(0, L.indexOf(lang));
  if (!String(q || "").trim() || r.kind === "talk") return r; // a greeting or small talk is already conversational
  const h = hash(norm(q) + "|" + (ctx.turn || 0)), leads = LEAD[r.kind] && LEAD[r.kind][i];
  const t = norm(r.asked || q), repeats = r.kind === "cellar" && (hasW(t, "drinkNow") || hasW(t, "urgent"));
  // the same opening never twice in a row
  let lead = leads && !r.noLead && h % 10 < 3 ? leads[(h >> 4) % leads.length] : "";
  if (lead && lead === ctx.lastLead) lead = leads[((h >> 4) + 1) % leads.length];
  const hint = ""; // no "Want me to …?" after an answer: it read as a button and wasn't one (HINT is kept for its words)
  r.html = (lead ? `<p class="sm-lead">${esc(lead)}</p>` : "") + r.html + (hint ? `<p class="sm-hint">${esc(hint)}</p>` : "");
  r.lead = lead;
  // a hint that offers something: "yes" next takes it up
  if (hint && OFFER[r.kind]) r.offer = examples(lang, ctx)[OFFER[r.kind]];
  return r;
}
const OFFER = { cellar: 2, age: 2 }; // index into examples(): "What should I drink now?"

// ── what an answer was about, so "how long does it keep?" knows what "it" is ──
const SUBJ = ["climat", "app", "wproducer", "nproducer", "producer", "grape", "region", "village", "country"];
function subjectOf(ents) {
  const e = SUBJ.map(t => ents.find(x => x.type === t)).find(Boolean);
  return e && e.ref && e.ref.n ? String(e.ref.n).split(" · ")[0] : "";
}
const lastSubject = ctx => { const h = (ctx.hist || []).slice(-3).reverse().find(x => x && x.subject); return h ? h.subject : ""; };
// a word standing in for the wine of the last answer: it, den, le (garder), ihn …
const PRON = /\b(it|its|them|that one|this one|that wine|this wine|denne|dens|dem|ihn|ihm|diesen|dieser|diesem|ca|celui ci|celui la|cela)\b|\b(den|det)$|\b(le|la|les|l) (garder|conserver|carafer|decanter|servir|boire|ouvrir|marier|accorder)\b/;

// ── small talk: greetings, thanks, the time. Short, varied, and back to wine ──
const TALK = {
  hi: [["Hello! What are we drinking?", "Hi there. Ask me anything about wine, or about your cellar.", "Good to see you. What's on your mind: a bottle, a vintage, a dish?"],
    ["Hej! Hvad skal vi drikke?", "Hej. Spørg mig om vin, eller om din kælder.", "Godt at se dig. Hvad tænker du på: en flaske, en årgang, en ret?"],
    ["Bonjour ! Que boit-on ?", "Bonjour. Demandez-moi tout sur le vin, ou sur votre cave.", "Ravi de vous voir. Une bouteille, un millésime, un plat ?"],
    ["Hallo! Was trinken wir?", "Hallo. Fragen Sie mich alles über Wein oder über Ihren Keller.", "Schön, Sie zu sehen. Eine Flasche, ein Jahrgang, ein Gericht?"]],
  thanks: [["You're welcome. Skål!", "My pleasure.", "Any time: enjoy the bottle."],
    ["Det var så lidt. Skål!", "Selv tak.", "Når som helst: nyd flasken."],
    ["Avec plaisir. Santé !", "Je vous en prie.", "Quand vous voulez : bonne dégustation."],
    ["Gern geschehen. Prost!", "Sehr gern.", "Jederzeit: Genießen Sie die Flasche."]],
  how: [["Very well, thank you: the cellar is at a steady 12 °C, and so am I.", "Fine, thanks. Better after a glass, like most of us.", "All good here. And you: what are you in the mood for?"],
    ["Rigtig godt, tak: kælderen holder stabile 12 °C, og det gør jeg også.", "Fint, tak. Bedre efter et glas, som de fleste af os.", "Alt vel her. Og du: hvad har du lyst til?"],
    ["Très bien, merci : la cave est à 12 °C bien stables, et moi aussi.", "Bien, merci. Mieux après un verre, comme la plupart d'entre nous.", "Tout va bien. Et vous : qu'est-ce qui vous ferait plaisir ?"],
    ["Sehr gut, danke: Der Keller hat konstante 12 °C, und ich auch.", "Gut, danke. Nach einem Glas noch besser, wie bei den meisten.", "Alles bestens. Und Sie: Worauf haben Sie Lust?"]],
  bye: [["Cheers! I'll be here when you need a bottle picked.", "Goodbye, and enjoy whatever you open.", "Skål, and see you soon."],
    ["Skål! Jeg er her, når du skal have valgt en flaske.", "Farvel, og nyd det, du åbner.", "Skål, og på gensyn."],
    ["Santé ! Je serai là quand il faudra choisir une bouteille.", "Au revoir, et profitez de ce que vous ouvrirez.", "Santé, et à bientôt."],
    ["Prost! Ich bin da, wenn eine Flasche ausgesucht werden soll.", "Auf Wiedersehen, und genießen Sie, was Sie öffnen.", "Prost, und bis bald."]],
  cheers: [["Skål! What's in the glass?", "Cheers! I hope it's a good one.", "Skål! Tell me what you opened."],
    ["Skål! Hvad er der i glasset?", "Skål! Jeg håber, den er god.", "Skål! Fortæl mig, hvad du har åbnet."],
    ["Santé ! Qu'y a-t-il dans le verre ?", "Santé ! J'espère qu'il est bon.", "Santé ! Dites-moi ce que vous avez ouvert."],
    ["Prost! Was ist im Glas?", "Prost! Ich hoffe, er ist gut.", "Prost! Erzählen Sie, was Sie geöffnet haben."]],
  ack: [["Good. Anything else?", "Glad that helps.", "Great. Ask away if there's more."],
    ["Godt. Andet?", "Godt, det hjalp.", "Fint. Spørg bare, hvis der er mere."],
    ["Bien. Autre chose ?", "Content que ça aide.", "Parfait. Demandez si vous voulez autre chose."],
    ["Gut. Sonst noch etwas?", "Freut mich, wenn es hilft.", "Prima. Fragen Sie ruhig weiter."]],
  laugh: [["Ha. Glad you're enjoying it.", "Ha! Anything else I can help with?"], ["Ha. Godt, du hygger dig.", "Ha! Andet, jeg kan hjælpe med?"],
    ["Ha. Content que ça vous amuse.", "Ha ! Autre chose ?"], ["Ha. Schön, dass es Spaß macht.", "Ha! Kann ich sonst noch helfen?"]],
  wrong: [["Sorry about that. Tell me what's off and I'll try again: my notes cover the main rules, not every exception.", "You may well be right. What did you expect? I'll look at it another way."],
    ["Beklager. Fortæl mig, hvad der er galt, så prøver jeg igen: mine noter dækker hovedreglerne, ikke alle undtagelser.", "Du har nok ret. Hvad havde du forventet? Så kigger jeg på det fra en anden vinkel."],
    ["Désolé. Dites-moi ce qui ne va pas et je réessaie : mes notes couvrent les règles principales, pas toutes les exceptions.", "Vous avez sans doute raison. Qu'attendiez-vous ? Je regarde autrement."],
    ["Entschuldigung. Sagen Sie mir, was nicht stimmt, dann versuche ich es noch einmal: Meine Notizen decken die Hauptregeln ab, nicht jede Ausnahme.", "Gut möglich, dass Sie recht haben. Was hatten Sie erwartet? Ich schaue es mir anders an."]],
  sorry: [["No worries.", "No problem at all."], ["Helt i orden.", "Ingen problemer."], ["Pas de souci.", "Aucun problème."], ["Kein Problem.", "Alles gut."]],
  bot: [["I'm a simple helper built into AllWine, not an AI service: I answer from the site's own wine notes, the atlas and your cellar, and nothing you type leaves this page."],
    ["Jeg er en enkel hjælper bygget ind i AllWine, ikke en AI-tjeneste: jeg svarer ud fra sidens egne vinnoter, atlasset og din kælder, og intet, du skriver, forlader siden."],
    ["Je suis un simple assistant intégré à AllWine, pas un service d'IA : je réponds avec les notes du site, l'atlas et votre cave, et rien de ce que vous écrivez ne quitte la page."],
    ["Ich bin ein einfacher Helfer in AllWine, kein KI-Dienst: Ich antworte aus den Weinnotizen der Seite, dem Atlas und Ihrem Keller, und nichts, was Sie schreiben, verlässt die Seite."]],
  fav: [["Hard to pick one. A good red Burgundy from a village like Chambolle-Musigny, or a Mosel Riesling with a few years on it: both are lighter than you'd think and keep you curious. What do you like?"],
    ["Svært at vælge én. En god rød bourgogne fra en landsby som Chambolle-Musigny, eller en Riesling fra Mosel med et par år på bagen: begge er lettere, end man tror, og bliver ved med at overraske. Hvad kan du lide?"],
    ["Difficile d'en choisir un. Un bon bourgogne rouge d'un village comme Chambolle-Musigny, ou un riesling de Moselle avec quelques années : plus légers qu'on ne croit et toujours intrigants. Et vous, qu'aimez-vous ?"],
    ["Schwer, nur einen zu nennen. Ein guter roter Burgunder aus einem Dorf wie Chambolle-Musigny oder ein Mosel-Riesling mit ein paar Jahren: leichter als gedacht und immer spannend. Was mögen Sie?"]],
  joke: [["Why did the grape stop halfway across the road? It ran out of juice.", "I'd tell you a wine joke, but it needs a few more years in the bottle.", "What do you call a sad bottle of wine? A whine."],
    ["Hvad siger man til en trist flaske vin? Ingenting, den er allerede lidt sur.", "Jeg ville fortælle en vinvittighed, men den skal lige ligge et par år mere.", "Hvorfor gik druen til lægen? Den følte sig lidt presset."],
    ["Pourquoi le raisin ne s'ennuie jamais ? Il a toujours du jus.", "J'ai une blague sur le vin, mais elle doit encore vieillir quelques années.", "Que dit une bouteille triste ? Rien, elle a le vin mauvais."],
    ["Warum ging die Traube zum Arzt? Sie fühlte sich etwas gepresst.", "Ich hätte einen Weinwitz, aber der muss noch ein paar Jahre reifen.", "Was macht ein trauriger Wein? Er wird sauer."]],
  down: [["Sorry to hear that. Something comforting, then: a soft, round red like a Côtes du Rhône or a Merlot, or whatever's ready in your cellar. Want me to look?"],
    ["Ærgerligt. Så noget, der luner: en blød, rund rødvin som en Côtes du Rhône eller en Merlot, eller det, der er klar i din kælder. Skal jeg kigge?"],
    ["Désolé de l'entendre. Alors quelque chose de réconfortant : un rouge souple et rond comme un Côtes du Rhône ou un merlot, ou ce qui est prêt dans votre cave. Je regarde ?"],
    ["Das tut mir leid. Dann etwas Tröstliches: ein weicher, runder Roter wie ein Côtes du Rhône oder ein Merlot, oder was in Ihrem Keller trinkreif ist. Soll ich nachsehen?"]],
  party: [["Congratulations! Start with bubbles: Champagne, or a Crémant for less. Then something you've been saving: ask “what should I drink now?” and I'll pick from your cellar."],
    ["Tillykke! Start med bobler: champagne, eller en crémant til mindre. Derefter noget, du har gemt: spørg “hvad skal jeg drikke nu?”, så vælger jeg fra din kælder."],
    ["Félicitations ! Commencez par des bulles : champagne, ou un crémant pour moins cher. Puis quelque chose que vous gardiez : demandez « que boire maintenant ? » et je choisis dans votre cave."],
    ["Glückwunsch! Mit Perlage anfangen: Champagner, oder ein Crémant für weniger. Dann etwas, das Sie aufgehoben haben: Fragen Sie „Was soll ich jetzt trinken?“, dann wähle ich aus Ihrem Keller."]],
  hmm: [["Take your time. You can ask about a wine, a dish, a vintage or your own bottles."], ["Tag den tid, du skal bruge. Du kan spørge om en vin, en ret, en årgang eller dine egne flasker."],
    ["Prenez votre temps. Vous pouvez demander un vin, un plat, un millésime ou vos propres bouteilles."], ["Lassen Sie sich Zeit. Fragen Sie nach einem Wein, einem Gericht, einem Jahrgang oder Ihren Flaschen."]],
  yes: [["Happy to. What would you like to know?"], ["Gerne. Hvad vil du vide?"], ["Volontiers. Que voulez-vous savoir ?"], ["Gern. Was möchten Sie wissen?"]],
  no: [["Fine. Ask me anything else whenever you like."], ["Fint. Spørg om noget andet, når du vil."], ["Très bien. Demandez-moi autre chose quand vous voulez."], ["Gut. Fragen Sie mich gern etwas anderes."]],
  time: ["It's {0} on {1}.", "Klokken er {0}, {1}.", "Il est {0}, {1}.", "Es ist {0} Uhr, {1}."],
  // what the hour suggests: morning, lunch, aperitif, dinner, late
  hour: [["A bit early for a glass, but a fine time to plan tonight's bottle.", "Lunchtime: something light and fresh, like Chablis, Muscadet or a dry Riesling.", "Nearly aperitif hour: Champagne, a fino sherry or a crisp white.", "Dinner time. Tell me what you're eating and I'll find a bottle.", "Late: a small glass of port or something sweet, or water and bed."],
    ["Lidt tidligt for et glas, men et fint tidspunkt at planlægge aftenens flaske.", "Frokosttid: noget let og friskt, som Chablis, Muscadet eller en tør Riesling.", "Snart tid til aperitif: champagne, en fino-sherry eller en sprød hvidvin.", "Middagstid. Sig, hvad du spiser, så finder jeg en flaske.", "Sent: et lille glas portvin eller noget sødt, eller vand og seng."],
    ["Un peu tôt pour un verre, mais le bon moment pour prévoir la bouteille de ce soir.", "L'heure du déjeuner : quelque chose de léger et frais, Chablis, Muscadet ou un Riesling sec.", "Bientôt l'apéritif : Champagne, un xérès fino ou un blanc vif.", "L'heure du dîner. Dites-moi ce que vous mangez et je trouve une bouteille.", "Tard : un petit verre de porto ou de vin doux, ou de l'eau et au lit."],
    ["Etwas früh für ein Glas, aber eine gute Zeit, die Flasche für heute Abend zu planen.", "Mittagszeit: etwas Leichtes und Frisches, Chablis, Muscadet oder ein trockener Riesling.", "Bald Aperitifzeit: Champagner, ein Fino-Sherry oder ein frischer Weißer.", "Zeit fürs Abendessen. Sagen Sie mir, was es gibt, und ich finde eine Flasche.", "Spät: ein kleines Glas Port oder etwas Süßes, oder Wasser und ab ins Bett."]],
};
const LOCALE = { en: "en-GB", da: "da-DK", fr: "fr-FR", de: "de-DE" };
const TALK_RE = {
  time: /\b(what time|whats the time|what s the time|time is it|the time now|what day|what date|whats the date|what s the date|todays date|klokken|hvad tid|hvilken dag|hvad dato|hvilken dato|dagens dato|quelle heure|quel jour|quelle date|wie spat|uhrzeit|wie viel uhr|wieviel uhr|welcher tag|welches datum|welchen tag)\b/,
  who: /\b(who are you|what are you|what can you do|hvem er du|hvad er du|hvad kan du|qui es tu|qui etes vous|que sais tu faire|que peux tu faire|wer bist du|wer sind sie|was kannst du|was bist du)\b/,
  bye: /^(bye|bye bye|goodbye|good night|goodnight|see you|see ya|farvel|vi ses|godnat|hej hej|hej hej sa|au revoir|bonne nuit|a bientot|a plus|tschuss|auf wiedersehen|gute nacht|bis bald|ciao)( (now|then|sommelier|tak|merci|danke))?$/,
  hi: /^(hi|hello|hey|hiya|hej|hejsa|hejhej|halloj|goddag|godmorgen|god morgen|godaften|god aften|bonjour|bonsoir|salut|coucou|hallo|guten tag|guten morgen|guten abend|servus|moin|good morning|good evening|good afternoon)( (there|sommelier|du|you|again|igen|toi|zusammen))?$/,
  thanks: /^(thanks|thank you|thank you very much|thanks a lot|many thanks|thx|ty|tak|mange tak|tusind tak|tak skal du have|tak for det|tak for hjaelpen|merci|merci beaucoup|merci bien|danke|danke schon|vielen dank|danke sehr)( (so much|again|igen|sommelier))?$/,
  how: /^(how are you|how are you doing|how s it going|hows it going|how do you do|hvordan gar det|hvordan har du det|har du det godt|ca va|comment ca va|comment allez vous|comment vas tu|wie geht s|wie gehts|wie geht es dir|wie geht es ihnen)( (today|i dag|aujourd hui|heute))?$/,
  cheers: /^(cheers|skal|sante|a la votre|prost|salud|chin chin|zum wohl)$/,
  yes: /^(yes|yes please|yeah|yep|sure|ok|okay|please|go on|go ahead|ja|ja tak|ja gerne|ja gerne tak|ja da|gerne|jo|oui|oui merci|oui s il te plait|oui s il vous plait|volontiers|d accord|ja bitte|gern|klar|gerne doch)$/,
  no: /^(no|no thanks|no thank you|nope|nej|nej tak|ellers tak|non|non merci|nein|nein danke)$/,
  // more of everyday chat, found anywhere in a short message
  thanks2: /\b(thanks|thank you|thx|ty|appreciate it|cheers mate|tak|mange tak|tusind tak|merci|danke)\b/,
  ack: /^(ok|okay|k|kk|great|perfect|cool|nice|awesome|brilliant|lovely|excellent|amazing|wow|good|fine|got it|makes sense|i see|noted|alright|right|fedt|fint|godt|super|perfekt|laekkert|sejt|top|forstaet|okay|parfait|genial|super|d accord|compris|toll|prima|klasse|verstanden|alles klar|sehr gut|tres bien)\b/,
  laugh: /^(ha(ha)+|hah|lol|lmao|hehe+|hihi+|haha)\b/,
  wrong: /\b(wrong|not right|not true|incorrect|that s not|thats not|nonsense|forkert|passer ikke|ikke rigtigt|faux|pas vrai|pas juste|falsch|stimmt nicht|quatsch)\b/,
  sorry: /^(sorry|my bad|oops|undskyld|beklager|pardon|desole|entschuldigung)\b/,
  bot: /\b(are you (an |a )?(ai|bot|robot|human|real|person|chatgpt|gpt)|who (made|built|created) you|er du (en )?(ai|robot|bot|menneske|rigtig)|hvem har lavet dig|es tu (une |un )?(ia|robot|humain)|qui t a cree|bist du (eine |ein )?(ki|ai|bot|roboter|mensch)|wer hat dich)\b/,
  fav: /\b(your favou?rite|you like best|din yndlings|hvad kan du bedst lide|ton (vin )?prefere|ta preferee|dein lieblings|magst du am liebsten)\b/,
  joke: /\b(joke|vittighed|blague|witz)\b/,
  down: /\b(i m sad|im sad|i am sad|i m tired|im tired|bad day|rough day|long day|stressed|exhausted|ked af det|trist|traet|stresset|lang dag|darlig dag|triste|fatigue|journee difficile|traurig|mude|gestresst|langer tag)\b/,
  party: /\b(celebrat\w*|birthday|anniversary|promotion|got engaged|wedding|graduat\w*|fejre|fodselsdag|jubilaeum|bryllup|forfremmet|feter|anniversaire|mariage|feiern|geburtstag|jubilaum|hochzeit)\b/,
  hmm: /^(hmm+|hm+|uh+|um+|erm+|ehm+|oh)$/,
};
// emoji on their own: a thumbs up is an "ok", folded hands a thank-you, a glass a toast, a laugh a laugh
const EMOJI = [[/^[\s👍👌🙂😊☺️✅💯]+$/u, "ack"], [/^[\s🙏]+$/u, "thanks"], [/^[\s🍷🥂🍾🍇]+$/u, "cheers"], [/^[\s😂🤣😄😆]+$/u, "laugh"]];
function talk(q, ctx) {
  const lang = L.includes(ctx.lang) ? ctx.lang : "en", i = Math.max(0, L.indexOf(lang));
  const t = norm(q).replace(/\b(st|ste)\b/g, "saint").trim();
  const pick = (key) => { const a = TALK[key][i]; return a[hash(t + "|" + String(q) + "|" + (ctx.turn || 0)) % a.length]; };
  const out = (html, extra) => Object.assign({ html, kind: "talk", chips: chips(lang, ctx), subject: "" }, extra || {});
  const emo = String(q || "").trim() && EMOJI.find(([re]) => re.test(String(q).trim()));
  if (emo) return out(p(esc(pick(emo[1]))));
  if (!t || t.split(" ").length > 10) return null;
  ensureIdx(ctx);
  const wine = findEntities(t, IDX).some(e => e.type !== "term") || !!foodOf(t); // a wine or a dish named: a question, not chat
  if (TALK_RE.time.test(t)) {
    const now = ctx.now ? new Date(ctx.now) : new Date(), hh = now.getHours();
    const time = String(hh).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    let day; try { day = now.toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" }); } catch (e) { day = now.toDateString(); }
    const slot = hh >= 5 && hh < 11 ? 0 : hh < 15 ? 1 : hh < 18 ? 2 : hh < 23 ? 3 : 4;
    return out(p(esc(TALK.time[i].replace("{0}", time).replace("{1}", day))) + p(esc(TALK.hour[i][slot])));
  }
  if (TALK_RE.who.test(t)) return out(help(lang, ctx));
  for (const k of ["bye", "hi", "thanks", "how", "cheers"]) if (TALK_RE[k].test(t)) return out(p(esc(pick(k))));
  if (TALK_RE.bot.test(t)) return out(p(esc(pick("bot"))));
  if (TALK_RE.fav.test(t)) return out(p(esc(pick("fav"))));
  if (TALK_RE.joke.test(t) && !wine) return out(p(esc(pick("joke"))));
  if (TALK_RE.down.test(t) && !wine) return out(p(esc(pick("down"))), { offer: examples(lang, ctx)[OFFER.cellar] });
  if (TALK_RE.party.test(t) && !wine && !/\b(what|which|hvad|hvilken|que|quel|was|welch)\b/.test(t)) return out(p(esc(pick("party"))));
  if (TALK_RE.wrong.test(t) && !wine && !/\b(cellar|kaelder\w*|cave|keller)\b/.test(t)) return out(p(esc(pick("wrong"))));
  if (TALK_RE.sorry.test(t) && t.split(" ").length <= 4) return out(p(esc(pick("sorry"))));
  if (TALK_RE.laugh.test(t) && t.split(" ").length <= 4) return out(p(esc(pick("laugh"))));
  if (TALK_RE.hmm.test(t)) return out(p(esc(pick("hmm"))));
  if (!wine && TALK_RE.thanks2.test(t) && t.split(" ").length <= 9) return out(p(esc(pick("thanks"))));
  if (!wine && !ctx.offer && TALK_RE.ack.test(t) && t.split(" ").length <= 4) return out(p(esc(pick("ack"))));
  if (TALK_RE.yes.test(t)) return ctx.offer ? null : out(p(esc(pick("yes"))));
  if (TALK_RE.no.test(t)) return out(p(esc(pick("no"))));
  return null;
}

// ── chips after an answer: a next step about the same thing, then the usual examples; each one checked to give an answer ──
const NEXT = {
  keep: ["How long can I keep {0}?", "Hvor længe kan jeg lagre {0}?", "Combien de temps garder {0} ?", "Wie lange kann ich {0} lagern?"],
  food: ["What food goes with {0}?", "Hvilken mad passer til {0}?", "Quel plat avec {0} ?", "Welches Essen passt zu {0}?"],
  best: ["Best vintages for {0}?", "Bedste årgange for {0}?", "Meilleurs millésimes pour {0} ?", "Beste Jahrgänge für {0}?"],
  decant: ["Should I decant {0}?", "Skal {0} dekanteres?", "Faut-il carafer {0} ?", "Soll ich {0} dekantieren?"],
  year: ["And {0}?", "Og {0}?", "Et {0} ?", "Und {0}?"],
};
const NEXT_BY = { about: ["keep", "food", "best"], age: ["decant", "food", "best"], vintage: ["year", "best"], serve: ["food", "keep"], opinion: ["keep", "food"] };
function nextChips(lang, r, ctx) {
  const i = Math.max(0, L.indexOf(lang)), out = [], asked = norm(r.asked || "");
  const ok = (qq) => { if (out.length >= 2 || norm(qq) === asked) return;
    const c = Object.assign({}, ctx, { prev: r.asked || "" }), a = answerWithFollowUp(qq, c, true);
    if (a.kind !== "unknown" && a.kind !== "help" && a.kind !== "talk" && a.html !== r.html) out.push(qq); };
  (NEXT_BY[r.kind] || []).forEach(k => {
    if (k === "year") { if (r.year) ok(NEXT.year[i].replace("{0}", r.year - 1)); return; }
    if (r.subject) ok(NEXT[k][i].replace("{0}", r.subject));
  });
  const seen = new Set(out.map(norm).concat(asked));
  // then the usual examples, skipping one that would only repeat this answer
  rotate(examples(lang, ctx), (ctx.turn || 0) + 3).forEach(e => { if (out.length < 3 && !seen.has(norm(e)) && answer(e, ctx).html !== r.html) { out.push(e); seen.add(norm(e)); } });
  return out;
}

// ── a follow-up: "and 2013?", "hvad med Barolo?", "how long does it keep?", "yes" to an offer; or the next step after the last answer ──
const FOLLOW = /^(and|what about|how about|and what about|same for|og|og hvad med|hvad med|hvad sa med|samme for|et|et pour|et le|et la|et les|et en|und|und was ist mit|und wie ist|was ist mit|wie ist es mit|und bei)\b/;
let EVE = null;
const eve = () => EVE = EVE || (EV ? EV.make({ norm, left, hasW, W, foodOf, sweet, styleOk, notesTier, wordsOf, alike, esc, state, nameOf, kroner, isNV, boughtY, byProducer, bottlesTxt, oddTxt, styleWord, dishLabel, ownStyle, LESS, MORE, BUY, LEARN, ANOTHER, OLDER, YOUNGER,
  places: t => findEntities(t, IDX).filter(e => PLACES.includes(e.type)), within: (lang, l, e) => selectWines(e.map(x => norm(x.ref.n)).join(" "), e, [], l, lang).list, whereName: (lang, e) => regionName(lang, e.ref.n) }) : null);
const evening = (...a) => eve() && EVE.evening(...a);
let QRY = null;
let CHT = null, RPT = null;
const bestOf = (ctx, w) => { const k = eve() && EVE.peak(ctx, w); return k && k.to != null ? k : ctx.window ? ctx.window(w) : null; }, namedIn = t => findEntities(t, IDX).some(e => e.type !== "term") || !!foodOf(t);
const reporter = () => RPT = RPT || (RP ? RP.make({ norm, left, esc, kroner, bottlesTxt, winesTxt, nameOf, styleWord, regionName, best: (ctx, w) => ctx.window ? ctx.window(w) : null, named: namedIn, review: (lang, ctx) => review(lang, "rate my cellar", ctx) }) : null);
const chatter = () => CHT = CHT || (CH ? CH.make({ norm, left, esc, nameOf, bottlesTxt, best: bestOf, named: namedIn, isPlace: x => findEntities(norm(x), IDX).some(e => e.type === "app" || e.type === "region"),
  joke: (lang, q, ctx) => { const a = TALK.joke[Math.max(0, L.indexOf(lang))]; return a[Math.max(0, (ctx.turn || 1) - 1) % a.length]; }, ask: (q, ctx) => answer(q, ctx) }) : null);
const query = () => QRY = QRY || (QY ? QY.make({ norm, left, esc, kroner, bottlesTxt, winesTxt, nameOf, styleWord, regionName, osa, entities: t => findEntities(t, IDX), within: (lang, l, e) => selectWines(e.map(x => norm(x.ref.n)).join(" "), e, [], l.slice(), lang).list }) : null);
function answerWithFollowUp(q, ctx, noChips) {
  ctx = ctx || {};
  const lang = L.includes(ctx.lang) ? ctx.lang : "en";
  if (EV && q) q = EV.plain(q, lang);
  if (q) q = String(q).replace(/\bdo (i|we) own\b/i, "do $1 have");
  if (/\b(regret|fortryde|aergre mig|regretter|bereuen)\b/.test(norm(q || "")) && ctx.wines) q = { en: "what should I drink soon?", da: "hvad skal jeg drikke snart?", fr: "que dois-je boire bientôt ?", de: "was soll ich bald trinken?" }[lang]; // what waiting would cost
  const done = r => { if (!noChips && r.kind !== "help") r.chips = nextChips(lang, r, ctx); return r; };
  const prev = ctx.prev && String(ctx.prev), t = norm(q);
  if (t && RP) { ensureIdx(ctx); const r = reporter().report(lang, q, ctx); if (r) return done({ noLead: true, picked: false, subject: "", year: null, ...r, asked: q }); }
  if (t && CH) { ensureIdx(ctx); const c = chatter().chat(lang, q, ctx); if (c) return done({ noLead: true, picked: false, subject: "", year: null, ...c, asked: q });
    const tn = !ctx.tn && chatter().tonight(lang, q, ctx), r = tn && answerWithFollowUp(tn, { ...ctx, tn: true }, noChips); if (r && r.kind === "cellar") return r; }
  const tk = talk(q, ctx); if (tk) { tk.asked = q; if (!tk.crit && ctx.crit) tk.crit = ctx.crit; return tk; } // chat in between doesn't lose the thread
  const rest = String(q || "").replace(/^\s*((hi|hey|hello|hej|hejsa|ok|okay|thanks|thank you|tak|mange tak|great|cool|perfect|nice|super|fedt|fint|godt|merci|danke|alright|right|so|well|oh|ah)\b[\s,!.:;-]*)+/i, "");
  if (rest !== String(q || "") && rest.trim().split(/\s+/).length >= 2) return answerWithFollowUp(rest, ctx, noChips);
  // "yes" to "Want me to suggest what to open tonight?"
  if (ctx.offer && TALK_RE.yes.test(t)) { const r = answer(ctx.offer, ctx); r.asked = ctx.offer; return done(r); }
  ensureIdx(ctx);
  // your cellar as data; then "which should I open?" chooses among the wines just listed
  if (t && query()) { const was = ctx.crit && ctx.crit.query, a = QRY.ask(lang, q, ctx);
    if (a) return done({ html: a.html, kind: "cellar", noLead: true, picked: false, crit: a.crit, asked: q, subject: "", year: null });
    if (was) { const set = QRY.rowsOf(was, ctx).list.map(x => x.w).filter(w => left(w) > 0); ctx = { ...ctx, crit: null, prev: "" };
      if (set.length && t.split(" ").length <= 9 && / (which|what|one|hvilken|hvad|en|laquelle|lequel|que|welchen?|was) /.test(" " + t + " ") && / (open|opened|drink|abne|drikke|tage|ouvrir|boire|offnen|trinken|pick|choose|vaelge) /.test(" " + t + " ") && !findEntities(t, IDX).some(e => e.type !== "term")) { const r = answerWithFollowUp({ en: "which bottle for two tonight?", da: "en flaske til to i aften", fr: "une bouteille pour 2 personnes ce soir", de: "eine Flasche für 2 Personen heute Abend" }[lang], { ...ctx, wines: set }, noChips); if (r.kind === "cellar") return r; } } }
  // the bottles named in the question, weighed; and "with béarnaise" after that weighs them again
  const pick2 = a => done({ html: a.html, kind: "cellar", noLead: true, picked: true, crit: a.crit, asked: q, subject: a.crit.top.commune || a.crit.top.region || "", year: null });
  if (t && ctx.odd && ctx.wines && ODDQ.test(" " + t + " ") && (hasW(t, "my") || / (cellar|kaelder\w*|cave|keller|entries|entered|indtastet|listen?) /.test(" " + t + " ")) && t.split(" ").length <= 14) { const l = ctx.wines.filter(w => left(w) > 0).map(w => [w, oddTxt(lang, ctx, w)]).filter(x => x[1]);
    return done({ html: l.length ? p(say(lang, "odHead")) + ul(l.slice(0, 12).map(([w, s]) => wineLine(lang, w) + ` <span class="sm-m">· ${esc(s)}</span>`)) : p(say(lang, "odNone")), kind: "cellar", noLead: true, picked: true, crit: null, asked: q, subject: "", year: null }); }
  { const tt = t.replace(/\b(st|ste)\b/g, "saint"), a = t && (review(lang, tt, ctx) || bagTalk(lang, q, tt, ctx) || bagMore(lang, q, tt, ctx) || aboutMine(lang, q, tt, ctx)); if (a) { const b = ctx.crit && ctx.crit.bag; if (b && a.crit && !a.crit.bag) a.crit.bag = b; return pick2(a); } }
  if (t) { const tt = t.replace(/\b(st|ste)\b/g, "saint"), a = chooseNamed(lang, q, tt, ctx); if (a) return pick2(a);
    const lu = ctx.wines && lineup(lang, tt, ctx); if (lu) return done({ html: lu.html, kind: "cellar", noLead: true, picked: true, crit: lu.crit, asked: q, subject: "", year: null });
    const ev = evening(lang, q, tt, ctx); if (ev) return done({ html: ev.html, kind: "cellar", noLead: true, picked: true, crit: ev.crit, asked: q, subject: "", year: null });
    const c = ctx.crit; if (c && c.between && t.split(" ").length <= 9 && (SAUCE.some(([re]) => re.test(tt)) || foodOf(tt)) && !LEARN.test(tt) && !ownStyle(tt)) { const s = SAUCE.some(([re]) => re.test(tt)), f = s && c.dish ? null : foodOf(tt); return pick2(between(lang, c.between, f || c.dish, f ? dishLabel(lang, f, q) : c.label, tt, ctx)); } }
  // "how cold should it be?", "should I decant it?", "how long will it keep?": the bottle just picked
  const tw = ctx.crit && ctx.crit.top;
  if (tw && t.split(" ").length <= 10 && !foodOf(t) && !yearsOf(q).length && !findEntities(t, IDX).some(e => e.type !== "term") && !ownStyle(t)) {
    if (hasW(t, "where") || / (cost|costs|koster|coute|kostet) /.test(" " + t + " ")) return done({ html: ul([wineLine(lang, tw, true) + (hasW(t, "where") || !(tw.price || tw.value) ? "" : ` <span class="sm-m">· ${esc(kroner(lang, Number(tw.price || tw.value)))}</span>`)]), kind: "cellar", noLead: true, asked: q, crit: ctx.crit, subject: tw.commune || tw.region || "", year: null });
    if (hasW(t, "age") || (hasW(t, "opened") && !/ (abnet|abnede|abning|opened|opening|ouverte?|ouverture|geoffnet\w*) /.test(" " + t + " "))) return done({ html: ul([pickLine(lang, ctx, tw)]), kind: "age", noLead: true, asked: q, subject: tw.commune || tw.region || "", year: null });
    if (hasW(t, "temp") || hasW(t, "decant") || /\b(dekanteres|dekanteret|karafferes)\b/.test(t)) { const q2 = [hasW(t, "temp") ? q.replace(/\s*[?!.]+\s*$/, "") : "decant", tw.commune || tw.region || tw.name, styleWord(lang, tw.style)].join(" "), r = answer(q2, { ...ctx, crit: null });
      if (r.kind !== "unknown") { r.html = p(`<b>${esc(tw.producer)}</b> ${esc([tw.name, tw.vintage].filter(Boolean).join(" "))}`) + r.html; r.asked = q2; r.noLead = true; return done(r); } } }
  // narrowing the last pick or pairing
  const narrow = c => { const tt = t.replace(/\b(st|ste)\b/g, "saint"), a = ctx.wines && t.split(" ").length <= 14 ? refine(lang, tt, findEntities(tt, IDX).map(e => e.type === "app" && e.ref.n === "Bourgogne" ? { ...e, type: "region", ref: KB.regions.find(x => x.n === "Bourgogne") || e.ref } : e), yearsOf(q), q, { ...ctx, crit: c }) : null;
    return a && done({ html: a.html, kind: "cellar", noLead: true, picked: true, crit: a.crit, asked: q, subject: a.crit && a.crit.top ? a.crit.top.commune || a.crit.top.region || "" : "", year: null }); };
  if (ctx.crit) { const a = narrow(ctx.crit); if (a) return a; }
  // after a dish or a pick: "og hvis det skal være Bourgogne?", "hvad med en hvid?" is the same question, narrowed
  if (prev && t && ctx.wines && t.split(" ").length <= 9 && (FOLLOW.test(t) || RATHER.test(t)) && !yearsOf(q).length) {
    const pt = norm(prev), dish = foodOf(pt), was = dish || ctx.picked, ne = findEntities(t, IDX).filter(e => PLACES.includes(e.type)), col = ownStyle(t);
    if (was && !foodOf(t) && (ne.length || col)) { // a colour alone keeps the place from before
      const keep = !ne.length && !dish ? findEntities(pt, IDX).filter(e => PLACES.includes(e.type)).map(e => e.ref.n).join(" ") : "", q2 = q.replace(/\s*[?!.]+\s*$/, "") + (keep ? " " + keep : "");
      const r = answer(q2, { ...ctx, again: true }); if (r.picked) { r.asked = q2 + (dish ? " · " + dishLabel(lang, dish, prev) : ""); return done(r); } } }
  const words = t ? t.split(" ").length : 0, named = () => findEntities(t, IDX).some(e => e.type !== "term");
  if (prev && t && words <= 6 && (FOLLOW.test(t) || words <= 2)) {
    const merged = followUp(prev, q, ctx);
    if (merged) { const r = answer(merged, ctx); r.asked = merged; return done(r); }
  }
  // "should I decant it?": it is what the last answers were about
  const subj = lastSubject(ctx);
  if (subj && t && words <= 10 && PRON.test(t) && !named()) { const q2 = q.replace(/\s*[?!.]+\s*$/, "") + " " + subj, r = answer(q2, ctx);
    if (r.kind !== "unknown") { r.asked = q2; return done(r); } }
  const r = answer(q, ctx); r.asked = q; if (r.picked && prev && !foodOf(t) && foodOf(norm(prev))) r.asked = q + " · " + dishLabel(lang, foodOf(norm(prev)), prev);
  // a short question that means nothing alone ("and the soil?", "best vintages?") may mean the last subject
  if (r.kind === "unknown" && subj && words <= 6 && !named()) { const q2 = q.replace(/\s*[?!.]+\s*$/, "") + " " + subj, r2 = answer(q2, ctx);
    // only when the question added something: gibberish plus "Barolo" is just Barolo, and still gibberish
    if (r2.kind !== "unknown" && r2.html !== answer(subj, ctx).html) { r2.asked = q2; return done(r2); } }
  // no pick to narrow, but it says enough to choose by: "rødvine jeg har flere af"
  if (r.kind === "unknown") { const a = narrow(null); if (a) return a; }
  return done(r);
}
function followUp(prev, q, ctx) {
  const t = norm(q).replace(FOLLOW, "").trim(), pt = norm(prev).replace(/\b(st|ste)\b/g, "saint");
  if (!t) return null;
  const ys = yearsOf(q), pys = yearsOf(prev);
  // a year for a year: "is 2015 good for red Côte de Nuits?" → "and 2013?"
  if (ys.length && pys.length && !findEntities(t, IDX || []).some(e => e.type !== "term")) {
    let out = pt; const tok = y => new RegExp("\\b(" + y + "|" + String(y).slice(2) + ")\\b");
    pys.forEach((y, i) => { out = out.replace(tok(y), String(ys[Math.min(i, ys.length - 1)])); });
    return out !== pt ? out : null;
  }
  // a place or a wine for another: "how long can I keep Barolo?" → "what about Barbaresco?"
  if (!IDX) return null;
  const ne = findEntities(t, IDX).filter(e => e.type !== "term"), pe = findEntities(pt, IDX).filter(e => e.type !== "term");
  if (ne.length !== 1 || !pe.length) return null;
  const pw = pt.split(" "), nw = t.split(" "), a = pe[0];
  return [...pw.slice(0, a.at), ...nw.slice(ne[0].at, ne[0].at + ne[0].n), ...pw.slice(a.at + a.n)].join(" ")
    + (ys.length && !pys.length ? " " + ys[0] : "");
}
// ── producers beyond Burgundy (sommelier-world.js), and the cellar's own producer notes ──
function aboutWorldProducer(lang, pr, ctx) {
  const html = p(`<b>${esc(pr.n)}</b> <span class="sm-m">· ${esc(regionName(lang, pr.region))}</span>`) + p(esc(pr.text[lang] || pr.text.en));
  return html + producerCellar(lang, ctx, [pr.n, ...pr.alias]);
}
function aboutNoteProducer(lang, pr, ctx) { return p(`<b>${esc(pr.n)}</b>`) + p(esc(pr.note || "")) + producerCellar(lang, ctx, [pr.n]); }
function producerCellar(lang, ctx, names) {
  const keys = names.map(n => norm(n).replace(/^(domaine|maison|chateau|weingut|tenuta) /, "")).filter(k => k.length >= 4);
  return cellarLine(lang, ctx, w => { const pw = norm(w.producer); return keys.some(k => pw.includes(k) || (pw.length >= 5 && k.includes(pw))); }, true);
}
// ── your cellar: what must be drunk soon, what you have most of, what's worth most ──
function urgentList(lang, ctx, list, text) {
  // "this year" means this year; "soon", "first", "before it's too late" the end of next year
  const Y = new Date().getFullYear(), by = / (this year|i ar|dette ar|cette annee|dieses jahr) /.test(" " + text + " ") ? Y : Y + 1;
  const all = list.map(w => ({ w, win: ctx.window ? ctx.window(w) : null })).filter(x => x.win && x.win.to != null).sort((a, b) => a.win.to - b.win.to);
  // "past their peak": only those whose window has closed (or that the cellar marks as past)
  if (/ (past|over the hill|too old|forbi|for gamle|for gammel|passe|trop vieux|trop vieilles|apogee|hohepunkt|zu alt) /.test(" " + text + " ")) {
    const gone = list.map(w => ({ w, win: ctx.window ? ctx.window(w) : null, r: ctx.readiness ? ctx.readiness(w) : null }))
      .filter(x => (x.win && x.win.to != null && x.win.to < Y) || (x.r && x.r.k === "past"));
    if (!gone.length) return p(say(lang, "pastNone", esc(all.slice(0, 3).map(x => `${x.w.producer} ${x.w.vintage || ""} (${x.win.to})`).join("; ") || "—")));
    return p(say(lang, "pastList", esc(bottlesTxt(lang, gone.reduce((s, x) => s + left(x.w), 0))))) + ul(gone.slice(0, 12).map(x => wineLine(lang, x.w)
      + (x.win && x.win.to != null && x.win.to < Y ? ` <span class="sm-warn">· ${esc(say(lang, "pastSince", x.win.to))}</span>` : "")));
  }
  const due = all.filter(x => x.win.to <= by);
  const tag = x => ` <span class="sm-warn">· ${esc(x.win.to < Y ? say(lang, "pastSince", x.win.to) : say(lang, "closes", x.win.to))}</span>`;
  if (!due.length) return p(say(lang, "urgentNone", by, esc(all.slice(0, 3).map(x => `${x.w.producer} ${x.w.vintage || ""} (${x.win.to})`).join("; ") || "—")));
  const b = due.reduce((s, x) => s + left(x.w), 0);
  return p(say(lang, "urgent", by, esc(bottlesTxt(lang, b)))) + ul(due.slice(0, 12).map(x => wineLine(lang, x.w) + tag(x))) + (due.length > 12 ? p(`<span class="sm-m">+ ${due.length - 12}</span>`) : "");
}
function mostOf(lang, text, list) {
  const dims = [["producer", /produc|producent|erzeuger|winzer|domaine|house|hus\b/, w => w.producer], ["grape", /grape|drue|druer|cepage|rebsorte/, w => String(w.grape || "").split(/,\s*/)[0]],
    ["country", /country|land\b|pays|lander/, w => w.country], ["vintage", /vintage|argang|millesime|jahrgang|year\b/, w => w.vintage], ["region", /region|omrade|område/, w => w.region]];
  const d = dims.find(x => x[1].test(text)) || dims[4];
  const by = new Map(); list.forEach(w => { const k = d[2](w); if (k == null || k === "") return; by.set(k, (by.get(k) || 0) + left(w)); });
  const top = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const name = { producer: "dimProducer", grape: "dimGrape", country: "dimCountry", vintage: "dimVintage", region: "dimRegion" }[d[0]];
  const label = k => d[0] === "region" || d[0] === "country" ? regionName(lang, k) : String(k);
  return p(say(lang, "mostOf", esc(say(lang, name)))) + ul(top.map(([k, n]) => `<b>${esc(label(k))}</b> <span class="sm-m">· ${esc(bottlesTxt(lang, n))}</span>`));
}
// ── "is 2019 Barolo ready?": the year against how long the wine keeps ──
function maturity(lang, ents, text, y, ctx) {
  const ag = ageOf(ents, text, ctx); if (!ag || ag.tiers) return null;
  const Y = new Date().getFullYear(), from = y + ag.lo, to = y + ag.hi, label = `${ag.label} ${y}`;
  let html = p(Y < from ? say(lang, "matYoung", esc(label), from, to) : Y > to ? say(lang, "matPast", esc(label), from, to) : say(lang, "matNow", esc(label), from, to));
  const bc = burgundyCats(ents, text), ch = chartsFor(ents, text);
  if (bc) { const cats = bc.filter(c => !c.startsWith("__")); const r = burgundyVintage(lang, y, cats.length ? cats : ["beaune_white"], ctx); if (r) html += r; }
  else if (ch) html += chartVintage(lang, y, ch);
  const sel = selectWines(text, ents, [y], (ctx.wines || []).filter(w => left(w) > 0), lang);
  if (sel.label && sel.list.length) html += p(say(lang, "ageYours")) + ul(sel.list.slice(0, 6).map(w => { const win = ctx.window && ctx.window(w);
    return wineLine(lang, w) + (win && win.from ? ` <span class="sm-m">· ${esc(say(lang, "windowTo", win.from, win.to || "?"))}</span>` : ""); }));
  return html;
}
// ── "a good-value Burgundy": where to look, and a few to buy ──
const VALUE_OF = { Spanien: "Rioja", Tyskland: "Mosel", Rheingau: "Mosel", Nahe: "Mosel", Rheinhessen: "Mosel", Pfalz: "Mosel", Italien: "Piemonte" };
function valueAnswer(lang, ents, text, ctx) {
  const sc = scopeOf(ents, text), key = sc.region || sc.country || "";
  const tip = WD.value[key] || WD.value[VALUE_OF[key]] || WD.value["*"];
  let html = tip ? p(esc(tip[lang] || tip.en)) : "";
  const picks = D.picks.filter(pk => pickFits(pk, sc)).sort((a, b) => a.eur - b.eur);
  const cheap = picks.filter(pk => pk.eur <= Math.max(35, (picks[Math.floor(picks.length / 3)] || {}).eur || 0)).slice(0, 4);
  if (cheap.length) html += p(say(lang, "valuePicks")) + ul(cheap.map(pk => `<b>${esc(pk.wine)}</b> <span class="sm-m">· ${esc(regionName(lang, pk.region))} · ${esc(pk.grape)} · ${esc(eur(lang, pk.eur))}</span>`))
    + p(`<span class="sm-m">${esc(say(lang, "recPrices"))}</span>`);
  return html;
}

// ── recommendations: from your cellar first, then wines worth buying (sommelier-data.js PICKS) ──
const EUR_DKK = 7.46, EUR_USD = 1.08;
let ASKED_KR = false; // the question gave its budget in kroner: the answer shows kroner too, whatever the language
const eur = (lang, e) => { const r = e >= 1000 ? Math.round(e / 100) * 100 : e >= 100 ? Math.round(e / 10) * 10 : Math.round(e);
  return "€" + r.toLocaleString(lang === "en" ? "en-GB" : "da-DK") + (lang === "da" || ASKED_KR ? ` (≈ ${kr(e * EUR_DKK)})` : ""); };
// "under 500 kr", "1000 euros", "€80", "$100" → the most a bottle may cost, in euros
function budgetOf(q) {
  const t = String(q).toLowerCase(), num = x => Number(String(x).replace(/[.,\s](?=\d{3}\b)/g, "").replace(",", "."));
  let m = t.match(/(?:€|eur\b|euro?s?\b)\s*(\d[\d.,\s]*)/) || t.match(/(\d[\d.,]*)\s*(?:€|eur\b|euros?\b)/);
  if (m) return num(m[1]);
  m = t.match(/(\d[\d.,]*)\s*(?:kr\b|kr\.|kroner|dkk)/) || t.match(/(?:dkk|kr\.?)\s*(\d[\d.,]*)/); if (m) return num(m[1]) / EUR_DKK;
  m = t.match(/\$\s*(\d[\d.,]*)/) || t.match(/(\d[\d.,]*)\s*(?:\$|usd|dollars?)/); if (m) return num(m[1]) / EUR_USD;
  return null;
}
const colourOfText = text => hasW(text, "sparkling") ? "s" : hasW(text, "sweet") ? "d" : hasW(text, "red") ? "r" : hasW(text, "white") ? "w" : /\bport|portvin|porto|sherry\b/.test(text) ? "f" : null;
const PICK_STYLE = { r: "Rød", w: "Hvid", s: "Bobler", d: "Hvid", f: "Rød" };
// what a question narrows to: a place, a colour, a grape
function scopeOf(ents, text) {
  const geo = ents.find(e => ["app", "region", "climat", "village", "country"].includes(e.type));
  const grape = ents.find(e => e.type === "grape");
  let region = null, country = null, label = "";
  if (geo) { if (geo.type === "country") { country = geo.ref.n; label = geo.ref.names.en ? null : ""; }
    else if (geo.type === "region") region = geo.ref.n; else if (geo.type === "app") region = geo.ref.region; else region = "Bourgogne"; }
  return { geo, region, country, grape: grape && grape.ref, col: colourOfText(text) };
}
const pickFits = (pk, sc) => (!sc.region || pk.region === sc.region) && (!sc.country || pk.region === sc.country || countryOfRegion(pk.region) === sc.country)
  && (!sc.col || pk.col === sc.col) && (!sc.grape || pk.grape === sc.grape.n || sc.grape.syn.includes(pk.grape));
// the regions you drink most, by bottles (in the cellar and enjoyed)
function tasteOf(ctx) {
  const by = new Map(); (ctx.wines || []).forEach(w => { if (!w.region) return; const n = (Number(w.qty) || 0) || 1; by.set(w.region, (by.get(w.region) || 0) + n); });
  return [...by.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(r => D.picks.some(pk => pk.region === r));
}
function recommend(lang, ents, text, q, ctx) {
  ASKED_KR = /\d\s*(?:kr\b|kr\.|kroner|dkk)|(?:dkk|kr\.?)\s*\d/i.test(String(q));
  const sc = scopeOf(ents, text), budget = budgetOf(q), buying = /\b(buy|buying|kobe|kob|acheter|kaufen|gave you|gav dig|give you)\b/.test(text);
  let html = "", taste = null;
  // your own bottles that fit and are ready, best first
  if (!buying && ctx.wines) {
    const ready = ctx.wines.filter(w => left(w) > 0).filter(w => {
      const r = ctx.readiness && ctx.readiness(w); if (r && r.k !== "now" && r.k !== "past") return false;
      if (sc.region && w.region !== sc.region) return false; if (sc.country && w.country !== sc.country) return false;
      if (sc.col && PICK_STYLE[sc.col] && w.style !== PICK_STYLE[sc.col]) return false;
      if (sc.grape && !(norm(w.grape).includes(norm(sc.grape.n)) || sc.grape.syn.some(x => norm(w.grape).includes(norm(x))))) return false;
      if (budget && (w.value || w.price) && (w.value || w.price) > budget * EUR_DKK) return false;
      return true; }).sort((a, b) => (b.value || b.price || 0) - (a.value || a.price || 0)).slice(0, 3);
    if (ready.length) html += p(say(lang, "recCellar")) + ul(ready.map(w => wineLine(lang, w)));
  }
  // wines to buy
  let picks = D.picks.filter(pk => pickFits(pk, sc));
  if (!sc.region && !sc.country && !sc.grape) { const t = tasteOf(ctx); if (t.length) { taste = t[0]; const mine = picks.filter(pk => pk.region === taste); if (mine.length >= 2) picks = mine; else taste = null; } }
  if (!picks.length) return html || p(say(lang, "recNone"));
  let chosen;
  if (budget) {
    const under = picks.filter(pk => pk.eur <= budget * 1.05).sort((a, b) => b.eur - a.eur);
    chosen = (under.length ? under : picks.sort((a, b) => a.eur - b.eur)).slice(0, 3);
  } else {
    // one from each price band, cheapest first: an everyday bottle up to a special one
    const bands = [[0, 30], [30, 70], [70, 200], [200, 600], [600, 1e9]], out = [];
    bands.forEach(([lo, hi]) => { const b = picks.filter(pk => pk.eur >= lo && pk.eur < hi); if (b.length) out.push(b[Math.floor(b.length / 2)]); });
    chosen = out.slice(0, 4);
  }
  const line = pk => `<b>${esc(pk.wine)}</b> <span class="sm-m">· ${esc(regionName(lang, pk.region))} · ${esc(pk.grape)} · ${esc(eur(lang, pk.eur))}</span>`;
  if (taste) html += p(say(lang, "recTaste", esc(regionName(lang, taste))));
  if (budget && budget >= 150 && buying) {
    html += p(say(lang, "recOne", esc(eur(lang, budget)))) + ul(chosen.map(line));
    const share = budget / 6, near = picks.filter(pk => pk.eur <= share * 1.1 && pk.eur >= share * 0.35);
    const six = (near.length ? near : picks.filter(pk => pk.eur <= share * 1.1)).sort((a, b) => b.eur - a.eur).slice(0, 3);
    if (six.length) html += p(say(lang, "recSix", esc(eur(lang, budget / 6)))) + ul(six.map(line));
  } else html += p(say(lang, "recBuy", budget ? say(lang, "recUpTo", esc(eur(lang, budget))) : "")) + ul(chosen.map(line));
  return html + p(`<span class="sm-m">${esc(say(lang, "recPrices"))}</span>`);
}
// ── "do you prefer white Burgundy or Danish white?": pick one, and say why ──
function profileOf(lang, e, col, ctx) {
  if (e.type === "app" && KB.regions.some(r => r.n === e.ref.n)) e = { type: "region", ref: KB.regions.find(r => r.n === e.ref.n) };
  const app = e.type === "app" ? e.ref : null;
  const region = e.type === "region" ? e.ref.n : e.type === "app" ? e.ref.region : e.type === "country" ? e.ref.n : e.type === "climat" || e.type === "village" ? "Bourgogne" : null;
  const base = e.type === "region" || e.type === "country" ? (e.ref.names[lang] || e.ref.n) : (e.ref.n || "");
  const name = (col === "w" || col === "r") && e.type !== "grape" && e.type !== "country" ? cap(colourWord(lang, col)) + " " + base : base; // "White Burgundy"
  const sc = { region: e.type === "country" ? null : region, country: e.type === "country" ? e.ref.n : null, col, grape: e.type === "grape" ? e.ref : null };
  const pk = D.picks.filter(x => pickFits(x, sc) && (!app || norm(x.wine).includes(norm(app.n)))).map(x => x.eur);
  // a region or a country keeps as long as its appellations do, from the simplest to the greatest
  let keeps = null;
  if (e.type === "region" || e.type === "country") {
    const regs = e.type === "region" ? [e.ref.n] : KB.regions.filter(r => r.country === e.ref.n).map(r => r.n);
    const rows = KB.apps.filter(a => regs.includes(a.region) && (!col || a.wines.some(w => w.cols.includes(col)))).map(a => ageRow(a.n)).filter(Boolean);
    if (regs.includes("Bourgogne")) rows.push(...["REG", "V", "1er", "GC"].map(t => ageRow(`@${t}-${col === "w" ? "W" : "R"}`)).filter(Boolean));
    if (rows.length) keeps = [Math.min(...rows.map(r => r.lo)), Math.max(...rows.map(r => r.hi))];
  }
  if (!keeps) { const ag = ageOf([e], col === "w" ? "white" : col === "r" ? "red" : "", ctx); keeps = ag && !ag.tiers ? [ag.lo, ag.hi] : null; }
  const note = e.type === "country" && D.countryNotes[e.ref.n] ? D.countryNotes[e.ref.n][lang] : "";
  const lo = pk.length ? Math.min(...pk) : 0, hi = pk.length ? Math.max(...pk) : 0;
  const range = lang === "da" ? [kr(lo * EUR_DKK).replace(/ kr\.$/, ""), kr(hi * EUR_DKK)] : [eur(lang, lo), eur(lang, hi)];
  const bits = [keeps ? say(lang, "prefKeeps", Math.max(1, keeps[0]), keeps[1]) : "", pk.length ? say(lang, "prefPrice", range[0], range[1]) : ""].filter(Boolean);
  const colOk = w => !col || !PICK_STYLE[col] || w.style === PICK_STYLE[col];
  const inCellar = (ctx.wines || []).filter(w => colOk(w) && (app ? norm(w.commune) === norm(app.n) || norm(w.name).includes(norm(app.n))
      : (region && (w.region === region || w.country === region)) || (sc.grape && norm(w.grape).includes(norm(sc.grape.n)))))
    .reduce((s, w) => s + ((Number(w.qty) || 0) || 1), 0);
  // how far it goes with age counts most; a typical (median) price says something about depth, the top price little
  const mid = pk.length ? [...pk].sort((x, y) => x - y)[Math.floor(pk.length / 2)] : 20;
  const score = (keeps ? keeps[1] : 5) + Math.log10(mid) * 5;
  return { e, name, bits, note, inCellar, score, keepsHi: keeps ? keeps[1] : 5 };
}
function prefer(lang, named, text, ctx) {
  const two = []; named.forEach(e => { if (two.length < 2 && !two.some(x => x.ref === e.ref) && e.type !== "term") two.push(e); });
  if (two.length < 2) return two.length ? null : p(say(lang, "prefOne"));
  const col = colourOfText(text);
  let [a, b] = two.map(e => profileOf(lang, e, col, ctx)).sort((x, y) => y.score - x.score);
  // two greats (both keep 25 years and more) or nearly the same: what you drink decides
  const close = (a.keepsHi >= 25 && b.keepsHi >= 25) || a.score - b.score < 3;
  if (close && b.inCellar > a.inCellar) [a, b] = [b, a];
  const describe = x => x.note || cap(listJoin(lang, x.bits)) + ".";
  let html = p(say(lang, "prefPick", esc(a.name)));
  html += close ? p(esc(say(lang, a.inCellar > b.inCellar ? "prefClose" : "prefCloseNo")) + " " + esc(describe(a)))
    : p(esc(describe(a)) + (a.keepsHi - b.keepsHi >= 8 ? " " + esc(say(lang, "prefDeeper")) : ""));
  html += p(say(lang, "prefOther", esc(b.name), esc(describe(b))));
  const have = [a, b].filter(x => x.inCellar);
  if (have.length) html += p(say(lang, "prefYours", esc(have.map(x => `${x.name} ${bottlesTxt(lang, x.inCellar)}`).join(", "))));
  return html + p(`<span class="sm-m">${esc(say(lang, "prefTaste"))}</span>`);
}

// a short card for one named thing (comparisons, "where is …")
function short(lang, e, ctx) {
  if (e.type === "term") return p(`<b>${esc(cap(e.ref.alias[0]))}</b>: ` + esc(e.ref.text[lang] || e.ref.text.en));
  if (e.type === "app") return aboutApp(lang, e.ref, Object.assign({}, ctx, { wines: null }));
  if (e.type === "grape") return aboutGrape(lang, e.ref, Object.assign({}, ctx, { wines: null }));
  if (e.type === "region") return aboutRegion(lang, e.ref, Object.assign({}, ctx, { wines: null }));
  if (e.type === "climat" && ctx.burg) return aboutClimat(lang, [e.ref], Object.assign({}, ctx, { wines: null }));
  if (e.type === "producer" && ctx.burg) return aboutProducer(lang, e.ref, Object.assign({}, ctx, { wines: null }));
  if (e.type === "village" && ctx.burg) { const v = e.ref, tx = (ctx.burgI18n && ctx.burgI18n.villages && ctx.burgI18n.villages[v.id]) || {};
    return p(`<b>${esc(v.n)}</b>`) + p(esc(tx.note || v.note || "")) + p(`<a href="atlas.html#r=cotedor&v=${esc(v.id)}" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`); }
  if (e.type === "country") return p(`<b>${esc(e.ref.names[lang] || e.ref.n)}</b>`);
  return "";
}
// how long a named wine keeps: {label, lo, hi, note} from sommelier-data.js's table, or {tiers} for Burgundy as a whole
const ageRow = key => D.ageing.find(a => a.keys.includes(key));
const BURG_REGIONAL = ["Bourgogne", "Hautes-Côtes de Nuits", "Hautes-Côtes de Beaune", "Côte de Nuits-Villages", "Côte de Beaune-Villages", "Coteaux Bourguignons"];
function ageOf(ents, text, ctx) {
  const white = hasW(text, "white"), red = hasW(text, "red");
  const colOf = cs => white && /W/i.test(cs) ? "W" : red && /R/i.test(cs) ? "R" : /R/i.test(cs) ? "R" : "W";
  for (const e of ents) {
    if (e.type === "climat") { const t = e.ref.c === "GC" ? "GC" : e.ref.c === "1er" ? "1er" : "V", r = ageRow(`@${t}-${colOf(e.ref.col || "R")}`);
      if (r) return { label: e.ref.n, lo: r.lo, hi: r.hi, note: r.note }; }
    if (e.type === "app") { const a = e.ref, own = ageRow(a.n);
      if (own) return { label: a.n, lo: own.lo, hi: own.hi, note: own.note };
      if (a.region === "Bourgogne") { const main = a.wines[0].cols.join("").toUpperCase(), c = white ? "W" : red ? "R" : main.includes("R") ? "R" : "W";
        const tier = BURG_REGIONAL.includes(a.n) ? "REG" : (ctx.burg && appVillage(ctx.burg, a.n)) || a.wines.length ? "V" : "REG";
        const r = ageRow(`@${tier}-${c}`); if (r) return { label: a.n, lo: r.lo, hi: r.hi, note: null }; } }
    if (e.type === "village") { const r = ageRow(`@V-${white ? "W" : "R"}`); if (r) return { label: e.ref.n.split(" · ")[0], lo: r.lo, hi: r.hi, note: null }; }
    if (e.type === "region") { if (e.ref.n === "Bourgogne") return { tiers: true, label: e.ref.n };
      const r = ageRow(e.ref.n); if (r) return { label: e.ref.names ? e.ref.n : e.ref.n, lo: r.lo, hi: r.hi, note: r.note }; }
    if (e.type === "grape") { const r = ageRow("g:" + e.ref.n); if (r) return { label: e.ref.n, lo: r.lo, hi: r.hi, note: r.note }; }
  }
  return null;
}
function ageAnswer(lang, ents, text, years, ctx) {
  // your own bottles first, when the question is about them
  const mine = / (my|mine|min|mit|mon|ma|mes|mein|meine|meinen) /.test(" " + text + " ");
  if (mine && ctx.wines) { const sel = selectWines(text, ents, years, ctx.wines.filter(w => left(w) > 0), lang);
    if (sel.label && sel.list.length) return p(say(lang, "ageYours")) + ul(sel.list.slice(0, 8).map(w => { const win = ctx.window && ctx.window(w);
      return wineLine(lang, w) + (win && win.from ? ` <span class="sm-m">· ${esc(say(lang, "windowTo", win.from, win.to || "?"))}</span>` : ""); })); }
  const ag = ageOf(ents, text, ctx);
  if (!ag) return ents.length || hasW(text, "storage") || hasW(text, "opened") ? null : p(say(lang, "ageWhich"));
  if (ag.tiers) return p(say(lang, "ageTiers")) + p(`<span class="sm-m">${esc(say(lang, "ageTip"))}</span>`);
  let html = p(ag.hi <= 3 ? say(lang, "ageYoung", esc(ag.label), ag.hi) : say(lang, "ageFor", esc(ag.label), ag.lo, ag.hi));
  if (ag.note) html += p(esc(ag.note[lang] || ag.note.en));
  if (years.length) html += p(say(lang, "ageYear", years[0], years[0] + ag.lo, years[0] + ag.hi));
  return html + p(`<span class="sm-m">${esc(say(lang, "ageTip"))}</span>`);
}
// the best years of a place: Burgundy from the atlas's chart (95+), the rest from the star charts (★★★★★)
function bestVintages(lang, ents, text, ctx) {
  const bc = burgundyCats(ents, text), V = ctx.vint && ctx.vint.years;
  if (bc && V) { const name = { nuits_red: "nuitsRed", beaune_red: "beauneRed", beaune_white: "beauneWhite" };
    const cats = bc.filter(c => !c.startsWith("__")); if (!cats.length) cats.push("beaune_white");
    return cats.map(cat => { const ys = Object.keys(V).map(Number).filter(y => V[y][cat]).sort((a, b) => V[b][cat][0] - V[a][cat][0] || b - a);
      const top = ys.filter(y => V[y][cat][0] >= 95); const list = (top.length >= 4 ? top : ys.slice(0, 6)).slice(0, 8).sort((a, b) => b - a);
      return p(say(lang, "bestFor", esc(say(lang, name[cat])))) + p(list.map(y => `<b>${y}</b> <span class="sm-m">${V[y][cat][0]}</span>`).join(" · ")); }).join("")
      + p(`<a href="atlas.html#r=cotedor&color=vintage" target="_blank" rel="noopener">${esc(say(lang, "openAtlas"))}</a>`); }
  const ch = chartsFor(ents, text); if (!ch) return null;
  return ch.map(id => { const c = D.charts.find(x => x.id === id), ys = Object.keys(c.years).map(Number);
    let top = ys.filter(y => c.years[y] === 5); if (top.length < 3) top = ys.filter(y => c.years[y] >= 4);
    return p(say(lang, "bestFor", esc(c.names[lang]))) + p(top.sort((a, b) => b - a).slice(0, 10).map(y => `<b>${y}</b>`).join(" · ")); }).join("")
    + p(`<span class="sm-m">${esc(say(lang, "roughChart"))}</span>`);
}
function styleWord(lang, s) { return ({ "Rød": say(lang, "red"), "Hvid": say(lang, "white"), "Bobler": say(lang, "sparkling"), "Rosé": say(lang, "rose"), "Hedvin": say(lang, "fortified") })[s] || s; }
// which wines a cellar question is about: named things, colours, a vintage, or words from producers and names
function selectWines(text, ents, years, list, lang) {
  let out = list, label = [];
  const styles = [["red", "Rød"], ["white", "Hvid"], ["sparkling", "Bobler"], ["rose", "Rosé"]].filter(([k]) => hasW(text, k)).map(x => x[1]); // "red and white": both
  if (styles.length) { out = out.filter(w => styles.includes(w.style)); label.push(styles.map(s => styleWord(lang, s)).join(" + ")); }
  if (years.length) { out = out.filter(w => w.vintage === years[0]); label.push(String(years[0])); }
  const named = ents.filter(e => ["app", "region", "country", "grape", "climat", "village", "producer", "wproducer", "nproducer"].includes(e.type));
  if (named.length) {
    named.forEach(e => {
      const f = { app: w => norm(w.commune) === norm(e.ref.n) || norm(w.name).includes(norm(e.ref.n)) || w.region === e.ref.n, region: w => w.region === e.ref.n, country: w => w.country === e.ref.n,
        grape: w => norm(w.grape).includes(norm(e.ref.n)) || e.ref.syn.some(s => norm(w.grape).includes(norm(s))),
        climat: w => norm(w.name).includes(norm(e.ref.n.replace(/^(Les|La|Le|L'|Aux|Au|En) /, ""))), village: w => norm(w.commune) === norm(e.ref.n) || norm(w.name).includes(norm(e.ref.n)),
        producer: w => norm(w.producer).includes(norm(e.ref.n).replace(/^(domaine|maison|chateau) /, "")),
        wproducer: w => [e.ref.n, ...e.ref.alias].some(n => { const k = norm(n).replace(/^(domaine|maison|chateau|weingut|tenuta) /, ""); return k.length >= 4 && norm(w.producer).includes(k); }),
        nproducer: w => norm(w.producer).includes(norm(e.ref.n)) }[e.type];
      const before = out; out = out.filter(f); if (!out.length && e.type === "producer") out = before.filter(w => norm(w.producer).split(" ").some(t => t.length > 3 && norm(e.ref.n).includes(t)));
      label.push(e.type === "region" || e.type === "country" ? regionName(lang, e.ref.n) : e.ref.n);
    });
  } else {
    // plain words: anything left after the question words that appears in a producer, name, commune or location
    const stop = new Set([...Object.values(W).flat().flatMap(x => x.split(" ")), "and", "und", "eller", "oder", "the", "a", "an", "of", "do", "i", "is", "are", "my", "any", "some", "bottles", "bottle", "flasker", "flaske", "vin", "vine", "wine", "wines", "jeg", "har", "af", "en", "et", "de", "le", "la", "les", "des", "du", "un", "une", "j", "ai", "ich", "habe", "der", "die", "das", "von", "ein", "eine", "noch", "stadig", "still", "left", "tilbage", "reste", "ubrig", "there", "der", "er", "ist", "est", "il", "y"]);
    const words = text.split(" ").filter(t => t.length > 2 && !stop.has(t) && !/^\d+$/.test(t));
    if (words.length) { const hay = w => norm([w.producer, w.name, w.commune, w.region, w.grape, w.location, w.note, w.size].join(" "));
      const hits = out.filter(w => words.every(t => hay(w).split(" ").some(x => x === t || (t.length > 4 && x.startsWith(t)) || (t.length >= 6 && osa(x, t, 1) <= 1))));
      if (hits.length || words.length) { out = hits; label.push(words.join(" ")); } }
  }
  return { list: out.sort((a, b) => String(a.producer).localeCompare(b.producer) || (a.vintage || 0) - (b.vintage || 0)), label: label.filter(Boolean).join(" ") };
}
function drinkNow(lang, ctx, list) {
  const rd = w => (ctx.readiness ? ctx.readiness(w) : null);
  const ready = list.map(w => ({ w, r: rd(w) })).filter(x => x.r && (x.r.k === "now" || x.r.k === "past"));
  const order = x => x.r.k === "past" ? 0 : x.r.soon ? 1 : 2;
  ready.sort((a, b) => order(a) - order(b) || ((ctx.window && ctx.window(a.w) || {}).to || 9999) - ((ctx.window && ctx.window(b.w) || {}).to || 9999));
  if (ready.length) {
    const b = ready.reduce((s, x) => s + left(x.w), 0);
    return p(say(lang, "drinkNow", esc(bottlesTxt(lang, b)))) + ul(ready.slice(0, 10).map(x => wineLine(lang, x.w) + (x.r.k === "past" ? ` <span class="sm-warn">· ${esc(say(lang, "pastPeak"))}</span>` : x.r.soon ? ` <span class="sm-warn">· ${esc(say(lang, "soon"))}</span>` : "")))
      + (ready.length > 10 ? p(`<span class="sm-m">+ ${ready.length - 10}</span>`) : "");
  }
  const young = list.map(w => ({ w, win: ctx.window ? ctx.window(w) : null })).filter(x => x.win && x.win.from).sort((a, b) => a.win.from - b.win.from).slice(0, 3);
  return p(say(lang, "nothingReady", esc(young.map(x => `${x.w.producer} ${x.w.vintage || ""} (${say(lang, "fromYear", x.win.from)})`).join("; ") || "—")));
}
function yourVintage(lang, ctx, y, test, label) {
  const ws = (ctx.wines || []).filter(w => left(w) > 0 && w.vintage === y && test(w));
  return ws.length ? p(say(lang, "yourWines", esc(label), y, "")) + ul(ws.slice(0, 6).map(w => wineLine(lang, w))) : "";
}
function yearSummary(lang, y, ctx) {
  const rows = [];
  const V = ctx.vint && ctx.vint.years && ctx.vint.years[y];
  if (V) [["nuits_red", "nuitsRed"], ["beaune_red", "beauneRed"], ["beaune_white", "beauneWhite"]].forEach(([k, n]) => { if (V[k]) rows.push(`${esc(cap(say(lang, n)))}: ${V[k][0]}/100 — ${esc(bWord(lang, V[k][0]))}`); });
  D.charts.forEach(c => { if (c.years[y]) rows.push(`${esc(c.names[lang])}: <span class="sm-st">${stars(c.years[y])}</span> ${esc(qWord(lang, c.years[y]))}`); });
  if (!rows.length) return p(say(lang, "notRated", "", y));
  return p(say(lang, "yearSummary", y)) + ul(rows) + p(`<span class="sm-m">${esc(say(lang, "roughChart"))}</span>`);
}
function serve(lang, ents, text) {
  const k = styleKey(ents, text);
  const rows = D.serve.filter(s => !k || s.k === k);
  if (k && rows.length === 1) { const s = rows[0]; const what = (ents.find(e => ["app", "grape", "region", "climat"].includes(e.type)) || {}).ref;
    return p(say(lang, "serveFor", esc(what ? (what.n || (what.names && what.names[lang])) : s.label[lang].toLowerCase()), s.temp, esc(s.note[lang]))) + p(`<span class="sm-m">${esc(say(lang, "serveTip"))}</span>`); }
  return p(say(lang, "serveTitle")) + ul(D.serve.map(s => `${esc(s.label[lang])}: <b>${s.temp}</b> <span class="sm-m">(${esc(s.note[lang])})</span>`)) + p(`<span class="sm-m">${esc(say(lang, "serveTip"))}</span>`);
}
// the serving style of what was named: S sparkling, Wl/Wf light/full white, Rl/Rf light/full red, D sweet, F fortified
function styleKey(ents, text) {
  const FULLW = ["Chardonnay", "Viognier", "Marsanne", "Roussanne", "Sémillon", "Chenin Blanc", "Pinot Gris", "Gewürztraminer"];
  const LIGHTR = ["Pinot Noir", "Gamay", "Cabernet Franc", "Zweigelt", "Poulsard", "Trousseau", "Frappato", "Nerello Mascalese", "Cinsault"];
  for (const e of ents) {
    if (e.type === "app") { const w = e.ref.wines[0], c = w.cols[0];
      if (c === "s") return "S"; if (c === "d") return "D"; if (c === "f") return "F";
      if (c === "w" && !hasW(text, "red")) return w.grapes.some(g => FULLW.includes(g)) && !["Chablis", "Petit Chablis", "Sancerre", "Pouilly-Fumé", "Muscadet", "Muscadet Sèvre et Maine"].includes(e.ref.n) ? "Wf" : "Wl";
      const rw = e.ref.wines.find(x => x.cols.includes("r")); if (rw) return LIGHTR.includes(rw.grapes[0]) ? "Rl" : "Rf"; // the main grape: a little Cabernet Franc doesn't make a Pauillac light
      return "Wl"; }
    if (e.type === "grape") { const g = e.ref; if (g.col === "w") return FULLW.includes(g.n) ? "Wf" : "Wl"; return LIGHTR.includes(g.n) ? "Rl" : "Rf"; }
    if (e.type === "climat") return /R/.test(e.ref.col) && !hasW(text, "white") ? "Rl" : "Wf";
  }
  if (hasW(text, "sparkling")) return "S"; if (hasW(text, "sweet")) return "D"; if (/\bport|portvin|sherry|porto\b/.test(text)) return "F";
  if (hasW(text, "rose")) return "Wl"; if (hasW(text, "white")) return "Wf"; if (hasW(text, "red")) return "Rf";
  return null;
}
function decant(lang, ents, text, years) {
  const old = hasW(text, "oldW") || (years.length && years[0] <= new Date().getFullYear() - 20);
  const k = styleKey(ents, text), names = ents.map(e => e.ref.n).filter(Boolean);
  const isPinot = ents.some(e => (e.type === "grape" && ["Pinot Noir", "Gamay"].includes(e.ref.n)) || (e.type === "app" && ["Bourgogne", "Beaujolais"].includes(e.ref.region)) || e.type === "climat") || /burgund|bourgogne|pinot/.test(text);
  const isPort = /\bport|portvin|porto\b/.test(text) || ents.some(e => e.type === "app" && /^Port/.test(e.ref.n));
  const out = [];
  if (isPort) out.push(say(lang, "decantPort"));
  else if (old) out.push(say(lang, "decantOld"));
  else if (isPinot) out.push(say(lang, "decantPinot"));
  else if (k === "Wl" || k === "Wf" || k === "S") out.push(say(lang, "decantWhite"));
  else out.push(say(lang, "decantYoung", esc(names.length ? listJoin(lang, names.slice(0, 2)) : "Barolo, Bordeaux, Hermitage")));
  if (!old && !isPort && !names.length) out.push(say(lang, "decantPinot"), say(lang, "decantOld"));
  return out.map(p).join("");
}
const COMPOUND = [[/ (okse|rinder|rinds)\w{3,} /, "beef"], [/ (kalve|kalbs)\w{3,} /, "veal"], [/ (svine|schweine|gris)\w{3,} /, "pork"], [/ (lamme|lamm)\w{3,} /, "lamb"], [/ (kyllinge|huhner|hahnchen)\w{3,} /, "chicken"],
  [/ (lakse|lachs)\w{3,} /, "salmon"], [/ (fiske|torske|fisch)\w{3,} /, "fish"], [/ (ande(bryst|lar|steg|confit|ragout)|enten(brust|keule|braten))\w* /, "duck"], [/ (rejer?|hummer|muslinge)\w{3,} /, "shellfish"], [/ (?!pande)\w{2,}(kage|kagen|kager|torte|kuchen) /, "dessert"], [/ (vildt|wild)(gryde|ragout|gulasch|braten)\w* /, "game"]];
function foodOf(text) {
  const t = " " + text + " ";
  let best = null, at = 1e9;
  D.food.forEach(f => f.keys.forEach(k => { const kk = norm(k); if (!kk) return; const i = t.indexOf(" " + kk + " "); if (i >= 0 && (i < at || (best && kk.length > 6 && i === at))) { best = f; at = i; } }));
  // "oksehaleragout", "svinekæber", "Rinderfilet": a dish by how its word begins
  if (!best) { const c = COMPOUND.find(([re]) => re.test(t)); if (c) best = D.food.find(f => f.keys.includes(c[1])); }
  // blue cheese before cheese, Christmas before duck/pork when both are named
  if (best && /bla ?skimmel|blue cheese|roquefort|stilton|gorgonzola|bleu|blauschimmel/.test(text)) best = D.food.find(f => f.keys.includes("roquefort"));
  if (/\bjul(e\w*|en)?\b|christmas|\bnoel\b|weihnacht/.test(text)) best = D.food.find(f => f.keys.includes("christmas"));
  return best;
}
// the other way round: the dishes that suit a grape, an appellation or a region
function foodsFor(lang, e, ctx) {
  let grapes = [], regions = [], cols = [];
  if (e.type === "grape") { grapes = [e.ref.n].concat(e.ref.syn || []); cols = [e.ref.col]; }
  else if (e.type === "app") { grapes = e.ref.wines.flatMap(w => w.grapes); regions = [e.ref.region]; cols = e.ref.wines.flatMap(w => w.cols); }
  else if (e.type === "region") regions = [e.ref.n];
  else return null;
  const G = new Set(grapes.map(norm)), sweet = cols.includes("d");
  const scored = D.food.filter(f => !f.match.alone).map(f => ({ f, s: (f.match.g || []).filter(g => G.has(norm(g))).length * 2 + ((f.match.r || []).some(r => regions.includes(r)) ? 1 : 0) }))
    .filter(x => x.s > 0 && (x.f.match.s !== "D" || sweet || x.s >= 2)).sort((a, b) => b.s - a.s).slice(0, 4);
  if (!scored.length) return null;
  return p(say(lang, "foodsFor", `<b>${esc(e.ref.n)}</b>`, esc(listJoin(lang, scored.map(x => x.f.label[lang]))))) + p(`<span class="sm-m">${esc(say(lang, "foodsTell"))}</span>`);
}
// "Til svinemørbrad:", not "Til flæskesteg:": the dish as it was written, where that's a plain name for it
const DISH_WORD = ["pork", "fish", "chicken", "beef", "veal", "lamb", "tenderloin"];
function dishLabel(lang, f, q) {
  if (q && f.keys.some(k => DISH_WORD.includes(k))) { const w = (String(q).match(/[\p{L}]+/gu) || []).find(x => { const k = norm(x); return k.length >= 5 && !norm(f.label[lang]).includes(k) && (f.keys.some(y => norm(y) === k) || COMPOUND.some(([re, key]) => f.keys.includes(key) && re.test(" " + k + " "))); });
    if (w) return lang === "de" ? w : w.toLowerCase(); }
  return f.label[lang];
}
function pairing(lang, f, ctx, ents, text, q) {
  if (!f) return p(say(lang, "pairWhich"));
  let html = p(say(lang, "pairFor", esc(dishLabel(lang, f, q)), esc(f.wines[lang])));
  const ws = (ctx.wines || []).filter(w => left(w) > 0);
  if (ws.length) {
    const m = f.match, gr = w => String(w.grape || "").split(/,\s*/).map(norm);
    // a dish that wants something sweet gets that, never a dry Bordeaux because Sauternes is in Bordeaux
    const sweet = w => w.style === "Hedvin" || /\b(sauternes|barsac|tokaj\w*|aszu|auslese|beerenauslese|trockenbeerenauslese|eiswein|spatlese|moelleux|doux|demi sec|vendanges? tardives?|grains nobles|layon|quarts de chaume|bonnezeaux|banyuls|maury|rivesaltes|moscato|recioto|vin santo|passito|jurancon)\b/.test(norm([w.commune, w.name, w.classification, w.region].join(" ")));
    const fits = m.s === "D" ? ws.filter(sweet) : ws.filter(w => (m.g || []).some(g => gr(w).includes(norm(g))) || (m.r || []).includes(w.region) && (!m.s || styleOk(m.s, w)));
    // the colour asked for ("rødvin til laks"), then in their window first, those closing soon at the top, then the finest
    const st = text && ownStyle(text), col = st ? fits.filter(w => w.style === st) : fits, k = w => state(ctx, w) === "past" ? 2 : isSoon(ctx, w) ? 0 : 1;
    if (col.length) fits.splice(0, fits.length, ...col);
    fits.sort(eve() && ctx.window ? eve().rank(ctx, { dish: f }) : (a, b) => k(a) - k(b) || fineness(ctx, b) - fineness(ctx, a));
    const ready = fits.filter(w => state(ctx, w) !== "young");
    const pickList = (ready.length ? ready : fits).slice(0, 5);
    SHOWED.push(...pickList);
    if (pickList.length) html += p(say(lang, ready.length ? "pairCellar" : "pairCellarAny", "")) + ul(pickList.map(w => wineLine(lang, w)));
  }
  // what you drank with it before, from the journal: the ones that worked first
  const ORDER = { good: 0, ok: 1, "": 2, bad: 3 };
  const js = (ctx.journal || []).filter(e => e && e.food && foodOf(norm(e.food)) === f)
    .sort((a, b) => (ORDER[a.pairing || ""] ?? 2) - (ORDER[b.pairing || ""] ?? 2) || String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 3);
  if (js.length) html += p(say(lang, "pairJournal")) + ul(js.map(e => `<b>${esc(e.producer || "")}</b> ${esc([e.wine, e.vintage].filter(Boolean).join(" "))} <span class="sm-m">· ${esc(e.food)}${
    { good: 1, ok: 1, bad: 1 }[e.pairing] ? " · " + esc(say(lang, "pair_" + e.pairing)) : ""}</span>`));
  return html;
}
const styleOk = (s, w) => ({ R: "Rød", W: "Hvid", S: "Bobler", P: "Rosé" })[s] ? w.style === ({ R: "Rød", W: "Hvid", S: "Bobler", P: "Rosé" })[s] : true;

function stAnswer(lang, text, ents, years, wines, st, outQ) {
  if (outQ) { if (!st.out.length) return p(say(lang, "stOutNone")); const tot = st.out.reduce((a, o) => a + o.n, 0);
    return p(say(lang, "stOut", esc(bottlesTxt(lang, tot)))) + ul(st.out.slice().sort((a, b) => b.n - a.n).slice(0, 10).map(o => wineLine(lang, o.w) + ` <span class="sm-m">· ${esc(say(lang, "stOutK", o.n))}</span>`)) + p(say(lang, "stHow")); }
  const zs = st.zones.filter(z => z.free > 0); if (!zs.length) return p(say(lang, "stFull"));
  const want = Number((text.replace(/\b(1[89]|20)\d\d\b/g, " ").match(/\b(\d{1,3})\b/) || [])[1]) || 0, k = Math.max(1, want);
  const most = zs.slice().sort((a, b) => b.free - a.free)[0], noFit = () => p(say(lang, "stNoFit", k, esc(most.place), most.free));
  const sel = selectWines(text, ents, years, wines.filter(w => left(w) > 0), lang), w = sel.label && sel.list.length ? sel.list[0] : null;
  if (w) { const at = st.at(w.row), light = /hvid|white|blanc|weis|mousser|bobler|spark|champ|crémant|ros/i.test((w.style || "") + " " + (w.type || ""));
    const fit = zs.filter(z => z.free >= k).sort((a, b) => (light ? b.fridge - a.fridge : a.fridge - b.fridge) || a.free - b.free)[0], items = [];
    if (at) items.push(esc(say(lang, "stSame", at)));
    if (fit) items.push(esc(say(lang, "stFit", fit.place, fit.free)));
    return p(say(lang, "stFor", `<b>${esc(w.producer)}</b> ${esc([w.name, w.vintage].filter(Boolean).join(" "))}`)) + (items.length ? ul(items) : "") + (fit ? "" : noFit()) + p(say(lang, "stHow")); }
  if (want) { const fit = zs.filter(z => z.free >= want).sort((a, b) => a.free - b.free);
    return (fit.length ? p(say(lang, "stRoom", want)) + ul(fit.slice(0, 5).map(z => `${esc(z.place)} <span class="sm-m">· ${esc(say(lang, "stFree1", z.free))}</span>`)) : noFit()) + p(say(lang, "stHow")); }
  const by = new Map(); st.zones.forEach(z => { const e = by.get(z.store) || { free: 0, cap: 0 }; e.free += z.free; e.cap += z.cap; by.set(z.store, e); });
  const out = st.out.reduce((a, o) => a + o.n, 0);
  return p(say(lang, "stFreeAll")) + ul([...by].map(([n, e]) => `${esc(n)} <span class="sm-m">· ${esc(say(lang, "stFreeOf", e.free, e.cap))}</span>`)) + (out ? p(esc(say(lang, "stOutN", bottlesTxt(lang, out)))) : "");
}
function examples(lang, ctx) {
  const prod = ((ctx.wines || []).find(w => left(w) > 0 && w.producer) || {}).producer;
  const E = {
    en: ["What grape is Sancerre?", "Is 2005 a good year for red Côte de Nuits?", "What should I drink now?", "What did I buy this year?", "Rate my cellar", "What goes with lamb?", prod ? `Where is my ${prod}?` : "Who owns Musigny?", "What is a monopole?", "How cold should I serve Chablis?", "Should I decant Barolo?", "How long can I keep Barolo?", "Recommend a Barolo under 100 €", "Barolo or Barbaresco?"],
    da: ["Hvilken drue er Sancerre?", "Er 2005 en god årgang for rød Côte de Nuits?", "Hvad skal jeg drikke nu?", "Hvad har jeg købt i år?", "Bedøm min kælder", "Hvad passer til lam?", prod ? `Hvor er min ${prod}?` : "Hvem ejer Musigny?", "Hvad er en monopole?", "Hvor kold skal Chablis serveres?", "Skal Barolo dekanteres?", "Hvor længe kan jeg lagre Barolo?", "Anbefal en Barolo under 800 kr", "Barolo eller Barbaresco?"],
    fr: ["Quel cépage pour le Sancerre ?", "2005 est-il un bon millésime pour la Côte de Nuits rouge ?", "Que boire maintenant ?", "Qu'ai-je acheté cette année ?", "Note ma cave", "Quel vin avec l'agneau ?", prod ? `Où est mon ${prod} ?` : "Qui possède le Musigny ?", "Qu'est-ce qu'un monopole ?", "À quelle température servir un Chablis ?", "Faut-il carafer un Barolo ?", "Combien de temps garder un Barolo ?", "Conseille-moi un Barolo à moins de 100 €", "Barolo ou Barbaresco ?"],
    de: ["Welche Rebsorte ist Sancerre?", "Ist 2005 ein guter Jahrgang für rote Côte de Nuits?", "Was soll ich jetzt trinken?", "Was habe ich dieses Jahr gekauft?", "Bewerte meinen Keller", "Was passt zu Lamm?", prod ? `Wo ist mein ${prod}?` : "Wem gehört Musigny?", "Was ist ein Monopol?", "Wie kalt serviert man Chablis?", "Soll ich Barolo dekantieren?", "Wie lange kann ich Barolo lagern?", "Empfiehl einen Barolo unter 100 €", "Barolo oder Barbaresco?"],
  };
  const ex = (E[lang] || E.en).slice();
  if (ctx.storage) ex.splice(4, 0, { en: "Where is there room for 6 bottles?", da: "Hvor er der plads til 6 flasker?", fr: "Où ai-je de la place pour 6 bouteilles ?", de: "Wo ist Platz für 6 Flaschen?" }[lang] || "Where is there room for 6 bottles?");
  return ex;
}
const rotate = (a, k) => { k = ((k % a.length) + a.length) % a.length; return a.slice(k).concat(a.slice(0, k)); };
function help(lang, ctx) { return p(say(lang, "hello")) + p(say(lang, "tryAsk")) + ul(rotate(examples(lang, ctx), ctx.turn || 0).slice(0, 3).map(esc)); }
function chips(lang, ctx) { return rotate(examples(lang, ctx), (ctx.turn || 0) + 3).slice(0, 3); }

const api = { answer: answerWithFollowUp, chat, findEntities: (q, burg) => findEntities(norm(q), buildIndex(burg)), SAY, examples };
if (node) module.exports = api;
else root.SOMMELIER = api;
})(typeof window !== "undefined" ? window : globalThis);
