// The "Share a list" dialog. Loaded by app.js once the cellar is on screen (TOOLS_JS), as only a tap needs it; uses
// app.js's own api, WINES, SHOWN, tr, $…
"use strict";
/* ---------- share a list (share-crypto.js seals it here; share.html opens it with the key in the link) ---------- */
const LS_KEY = () => "vinShares:" + String(cfg.user||"").toLowerCase();
const lsMine = () => { try{ return JSON.parse(localStorage.getItem(LS_KEY())||"[]"); }catch(e){ return []; } };
const lsSave = a => { try{ localStorage.setItem(LS_KEY(), JSON.stringify(a)); }catch(e){} };
const lsUrl = s => new URL("share.html#" + s.id + "." + s.key, location.href).href;
const lsWines = () => ($("lsScope").value==="all" ? WINES : SHOWN).filter(w=>w.left>0);
function lsCount(){ const w = lsWines(); $("lsCount").textContent = nWines(w.length) + ", " + nBottles(w.reduce((s,x)=>s+x.left,0)); $("lsGo").disabled = !w.length; }
// the lists this browser made carry their key, so their link can be copied again; one made on another device, or
// before logging out (which forgets the keys), can only be withdrawn. server: the live ones, as sharelist gives them
function lsRender(server){
  const now = Date.now(); let mine = lsMine().filter(s=>s.expires > now);
  if(server) mine = mine.filter(s=>server.some(x=>x.id===s.id)); // withdrawn elsewhere, or gone with a pruning
  lsSave(mine);
  const rows = mine.concat((server||[]).filter(x=>!mine.some(s=>s.id===x.id)).map(x=>({id:x.id, created:x.created, expires:x.expires, count:x.wines})));
  $("lsListH").hidden = !rows.length;
  $("lsList").innerHTML = rows.sort((a,b)=>b.created-a.created).map(s=>`<li><span>${esc(window.BIZ && BIZ.cardShare() && BIZ.cardShare().id===s.id ? tr("The wine card online (its QR code)") : s.key ? (s.title||tr("A shared wine list")) : tr("A list shared from another device"))}<small>${esc(nWines(s.count))} · ${esc(tr("open until {0}", new Date(s.expires).toLocaleDateString()))}</small></span>`
    +`<span class="btns">${s.key ? `<button type="button" class="btn quiet" data-copy="${esc(s.id)}">${esc(tr("Copy link"))}</button>` : ""}<button type="button" class="btn quiet" data-del="${esc(s.id)}">${esc(tr("Withdraw"))}</button></span></li>`).join("");
}
async function lsCopy(text){
  try{ await navigator.clipboard.writeText(text); toast(tr("Link copied")); }
  catch(e){ $("lsLink").select(); toast(tr("Select the link and copy it")); }
}
async function lsOpen(){
  $("lsErr").textContent = ""; $("lsOut").hidden = true;
  if(!$("lsName").value || $("lsName").dataset.u !== cfg.user){ $("lsName").value = tr("Wines from {0}'s cellar", cfg.user||""); $("lsName").dataset.u = cfg.user; }
  lsCount(); lsRender(); $("lsModal").classList.add("open"); $("lsName").focus();
  try{ const r = await api({action:"sharelist"}); lsRender(r.shares||[]); }catch(e){}
}
$("lsScope").addEventListener("change", lsCount);
$("lsForm").addEventListener("submit", async e=>{
  e.preventDefault(); const btn = $("lsGo"); btn.disabled = true; $("lsErr").textContent = "";
  try{
    if(!window.SHARE_CRYPTO || !window.crypto || !crypto.subtle) throw new Error("old-browser");
    const notes = $("lsNotes").checked, prices = $("lsPrices").checked, title = $("lsName").value.trim().slice(0,80);
    const list = lsWines().map(w=>{ const r = [w.producer, w.name, w.vintage, w.commune, w.region, w.country, w.classification, w.style, w.left, w.drinkFrom, w.drinkTo];
      if(notes || prices) r.push(notes ? w.note : ""); if(prices) r.push(w.price); return r; });
    const sealed = await SHARE_CRYPTO.seal({v:1, t:title, by:cfg.user||"", at:Date.now(), w:list});
    const r = await api({action:"shareput", blob:sealed.blob, days:Number($("lsDays").value), wines:list.length});
    const s = {id:r.id, key:sealed.key, title, created:r.created, expires:r.expires, count:list.length};
    lsSave([...lsMine(), s]); lsRender(r.shares||[]);
    $("lsLink").value = lsUrl(s); $("lsOut").hidden = false; $("lsSend").hidden = !navigator.share; $("lsLink").select();
    hit("share");
  }catch(err){
    const m = String(err && err.message || err);
    $("lsErr").textContent = m==="too-many-shares" ? tr("You have 20 shared lists open: withdraw one first.")
      : m==="share-too-big" ? tr("The list is too big to share: share fewer wines.")
      : m==="old-browser" ? tr("This browser can't encrypt a shared list.")
      : m==="bad-action" ? tr("Sharing needs the updated Apps Script (version 44): redeploy Code.gs.") : tr("Could not share: {0}", m);
    if(AUTH_ERRORS.has(m)) showGate(authMsg(m));
  }
  btn.disabled = false;
});
$("lsCopy").addEventListener("click", ()=>lsCopy($("lsLink").value));
$("lsSend").addEventListener("click", ()=>{ navigator.share({title:$("lsName").value, url:$("lsLink").value}).catch(()=>{}); });
$("lsList").addEventListener("click", async e=>{
  const c = e.target.closest("[data-copy]"), d = e.target.closest("[data-del]");
  if(c){ const s = lsMine().find(x=>x.id===c.dataset.copy); if(s) lsCopy(lsUrl(s)); }
  if(d){ d.disabled = true;
    try{ const r = await api({action:"sharedel", id:d.dataset.del}); lsSave(lsMine().filter(x=>x.id!==d.dataset.del)); lsRender(r.shares||[]); toast(tr("Withdrawn: the link no longer opens the list")); }
    catch(err){ d.disabled = false; $("lsErr").textContent = tr("Could not withdraw: {0}", String(err && err.message || err)); } }
});
$("lsCancel").addEventListener("click", ()=>$("lsModal").classList.remove("open"));
$("lsModal").addEventListener("click", e=>{ if(e.target===$("lsModal")) $("lsModal").classList.remove("open"); });
window.SHARE_UI = true;
