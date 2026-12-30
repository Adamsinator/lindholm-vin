// The sommelier's chat panel: what it loads, what it's told about the cellar, and the conversation. Fetched by app.js
// (sommUi) the first time the sommelier opens, so the cellar doesn't wait for it; uses app.js's own SOMM, WINES, tr, $…
"use strict";
// only what isn't there yet (the atlas texts follow the language picker)
function sommLoad(){
  const lang = (window.I18N && I18N.lang) || "en";
  if(SOMM.ready && SOMM.lang === lang) return SOMM.ready;
  const need = [];
  if(!window.WINE_KB) need.push("wine-kb.js?v=2");
  if(!window.SOMM_DATA) need.push("sommelier-data.js?v=9");
  if(!window.SOMM_WORLD) need.push("sommelier-world.js?v=3");
  if(!window.SOMMELIER) need.push("sommelier-evening.js?v=1", "sommelier-query.js?v=1", "sommelier-chat.js?v=1", "sommelier-report.js?v=1", "sommelier.js?v=18");
  if(!window.TIDY) need.push("tidy.js?v=5");
  if(!window.BURG_VINTAGES) need.push("burgundy-vintages.js?v=6");
  if(["da","fr","de"].includes(lang) && !(window.BURG_I18N && BURG_I18N[lang])) need.push(`burgundy-i18n-${lang}.js?v=${lang==="de"?2:7}`);
  SOMM.lang = lang;
  return SOMM.ready = need.reduce((pr, src) => pr.then(() => loadJS(src)), Promise.resolve()).catch(e => { SOMM.ready = null; throw e; });
}
function sommCtx(){
  const lang = (window.I18N && I18N.lang) || "en";
  const sp = STG_TXT ? stgInfo() : null;
  const wines = sp && sp.at.size ? WINES.map(w => { const t = w.left > 0 && stgWhere(w.row, 4, true); return t ? {...w, location: t + (w.location && w.location !== t ? " · " + w.location : "")} : w; }) : WINES;
  return {lang, wines, storage: sp ? { zones: sp.zones, out: sp.out.map(o => ({ w: o.w, n: o.n })), placed: sp.placed, at: row => stgWhere(row, 4) } : null, burg:window.BURG, vint:window.BURG_VINTAGES, burgI18n:(window.BURG_I18N||{})[lang] || null,
    readiness, window:drinkWindow, prev:SOMM.prev || "", hist:SOMM.hist || [], offer:SOMM.offer || "", picked:!!SOMM.picked, crit:SOMM.crit || null, lastLead:SOMM.lastLead || "",
    odd:w => window.TIDY && TIDY.odd ? TIDY.odd(w, window.BURG_MATCH) : null, journal:JENTRIES || [], notes:Object.fromEntries(Object.entries(typeof PRODUCER_NOTES==="undefined"?{}:PRODUCER_NOTES).map(([k,v])=>[k,[v[0],noteText(v[1])]]))};
}
function sommSay(html, who){
  const d = document.createElement("div"); d.className = who === "q" ? "sm-q" : "sm-a";
  if(who === "q") d.textContent = html; else d.innerHTML = html; // the answer is built escaped by sommelier.js
  $("sommLog").appendChild(d); sommShow(d);
  return d;
}
// bring a message into view: a long one from its top (read from its first line, not scrolled past), a short one whole
function sommShow(el){
  const log = $("sommLog"), top = el.offsetTop - 10;
  log.scrollTop = el.offsetHeight > log.clientHeight - 20 ? top : Math.max(log.scrollTop, el.offsetTop + el.offsetHeight - log.clientHeight + 10);
}
function sommChips(list){
  $("sommChips").innerHTML = (list || []).map(c => `<button type="button">${esc(c)}</button>`).join("");
}
// The sommelier takes a moment, as a person would: "Thinking…" for about two seconds (a little longer for a long
// answer), then the answer, shown from the question down. One question at a time.
const SOMM_THINK = [1500, 2300];
async function sommAsk(q){
  q = String(q || "").trim(); if(!q || SOMM.busy) return;
  SOMM.busy = true; const asked = sommSay(q, "q"); $("sommQ").value = ""; hit("sommelier");
  const think = document.createElement("div"); think.className = "sm-a sm-think";
  think.innerHTML = `<span>${esc(tr("Thinking"))}</span><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>`;
  $("sommLog").appendChild(think); sommShow(think);
  const t0 = Date.now();
  try{
    await sommLoad();
    SOMM.turn = (SOMM.turn || 0) + 1;
    const r = SOMMELIER.chat ? SOMMELIER.chat(q, Object.assign(sommCtx(), {turn:SOMM.turn})) : SOMMELIER.answer(q, sommCtx());
    const wait = Math.min(SOMM_THINK[1], SOMM_THINK[0] + r.html.length / 4) - (Date.now() - t0);
    if(wait > 0) await new Promise(res => setTimeout(res, wait));
    // what the chat remembers: the last few questions and what they were about, and an offer "yes" can take up
    SOMM.prev = r.asked || q; SOMM.offer = r.offer || ""; SOMM.picked = !!r.picked;
    // a pick can be narrowed by the next message; a question about it (how cold, how long) or one not understood in between doesn't end that
    SOMM.crit = r.crit || (["serve", "age", "unknown", "talk", "term"].includes(r.kind) ? SOMM.crit : null); SOMM.lastLead = r.lead || "";
    SOMM.hist = (SOMM.hist || []).concat({asked:r.asked || q, subject:r.subject || ""}).slice(-6);
    think.remove();
    const ans = sommSay(r.html); sommChips([]); // once you're talking, no suggestions under the answers
    // question and answer together if they fit; otherwise from the question down
    const log = $("sommLog"), span = ans.offsetTop + ans.offsetHeight - asked.offsetTop;
    log.scrollTop = span > log.clientHeight - 20 ? asked.offsetTop - 10 : ans.offsetTop + ans.offsetHeight - log.clientHeight + 12;
  }catch(err){ think.remove(); sommSay(esc(tr("The sommelier couldn't load ({0}). Check your connection and try again.", errText(err)))); }
  finally{ SOMM.busy = false; }
}
// the first time it opens: a status line while its notes come, not an answer: gone before the greeting
async function sommGreet(wait){
  await sommLoad(); wait.remove(); const r = SOMMELIER.answer("", sommCtx()); sommSay(r.html); sommChips(r.chips);
}
