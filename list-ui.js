/* The cellar list's filter for when a wine was bought, its sort menu, and on a phone one "Filter" button instead of a
   row of menus: a sheet from the bottom with every choice, and what's on as chips under the search (a tap takes one off).
   The menus are the same elements on both screens: a phone only moves them into the sheet. Loaded with the cellar
   (app.js), which asks ACQF(wine) while a date is chosen and ACQT(wine) for the date to show in the row. */
"use strict";
(()=>{
  const W = { da: { "Bought any time": "Købt når som helst", "Last 30 days": "Seneste 30 dage", "Last 12 months": "Seneste 12 måneder", "Choose dates…": "Vælg datoer…", "No date": "Uden dato", "Bought {0}": "Købt {0}",
      "Filter": "Filtrér", "Filter and sort": "Filtrér og sortér", "Clear all": "Ryd alle", "Show {0}": "Vis {0}", "Bought": "Købt", "From": "Fra", "To": "Til", "Bought from": "Købt fra", "Bought to": "Købt til", "Remove {0}": "Fjern {0}",
      "Sort by": "Sortér efter", "Dearest first": "Dyreste først", "Cheapest first": "Billigste først", "Newest purchase first": "Senest købt først", "Oldest purchase first": "Tidligst købt først", "Oldest vintage first": "Ældste årgang først", "Youngest vintage first": "Yngste årgang først",
      "Producer A–Å": "Producent A–Å", "Most bottles first": "Flest flasker først", "By column": "Efter kolonne", "Country": "Land", "Region": "Område", "Location": "Placering", "Style": "Type", "Wines": "Vine", "Readiness": "Drikkeklar", "from {0}": "fra {0}", "until {0}": "til {0}" },
    fr: { "Bought any time": "Acheté à toute date", "Last 30 days": "30 derniers jours", "Last 12 months": "12 derniers mois", "Choose dates…": "Choisir des dates…", "No date": "Sans date", "Bought {0}": "Acheté {0}",
      "Filter": "Filtrer", "Filter and sort": "Filtrer et trier", "Clear all": "Tout effacer", "Show {0}": "Voir {0}", "Bought": "Acheté", "From": "Du", "To": "Au", "Bought from": "Acheté du", "Bought to": "Acheté au", "Remove {0}": "Retirer {0}",
      "Sort by": "Trier par", "Dearest first": "Prix décroissant", "Cheapest first": "Prix croissant", "Newest purchase first": "Achats récents d'abord", "Oldest purchase first": "Achats anciens d'abord", "Oldest vintage first": "Millésimes anciens d'abord", "Youngest vintage first": "Millésimes jeunes d'abord",
      "Producer A–Å": "Producteur A–Z", "Most bottles first": "Plus de bouteilles d'abord", "By column": "Par colonne", "Country": "Pays", "Region": "Région", "Location": "Emplacement", "Style": "Type", "Wines": "Vins", "Readiness": "Maturité", "from {0}": "dès {0}", "until {0}": "jusqu'au {0}" },
    de: { "Bought any time": "Gekauft: jederzeit", "Last 30 days": "Letzte 30 Tage", "Last 12 months": "Letzte 12 Monate", "Choose dates…": "Daten wählen…", "No date": "Ohne Datum", "Bought {0}": "Gekauft {0}",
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
  window.ACQT = w => (state.acq || state.sortK === "acquired") && w.acquired ? `<span class="acqt">${esc(PHONE.matches ? day(w.acquired) : word("Bought {0}", day(w.acquired)))} · </span>` : "";

  document.head.insertAdjacentHTML("beforeend", `<style>
#fBtn,#fChips{display:none} .acqd{display:inline-flex;gap:6px;align-items:center;font-size:13px;color:var(--muted)} .acqd[hidden]{display:none}
.acqd input{border:1px solid var(--line);border-radius:var(--r);background:var(--card);color:var(--ink);font:inherit;font-size:14px;padding:7px 8px} .acqt{color:var(--ink)}
@media(min-width:701px){#pageCellar .filters select{max-width:128px;font-size:13.5px;padding:8px 2px 8px 7px;min-height:38px} #pageCellar .filters input[type=search]{min-width:150px}}
#fView{display:flex;align-items:center;flex-wrap:wrap;gap:4px 18px;margin:2px 0 10px} #fView .viewswitch{margin:0 auto 0 0} #fTools{display:flex;align-items:center;gap:8px} #fTools .count{margin:0}
@media(max-width:700px){
#fBtn{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 14px;border:1px solid var(--line);border-radius:var(--r);background:var(--card);color:var(--ink);font:600 15px/1 var(--sans,system-ui);cursor:pointer}
#fBtn b{background:var(--accent);color:var(--accent-ink,#fff);border-radius:99px;min-width:20px;padding:3px 5px;font-size:12px;text-align:center} #fBtn b:empty{display:none}
#fChips:not(:empty){display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -16px 8px;padding:0 16px}
#fChips button{flex:none;border:0;border-radius:99px;background:var(--ink);color:var(--bg);font:600 13px/1 var(--sans,system-ui);padding:0 12px;min-height:36px;cursor:pointer} #fChips .all{background:none;color:var(--accent)}
body:has(#sommPanel:not([hidden])) :is(#toast,#actbar){visibility:hidden} /* a notice waits until the chat is closed */
#fChips:not(:empty) ~ #prioPanel{display:none} /* filtered: the wines come next */
#fMeta{display:flex;align-items:center;gap:10px;margin:0 0 8px} #fMeta .count{margin:0 auto 0 0;white-space:normal}
#pageCellar .filters{flex-wrap:nowrap} .filters input[type=search]{min-width:0}
#fSheet .frow{display:grid;grid-template-columns:minmax(84px,34%) 1fr;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:15px} #fSheet .frow:has(>select[hidden]){display:none}
#fSheet select{width:100%;min-height:42px} #fSheet .acqd{display:grid;grid-template-columns:auto 1fr;padding:8px 0} #fSheet .acqd[hidden]{display:none} #fSheet .acqd input{min-width:0;min-height:42px}
#fSheet .fend{position:sticky;bottom:calc(-22px - env(safe-area-inset-bottom));display:flex;gap:10px;background:var(--bg);padding:14px 0 calc(8px + env(safe-area-inset-bottom))} #fSheet .fend .btn{flex:1;justify-content:center;min-height:46px;font-size:15px}
}</style>`);
  $("fReady").insertAdjacentHTML("afterend", `<select id="fAcq"></select><span class="acqd" id="fAcqD" hidden><span></span><input type="date" id="fAcqA"><span></span><input type="date" id="fAcqB"></span><select id="fSort"></select>`);
  $("q").insertAdjacentHTML("afterend", `<button type="button" id="fBtn" aria-haspopup="dialog"><span></span><b></b></button>`);
  bar.insertAdjacentHTML("afterend", `<div id="fChips"></div><div id="fMeta"></div>`);
  // how many, which columns and Select sit beside List | Timeline, so the row above holds only the filters
  { const v = document.querySelector("#pageCellar .viewswitch"); v.insertAdjacentHTML("beforebegin", `<div id="fView"></div>`); $("fView").append(v); $("fView").insertAdjacentHTML("beforeend", `<div id="fTools"></div>`); }
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="fSheet" role="dialog" aria-modal="true" aria-labelledby="fTitle"><div class="card"><h2 id="fTitle"></h2><div id="fRows"></div>
    <div class="fend"><button type="button" class="btn" id="fNone"></button><button type="button" class="btn primary" id="fDone"></button></div></div></div>`);
  const CTL = [["fSort", "Sort by"], ["fStyle", "Style"], ["fReady", "Readiness"], ["fAcq", "Bought"], ["fCountry", "Country"], ["fRegion", "Region"], ["fLoc", "Location"], ["fStatus", "Wines"]];
  const WIDE = ["fCountry", "fRegion", "fLoc", "fStyle", "fStatus", "fReady", "fAcq", "fAcqD", "fSort", "clear"], TOOLS = ["count", "colBtn", "selBtn"];
  // the menus where this screen has them: in the sheet, or in the row above the list
  function place(){
    if(PHONE.matches){ $("fRows").innerHTML = "";
      CTL.forEach(([id, l]) => { const r = document.createElement("label"); r.className = "frow"; r.innerHTML = `<span data-w="${l}"></span>`; r.appendChild($(id)); $("fRows").appendChild(r); if(id === "fAcq") $("fRows").appendChild($("fAcqD")); });
    } else { WIDE.forEach(id => bar.appendChild($(id))); $("fSheet").classList.remove("open"); }
    TOOLS.forEach(id => $(id) && $(PHONE.matches ? "fMeta" : "fTools").appendChild($(id))); sync(); }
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
  const rt = window.renderTable; window.renderTable = function(){ const r = rt.apply(this, arguments); sync(); return r; };
  $("clear").addEventListener("click", () => { dates = false; }, true); // before app.js clears and draws
  $("fAcq").addEventListener("change", e => { const v = e.target.value; dates = v === ".."; state.acq = dates ? "" : v; if(dates) $("fAcqA").value = $("fAcqB").value = ""; renderTable(); });
  ["fAcqA", "fAcqB"].forEach(id => $(id).addEventListener("change", () => { let a = $("fAcqA").value, b = $("fAcqB").value; if(a && b && a > b) [a, b] = [b, a]; // the wrong way round is still a period
    dates = true; state.acq = a || b ? a + ".." + b : ""; renderTable(); }));
  $("fSort").addEventListener("change", e => { const s = SORTS.find(x => x[0] + x[1] === e.target.value); if(s){ state.sortK = s[0]; state.sortDir = s[1]; renderTable(); } });
  $("fChips").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; if(b.className === "all") return $("clear").click();
    const k = b.dataset.k; if(k === "acq"){ dates = false; state.acq = ""; } else { state[k] = k === "status" ? "cellar" : ""; $(LIST_CTL[k]).value = state[k]; } renderTable(); });
  $("fBtn").addEventListener("click", () => { sync(); $("fSheet").classList.add("open"); });
  $("fNone").addEventListener("click", () => $("clear").click());
  $("fDone").addEventListener("click", () => { $("fSheet").classList.remove("open"); // the list from its top, its chips just under the search row (which sticks under the top bar)
    const first = $("fChips").childElementCount ? $("fChips") : $("fMeta"); scrollBy(0, first.getBoundingClientRect().top - bar.offsetHeight - document.querySelector("header.top").offsetHeight - 4); });
  $("fSheet").addEventListener("click", e => { if(e.target === $("fSheet")) $("fSheet").classList.remove("open"); });
  new MutationObserver(() => requestAnimationFrame(() => renderTable())).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  PHONE.addEventListener("change", place); place(); if(state.sortK === "acquired") renderTable();
})();
