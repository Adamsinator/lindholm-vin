/* The cellar list's filter for when a wine was bought, its sort menu, and one "Filter" button instead of a row of menus:
   every choice in a sheet from the bottom on a phone, in a panel under the button on a computer (the list follows while
   it's open), and what's on as chips under the search (a click takes one off). The search itself: a colour, a country or
   a region in any of the four languages, and a word that is nowhere in the cellar is read as the nearest one that is.
   Loaded with the cellar (app.js), which asks ACQF(wine) while a date is chosen, ACQT(wine) for the date to show in the
   row and QF(search, texts, wine) for each wine while something is searched for. */
"use strict";
(()=>{
  const W = { da: { "Showing results for “{0}”": "Viser resultater for “{0}”", "Clear search and filters": "Ryd søgning og filtre", "Bought any time": "Købt når som helst", "Last 30 days": "Seneste 30 dage", "Last 12 months": "Seneste 12 måneder", "Choose dates…": "Vælg datoer…", "No date": "Uden dato", "Bought {0}": "Købt {0}",
      "Filter": "Filtrér", "Filter and sort": "Filtrér og sortér", "Clear all": "Ryd alle", "Show {0}": "Vis {0}", "Bought": "Købt", "From": "Fra", "To": "Til", "Bought from": "Købt fra", "Bought to": "Købt til", "Remove {0}": "Fjern {0}",
      "Sort by": "Sortér efter", "Dearest first": "Dyreste først", "Cheapest first": "Billigste først", "Newest purchase first": "Senest købt først", "Oldest purchase first": "Tidligst købt først", "Oldest vintage first": "Ældste årgang først", "Youngest vintage first": "Yngste årgang først",
      "Producer A–Å": "Producent A–Å", "Most bottles first": "Flest flasker først", "By column": "Efter kolonne", "Country": "Land", "Region": "Område", "Location": "Placering", "Style": "Type", "Wines": "Vine", "Readiness": "Drikkeklar", "from {0}": "fra {0}", "until {0}": "til {0}" },
    fr: { "Showing results for “{0}”": "Résultats pour « {0} »", "Clear search and filters": "Effacer la recherche et les filtres", "Bought any time": "Acheté à toute date", "Last 30 days": "30 derniers jours", "Last 12 months": "12 derniers mois", "Choose dates…": "Choisir des dates…", "No date": "Sans date", "Bought {0}": "Acheté {0}",
      "Filter": "Filtrer", "Filter and sort": "Filtrer et trier", "Clear all": "Tout effacer", "Show {0}": "Voir {0}", "Bought": "Acheté", "From": "Du", "To": "Au", "Bought from": "Acheté du", "Bought to": "Acheté au", "Remove {0}": "Retirer {0}",
      "Sort by": "Trier par", "Dearest first": "Prix décroissant", "Cheapest first": "Prix croissant", "Newest purchase first": "Achats récents d'abord", "Oldest purchase first": "Achats anciens d'abord", "Oldest vintage first": "Millésimes anciens d'abord", "Youngest vintage first": "Millésimes jeunes d'abord",
      "Producer A–Å": "Producteur A–Z", "Most bottles first": "Plus de bouteilles d'abord", "By column": "Par colonne", "Country": "Pays", "Region": "Région", "Location": "Emplacement", "Style": "Type", "Wines": "Vins", "Readiness": "Maturité", "from {0}": "dès {0}", "until {0}": "jusqu'au {0}" },
    de: { "Showing results for “{0}”": "Ergebnisse für „{0}“", "Clear search and filters": "Suche und Filter löschen", "Bought any time": "Gekauft: jederzeit", "Last 30 days": "Letzte 30 Tage", "Last 12 months": "Letzte 12 Monate", "Choose dates…": "Daten wählen…", "No date": "Ohne Datum", "Bought {0}": "Gekauft {0}",
      "Filter": "Filtern", "Filter and sort": "Filtern und sortieren", "Clear all": "Alle löschen", "Show {0}": "{0} anzeigen", "Bought": "Gekauft", "From": "Von", "To": "Bis", "Bought from": "Gekauft von", "Bought to": "Gekauft bis", "Remove {0}": "{0} entfernen",
      "Sort by": "Sortieren nach", "Dearest first": "Teuerste zuerst", "Cheapest first": "Günstigste zuerst", "Newest purchase first": "Zuletzt gekauft zuerst", "Oldest purchase first": "Früheste Käufe zuerst", "Oldest vintage first": "Älteste Jahrgänge zuerst", "Youngest vintage first": "Jüngste Jahrgänge zuerst",
      "Producer A–Å": "Erzeuger A–Z", "Most bottles first": "Meiste Flaschen zuerst", "By column": "Nach Spalte", "Country": "Land", "Region": "Region", "Location": "Lagerort", "Style": "Art", "Wines": "Weine", "Readiness": "Trinkreife", "from {0}": "ab {0}", "until {0}": "bis {0}" } };
  const word = (s, a) => ((W[window.I18N && I18N.lang] || {})[s] || s).replace("{0}", a == null ? "" : a);
  const PHONE = matchMedia("(max-width:700px)"), bar = document.querySelector("#pageCellar .filters"); if(!bar) return;
  const SORTS = [["price", -1, "Dearest first"], ["price", 1, "Cheapest first"], ["acquired", -1, "Newest purchase first"], ["acquired", 1, "Oldest purchase first"],
    ["vintage", 1, "Oldest vintage first"], ["vintage", -1, "Youngest vintage first"], ["producer", 1, "Producer A–Å"], ["left", -1, "Most bottles first"]];

  /* ---- when it was bought: state.acq is "" | "2024" | "30d" | "12m" | "-" (no date) | "from..to" ---- */
  const day = d => { const m = String(d).match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/); if(!m) return "";
    return new Date(+m[1], (+m[2] || 1) - 1, +m[3] || 1).toLocaleDateString(I18N_LOCALE(), m[3] ? { day: "numeric", month: "short", year: "numeric" } : m[2] ? { month: "short", year: "numeric" } : { year: "numeric" }); };
  const ago = (days, months) => { const d = new Date(); d.setDate(d.getDate() - days); d.setMonth(d.getMonth() - months);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
  const span = a => /^\d{4}$/.test(a) ? [a, a] : a === "30d" ? [ago(30, 0), ""] : a === "12m" ? [ago(0, 12), ""] : a.includes("..") ? a.split("..") : ["", ""];
  window.ACQF = w => { const d = String(w.acquired || ""), a = state.acq; if(a === "-") return !d; if(!d) return false;
    const [f, t] = span(a); // a date with only a year or a month counts from its start; "to" includes the whole of what it names
    return (!f || d >= f.slice(0, d.length)) && (!t || d.slice(0, t.length) <= t); };
  window.ACQT = w => (state.acq || state.sortK === "acquired") && w.acquired ? `<span class="acqt">${esc(PHONE.matches ? day(w.acquired) : word("Bought {0}", day(w.acquired)))}<i> · </i></span>` : "";

  /* ---- the search: every word must be somewhere. A colour word means the colour (or that very word in the name) ---- */
  const COLOUR = {}, SYN = ["bourgogne burgundy burgund", "piemonte piedmont piemont", "toscana tuscany toscane toskana", "sicilia sicily sicilien sizilien sicile", "veneto venetien venetie", "alsace elsass", "mosel moselle", "rhone", "champagne champagner", "frankrig frankreich france", "italien italie", "tyskland allemagne", "spanien espagne spain", "ostrig autriche", "danmark danemark", "schweiz suisse", "graekenland griechenland grece", "ungarn hongrie"].map(s => s.split(" "));
  for(const [k, s] of Object.entries({ "Rød": "red rød rouge rot", Hvid: "white hvid blanc weiß weiss", "Rosé": "rosé", Bobler: "sparkling bubbles bobler mousserende effervescent schaumwein", Hedvin: "fortified hedvin" })) s.split(" ").forEach(x => { COLOUR[qFold(x)] = k; });
  const MORE = new Map(); // country and region by their other names
  const more = w => { const k = w.country + "|" + w.region; if(!MORE.has(k)){ const c = countryOf(w), g = qFold([w.region, ...(c ? c.match : [])].join(" ")); MORE.set(k, qFold([w.country, ...(c ? [c.key, ...c.match] : []), ...SYN.filter(s => s.some(x => g.includes(x))).flat()].join(" "))); } return MORE.get(k); };
  let FIX = { q: "", to: null }; // a search that found nothing because a word isn't in the cellar, and what it was read as
  const toks = q => qFold(q).split(/\s+/).filter(Boolean);
  const hit = (t, h, w) => COLOUR[t] ? w.style === COLOUR[t] || (" " + h.replace(/[^a-z0-9ø]+/g, " ") + " ").includes(" " + t + " ") : h.includes(t);
  window.QF = (q, parts, w) => { const h = qFold(parts.join(" ")) + " " + more(w); return (FIX.to && FIX.q === q ? FIX.to : toks(q)).every(t => hit(t, h, w)); };
  // letters to change, add, drop or swap to get from a to b (more than max: max + 1)
  const far = (a, b, max) => { if(Math.abs(a.length - b.length) > max) return max + 1; let p2 = [], p1 = [...Array(b.length + 1).keys()];
    for(let i = 1; i <= a.length; i++){ const c = [i]; for(let j = 1; j <= b.length; j++){ c[j] = Math.min(c[j - 1] + 1, p1[j] + 1, p1[j - 1] + (a[i - 1] !== b[j - 1])); if(i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p1; p1 = c; } return p1[b.length]; };
  function nearest(q){ // null unless a word is nowhere and each such word has a near one
    const n = new Map(); WINES.forEach(w => { const h = qFold([w.producer, w.name, w.commune, w.region, w.grape, w.classification, w.vintage, w.note, w.location].join(" ")) + " " + more(w); new Set(h.split(/[^a-z0-9ø]+/)).forEach(x => x && n.set(x, (n.get(x) || 0) + 1)); });
    const words = [...n.keys()], all = toks(q); let changed = false;
    const to = all.map(t => { if(COLOUR[t] || t.length < 4 || /\d/.test(t) || words.some(x => x.includes(t))) return t; const max = t.length < 7 ? 1 : 2;
      const best = words.filter(x => x.length > 3).map(x => [far(t, x, max), -n.get(x), x]).filter(x => x[0] <= max).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; if(!best) return null; changed = true; return best[2]; });
    return changed && !to.includes(null) ? to : null; }

  document.head.insertAdjacentHTML("beforeend", `<style>@media(min-width:701px){#tbl .acqt{display:block;overflow:hidden;text-overflow:ellipsis} #tbl .acqt i{display:none} #tbl .acqt+.ocm{display:inline} #tbl .acqt+.ocm i{display:inline}} #tbl .acqt i,#tbl .ocm i{font-style:normal}

#fChips{display:none} #fixNote{font-size:13.5px;color:var(--muted);margin:0 0 8px} #fixNote:empty{display:none} #fixNote b{color:var(--ink)}
#fBtn{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 8px;border:0;background:none;color:var(--ink);text-decoration:underline;text-decoration-color:var(--line);text-decoration-thickness:1.5px;text-underline-offset:6px;font:600 15px/1 var(--sans,system-ui);cursor:pointer}
#fBtn b{background:var(--accent);color:var(--accent-ink,#fff);border-radius:99px;min-width:20px;padding:3px 5px;font-size:12px;text-align:center} #fBtn b:empty{display:none}
#fChips button{flex:none;border:0;border-bottom:2px solid var(--accent);background:none;color:var(--ink);font:600 13px/1 var(--sans,system-ui);padding:0 2px;min-height:36px;cursor:pointer} #fChips .all{border-color:transparent;color:var(--accent)}
#fSheet .frow{display:grid;grid-template-columns:minmax(84px,34%) 1fr;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:15px} #fSheet .frow:has(>select[hidden]){display:none} #fSheet select{width:100%;min-width:0}
.acqd{display:inline-flex;gap:6px;align-items:center;font-size:13px;color:var(--muted)} .acqd[hidden]{display:none}
.acqd input{border:1px solid var(--line);border-radius:var(--r);background:var(--card);color:var(--ink);font:inherit;font-size:14px;padding:7px 8px} .acqt{color:var(--ink)}
@media(min-width:701px){#pageCellar .filters{position:relative;flex-wrap:nowrap;z-index:5} #pageCellar .filters input[type=search]{min-width:0;flex:1 1 auto} #pageCellar .filters>select{flex:none;max-width:220px;min-height:38px} #fBtn{flex:none;min-height:38px;font-size:14px} #fBtn:hover,#fBtn[aria-expanded=true]{color:var(--accent);text-decoration-color:currentColor} #clear{flex:none}
#fSheet{position:absolute;inset:calc(100% + 8px) 0 auto auto;width:min(640px,100%);padding:0;background:none;overflow:visible;z-index:30} #fSheet .card{width:100%;max-width:none;margin:0;padding:14px 20px 16px;border:1px solid var(--line);border-radius:var(--r-lg);box-shadow:0 14px 40px rgba(20,12,16,.2)} #fSheet h2,#fSheet [id=fNone]:disabled{display:none}
#fRows{display:grid;grid-template-columns:1fr 1fr;gap:0 28px} #fSheet .frow{grid-template-columns:104px minmax(0,1fr);border:0;padding:5px 0;font-size:14px} #fSheet select{min-height:38px} #fSheet .acqd{grid-column:1/-1;padding:5px 0} #fSheet .fend{display:flex;justify-content:flex-end;gap:10px;margin-top:10px}
#fChips:not(:empty){display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 10px} #fChips button{min-height:30px} #fChips button:hover{color:var(--accent)} #fChips .all{display:none}}
#fView{display:flex;align-items:center;flex-wrap:wrap;gap:4px 18px;margin:2px 0 10px} #fView .viewswitch{margin:0 auto 0 0} #fTools{display:flex;align-items:center;gap:8px} #fTools .count{margin:0}
@media(max-width:700px){
#fChips:not(:empty){display:flex;gap:6px;column-gap:16px;overflow-x:auto;scrollbar-width:none;margin:0 -16px 8px;padding:0 16px}
body:has(#sommPanel:not([hidden])) :is(#toast,#actbar){visibility:hidden} /* a notice waits until the chat is closed */
#fChips:not(:empty) ~ #prioPanel{display:none} /* filtered: the wines come next */
#fMeta{display:flex;align-items:center;gap:10px;margin:0 0 8px} #fMeta .count{margin:0 auto 0 0;white-space:normal}
#pageCellar .filters{flex-wrap:nowrap} .filters input[type=search]{min-width:0}
#fSheet select{min-height:42px;border:0} #fSheet .acqd{display:grid;grid-template-columns:auto 1fr;padding:8px 0} #fSheet .acqd[hidden]{display:none} #fSheet .acqd input{min-width:0;min-height:42px}
#fSheet .fend{position:sticky;bottom:calc(-22px - env(safe-area-inset-bottom));display:flex;gap:10px;background:var(--bg);padding:14px 0 calc(8px + env(safe-area-inset-bottom))} #fSheet .fend .btn{flex:1;justify-content:center;min-height:46px;font-size:15px}
}</style>`);
  $("fReady").insertAdjacentHTML("afterend", `<select id="fAcq"></select><span class="acqd" id="fAcqD" hidden><span></span><input type="date" id="fAcqA"><span></span><input type="date" id="fAcqB"></span><select id="fSort"></select>`);
  $("q").insertAdjacentHTML("afterend", `<button type="button" id="fBtn" aria-haspopup="dialog" aria-expanded="false" aria-controls="fSheet"><span></span><b></b></button>`);
  bar.insertAdjacentHTML("afterend", `<div id="fChips"></div><div id="fixNote" role="status"></div><div id="fMeta"></div>`);
  // how many, which columns and Select sit beside List | Timeline, so the row above holds only the filters
  { const v = document.querySelector("#pageCellar .viewswitch"); v.insertAdjacentHTML("beforebegin", `<div id="fView"></div>`); $("fView").append(v); $("fView").insertAdjacentHTML("beforeend", `<div id="fTools"></div>`); }
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="fSheet" role="dialog" aria-modal="true" aria-labelledby="fTitle"><div class="card"><h2 id="fTitle"></h2><div id="fRows"></div>
    <div class="fend"><button type="button" class="btn" id="fNone"></button><button type="button" class="btn primary" id="fDone"></button></div></div></div>`);
  const CTL = [["fSort", "Sort by"], ["fStyle", "Style"], ["fReady", "Readiness"], ["fAcq", "Bought"], ["fCountry", "Country"], ["fRegion", "Region"], ["fLoc", "Location"], ["fStatus", "Wines"]];
  const TOOLS = ["count", "colBtn", "selBtn"];
  // the menus where this screen has them: all in the phone's sheet; on a computer in the panel, with the sort beside the button
  function place(){
    const wide = !PHONE.matches; shut();
    const el = {}; [...CTL.map(c => c[0]), "fAcqD", "clear"].forEach(id => { el[id] = $(id); bar.appendChild(el[id]); }); $("fRows").innerHTML = ""; // the menus out of the old rows before those go
    CTL.forEach(([id, l]) => { if(wide && id === "fSort") return; const r = document.createElement("label"); r.className = "frow"; r.innerHTML = `<span data-w="${l}"></span>`; r.appendChild(el[id]); $("fRows").appendChild(r); if(id === "fAcq") $("fRows").appendChild(el.fAcqD); });
    if(wide) ["fSort", "clear", "fSheet"].forEach(id => bar.appendChild($(id))); else document.body.appendChild($("fSheet"));
    $("fSheet").setAttribute("aria-modal", String(!wide));
    TOOLS.forEach(id => $(id) && $(wide ? "fTools" : "fMeta").appendChild($(id))); sync(); }
  function shut(){ $("fSheet").classList.remove("open"); }
  let dates = false, YEARS = ""; // "Choose dates…" picked, before either date is
  function options(){
    const has = WINES.filter(w => state.status === "cellar" ? w.left > 0 : state.status === "drunk" ? w.drunk > 0 : true);
    const ys = [...new Set(has.map(w => String(w.acquired || "").slice(0, 4)).filter(y => /^\d{4}$/.test(y)).concat(/^\d{4}$/.test(state.acq) ? state.acq : []))].sort().reverse();
    const key = [I18N_LOCALE(), ys, has.some(w => !w.acquired)].join("|"); if(key === YEARS) return; YEARS = key;
    const o = (v, l) => `<option value="${v}">${esc(l)}</option>`;
    $("fAcq").innerHTML = o("", word("Bought any time")) + o("30d", word("Last 30 days")) + o("12m", word("Last 12 months")) + ys.map(y => o(y, word("Bought {0}", y))).join("") + o("..", word("Choose dates…")) + (has.some(w => !w.acquired) ? o("-", word("No date")) : "");
    $("fSort").innerHTML = SORTS.map(([k, d, l]) => o(k + d, word(l))).join("") + `<option value="" hidden>${esc(word("By column"))}</option>`;
    $("fAcq").setAttribute("aria-label", word("Bought")); $("fSort").setAttribute("aria-label", word("Sort by"));
    const s = $("fAcqD").querySelectorAll("span"); s[0].textContent = word("From"); s[1].textContent = word("To"); $("fAcqA").setAttribute("aria-label", word("Bought from")); $("fAcqB").setAttribute("aria-label", word("Bought to"));
    $("fBtn").firstChild.textContent = word("Filter"); $("fTitle").textContent = word("Filter and sort"); $("fNone").textContent = word("Clear all");
  }
  function sync(){
    options(); document.querySelectorAll("#fRows [data-w]").forEach(x => { x.textContent = word(x.dataset.w); });
    const r = state.acq.includes(".."); if(!state.acq && !dates) $("fAcqA").value = $("fAcqB").value = "";
    $("fAcq").value = r || dates ? ".." : state.acq; $("fAcqD").hidden = !(r || dates);
    const s = state.sortK + state.sortDir; $("fSort").value = SORTS.some(x => x[0] + x[1] === s) ? s : "";
    const pick = id => $(id).selectedOptions[0] ? $(id).selectedOptions[0].textContent : "", on = [];
    [["style", "fStyle"], ["ready", "fReady"], ["country", "fCountry"], ["region", "fRegion"], ["loc", "fLoc"]].forEach(([k, id]) => state[k] && on.push([k, pick(id) || state[k]]));
    if(state.status !== "cellar") on.push(["status", pick("fStatus")]);
    if(state.acq){ const [a, b] = span(state.acq); on.push(["acq", !r ? (state.acq === "-" ? word("Bought") + ": " + word("No date") : /^\d/.test(state.acq) && state.acq.length === 4 ? pick("fAcq") : word("Bought") + ": " + pick("fAcq")) : word("Bought") + " " + (a && b ? day(a) + " – " + day(b) : a ? word("from {0}", day(a)) : word("until {0}", day(b)))]); }
    const all = $("clear").classList.contains("show");
    $("fChips").innerHTML = on.map(([k, l]) => `<button type="button" data-k="${k}" aria-label="${esc(word("Remove {0}", l))}">${esc(l)} ✕</button>`).join("") + (all && (on.length !== 1 || state.q) ? `<button type="button" class="all">${esc(word("Clear all"))}</button>` : "");
    $("fBtn").lastChild.textContent = on.length || "";
    $("fDone").textContent = word("Show {0}", nWines(SHOWN.length)); $("fNone").disabled = !all;
  }
  const rt = window.renderTable; window.renderTable = function(){ const q = state.q.trim().toLowerCase(); if(FIX.q !== q) FIX = { q, to: null };
    let r = rt.apply(this, arguments); if(q && !SHOWN.length && !FIX.to && (FIX.to = nearest(q))) r = rt.apply(this, arguments);
    $("fixNote").innerHTML = FIX.to ? word("Showing results for “{0}”", `<b>${esc(FIX.to.join(" "))}</b>`) : "";
    const none = !SHOWN.length && WINES.length && $("clear").classList.contains("show") && document.querySelector("#rows td"); // nothing left: the way back is right there
    if(none) none.insertAdjacentHTML("beforeend", ` <button type="button" class="btn" id="fBack">${esc(word("Clear search and filters"))}</button>`);
    sync(); return r; };
  $("rows").addEventListener("click", e => { if(e.target.id === "fBack") $("clear").click(); });
  $("clear").addEventListener("click", () => { dates = false; }, true); // before app.js clears and draws
  $("fAcq").addEventListener("change", e => { const v = e.target.value; dates = v === ".."; state.acq = dates ? "" : v; if(dates) $("fAcqA").value = $("fAcqB").value = ""; renderTable(); });
  ["fAcqA", "fAcqB"].forEach(id => $(id).addEventListener("change", () => { let a = $("fAcqA").value, b = $("fAcqB").value; if(a && b && a > b) [a, b] = [b, a]; // the wrong way round is still a period
    dates = true; state.acq = a || b ? a + ".." + b : ""; renderTable(); }));
  $("fSort").addEventListener("change", e => { const s = SORTS.find(x => x[0] + x[1] === e.target.value); if(s){ state.sortK = s[0]; state.sortDir = s[1]; renderTable(); } });
  $("fChips").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; if(b.className === "all") return $("clear").click();
    const k = b.dataset.k; if(k === "acq"){ dates = false; state.acq = ""; } else { state[k] = k === "status" ? "cellar" : ""; $(LIST_CTL[k]).value = state[k]; } renderTable(); });
  $("fBtn").addEventListener("click", () => { const on = $("fSheet").classList.contains("open"); sync(); $("fSheet").classList.toggle("open", !on); });
  new MutationObserver(() => $("fBtn").setAttribute("aria-expanded", String($("fSheet").classList.contains("open")))).observe($("fSheet"), { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("pointerdown", e => { if(!PHONE.matches && $("fSheet").classList.contains("open") && !e.target.closest("#fSheet,#fBtn,#fChips")) shut(); });
  $("fNone").addEventListener("click", () => $("clear").click());
  $("fDone").addEventListener("click", () => { shut(); if(!PHONE.matches) return $("fBtn").focus(); // the list from its top, its chips just under the search row (which sticks under the top bar)
    const first = $("fChips").childElementCount ? $("fChips") : $("fMeta"); scrollBy(0, first.getBoundingClientRect().top - bar.offsetHeight - document.querySelector("header.top").offsetHeight - 4); });
  $("fSheet").addEventListener("click", e => { if(e.target === $("fSheet")) shut(); });
  new MutationObserver(() => requestAnimationFrame(() => renderTable())).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  PHONE.addEventListener("change", place); place(); if(state.sortK === "acquired") renderTable();
})();
