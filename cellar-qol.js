// The cellar's conveniences, loaded once the cellar is on screen (app.js loads it): phone sheets that swipe closed,
// a wine swiped left to drink a bottle, keys on a computer, and several wines at once (Select). A classic script on
// app.js's shared scope ($, tr, WINES, api, rowAction, renderTable, SELECTING, SEL…).
"use strict";
window.CELLAR_QOL = true;
// Keys on a computer, on the cellar page with no dialog open: / goes to the search and N adds a wine (not while
// typing); ↓ from the search goes into the list, and ↑ ↓ move from wine to wine once one has focus (Enter opens it,
// as before). Without a wine in focus the arrows scroll the page as usual.
document.addEventListener("keydown", e=>{
  if(e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  if(document.querySelector(".modal.open") || $("app").hidden || !$("pageCellar") || $("pageCellar").hidden) return;
  const a = document.activeElement, inQ = a === $("q"), typing = a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  const rows = () => [...document.querySelectorAll("#rows tr.main")];
  const go = r => { if(!r) return; e.preventDefault(); r.focus({preventScroll:true}); r.scrollIntoView({block:"nearest"}); };
  if(inQ && e.key === "ArrowDown") return go(rows()[0]);
  if(typing) return;
  if(e.key === "/"){ e.preventDefault(); $("q").focus(); $("q").select(); return; }
  if(e.key.toLowerCase() === "n" && !e.shiftKey){ e.preventDefault(); $("addBtn").click(); return; }
  if(e.key === "ArrowDown" || e.key === "ArrowUp"){
    const r = a && a.closest && a.closest("#rows tr.main"); if(!r) return;
    const all = rows(), i = all.indexOf(r);
    if(e.key === "ArrowUp" && i === 0){ e.preventDefault(); $("q").focus(); return; } // back up to the search
    go(all[i + (e.key === "ArrowDown" ? 1 : -1)]);
  }
});
/* Several wines at once: Select, tap the wines (or Enter on them), then move them all to a location, or drink a bottle
   of each (one Undo for the lot). Done, or Esc, ends it. */
function selShow(){
  $("selBtn").setAttribute("aria-pressed", String(SELECTING)); document.body.classList.toggle("selecting", SELECTING);
  $("selBar").hidden = !SELECTING; const n = SEL.size;
  $("selN").textContent = n ? tr(n === 1 ? "{0} wine chosen" : "{0} wines chosen", n) : tr("Tap the wines");
  $("selMove").disabled = !n; $("selDrink").disabled = ![...SEL].some(r=>{ const w = WINES.find(x=>x.row===r); return w && w.left > 0; });
}
function selToggle(row){ const r = Number(row.dataset.row); if(SEL.has(r)) SEL.delete(r); else SEL.add(r); row.classList.toggle("sel", SEL.has(r)); selShow(); }
function selEnd(){ SELECTING = false; SEL.clear(); document.querySelectorAll("#rows tr.main.sel").forEach(r=>r.classList.remove("sel")); selShow(); }
$("selBtn").addEventListener("click", ()=>{ if(SELECTING) return selEnd(); SELECTING = true; document.querySelectorAll("#rows tr.detail:not([hidden])").forEach(d=>d.hidden = true); selShow(); });
$("selDone").addEventListener("click", selEnd);
document.addEventListener("keydown", e=>{ if(!SELECTING || document.querySelector(".modal.open")) return;
  if(e.key === "Escape") selEnd();
  else if((e.key === "Enter" || e.key === " ") && document.activeElement && document.activeElement.matches("#rows tr.main")){ e.preventDefault(); e.stopImmediatePropagation(); selToggle(document.activeElement); } }, true);
// one after another, with the bar saying how far it got; the list redrawn once at the end
async function selRun(rows, call, busy){
  const btns = [...$("selBar").querySelectorAll("button")]; btns.forEach(b=>b.disabled = true);
  let res = null, done = 0;
  try{ for(const r of rows){ $("selN").textContent = tr(busy, ++done, rows.length); res = await call(r); } }
  finally{ if(res && res.wines) WINES = normalize(res.wines); renderOverview(); renderTable(); renderEnjoyed(); btns.forEach(b=>b.disabled = false); selShow(); }
  return done;
}
$("selMove").addEventListener("click", ()=>{
  const n = SEL.size; if(!n) return;
  $("moveWhat").textContent = tr(n === 1 ? "{0} wine" : "{0} wines", n); $("moveErr").hidden = true;
  const locs = new Set([...SEL].map(r=>(WINES.find(x=>x.row===r) || {}).location || "")); $("moveTo").value = locs.size === 1 ? [...locs][0] : "";
  $("moveModal").classList.add("open"); setTimeout(()=>$("moveTo").focus(), 40);
});
$("moveCancel").addEventListener("click", ()=>$("moveModal").classList.remove("open"));
$("moveModal").addEventListener("click", e=>{ if(e.target===$("moveModal")) $("moveModal").classList.remove("open"); });
$("moveForm").addEventListener("submit", async e=>{
  e.preventDefault(); const to = $("moveTo").value.trim();
  const rows = [...SEL].filter(r=>{ const w = WINES.find(x=>x.row===r); return w && String(w.location||"").trim() !== to; });
  $("moveModal").classList.remove("open"); if(!rows.length){ toast(tr("Already there")); return selEnd(); }
  try{ const n = await selRun(rows, r=>{ const w = WINES.find(x=>x.row===r);
      return api({action:"setinfo", row:r, fields:{location:to}, old:{producer:w.producer, wine:w.name, vintage:w.vintage??""}, journal:false}); }, "Moving {0} of {1}…");
    toast(to ? tr(n === 1 ? "{0} wine moved to {1}" : "{0} wines moved to {1}", n, to) : tr(n === 1 ? "Location taken off {0} wine" : "Location taken off {0} wines", n)); selEnd(); }
  catch(err){ toast(tr("Could not save: {0}", errText(err))); }
});
$("selDrink").addEventListener("click", async ()=>{
  const rows = [...SEL].filter(r=>{ const w = WINES.find(x=>x.row===r); return w && w.left > 0; }); if(!rows.length) return;
  if(!(await ask(tr(rows.length === 1 ? "Mark a bottle of {0} wine as drunk?" : "Mark a bottle of each of {0} wines as drunk?", rows.length), {ok:tr("Drink")}))) return;
  const did = [];
  try{ await selRun(rows, async r=>{ const res = await api({action:"drink", row:r, qty:1}); did.push(r); return res; }, "Drinking {0} of {1}…");
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
    notify(tr(did.length === 1 ? "Skål! {0} bottle marked as drunk" : "Skål! {0} bottles marked as drunk", did.length), [{label:tr("Undo"), fn: async ()=>{
      try{ await selRun(did, r=>api({action:"undrink", row:r, qty:1}), "Putting back {0} of {1}…"); toast(tr("Bottles back in the cellar")); }catch(err){ toast(tr("Could not update: {0}", errText(err))); } }}], {ms:10000});
    selEnd();
  }catch(err){ toast(tr("Could not update: {0}", errText(err)) + (did.length ? " · " + tr("{0} done", did.length) : "")); }
});
/* On a phone, swipe a wine in the list to the left to drink a bottle of it (as "Mark 1 bottle as drunk", with Undo
   and the rating after): the row slides with the finger and a band says "Drink a bottle"; let go past it to drink,
   short of it and the row slides back. A wine with no bottles left doesn't move. */
(()=>{
  const PHONE = matchMedia("(max-width:700px)"), FAR = 90; let sw = null;
  const clear = r => { r.classList.add("swback"); r.style.setProperty("--sw", "0px"); setTimeout(()=>{ r.classList.remove("swl", "swback"); r.style.removeProperty("--sw"); r.style.removeProperty("--swo"); }, 200); };
  $("rows").addEventListener("touchstart", e=>{
    if(!PHONE.matches || e.touches.length !== 1) return; const r = e.target.closest("tr.main"); if(!r || e.target.closest("button, a, input, select")) return;
    const w = WINES.find(x=>x.row===Number(r.dataset.row)); if(!w || w.left < 1) return;
    sw = {r, x0:e.touches[0].clientX, y0:e.touches[0].clientY, on:false, dx:0};
  }, {passive:true});
  $("rows").addEventListener("touchmove", e=>{
    if(!sw) return; const t = e.touches[0], dx = t.clientX - sw.x0, dy = t.clientY - sw.y0;
    if(!sw.on){ if(Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if(Math.abs(dy) > Math.abs(dx) || dx > 0){ sw = null; return; } // up, down or right: the page scrolls as usual
      sw.on = true; sw.r.dataset.swl = tr("Drink a bottle"); sw.r.classList.add("swl"); }
    sw.dx = Math.min(0, dx); const d = Math.min(-sw.dx, 160);
    sw.r.style.setProperty("--sw", d + "px"); sw.r.style.setProperty("--swo", Math.min(1, d / FAR).toFixed(2));
    if(e.cancelable) e.preventDefault();
  }, {passive:false});
  const end = ()=>{ if(!sw) return; const s = sw; sw = null; if(!s.on) return;
    const row = Number(s.r.dataset.row); clear(s.r);
    if(-s.dx >= FAR){ const b = document.querySelector(`#rows button[data-act="drink"][data-row="${row}"]`) || document.createElement("button");
      rowAction("drink", row, b); }
  };
  $("rows").addEventListener("touchend", end); $("rows").addEventListener("touchcancel", end);
  // a tap after a swipe isn't a tap on the row
  $("rows").addEventListener("click", e=>{ const r = e.target.closest("tr.main"); if(r && r.classList.contains("swl")){ e.stopPropagation(); e.preventDefault(); } }, true);
})();
/* On a phone every dialog is a sheet with a handle: drag it down to close it, from the handle or from anywhere while the
   sheet is scrolled to its top. It follows the finger; let go far enough down (or flick it) and it closes as a tap
   beside it would, so a sheet that must stay (the recovery code) springs back, as it does from that tap. */
(()=>{
  const PHONE = matchMedia("(max-width:700px)"); let drag = null;
  document.addEventListener("touchstart", e=>{
    if(!PHONE.matches || e.touches.length !== 1) return;
    const card = e.target.closest && e.target.closest(".modal.open > .card"); if(!card) return;
    if(e.target.closest("input, textarea, select, [contenteditable]")) return; // a field gets the touch
    const t = e.touches[0], top = t.clientY - card.getBoundingClientRect().top;
    if(top > 56 && card.scrollTop > 0) return; // scrolled down inside: the touch scrolls
    drag = {card, modal:card.parentNode, y0:t.clientY, x0:t.clientX, dy:0, on:false, handle: top <= 56, pts:[[e.timeStamp, 0]]};
  }, {passive:true});
  document.addEventListener("touchmove", e=>{
    if(!drag) return; const t = e.touches[0], dy = t.clientY - drag.y0, dx = t.clientX - drag.x0;
    if(!drag.on){
      if(Math.abs(dy) < 8) return;
      // a sideways or upward start, or a scroll inside a sheet already scrolled down, is not a drag
      if(dy < 0 || Math.abs(dx) > Math.abs(dy) || (!drag.handle && drag.card.scrollTop > 0)){ drag = null; return; }
      drag.on = true; drag.card.style.transition = "none"; drag.card.style.animation = "none";
    }
    drag.dy = Math.max(0, dy); drag.card.style.transform = `translateY(${drag.dy}px)`;
    drag.pts.push([e.timeStamp, drag.dy]); if(drag.pts.length > 8) drag.pts.shift(); // when the finger moved, not when this ran
    if(e.cancelable) e.preventDefault(); // the page under it doesn't scroll meanwhile
  }, {passive:false});
  const end = e=>{
    if(!drag) return; const d = drag; drag = null; if(!d.on) return;
    // a flick by the finger's speed over its last moves (not the whole touch, which a pause first made slow), by the
    // touches' own times: a busy phone hands them over late and bunched, and a flick read as slow
    const now = e.timeStamp, last = d.pts[d.pts.length - 1], p0 = d.pts.find(q => last[0] - q[0] <= 120) || last;
    const fast = now - last[0] < 150 && (last[1] - p0[1]) / Math.max(16, last[0] - p0[0]) > .5, far = d.dy > Math.min(120, d.card.offsetHeight * .25);
    d.card.style.transition = "transform .22s cubic-bezier(.2,.8,.2,1)";
    const reset = ()=>{ d.card.style.transform = d.card.style.transition = d.card.style.animation = ""; };
    if(far || (fast && d.dy > 40)){ // slide the rest of the way, then close as a tap beside it does
      d.card.style.transform = "translateY(100%)";
      setTimeout(()=>{ d.modal.dispatchEvent(new MouseEvent("click", {bubbles:true}));
        // a sheet a tap beside doesn't close (Account, Admin, quick sell and the business's other sheets) closes with
        // its own Close, Cancel or Later; one without (the recovery code, which must be acknowledged) springs back
        const own = d.modal.classList.contains("open") && d.card.querySelector('[data-bz$="close"], [id$="Cancel"], [id$="Close"], #helpLater');
        if(own) own.click();
        if(!d.modal.classList.contains("open")) return reset();
        d.card.style.transform = "translateY(0)"; setTimeout(reset, 240); }, 180);
      return;
    }
    d.card.style.transform = "translateY(0)"; setTimeout(reset, 240);
  };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();
/* On a phone, pull the cellar down from the top of the page to fetch it again (as ↻ Refresh): a round arrow follows
   the finger and turns; let go once it's full to refresh, before that and nothing happens. */
(()=>{
  const PHONE = matchMedia("(max-width:700px)"), FULL = 80; let pull = null;
  const ind = document.createElement("div"); ind.id = "ptr"; ind.setAttribute("aria-hidden", "true"); ind.textContent = "↻"; document.body.appendChild(ind);
  document.head.insertAdjacentHTML("beforeend", `<style>#ptr{position:fixed;left:50%;top:calc(6px + env(safe-area-inset-top));width:38px;height:38px;margin-left:-19px;border-radius:50%;
    display:grid;place-items:center;background:var(--card);color:var(--accent);border:1px solid var(--line);box-shadow:0 4px 14px rgba(0,0,0,.15);font-size:20px;z-index:130;
    opacity:0;transform:translateY(-50px);pointer-events:none} #ptr.full{background:var(--accent);color:var(--accent-ink,#fff)} #ptr.back{transition:transform .2s,opacity .2s}</style>`);
  const show = (d, full) => { ind.classList.toggle("full", full); ind.style.opacity = Math.min(1, d / FULL); ind.style.transform = `translateY(${Math.min(d, FULL + 20) - 50}px) rotate(${d * 3}deg)`; };
  const hide = () => { ind.classList.add("back"); ind.style.opacity = 0; ind.style.transform = "translateY(-50px)"; setTimeout(()=>ind.classList.remove("back", "full"), 220); };
  document.addEventListener("touchstart", e=>{
    if(!PHONE.matches || e.touches.length !== 1 || window.scrollY > 0 || $("app").hidden || document.querySelector(".modal.open")) return;
    if(!$("pageCellar") || $("pageCellar").hidden || e.target.closest("#rows tr.main, input, textarea, select, .modal")) return; // a wine row swipes; fields are fields
    pull = {y0:e.touches[0].clientY, x0:e.touches[0].clientX, d:0, on:false};
  }, {passive:true});
  document.addEventListener("touchmove", e=>{
    if(!pull) return; const t = e.touches[0], dy = t.clientY - pull.y0, dx = t.clientX - pull.x0;
    if(!pull.on){ if(dy < 10) { if(dy < -5 || Math.abs(dx) > 10) pull = null; return; } if(window.scrollY > 0 || Math.abs(dx) > dy){ pull = null; return; } pull.on = true; }
    pull.d = dy * .6; show(pull.d, pull.d >= FULL); if(e.cancelable) e.preventDefault();
  }, {passive:false});
  const end = ()=>{ if(!pull) return; const p = pull; pull = null; if(!p.on) return;
    if(p.d >= FULL){ ind.classList.add("back"); ind.style.transform = "translateY(10px) rotate(720deg)"; $("refreshBtn").click(); setTimeout(hide, 700); } else hide(); };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();
/* A copy of your own: the server keeps daily backups, but a file on your device is yours. With ten wines or more and
   no export from this device for 90 days (or ever), a quiet note offers one, at most once a month. */
(()=>{
  const k = s => s + (cfg.user || ""), now = Date.now(), DAY = 864e5;
  let last = 0, asked = 0; try{ last = Number(localStorage.getItem(k("vinCopy:"))) || 0; asked = Number(localStorage.getItem(k("vinCopyAsk:"))) || 0; }catch(e){ return; }
  if(WINES.length < 10 || now - last < 90 * DAY || now - asked < 30 * DAY) return;
  setTimeout(()=>{
    if($("app").hidden || document.querySelector(".modal.open") || !$("actbar").hidden) return; // not over something else
    try{ localStorage.setItem(k("vinCopyAsk:"), String(Date.now())); }catch(e){}
    notify(last ? tr("It's been a while since you kept a copy of your cellar on this device. Save one?") : tr("Keep a copy of your cellar on this device? A file of your own, beside the daily backups."),
      [{label:tr("Export"), fn:()=>$("expBtn").click()}, {label:tr("Not now"), fn:()=>{}}], {ms:15000});
  }, 5000);
})();
/* The closing windows in your calendar: a file (.ics, which any calendar opens) with an all-day reminder for each wine
   whose drink window ends this year or in the next two, on 1 March of its last year, or a week from today when that
   date has passed; each with an alert the day before. Nothing is sent anywhere: the file is made here and saved. */
(()=>{
  const btn = $("icsBtn"); if(!btn) return;
  const pad = n => String(n).padStart(2, "0"), ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const escI = s => String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, m => "\\" + m).replace(/\r?\n/g, "\\n");
  // lines longer than 75 octets are folded, as the format asks
  const fold = l => { const b = new TextEncoder().encode(l); if(b.length <= 75) return l; const out = []; let cur = "";
    for(const ch of l){ if(new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)){ out.push(cur); cur = ""; } cur += ch; } out.push(cur); return out.join("\r\n "); };
  function make(){
    const now = new Date(), y = now.getFullYear(), soon = new Date(now.getTime() + 7 * 864e5);
    const list = WINES.filter(w => w.left > 0).map(w => ({w, win: drinkWindow(w)})).filter(({win}) => win && win.to != null && win.to >= y && win.to <= y + 2)
      .sort((a, b) => a.win.to - b.win.to);
    const ev = list.map(({w, win}, i) => {
      let d = new Date(win.to, 2, 1); if(d < now) d = soon; const d2 = new Date(d.getTime() + 864e5);
      const nm = [w.producer, w.name, typeof w.vintage === "number" ? w.vintage : ""].filter(Boolean).join(" ");
      return ["BEGIN:VEVENT", `UID:allwine-${y}-${w.row}-${i}@allwine.dk`, `DTSTAMP:${ymd(now)}T000000Z`, `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(d2)}`,
        `SUMMARY:${escI(tr("Drink: {0}", nm))}`, `DESCRIPTION:${escI(tr("Its drink window ends in {0}. {1} left in your cellar.", win.to, btl(w.left)) + (w.location ? " " + tr("Location: {0}", w.location) : ""))}`,
        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escI(tr("Drink: {0}", nm))}`, "TRIGGER:-P1D", "END:VALARM", "END:VEVENT"]; });
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AllWine//Cellar//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${escI(tr("AllWine: windows closing"))}`, ...ev.flat(), "END:VCALENDAR"];
    return {n: list.length, text: lines.map(fold).join("\r\n") + "\r\n"};
  }
  btn.addEventListener("click", ()=>{
    const {n, text} = make(); if(!n){ toast(tr("No wine's window closes in the next three years.")); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], {type:"text/calendar"}));
    a.download = "allwine-drink-windows.ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
    toast(tr(n === 1 ? "{0} wine in the calendar file: open it to add the reminder" : "{0} wines in the calendar file: open it to add the reminders", n));
  });
  window.CELLAR_ICS = make; // for the tests
})();

/* Waiting: when something asked for by a click or a key takes a moment, AllWine's waiting mark (app.js pourMark: the
   bottle, left, empties as the glass, right, fills, in ten steps) shows mid-screen until it's done. Only for what the
   person did (a call that starts within a second and a half of a click, a tap or Enter), not the quiet refreshes
   behind; only after a third of a second, so a quick answer shows none; and not while a progress line already says
   what's happening, nor for Storage's saves, which follow a pause in the work. No words on screen; "One moment…" for screen readers. */
(()=>{
  const W = { da: "Et øjeblik…", fr: "Un instant…", de: "Einen Moment…" }, say = () => W[window.I18N && I18N.lang] || "One moment…";
  document.head.insertAdjacentHTML("beforeend", `<style>#busy{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:300;pointer-events:none;padding:10px 12px;background:var(--bg)}
#busy[hidden]{display:none}</style>`);
  const el = document.createElement("div"); el.id = "busy"; el.setAttribute("role", "status"); el.hidden = true;
  document.body.appendChild(el);
  let act = 0, pending = 0, timer = 0;
  const QUIET = new Set(["setstorage"]); // saves that run behind the person's work (Storage's layout), never a wait
  ["pointerdown", "keydown", "submit"].forEach(t => document.addEventListener(t, e => { if(t !== "keydown" || e.key === "Enter") act = Date.now(); }, true));
  // drawn afresh each time, so its ten steps start from an empty glass
  const show = () => { if(document.querySelector(".prog:not([hidden]), .spin-slow:not([hidden]), .sm-wait")) return;
    el.innerHTML = pourMark("big"); el.setAttribute("aria-label", say()); el.hidden = false; };
  const hide = () => { clearTimeout(timer); el.hidden = true; el.innerHTML = ""; };
  const orig = window.api;
  window.api = async function(...a){
    const mine = Date.now() - act < 1500 && !(a[0] && QUIET.has(a[0].action));
    if(mine && !pending++) timer = setTimeout(show, 350);
    try{ return await orig.apply(this, a); }
    finally{ if(mine && !--pending) hide(); }
  };
})();
/* Columns, on a computer: as in a spreadsheet, choose what the wine list shows. Producer and wine always; Commune,
   Vintage, Region, Bottles, Price and Location as you like (remembered on this device, per user). Every heading sorts
   (click it again to turn the order round); the filters above narrow it. */
(()=>{
  const W = { da: { Columns: "Kolonner" }, fr: { Columns: "Colonnes" }, de: { Columns: "Spalten" } };
  const word = s => (W[window.I18N && I18N.lang] || {})[s] || tr(s);
  const C = [["comm", "Commune", 0], ["vint", "Vintage", 1], ["reg", "Region", 1], ["qty", "Bottles", 0], ["price", "Price", 1], ["loc", "Location", 0]];
  const key = () => "cols:" + (cfg.user || "");
  document.head.insertAdjacentHTML("beforeend", `<style>#colBtn,#colPop{display:none}
@media(min-width:701px){#colBtn{display:inline-block} #colPop:not([hidden]){display:block;position:fixed;z-index:60;background:var(--bg);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(20,12,16,.16);padding:6px 0;min-width:170px}
#colPop label{display:flex;gap:8px;align-items:center;padding:6px 14px;cursor:pointer;white-space:nowrap} #colPop label:hover{background:var(--line,rgba(0,0,0,.06))}
#tbl.x-vint .c-vint,#tbl.x-reg .c-reg,#tbl.x-price .c-price{width:0;padding:0;font-size:0;border:0;overflow:hidden;visibility:hidden}
#tbl.o-comm th.c-comm{width:16%} #tbl.o-qty th.c-qty{width:84px} #tbl.o-comm .ocm{display:none} #tbl.o-loc td.c-wine .wloc{display:block}}</style>`);
  let on; try{ on = JSON.parse(localStorage.getItem(key()) || "null"); }catch(e){}
  if(!Array.isArray(on)) on = C.filter(c => c[2]).map(c => c[0]);
  // the usual columns keep their tuned widths; any other choice shares the width out, the wine with the biggest share,
  // so no column is left a sliver (fixed widths plus two more columns once left the wine a letter wide)
  const SHARE = { "c-prod": 2.6, "c-wine": 3, "c-comm": 1.5, "c-vint": .9, "c-reg": 2.2, "c-qty": .8, "c-price": 1.1 };
  const wide = matchMedia("(min-width:701px)"), usual = () => C.every(([c, , d]) => on.includes(c) === !!d);
  // the narrow columns (vintage, bottles, price) are never narrower than their heading in this language, its sort
  // arrow and its filter ▾ (VINTAGE, JAHRGANG …): on a small screen the wider ones give way, not the heading
  const NARROW = ["c-vint", "c-qty", "c-price"];
  const need = th => { const l = th.querySelector("[data-i18n]"); return l ? Math.ceil(l.getBoundingClientRect().width) + 48 : 0; };
  const apply = () => { const tb = $("tbl"); if(!tb) return;
    C.forEach(([c, , d]) => { const s = on.includes(c); tb.classList.toggle("o-" + c, s && !d); tb.classList.toggle("x-" + c, !s && !!d); });
    const ths = [...tb.querySelectorAll("thead th")], col = th => [...th.classList].find(k => SHARE[k]);
    const seen = th => { const o = C.find(x => "c-" + x[0] === col(th)); return !o || on.includes(o[0]); };
    ths.forEach(th => th.style.width = "");
    if(!wide.matches) return;
    const vis = ths.filter(seen), tw = tb.clientWidth;
    if(usual()) return vis.forEach(th => { if(NARROW.includes(col(th)) && th.offsetWidth < need(th)) th.style.width = need(th) + "px"; });
    const sum = vis.reduce((t, th) => t + SHARE[col(th)], 0), w = new Map(vis.map(th => [th, SHARE[col(th)] / sum * tw]));
    let fixed = 0; vis.forEach(th => { if(NARROW.includes(col(th))){ w.set(th, Math.max(w.get(th), need(th))); fixed += w.get(th); } });
    const flex = vis.filter(th => !NARROW.includes(col(th))), fsum = flex.reduce((t, th) => t + w.get(th), 0), k = fsum ? Math.max(0, tw - fixed) / fsum : 1;
    flex.forEach(th => w.set(th, w.get(th) * k));
    ths.forEach(th => th.style.width = seen(th) ? (100 * w.get(th) / tw).toFixed(2) + "%" : "0"); };
  let raf = 0; addEventListener("resize", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(apply); });
  wide.addEventListener("change", apply);
  apply();
  const sel = $("selBtn"); if(!sel) return;
  sel.insertAdjacentHTML("beforebegin", `<button type="button" class="clearbtn show" id="colBtn" aria-haspopup="true" aria-expanded="false"></button>`);
  document.body.insertAdjacentHTML("beforeend", `<div id="colPop" role="group" hidden></div>`);
  const btn = $("colBtn"), pop = $("colPop"), label = () => { btn.textContent = word("Columns") + " ▾"; pop.setAttribute("aria-label", word("Columns")); };
  label();
  const close = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", e => {
    e.stopPropagation(); if(!pop.hidden) return close(); label();
    pop.innerHTML = C.map(([c, n]) => `<label><input type="checkbox" data-c="${c}"${on.includes(c) ? " checked" : ""}> ${esc(word(n))}</label>`).join("");
    const r = btn.getBoundingClientRect(); pop.style.top = (r.bottom + 4) + "px"; pop.style.left = Math.min(r.left, innerWidth - 190) + "px";
    pop.hidden = false; btn.setAttribute("aria-expanded", "true"); pop.querySelector("input").focus();
  });
  pop.addEventListener("change", e => { const c = e.target.dataset.c; if(!c) return;
    on = on.filter(x => x !== c).concat(e.target.checked ? [c] : []); try{ localStorage.setItem(key(), JSON.stringify(on)); }catch(_){}
    apply(); });
  document.addEventListener("click", e => { if(!pop.hidden && !pop.contains(e.target) && e.target !== btn) close(); });
  document.addEventListener("keydown", e => { if(e.key === "Escape" && !pop.hidden){ close(); btn.focus(); } });
  addEventListener("scroll", () => pop.hidden || close(), { passive: true });
  new MutationObserver(() => { label(); requestAnimationFrame(apply); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); // a new language
})();
/* Filters in the headings, on a computer, as in a spreadsheet: ▾ beside a heading lists that column's values with a
   tick each (and how many wines have it); untick what you don't want to see, or search the list first. The price takes
   a from–to instead. A heading with a filter on is marked; Clear filters clears them too. Kept until cleared or the
   page is left. app.js asks COLF(wine) for each wine as it filters the list. */
(()=>{
  const W = { da: { "Filter {0}": "Filtrér {0}", "Search the list": "Søg i listen", "Select all": "Vælg alle", "(Blank)": "(Tom)", "From": "Fra", "To": "Til", "Clear this filter": "Ryd dette filter" },
    fr: { "Filter {0}": "Filtrer {0}", "Search the list": "Chercher dans la liste", "Select all": "Tout sélectionner", "(Blank)": "(Vide)", "From": "De", "To": "À", "Clear this filter": "Effacer ce filtre" },
    de: { "Filter {0}": "{0} filtern", "Search the list": "Liste durchsuchen", "Select all": "Alle auswählen", "(Blank)": "(Leer)", "From": "Von", "To": "Bis", "Clear this filter": "Diesen Filter löschen" } };
  const word = (s, a) => ((W[window.I18N && I18N.lang] || {})[s] || s).replace("{0}", a == null ? "" : a);
  const tb = $("tbl"); if(!tb) return;
  // the value a wine shows in each column ("" for none); the price is a range, the rest lists of values
  const VAL = { producer: w => w.producer || "", name: w => w.name || "", commune: w => w.commune || "", vintage: w => String(w.vintage || ""),
    region: w => w.region || "", left: w => String(state.status === "drunk" ? w.drunk : w.left) };
  const F = {}; // key → Set of values hidden; price → [from, to]
  const on = k => k === "price" ? !!(F.price && (F.price[0] !== "" || F.price[1] !== "")) : !!(F[k] && F[k].size);
  window.COLF = w => {
    for(const k in VAL) if(F[k] && F[k].size && F[k].has(VAL[k](w))) return false;
    if(on("price")){ const p = Number(w.price) || 0, [a, b] = F.price; if((a !== "" && p < a) || (b !== "" && p > b)) return false; }
    return true;
  };
  const any = () => Object.keys(F).some(on);
  document.head.insertAdjacentHTML("beforeend", `<style>#tbl .cf{display:none}
@media(min-width:701px){#tbl thead th{padding-right:24px} /* at each heading's right edge, as in a spreadsheet: a click on the heading itself still sorts */
#tbl .cf{display:block;position:absolute;right:3px;top:50%;transform:translateY(-50%);border:0;background:none;color:var(--muted);cursor:pointer;font-size:.85em;padding:.2em .35em;line-height:1;letter-spacing:0}
#tbl .cf:hover,#tbl .cf:focus-visible{color:var(--ink)} #tbl .cf.on{color:#fff;background:var(--accent)}
#cfPop:not([hidden]){display:block;position:fixed;z-index:60;background:var(--bg);border:1px solid var(--ink);padding:10px 12px;width:250px;max-height:min(420px,70vh);overflow:auto;font-size:14px}
#cfPop input[type=search],#cfPop input[type=number]{width:100%;box-sizing:border-box;margin:0 0 6px}
#cfPop label{display:flex;gap:8px;align-items:baseline;padding:3px 0;cursor:pointer} #cfPop label small{margin-left:auto;color:var(--muted)}
#cfPop .cfall{border-bottom:1px solid var(--line);margin-bottom:4px;padding-bottom:6px} #cfPop .cfr{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#cfPop .cfclr{margin-top:8px;border:0;background:none;color:var(--accent);cursor:pointer;padding:0;text-decoration:underline}}
@media(min-width:701px) and (max-width:820px){#tbl thead th{position:relative}} /* (wider, they're sticky: that places it too) */
#cfPop{display:none}</style>`);
  const heads = () => [...tb.querySelectorAll("thead th[data-k]")].filter(th => th.dataset.k in VAL || th.dataset.k === "price");
  heads().forEach(th => th.insertAdjacentHTML("beforeend", `<button type="button" class="cf" data-cf="${th.dataset.k}" aria-haspopup="true" aria-expanded="false">▾</button>`));
  document.body.insertAdjacentHTML("beforeend", `<div id="cfPop" role="dialog" hidden></div>`);
  const pop = $("cfPop"); let cur = null;
  const mark = () => { tb.querySelectorAll(".cf").forEach(b => { const k = b.dataset.cf, th = b.closest("th"), n = th.querySelector("[data-i18n]").textContent.trim();
    b.classList.toggle("on", on(k)); b.setAttribute("aria-label", word("Filter {0}", n)); b.title = word("Filter {0}", n); });
    if(any()) $("clear").classList.add("show"); };
  // every redraw of the list (a search, a sort, another filter) keeps Clear filters showing while one of these is on
  const rt = window.renderTable; window.renderTable = function(){ const r = rt.apply(this, arguments); mark(); return r; };
  const redraw = () => renderTable();
  const close = () => { if(!cur) return; const b = tb.querySelector(`.cf[data-cf="${cur}"]`); b && b.setAttribute("aria-expanded", "false"); pop.hidden = true; cur = null; };
  // the values to offer: of the wines the In cellar / All / Enjoyed choice shows, with how many have each
  const values = k => { const n = new Map();
    WINES.forEach(w => { if((state.status === "cellar" && w.left === 0) || (state.status === "drunk" && w.drunk === 0)) return; const v = VAL[k](w); n.set(v, (n.get(v) || 0) + 1); });
    (F[k] || new Set()).forEach(v => n.has(v) || n.set(v, 0)); // a hidden value stays listed, to tick back
    const num = k === "vintage" || k === "left";
    return [...n].sort((a, b) => (a[0] === "") - (b[0] === "") || (num ? (Number(a[0]) || 0) - (Number(b[0]) || 0) : a[0].localeCompare(b[0]))); };
  function open(k, btn){
    cur = k; btn.setAttribute("aria-expanded", "true"); pop.setAttribute("aria-label", btn.getAttribute("aria-label"));
    if(k === "price"){ const [a, b] = F.price || ["", ""];
      pop.innerHTML = `<div class="cfr"><label style="display:block">${esc(word("From"))}<input type="number" min="0" step="any" data-pr="0" value="${a}"></label>
        <label style="display:block">${esc(word("To"))}<input type="number" min="0" step="any" data-pr="1" value="${b}"></label></div>
        <button type="button" class="cfclr">${esc(word("Clear this filter"))}</button>`;
    } else {
      const hid = F[k] || new Set(), list = values(k);
      pop.innerHTML = `<input type="search" data-cfq placeholder="${esc(word("Search the list"))}" aria-label="${esc(word("Search the list"))}">
        <label class="cfall"><input type="checkbox" data-cfall${hid.size ? "" : " checked"}> ${esc(word("Select all"))}</label>
        <div data-cfl>${list.map(([v, n]) => `<label><input type="checkbox" data-v="${esc(v)}"${hid.has(v) ? "" : " checked"}> <span>${esc(v || word("(Blank)"))}</span><small>${n}</small></label>`).join("")}</div>
        <button type="button" class="cfclr">${esc(word("Clear this filter"))}</button>`;
    }
    const r = btn.getBoundingClientRect(); pop.style.top = (r.bottom + 4) + "px"; pop.style.left = Math.max(8, Math.min(r.right - 250, innerWidth - 266)) + "px";
    pop.hidden = false; (pop.querySelector("input") || pop).focus();
  }
  tb.querySelector("thead").addEventListener("click", e => { const b = e.target.closest(".cf"); if(!b) return;
    e.stopPropagation(); e.preventDefault(); // not the heading's sort
    const k = b.dataset.cf; if(cur === k) return close(); close(); open(k, b); }, true);
  pop.addEventListener("input", e => {
    const t = e.target;
    if(t.dataset.pr != null){ F.price = F.price || ["", ""]; F.price[+t.dataset.pr] = t.value === "" ? "" : Number(t.value); return redraw(); }
    if(t.hasAttribute("data-cfq")){ const q = t.value.trim().toLowerCase(); pop.querySelectorAll("[data-cfl] label").forEach(l => l.hidden = !!q && !l.textContent.toLowerCase().includes(q)); }
  });
  pop.addEventListener("change", e => {
    const t = e.target, k = cur; if(!k || k === "price" || t.type !== "checkbox") return;
    const hid = F[k] = F[k] || new Set();
    if(t.hasAttribute("data-cfall")){ // the ones the search shows, or all
      pop.querySelectorAll("[data-cfl] label:not([hidden]) input").forEach(i => { i.checked = t.checked; t.checked ? hid.delete(i.dataset.v) : hid.add(i.dataset.v); });
    } else { t.checked ? hid.delete(t.dataset.v) : hid.add(t.dataset.v); pop.querySelector("[data-cfall]").checked = !hid.size; }
    redraw();
  });
  pop.addEventListener("click", e => { if(!e.target.classList.contains("cfclr")) return; delete F[cur]; const b = tb.querySelector(`.cf[data-cf="${cur}"]`); close(); redraw(); b && b.focus(); });
  document.addEventListener("click", e => { if(cur && !pop.contains(e.target) && !e.target.closest(".cf")) close(); });
  document.addEventListener("keydown", e => { if(e.key === "Escape" && cur){ const b = tb.querySelector(`.cf[data-cf="${cur}"]`); close(); b && b.focus(); } });
  addEventListener("scroll", () => cur && close(), { passive: true });
  $("clear").addEventListener("click", () => { for(const k in F) delete F[k]; close(); redraw(); });
  new MutationObserver(mark).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  mark();
})();
/* The cellar's map, more of it: colour it by bottles, by what they cost or by what's ready to drink now (app.js asks
   window.MAPM what a wine counts); open it larger, in a sheet of its own; and a region with an atlas of its own offers
   it ("Open Mosel in the atlas ↗"), as Burgundy always did. */
(()=>{
  const fold = $("mapFold"); if(!fold) return;
  const W = { da: { "Bottles": "Flasker", "Value": "Værdi", "Ready now": "Klar nu", "Colour by": "Farve efter", "Larger map": "Større kort", "Close": "Luk",
      "Open {0} in the atlas ↗": "Åbn {0} i atlasset ↗", "{0} ready now": "{0} klar nu", "1 bottle ready now": "1 flaske klar nu", "{0} bottles ready now": "{0} flasker klar nu", "Map": "Kort" },
    fr: { "Bottles": "Bouteilles", "Value": "Valeur", "Ready now": "Prêtes", "Colour by": "Couleur selon", "Larger map": "Carte plus grande", "Close": "Fermer",
      "Open {0} in the atlas ↗": "Ouvrir {0} dans l'atlas ↗", "{0} ready now": "{0} prêtes", "1 bottle ready now": "1 bouteille prête", "{0} bottles ready now": "{0} bouteilles prêtes", "Map": "Carte" },
    de: { "Bottles": "Flaschen", "Value": "Wert", "Ready now": "Jetzt trinkreif", "Colour by": "Farbe nach", "Larger map": "Größere Karte", "Close": "Schließen",
      "Open {0} in the atlas ↗": "{0} im Atlas öffnen ↗", "{0} ready now": "{0} trinkreif", "1 bottle ready now": "1 Flasche trinkreif", "{0} bottles ready now": "{0} Flaschen trinkreif", "Map": "Karte" } };
  const word = (s, ...a) => ((W[window.I18N && I18N.lang] || {})[s] || s).replace(/\{(\d)\}/g, (m, i) => a[i] ?? "");
  // the measures: a wine's share, the short label on the map, the longer one in a tip
  const MEAS = {
    bottles: null, // app.js's own: bottles
    value: { v: w => (Number(w.price) || 0) * w.left, f: n => kr(Math.round(n)), p: n => kr(Math.round(n)), t: n => kr(Math.round(n)) },
    ready: { v: w => { const r = w.left > 0 && readiness(w); return r && r.k === "now" ? w.left : 0; },
      f: n => word("{0} ready now", n), p: n => String(n), t: n => n === 1 ? word("1 bottle ready now") : word("{0} bottles ready now", n) },
  };
  let mode = "bottles"; try{ mode = localStorage.getItem("mapBy") || "bottles"; }catch(e){} if(!(mode in MEAS)) mode = "bottles";
  const setMode = m => { mode = m; window.MAPM = MEAS[m]; try{ localStorage.setItem("mapBy", m); }catch(e){} paint(); renderMap(); };
  window.MAPM = MEAS[mode];

  document.head.insertAdjacentHTML("beforeend", `<style>
.mapctl{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:6px 0 8px}
.mapctl .seg{display:inline-flex;border:1px solid var(--line)} .mapctl .seg button{border:0;background:none;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer;color:var(--ink)}
.mapctl .seg button[aria-pressed=true]{background:var(--ink);color:var(--bg)} .mapctl .lbl{font-size:12px;color:var(--muted)}
.mapctl .big{margin-left:auto;border:1px solid var(--line);background:none;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer;color:var(--ink)}
#mapbar .maplink{margin-left:auto}
#mapSheet .card{max-width:min(1100px,96vw);width:96vw} #mapSheet #map{max-width:none;max-height:78vh;width:100%}
#mapSheet .mshead{display:flex;align-items:center;gap:10px;margin:0 0 8px} #mapSheet .mshead h2{margin:0;flex:1} #mapSheet .mapctl .big{display:none}
</style>`);
  const ph = fold.querySelector(".ph");
  ph.insertAdjacentHTML("afterend", `<div class="mapctl"><span class="lbl"></span><span class="seg" role="group"></span><button type="button" class="big"></button></div>`);
  const ctl = fold.querySelector(".mapctl");
  function paint(){
    ctl.querySelector(".lbl").textContent = word("Colour by");
    ctl.querySelector(".seg").setAttribute("aria-label", word("Colour by"));
    ctl.querySelector(".seg").innerHTML = [["bottles", "Bottles"], ["value", "Value"], ["ready", "Ready now"]]
      .map(([k, l]) => `<button type="button" data-by="${k}" aria-pressed="${k === mode}">${esc(word(l))}</button>`).join("");
    ctl.querySelector(".big").textContent = "⤢ " + word("Larger map");
    const sh = $("mapSheet"); if(sh){ sh.querySelector("h2").textContent = word("Map"); sh.querySelector(".msclose").textContent = word("Close"); }
  }
  paint();
  ctl.addEventListener("click", e => { const b = e.target.closest("[data-by]"); if(b && b.dataset.by !== mode) setMode(b.dataset.by); else if(e.target.closest(".big")) openBig(); });

  // larger: the map (its bar, controls and drawing) moves into a sheet of its own, and back when it closes
  const parts = () => [ctl, $("mapbar"), $("map")];
  function openBig(){
    let sh = $("mapSheet");
    if(!sh){ document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mapSheet" role="dialog" aria-modal="true"><div class="card"><div class="mshead"><h2></h2><button type="button" class="btn msclose"></button></div><div class="msbody"></div></div></div>`);
      sh = $("mapSheet"); sh.querySelector(".msclose").onclick = closeBig; sh.addEventListener("click", e => { if(e.target === sh) closeBig(); });
      sh.addEventListener("keydown", e => { if(e.key === "Escape") closeBig(); }); }
    const body = sh.querySelector(".msbody"); parts().forEach(x => body.appendChild(x));
    paint(); sh.classList.add("open"); renderMap(); sh.querySelector(".msclose").focus();
  }
  function closeBig(){
    const sh = $("mapSheet"); if(!sh || !sh.classList.contains("open")) return;
    let at = fold.querySelector(".ph"); parts().forEach(x => { at.after(x); at = x; });
    sh.classList.remove("open"); renderMap(); ctl.querySelector(".big").focus();
  }
  // a new language: the controls' words again
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // after each drawing: a region chosen on the map (or drilled into) that has an atlas of its own offers it
  const draw = window.renderMap;
  window.renderMap = function(){ const r = draw.apply(this, arguments); atlasLink(); return r; };
  const sync = window.syncMapActive; window.syncMapActive = function(){ const r = sync.apply(this, arguments); atlasLink(); return r; }; // a region picked in a country
  function atlasLink(){
    const bar = $("mapbar"); if(!bar) return; let a = bar.querySelector(".maplink");
    const reg = MAP_VIEW !== "europe" && MAP_VIEW !== "Bourgogne" ? (MAP_VIEW.startsWith("country:") ? state.region : MAP_VIEW) : "";
    const rg = reg && ATLAS_REGIONS.find(r => r.re.test(reg));
    if(!rg){ if(a) a.remove(); return; }
    if(!a){ bar.insertAdjacentHTML("beforeend", `<a class="btn quiet maplink"></a>`); a = bar.querySelector(".maplink"); }
    a.href = `atlas.html#r=${rg.id}`; a.textContent = word("Open {0} in the atlas ↗", reg);
  }
  renderMap();
})();

// Source / bought at, in the add and edit forms: the places this account's own wines came from, the most used first.
// Built from the open cellar each time one of the fields gets the focus, so it is always the account's own (another
// account on the same device sees only its own), never kept on the device, and emptied when someone logs out.
(()=>{
  document.body.insertAdjacentHTML("beforeend", '<datalist id="srcList"></datalist>');
  const list = $("srcList");
  ["aSource", "iSource"].forEach(id => { const el = $(id); if(el) el.setAttribute("list", "srcList"); });
  const fill = () => { const m = new Map(); WINES.forEach(w => { const s = String(w.source || "").trim(); if(s) m.set(s, (m.get(s) || 0) + 1); });
    list.innerHTML = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => `<option>${esc(s)}</option>`).join(""); };
  document.addEventListener("focusin", e => { if(e.target.id === "aSource" || e.target.id === "iSource") fill(); });
  $("lockBtn").addEventListener("click", () => { list.innerHTML = ""; });
})();

