// A short tour of the cellar page (10 steps), and one of the storage page (TOUR.start(0, "storage"), 7 steps): each step lights up the real control, the phone's where it differs (the ＋,
// the ⋯ menu, the bar at the bottom), with a line on what it does. app.js offers it (the welcome card, a one-time note,
// the account menu, index.html#tour) and loads this file only then. Its texts are here, in the four languages.
//   TOUR.start()     Esc, ← and → work; it remembers it was seen (per member, on this device)
(function () {
"use strict";
const STEPS = [
  { k: "hi" },
  { k: "add", at: ["#addBtn", "#pFab"] },
  { k: "imp", at: ["#impBtn", "#pMore"] },
  { k: "wall", at: ["#wall", "#kpis"] },
  { k: "find", at: ["#q"] },
  { k: "somm", at: ["#sommBtn"] },
  { k: "pages", at: [".gbar .tabs", "#ptabs"] },
  { k: "store", at: [".gbar .tabs [data-page=storage]", "#ptabs [data-page=storage]"] },
  { k: "atlas", at: ["a.tablink"] },
  { k: "help", at: ["#helpLink", "#pMe"] },
];
// the storage page: the planner sits in a shadow root (storage.js), so "host >> inside" looks in there
const SSTEPS = [
  { k: "s_hi" },
  { k: "s_tabs", at: ["#stHost >> #tabs"] },
  { k: "s_view", at: ["#stHost >> #bar .seg"] },
  { k: "s_drag", at: ["#stHost >> #s2d", "#stHost >> #s3d"] },
  { k: "s_find", at: ["#stHost >> #q"] },
  { k: "s_edit", at: ["#stHost >> #editBtn"] },
  { k: "s_place", at: ["#stHost >> [data-act=import]"] },
];
const TOURS = { main: STEPS, storage: SSTEPS };
let STEPS_NOW = STEPS, WHICH = "main";
const T = {
  en: { hi: ["Welcome to AllWine", "A one-minute look at what your cellar can do. Leave whenever you like: the tour is in the help menu."],
    add: ["Add a wine", "Type a few letters from the label: region, grape and classification fill in from what it says."],
    imp: ["Import a list", "From Excel, CSV, Vivino or CellarTracker. Rows of the same wine are joined and spellings tidied. Tidy up, next to it, does the same for the cellar later."],
    wall: ["Your cellar at a glance", "Every bottle on the rack, and what's ready now, closing soon or still too young."],
    find: ["Find a wine", "Search anything. Open a wine to drink a bottle, rate it, or set when it's ready."],
    somm: ["Ask the sommelier", "What to open tonight, what goes with lamb, how much wine for ten people: answered from your own cellar."],
    pages: ["Enjoyed, Wishlist, Journal", "What you've drunk, what you'd like to buy, and your tasting notes."],
    atlas: ["The wine atlas", "Every vineyard from the official maps, from Burgundy to Holbæk, with your bottles on them."],
    help: ["Help is here", "Answers and tips, and this tour again whenever you want it."],
    store: ["Storage", "Your fridges, racks and cellar rooms, with every bottle in its place: find a bottle in seconds, in 2D, on a floor plan or in 3D."],
    s_hi: ["Your storage", "Draw what you keep wine in and put the bottles where they really are. It saves to your account and follows the cellar: a bottle you drink leaves its place."],
    s_tabs: ["One tab per room", "What stands in a room (a rack, boxes, a fridge) is listed under its tab. + Add room adds another; Customize renames, resizes or removes."],
    s_view: ["Front, Plan and 3D", "The front of each rack, the floor plan with rooms, hallways and doors, or the whole cellar in 3D."],
    s_drag: ["Drag, tap and zoom", "Drag a bottle to a free place, or tap it and then the place. Drag across empty places to select several. Pinch or scroll to zoom; on a phone, press and hold before dragging."],
    s_find: ["Where is it?", "Search a producer, wine or vintage: its places light up on every view."],
    s_edit: ["Customize", "Move and turn racks and boxes, and draw rooms, hallways and doors on the plan."],
    s_place: ["Place by location", "Bottles whose location in the cellar says “fridge upper” or “cellar rack 2” go to those places, all at once."],
    next: "Next", back: "Back", done: "Done", skip: "Skip tour", close: "Close the tour", of: "{0} of {1}" },
  da: { hi: ["Velkommen til AllWine", "Et minuts kig på, hvad din kælder kan. Gå ud når du vil: rundvisningen ligger i hjælpemenuen."],
    add: ["Tilføj en vin", "Skriv et par bogstaver fra etiketten: område, drue og klassifikation udfyldes ud fra, hvad der står."],
    imp: ["Importér en liste", "Fra Excel, CSV, Vivino eller CellarTracker. Rækker med samme vin lægges sammen, og stavemåder rettes. Ryd op, ved siden af, gør det samme for kælderen senere."],
    wall: ["Din kælder på et blik", "Hver flaske på reolen, og hvad der er klar nu, snart skal drikkes eller stadig er for ungt."],
    find: ["Find en vin", "Søg på hvad som helst. Åbn en vin for at drikke en flaske, give karakter eller sætte hvornår den er klar."],
    somm: ["Spørg sommelieren", "Hvad skal åbnes i aften, hvad passer til lam, hvor meget vin til ti personer: svaret ud fra din egen kælder."],
    pages: ["Nydt, Ønskeliste, Journal", "Hvad du har drukket, hvad du gerne vil købe, og dine smagsnoter."],
    atlas: ["Vinatlas", "Hver vinmark fra de officielle kort, fra Bourgogne til Holbæk, med dine flasker på."],
    help: ["Hjælpen er her", "Svar og tips, og denne rundvisning igen, når du vil."],
    store: ["Lager", "Dine vinkøleskabe, reoler og kælderrum, med hver flaske på sin plads: find en flaske på sekunder, i 2D, på en plantegning eller i 3D."],
    s_hi: ["Dit lager", "Tegn det, du opbevarer vin i, og sæt flaskerne, hvor de faktisk står. Det gemmes på din konto og følger kælderen: en flaske, du drikker, forlader sin plads."],
    s_tabs: ["Én fane pr. rum", "Det, der står i et rum (en reol, kasser, et køleskab), står under dets fane. + Tilføj rum tilføjer et nyt; Tilpas omdøber, ændrer størrelse eller fjerner."],
    s_view: ["Forfra, Plan og 3D", "Forsiden af hver reol, plantegningen med rum, gange og døre, eller hele kælderen i 3D."],
    s_drag: ["Træk, tryk og zoom", "Træk en flaske til en ledig plads, eller tryk på den og så på pladsen. Træk hen over tomme pladser for at vælge flere. Knib eller scroll for at zoome; på en telefon holdes fingeren et øjeblik, før du trækker."],
    s_find: ["Hvor står den?", "Søg på producent, vin eller årgang: dens pladser lyser op i alle visninger."],
    s_edit: ["Tilpas", "Flyt og drej reoler og kasser, og tegn rum, gange og døre på plantegningen."],
    s_place: ["Placér efter placering", "Flasker, hvis placering i kælderen siger “køleskab øverst” eller “kælder reol 2”, sættes på de pladser, alle på én gang."],
    next: "Næste", back: "Tilbage", done: "Færdig", skip: "Spring over", close: "Luk rundvisningen", of: "{0} af {1}" },
  fr: { hi: ["Bienvenue sur AllWine", "Une minute pour voir ce que fait votre cave. Partez quand vous voulez : la visite est dans le menu d'aide."],
    add: ["Ajouter un vin", "Tapez quelques lettres de l'étiquette : région, cépage et classement se remplissent d'après ce qu'elle dit."],
    imp: ["Importer une liste", "Depuis Excel, CSV, Vivino ou CellarTracker. Les lignes d'un même vin sont réunies et l'orthographe harmonisée. Ranger, à côté, fait de même pour la cave plus tard."],
    wall: ["Votre cave d'un coup d'œil", "Chaque bouteille sur le casier, et ce qui est prêt, à boire bientôt ou encore trop jeune."],
    find: ["Trouver un vin", "Cherchez n'importe quoi. Ouvrez un vin pour boire une bouteille, la noter ou dire quand elle sera prête."],
    somm: ["Demandez au sommelier", "Que ouvrir ce soir, quoi avec l'agneau, combien de vin pour dix : la réponse vient de votre cave."],
    pages: ["Dégustés, Liste d'envies, Journal", "Ce que vous avez bu, ce que vous aimeriez acheter, et vos notes de dégustation."],
    atlas: ["L'atlas des vins", "Chaque vignoble d'après les cartes officielles, de la Bourgogne à Holbæk, avec vos bouteilles dessus."],
    help: ["L'aide est ici", "Réponses et astuces, et cette visite quand vous voulez."],
    store: ["Rangement", "Vos armoires à vin, casiers et pièces de cave, chaque bouteille à sa place : trouvez une bouteille en quelques secondes, en 2D, sur un plan ou en 3D."],
    s_hi: ["Votre rangement", "Dessinez ce dans quoi vous gardez le vin et mettez les bouteilles là où elles sont vraiment. C'est enregistré sur votre compte et suit la cave : une bouteille bue quitte sa place."],
    s_tabs: ["Un onglet par pièce", "Ce qui se trouve dans une pièce (un casier, des caisses, une armoire à vin) est listé sous son onglet. + Ajouter une pièce en ajoute une ; Personnaliser renomme, redimensionne ou retire."],
    s_view: ["Face, Plan et 3D", "La face de chaque casier, le plan avec pièces, couloirs et portes, ou toute la cave en 3D."],
    s_drag: ["Glisser, toucher, zoomer", "Glissez une bouteille vers une place libre, ou touchez-la puis la place. Glissez sur des places vides pour en choisir plusieurs. Pincez ou faites défiler pour zoomer ; sur un téléphone, appuyez un instant avant de glisser."],
    s_find: ["Où est-elle ?", "Cherchez un producteur, un vin ou un millésime : ses places s'allument dans chaque vue."],
    s_edit: ["Personnaliser", "Déplacez et tournez casiers et caisses, et dessinez pièces, couloirs et portes sur le plan."],
    s_place: ["Placer selon l'emplacement", "Les bouteilles dont l'emplacement dit « armoire haut » ou « cave casier 2 » vont à ces places, toutes d'un coup."],
    next: "Suivant", back: "Retour", done: "Terminé", skip: "Passer la visite", close: "Fermer la visite", of: "{0} sur {1}" },
  de: { hi: ["Willkommen bei AllWine", "Eine Minute, um zu sehen, was Ihr Keller kann. Gehen Sie jederzeit: Die Tour ist im Hilfemenü."],
    add: ["Einen Wein hinzufügen", "Ein paar Buchstaben vom Etikett: Region, Rebsorte und Klassifikation füllen sich nach dem, was darauf steht."],
    imp: ["Eine Liste importieren", "Aus Excel, CSV, Vivino oder CellarTracker. Zeilen desselben Weins werden zusammengeführt, Schreibweisen vereinheitlicht. Aufräumen, daneben, macht das später für den Keller."],
    wall: ["Ihr Keller auf einen Blick", "Jede Flasche im Regal, und was jetzt bereit ist, bald getrunken werden sollte oder noch zu jung ist."],
    find: ["Einen Wein finden", "Suchen Sie nach allem. Öffnen Sie einen Wein, um eine Flasche zu trinken, ihn zu bewerten oder festzulegen, wann er bereit ist."],
    somm: ["Fragen Sie den Sommelier", "Was heute Abend öffnen, was passt zu Lamm, wie viel Wein für zehn Personen: beantwortet aus Ihrem eigenen Keller."],
    pages: ["Genossen, Wunschliste, Journal", "Was Sie getrunken haben, was Sie kaufen möchten, und Ihre Verkostungsnotizen."],
    atlas: ["Der Weinatlas", "Jeder Weinberg nach den amtlichen Karten, vom Burgund bis Holbæk, mit Ihren Flaschen darauf."],
    help: ["Hier ist die Hilfe", "Antworten und Tipps, und diese Tour, wann immer Sie möchten."],
    store: ["Lager", "Ihre Weinkühlschränke, Regale und Kellerräume, jede Flasche an ihrem Platz: eine Flasche in Sekunden finden, in 2D, auf einem Grundriss oder in 3D."],
    s_hi: ["Ihr Lager", "Zeichnen Sie, worin Sie Wein aufbewahren, und stellen Sie die Flaschen dorthin, wo sie wirklich stehen. Es wird in Ihrem Konto gespeichert und folgt dem Keller: Eine getrunkene Flasche verlässt ihren Platz."],
    s_tabs: ["Ein Reiter je Raum", "Was in einem Raum steht (ein Regal, Kisten, ein Weinkühlschrank), steht unter seinem Reiter. + Raum hinzufügen fügt einen weiteren hinzu; Anpassen benennt um, ändert die Größe oder entfernt."],
    s_view: ["Front, Grundriss und 3D", "Die Vorderseite jedes Regals, der Grundriss mit Räumen, Gängen und Türen, oder der ganze Keller in 3D."],
    s_drag: ["Ziehen, tippen, zoomen", "Ziehen Sie eine Flasche auf einen freien Platz, oder tippen Sie sie und dann den Platz an. Über leere Plätze ziehen wählt mehrere. Mit zwei Fingern oder dem Mausrad zoomen; am Telefon kurz gedrückt halten, dann ziehen."],
    s_find: ["Wo steht sie?", "Suchen Sie Erzeuger, Wein oder Jahrgang: Ihre Plätze leuchten in jeder Ansicht auf."],
    s_edit: ["Anpassen", "Regale und Kisten verschieben und drehen, und Räume, Gänge und Türen in den Grundriss zeichnen."],
    s_place: ["Nach Lagerort platzieren", "Flaschen, deren Lagerort „Kühlschrank oben“ oder „Keller Regal 2“ lautet, kommen auf diese Plätze, alle auf einmal."],
    next: "Weiter", back: "Zurück", done: "Fertig", skip: "Tour überspringen", close: "Tour schließen", of: "{0} von {1}" },
};
const L = () => T[(window.I18N && I18N.lang) || "en"] || T.en, esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shown = e => { if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !e.closest("[hidden]"); };
const find = q => { const [h, s] = q.split(" >> "); if (!s) return document.querySelector(q); const r = document.querySelector(h); return r && r.shadowRoot && r.shadowRoot.querySelector(s); };
const target = s => (s.at || []).map(find).find(shown) || null;
// its look, here so the cellar page carries none of it: the page dimmed but for the control, a card beside it
const CSS = `.tour-shade{position:fixed;inset:0;z-index:2000}
.tour-hole{position:fixed;z-index:2001;border-radius:12px;box-shadow:0 0 0 3px var(--gold,#c9a227),0 0 0 9999px rgba(20,10,12,.55);pointer-events:none;transition:all .3s cubic-bezier(.2,.8,.2,1)}
.tour-card{position:fixed;z-index:2002;background:var(--card,#fff);color:var(--ink,#222);border-radius:14px;padding:16px 18px 14px;box-shadow:0 12px 40px rgba(0,0,0,.3);transition:top .3s,left .3s}
.tour-card h3{margin:0 28px 6px 0;font-size:17px} .tour-card p{margin:0 0 12px;line-height:1.45;font-size:14.5px} .tour-card .tour-n{margin:0 0 4px;font-size:12px;color:var(--muted,#777);letter-spacing:.04em}
.tour-x{position:absolute;right:8px;top:6px;border:0;background:none;font-size:22px;line-height:1;color:var(--muted,#777);cursor:pointer;padding:4px 8px}
.tour-b{display:flex;gap:8px;justify-content:flex-end;align-items:center}
.tour-skip{margin-right:auto;border:0;background:none;padding:8px 4px;font:inherit;font-size:14px;color:var(--muted,#777);text-decoration:underline;cursor:pointer}
@media (prefers-reduced-motion:reduce){.tour-hole,.tour-card{transition:none}}`;
let i = 0, hole = null, card = null, onKey = null, onMove = null, tgt = null;
function place() {
  if (!card) return;
  const pad = 6, vw = innerWidth, vh = innerHeight, cw = Math.min(360, vw - 24);
  card.style.width = cw + "px";
  if (!tgt) { hole.style.cssText = "left:50%;top:50%;width:0;height:0"; card.style.left = (vw - cw) / 2 + "px"; card.style.top = Math.max(12, (vh - card.offsetHeight) / 2) + "px"; return; }
  const r = tgt.getBoundingClientRect();
  hole.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + 2 * pad}px;height:${r.height + 2 * pad}px`;
  const ch = card.offsetHeight, below = r.bottom + pad + 12, above = r.top - pad - 12 - ch;
  const top = below + ch < vh - 8 ? below : above > 8 ? above : Math.max(8, vh - ch - 8);
  card.style.top = top + "px"; card.style.left = Math.min(vw - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2)) + "px";
}
function show(n) {
  i = Math.max(0, Math.min(STEPS_NOW.length - 1, n));
  const s = STEPS_NOW[i], t = L(), [h, p] = t[s.k], last = i === STEPS_NOW.length - 1;
  tgt = target(s);
  card.innerHTML = `<button type="button" class="tour-x" data-t="x" aria-label="${esc(t.close)}">×</button>
    <p class="tour-n">${esc(t.of.replace("{0}", i + 1).replace("{1}", STEPS_NOW.length))}</p><h3 id="tourH">${esc(h)}</h3><p>${esc(p)}</p>
    <div class="tour-b">${last ? "" : `<button type="button" class="tour-skip" data-t="x">${esc(t.skip)}</button>`}${i ? `<button type="button" class="btn quiet" data-t="back">${esc(t.back)}</button>` : ""}<button type="button" class="btn primary" data-t="${last ? "x" : "next"}">${esc(last ? t.done : t.next)}</button></div>`;
  if (tgt && getComputedStyle(tgt).position !== "fixed" && !tgt.closest(".ptabs")) { const r = tgt.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 160) tgt.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  place(); setTimeout(place, 350); // after the scroll
  card.querySelector(".tour-b .primary").focus({ preventScroll: true });
}
function end() {
  // app.js's TOUR_KEY: a const, so not on window. The cellar tour has a stop on Storage, so its news is seen too
  const key = typeof TOUR_KEY === "function" ? TOUR_KEY() : "vinTour";
  try { if (WHICH === "main") localStorage.setItem(key, "1"); localStorage.setItem(key + ":storage", "1"); } catch (e) {}
  [hole, card, document.querySelector(".tour-shade")].forEach(e => e && e.remove()); hole = card = tgt = null;
  removeEventListener("keydown", onKey, true); removeEventListener("resize", onMove); removeEventListener("scroll", onMove, true);
  document.body.classList.remove("touring");
}
function start(n, which) {
  if (card) end();
  WHICH = TOURS[which] ? which : "main"; STEPS_NOW = TOURS[WHICH];
  if (!document.getElementById("tourCss")) { const st = document.createElement("style"); st.id = "tourCss"; st.textContent = CSS; document.head.appendChild(st); }
  document.body.classList.add("touring");
  const shade = document.createElement("div"); shade.className = "tour-shade"; document.body.appendChild(shade); // takes stray taps: the page waits
  hole = document.createElement("div"); hole.className = "tour-hole"; hole.setAttribute("aria-hidden", "true"); document.body.appendChild(hole);
  card = document.createElement("div"); card.className = "tour-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-labelledby", "tourH"); document.body.appendChild(card);
  card.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; b.dataset.t === "x" ? end() : show(i + (b.dataset.t === "next" ? 1 : -1)); });
  onKey = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); } else if (e.key === "ArrowRight") show(i + 1); else if (e.key === "ArrowLeft") show(i - 1); };
  onMove = () => place();
  addEventListener("keydown", onKey, true); addEventListener("resize", onMove); addEventListener("scroll", onMove, true);
  show(n || 0);
}
window.TOUR = { start, end, steps: STEPS.length, storageSteps: SSTEPS.length, step: () => i, open: () => !!card, which: () => WHICH };
})();