// The Undo bar sits above everything, so a dialog opened while it shows (Export, Import, Tidy…) had it over its own
// buttons for a few seconds. Opening a dialog after the bar came up means the person has moved on: the bar closes.
// A bar raised by something done inside an open dialog stays (it came after the dialog).
(()=>{
  const bar = $("actbar"); if(!bar) return; let shown = 0;
  const n = window.notify; window.notify = function(){ const r = n.apply(this, arguments); shown = Date.now(); return r; };
  new MutationObserver(ms => {
    if(bar.hidden || !shown || Date.now() - shown < 400) return;
    if(ms.some(m => m.target.classList && m.target.classList.contains("modal") && m.target.classList.contains("open") && !/\bopen\b/.test(m.oldValue || ""))) closeNotify();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
})();

// The cellar's value over time, in the value panel (shown by default; with no values set, the curve alone): at the end of each month, the bottles then in the
// cellar at what they cost (and, where you've given them a value, at that too). Rebuilt from the purchase and drink
// dates the cellar keeps: a wine's bottles count from its acquired date, and the drunk ones go at its last drink
// date (earlier drink dates aren't kept), so it's a close estimate, said under it. Wines with no purchase date or no
// price are left out, and counted. Monthly up to three years, then a point a quarter, at most ten years back.
(()=>{
  const W = { da: { "Value over time": "Værdi over tid", "at cost": "til kostpris", "at your values": "efter dine vurderinger", "{0} on 12 months, purchases and drinking left out": "{0} på 12 måneder, køb og drukne flasker holdt ude (pengevægtet)", "{0} over what you paid": "{0} over det, du betalte",
      "Between your valuations the value moves at a steady rate, and after the newest it holds; a wine without one counts at its price.": "Mellem dine vurderinger ændrer værdien sig med en jævn rate, og efter den nyeste står den stille; en vin uden vurdering tæller med sin pris.", "now": "nu",
      "{0} on 12 months": "{0} mod for et år siden, fra købte og drukne flasker", "What the cellar cost, over time": "Hvad kælderen har kostet, over tid", "From purchase and drink dates: a wine's drunk bottles leave at its last drink date.": "Ud fra købs- og drikkedatoer: en vins drukne flasker regnes fra dens seneste drikkedato.",
      "{0} wines without a purchase date or price aren't in it.": "{0} vine uden købsdato eller pris er ikke med.", "1 wine without a purchase date or price isn't in it.": "1 vin uden købsdato eller pris er ikke med." },
    fr: { "Value over time": "Valeur dans le temps", "at cost": "au prix d'achat", "at your values": "selon vos estimations", "{0} on 12 months, purchases and drinking left out": "{0} sur 12 mois, achats et bouteilles bues mis à part (pondéré par les flux)", "{0} over what you paid": "{0} au-dessus de ce que vous avez payé",
      "Between your valuations the value moves at a steady rate, and after the newest it holds; a wine without one counts at its price.": "Entre vos estimations, la valeur évolue à un rythme régulier, et après la plus récente elle reste stable ; un vin sans estimation compte à son prix.", "now": "aujourd'hui",
      "{0} on 12 months": "{0} par rapport à il y a un an, par les bouteilles achetées et bues", "What the cellar cost, over time": "Ce que la cave a coûté, dans le temps", "From purchase and drink dates: a wine's drunk bottles leave at its last drink date.": "D'après les dates d'achat et de dégustation : les bouteilles bues d'un vin sortent à sa dernière date.",
      "{0} wines without a purchase date or price aren't in it.": "{0} vins sans date d'achat ou sans prix n'y sont pas.", "1 wine without a purchase date or price isn't in it.": "1 vin sans date d'achat ou sans prix n'y est pas." },
    de: { "Value over time": "Wert im Zeitverlauf", "at cost": "zum Einkaufspreis", "at your values": "nach Ihren Bewertungen", "{0} on 12 months, purchases and drinking left out": "{0} in 12 Monaten, Käufe und getrunkene Flaschen herausgerechnet (geldgewichtet)", "{0} over what you paid": "{0} über dem, was Sie bezahlt haben",
      "Between your valuations the value moves at a steady rate, and after the newest it holds; a wine without one counts at its price.": "Zwischen Ihren Bewertungen ändert sich der Wert mit gleichmäßiger Rate, nach der neuesten bleibt er stehen; ein Wein ohne Bewertung zählt mit seinem Preis.", "now": "jetzt",
      "{0} on 12 months": "{0} gegenüber vor einem Jahr, durch gekaufte und getrunkene Flaschen", "What the cellar cost, over time": "Was der Keller gekostet hat, im Zeitverlauf", "From purchase and drink dates: a wine's drunk bottles leave at its last drink date.": "Aus Kauf- und Trinkdaten: die getrunkenen Flaschen eines Weins gehen zu seinem letzten Trinkdatum ab.",
      "{0} wines without a purchase date or price aren't in it.": "{0} Weine ohne Kaufdatum oder Preis sind nicht dabei.", "1 wine without a purchase date or price isn't in it.": "1 Wein ohne Kaufdatum oder Preis ist nicht dabei." } };
  // in English too the change says what it is: at cost, it's bottles bought and drunk, never prices rising
  const EN = { "{0} on 12 months": "{0} on a year ago, from bottles bought and drunk" };
  const word = (s, ...a) => ((W[window.I18N && I18N.lang] || {})[s] || EN[s] || s).replace(/\{(\d)\}/g, (m, i) => a[i] ?? "");
  document.head.insertAdjacentHTML("beforeend", `<style>#valTime{margin-top:14px} #valTime h3{font-size:12px;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);margin:0 0 4px;font-weight:600}
#valTime svg{display:block;width:100%;height:auto} #valTime .vt-c{fill:none;stroke:var(--accent);stroke-width:2} #valTime .vt-v{fill:none;stroke:var(--gold,#A87E2F);stroke-width:2;stroke-dasharray:5 4}
#valTime .vt-a{fill:var(--accent);opacity:.08} #valTime text{font-size:10.5px;fill:var(--muted)} #valTime .vt-k{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;margin:4px 0}
#valTime .vt-k b{font-family:var(--serif);font-size:17px} #valTime .vt-k i{display:inline-block;width:14px;height:0;border-top:2px solid var(--accent);margin-right:5px;vertical-align:middle}
#valTime .vt-k i.v{border-top:2px dashed var(--gold,#A87E2F)} #worthPanel.vt-only > .ph, #worthPanel.vt-only #worth, #worthPanel.vt-only > h2{display:none}</style>`);
  const ym = d => d.getFullYear() * 12 + d.getMonth();
  function draw(){
    const panel = $("worthPanel"); if(!panel) return; let box = $("valTime");
    if(!SHOW_PRICES){ if(box) box.hidden = true; return; }
    const own = WINES.filter(w => !isElsewhere(w) && (w.qty || 0) > 0);
    const ok = own.filter(w => w.price > 0 && /^\d{4}-\d\d/.test(String(w.acquired || ""))), skipped = own.length - ok.length;
    if(!ok.length){ if(box) box.hidden = true; return; }
    // no values set (app.js hid the panel): it shows for the curve alone, without the value-against-price words; worked
    // out from the wines, not from the panel, so drawing twice gives the same answer
    const alone = !WINES.some(w => w.left > 0 && w.value != null && w.price); panel.hidden = false; panel.classList.toggle("vt-only", alone);
    const at = s => { const [y, m] = String(s).split("-").map(Number); return y * 12 + m - 1; }, now = ym(new Date());
    const first = Math.max(now - 120, Math.min(...ok.map(w => at(w.acquired)))), span = now - first, step = span > 36 ? 3 : 1;
    const pts = []; for(let t = now; t >= first; t -= step) pts.unshift(t); if(pts[0] !== first && span <= 120) pts.unshift(first);
    // a wine's value at time t (months, fractional): from the price paid on its purchase date through each dated valuation
    // after it, at a steady rate between two (geometric: p·(v/p)^f), held after the newest; an undated value (from
    // before valuations had dates) counts as today's; a wine with none is worth its price
    const atF = s => { const [y, m, d] = String(s).split("-").map(Number); return y * 12 + m - 1 + ((d || 1) - 1) / 30.5; };
    const nowF = atF(todayStr());
    ok.forEach(w => { const a = atF(w.acquired), log = (w.valueLog || []).filter(e => atF(e.d) >= a).map(e => ({ t: atF(e.d), v: e.v }));
      if(!log.length && w.value != null) log.push({ t: Math.max(a, nowF), v: w.value });
      w._anc = log.length ? [{ t: a, v: w.price }].concat(log) : null; });
    const vAt = (w, t) => { const A = w._anc; if(!A) return w.price; if(t <= A[0].t) return A[0].v; const L = A[A.length - 1]; if(t >= L.t) return L.v;
      let k = 0; while(A[k + 1].t < t) k++; const a = A[k], b = A[k + 1], f = (t - a.t) / Math.max(1e-9, b.t - a.t);
      return a.v > 0 && b.v > 0 ? a.v * Math.pow(b.v / a.v, f) : a.v + (b.v - a.v) * f; };
    const hasVal = ok.some(w => w._anc);
    const val = (t, f) => ok.reduce((s, w) => { if(at(w.acquired) > t) return s;
      const gone = w.drunk > 0 && w.drunkDate && at(w.drunkDate) <= t ? w.drunk : 0; return s + f(w) * Math.max(0, (w.qty || 0) - gone); }, 0);
    const C = pts.map(t => val(t, w => w.price)), V = hasVal ? pts.map(t => val(t, w => vAt(w, Math.min(t + 1, nowF)))) : null; // each month at its end
    // the change in value over 12 months with what came in and went out left out (modified Dietz): purchases in at cost,
    // drunk bottles out at their value then, each weighted by the part of the year it was there for
    let dietz = null;
    if(V){ const t0 = nowF - 12, inWin = t => t > t0 && t <= nowF, held = (w, t) => atF(w.acquired) <= t ? Math.max(0, (w.qty || 0) - (w.drunk > 0 && w.drunkDate && atF(w.drunkDate) <= t ? w.drunk : 0)) : 0;
      const Vt = t => ok.reduce((s, w) => s + vAt(w, t) * held(w, t), 0), B = Vt(t0), E = Vt(nowF); let F = 0, Fw = 0;
      ok.forEach(w => { const ta = atF(w.acquired); if(inWin(ta)){ const f = w.price * (w.qty || 0); F += f; Fw += f * (nowF - ta) / 12; }
        if(w.drunk > 0 && w.drunkDate){ const td = atF(w.drunkDate); if(inWin(td)){ const f = -vAt(w, td) * w.drunk; F += f; Fw += f * (nowF - td) / 12; } } });
      if(B + Fw > 0) dietz = (E - B - F) / (B + Fw); }
    const top = Math.max(1, ...C, ...(V || [])), Wd = 600, H = 150, L = 4, R = 4, T = 8, B = 18;
    const x = i => L + (pts.length < 2 ? 0 : i / (pts.length - 1)) * (Wd - L - R), y = v => T + (1 - v / top) * (H - T - B);
    const line = a => a.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
    const lab = t => new Date(Math.floor(t / 12), t % 12, 15).toLocaleDateString(window.I18N ? (I18N.lang === "en" ? "en-GB" : I18N.lang) : "en-GB", { month: "short", year: "numeric" });
    const ago = pts.findIndex(t => t >= now - 12), d12 = ago >= 0 && C[ago] > 0 ? (C[C.length - 1] - C[ago]) / C[ago] : null;
    if(!box){ panel.insertAdjacentHTML("beforeend", '<div id="valTime"></div>'); box = $("valTime"); }
    box.hidden = false;
    box.innerHTML = `<h3>${esc(word(V ? "Value over time" : "What the cellar cost, over time"))}</h3>
      <div class="vt-k"><span><i></i>${esc(word("at cost"))} ${esc(word("now"))} <b>${esc(kr(Math.round(C[C.length - 1])))}</b>${d12 != null ? ` · ${esc(word("{0} on 12 months", (d12 >= 0 ? "+" : "−") + Math.abs(Math.round(d12 * 100)) + " %"))}` : ""}</span>
        ${V ? `<span><i class="v"></i>${esc(word("at your values"))} <b>${esc(kr(Math.round(V[V.length - 1])))}</b> · ${esc(word("{0} over what you paid", (V[V.length - 1] >= C[C.length - 1] ? "+" : "−") + kr(Math.abs(Math.round(V[V.length - 1] - C[C.length - 1])))))}</span>` : ""}
        ${dietz != null ? `<span class="vt-r">${esc(word("{0} on 12 months, purchases and drinking left out", (dietz >= 0 ? "+" : "−") + Math.abs(Math.round(dietz * 1000) / 10).toLocaleString(window.I18N ? (I18N.lang === "en" ? "en-GB" : I18N.lang) : "en-GB") + " %"))}</span>` : ""}</div>
      <svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="${esc(word("Value over time"))}: ${esc(lab(pts[0]))} ${esc(kr(Math.round(C[0])))} → ${esc(lab(now))} ${esc(kr(Math.round(C[C.length - 1])))}">
        <path class="vt-a" d="${line(C)} L${x(pts.length - 1).toFixed(1)} ${H - B} L${x(0).toFixed(1)} ${H - B}Z"/><path class="vt-c" d="${line(C)}"/>${V ? `<path class="vt-v" d="${line(V)}"/>` : ""}
        ${pts.map((t, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(C[i]).toFixed(1)}" r="6" fill="transparent"><title>${esc(lab(t))}: ${esc(kr(Math.round(C[i])))}${V ? " · " + esc(kr(Math.round(V[i]))) : ""}</title></circle>`).join("")}
        <text x="${L}" y="${H - 4}">${esc(lab(pts[0]))}</text><text x="${Wd - R}" y="${H - 4}" text-anchor="end">${esc(lab(now))}</text></svg>
      <p class="ph">${esc(word("From purchase and drink dates: a wine's drunk bottles leave at its last drink date."))}${V ? " " + esc(word("Between your valuations the value moves at a steady rate, and after the newest it holds; a wine without one counts at its price.")) : ""}${skipped ? " " + esc(skipped === 1 ? word("1 wine without a purchase date or price isn't in it.") : word("{0} wines without a purchase date or price aren't in it.", fmt(skipped))) : ""}</p>`;
  }
  const ro = window.renderOverview; window.renderOverview = function(){ const r = ro.apply(this, arguments); draw(); return r; };
  draw();
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
/* ---------- the journal: every entry the same size, so a long review doesn't stretch its whole row. The note shows as many
   whole lines as there's room for, and "Show more" opens that entry alone; the others keep their size ---------- */
(() => {
  const OPEN = new Set(), list = $("jList"); // the entries opened, while the page is
  document.head.insertAdjacentHTML("beforeend", `<style>#jList{align-items:start} #jList .jentry{position:relative}
#jList .jentry:not(.open) :is(.jwine,.jmeta,.jfood){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden} #jList .jentry:not(.open) .jwine{-webkit-line-clamp:2}
#jList .jentry:not(.open) .jnote{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
#jList .jmore{display:block;border:0;background:none;color:var(--accent);font:600 13px/20px var(--sans,system-ui);padding:6px 0 4px;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line);text-decoration-thickness:1.5px;text-underline-offset:5px} #jList .jmore:hover{text-decoration-color:currentColor}
@media(pointer:coarse){#jList .jmore{padding:12px 0}}
@media(min-width:701px){#jList .jentry{min-height:272px;box-sizing:border-box} #jList .jentry:not(.open){height:272px;overflow:hidden} #jList .jentry:not(.open) .jphoto{position:absolute;right:2px;bottom:14px;width:84px;height:84px;margin:0} #jList .jentry:not(.open):has(.jphoto) .jnote{padding-right:100px}}</style>`);
  function fit(){
    if(!list.offsetWidth) return; // not on screen: when it is, the observer calls
    const wide = innerWidth > 700;
    list.querySelectorAll(".jentry").forEach(e => {
      const row = Number(e.querySelector(".jedit").dataset.row), note = e.querySelector(".jnote"), open = OPEN.has(row); let b = e.querySelector(".jmore");
      e.classList.toggle("open", open); if(b) b.hidden = true; if(!note) return;
      note.style.webkitLineClamp = "";
      const lh = parseFloat(getComputedStyle(note).lineHeight) || 24, room = wide ? e.getBoundingClientRect().bottom - 14 - note.getBoundingClientRect().top : lh * 6 + 1;
      const long = open || note.scrollHeight > Math.floor(room / lh) * lh + 2; if(!long) return;
      if(!open) note.style.webkitLineClamp = Math.max(1, Math.floor((wide ? room - 30 : room) / lh));
      if(!b){ b = document.createElement("button"); b.type = "button"; b.className = "jmore"; note.after(b); b.onclick = () => { OPEN.has(row) ? OPEN.delete(row) : OPEN.add(row); fit(); if(!OPEN.has(row)) e.scrollIntoView({block:"nearest"}); }; }
      b.hidden = false; b.textContent = tr(open ? "Show less" : "Show more"); b.setAttribute("aria-expanded", String(open));
    });
  }
  const rj = window.renderJournal; window.renderJournal = function(){ const r = rj.apply(this, arguments); fit(); return r; };
  let w = 0; new ResizeObserver(() => { if(list.offsetWidth !== w){ w = list.offsetWidth; fit(); } }).observe(list);
  if(document.fonts) document.fonts.ready.then(fit);
  fit();
})();
/* ---------- Enjoyed on a phone: the figures in full rows (the producer on a line of its own) and the wines sooner ---------- */
document.head.insertAdjacentHTML("beforeend", `<style>@media(max-width:900px){#eKpis .wide{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;border-right:0;padding-left:0} #eKpis .wide .lbl{flex-basis:100%} #eKpis .wide .val{font-size:19px} #eKpis .kpi:nth-child(odd):nth-last-child(2){grid-column:1/-1;border-right:0}}
@media(max-width:700px){#pageEnjoyed:has(#eKpis .wide) > .ph{display:none} #pageEnjoyed .cellar-layout{row-gap:2px} #eKpis{margin-bottom:10px}}</style>`);
