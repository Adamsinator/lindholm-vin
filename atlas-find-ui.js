// The Wine atlas's search (atlas.js loads this when the box is first used): one box that finds everything the atlas has,
// wherever you are, typos too: countries, regions, villages, vineyards, lieux-dits and the Côte d'Or's owners. The open
// region's come from its own pack, the rest from atlas-index.js and atlas-ldx.js. And the commune a search lands on, lit
// up on the map with a panel of its own. Runs in atlas.js's scope (st, t, esc, norm, fit…).
"use strict";
window.ATLAS_FIND = (() => {
  document.head.insertAdjacentHTML("beforeend", `<style>.gres li.hint{min-height:0;padding:6px 12px 4px;font-size:12px;color:var(--muted);cursor:default;background:none}
.gres li[data-i]{display:grid;grid-template-columns:20px 1fr;column-gap:10px;align-items:center;align-content:center} .gres li svg{grid-row:1/3;width:18px;height:18px;fill:none;stroke:var(--muted);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.gres li b{font-weight:500} .gres li mark{background:none;color:inherit;font-weight:700} #map .cveil{fill:var(--mapbg);fill-opacity:.6} #map .cedge{fill:none;stroke:var(--accent);stroke-width:2.5px;vector-effect:non-scaling-stroke;stroke-linejoin:round}</style>`);
  // an entry: [name, region, id, class, commune, (an MGA's page), (other names)]; the ids that aren't a vineyard's:
  // "c:<country>", "g:<several regions>", "r:<region>", "m:<commune>", "v:<village>" (or "v:<village>|<the commune in
  // it>") and "p:<owner>" (the Côte d'Or's), "l:<i>" a lieu-dit of the open region, "L:<INSEE code>" one of another's
  const KIND = { owner: "Owner", ld: "Lieu-dit", V: "Village", region: "Region", country: "Country", MGA: "MGA", MGAV: "MGA" };
  const kind = e => t(KIND[e[3]] || PTCLASS[e[3]] || CLASS[e[3]] || e[3]);
  const ICON = { country: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3c5 5 5 13 0 18c-5-5-5-13 0-18", region: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14", V: "M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11zM12 12.500a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5",
    owner: "M12 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4 21c0-5 3-7 8-7s8 2 8 7", ld: "M5 5l13-1 2 12-9 4-7-5z", vine: "M9 9a2.500 2.500 0 1 0 0 .1M15 9a2.500 2.500 0 1 0 0 .1M12 14a2.500 2.500 0 1 0 0 .1M12 19a2 2 0 1 0 0 .1M12 6c0-2 1-3 3-4" };
  const placeName = id => (allPlaces().find(r => r.id === id) || {}).name || id;
  // the names people use for a region beside its own; the cellar's words for it (atlas-kw.js) count too
  const ALSO = { cotedor: ["Côte de Nuits", "Côte de Beaune"], toscana: ["Tuscany", "Chianti"], noe: ["Lower Austria"] };
  const RHONE = ["Côte du Rhône", "Côtes du Rhône", "Rhone Valley", "Vallée du Rhône"];
  // what the atlas draws as several maps: its own country's map, framed on them
  const GROUP = { burgundy: ["Burgundy", "fr", ["chablis", "cotedor", "chalonnaise", "maconnais", "beaujolais"], ["Burgundy", "Bourgogne", "Burgund"]], rhone: ["Rhône", "fr", ["rhone", "rhonesud"], RHONE],
    loire: ["Loire", "fr", ["centreloire", "touraine", "anjou"], ["Loire Valley", "Val de Loire"]], piedmont: ["Piedmont", "it", ["barolo", "barbaresco", "roero", "nizza", "dogliani", "gavi", "altopiemonte", "barbera", "moscato"], ["Piedmont", "Piemonte", "Piémont", "Piemont"]] };
  const group = id => GROUP[id] && { name: t(GROUP[id][0]), ids: GROUP[id][2] };
  const VILLAGED = new Set(["EL", "RD", "VS"]); // classes whose commune is a village to go to
  // to compare: folded, "St" as "Saint"
  const N = s => norm(s).replace(/ st(e?) /g, " saint$1 "), key = (r, n, c) => r + N(n) + N(c);

  // everything outside the open region, made once both files are in
  let all = null;
  const home = e => e[1] === "burgundy" ? [e[0], "cotedor", ...e.slice(2)] : e; // the index's older name for the Côte d'Or
  function world() {
    if (all || !window.ATLAS_INDEX || !window.ATLAS_LDX) return all || (window.ATLAS_INDEX || []).map(home);
    const o = ATLAS_INDEX.map(home).concat(ATLAS_PLX.flatMap(e => String(e[2]).startsWith("v:") ? apart(e[0], e[2]) : [e])), seen = new Set(o.map(e => key(e[1], e[0], e[4])));
    // villages: the communes, but those the map has under the same name (an appellation, a commune's vines, a village)
    const named = new Set(o.filter(e => ["V", "AOC", "CM", "MU", "DV"].includes(e[3]) && !(e[3] === "V" && e[4]) || (e[1] === "champagne" && e[0] === e[4])).map(e => e[1] + N(e[0])));
    const village = (r, n) => { const k = r + N(n); if (n && !named.has(k)) named.add(k), o.push([n, r, "m:" + n, "V", "", null, []]); };
    o.slice().forEach(e => { if (VILLAGED.has(e[3])) village(e[1], e[4]); });
    for (const [r, cs] of Object.entries(ATLAS_LDX)) for (const [c, cn, ns] of cs) { village(r, cn);
      for (const n of ns.split("|")) { const k = key(r, n, cn); if (!seen.has(k)) seen.add(k), o.push([n, r, "L:" + c, "ld", cn, null, []]); } }
    return all = o;
  }
  // the Côte d'Or's "Monthélie · Auxey-Duresses · Saint-Romain": each commune by its own name
  function apart(n, id) { const ps = n.split(" · "); if (ps.length < 2) return [[n, "cotedor", id, "V", "", null, []]];
    return ps.map(p => { const c = ((window.ATLAS_LDX || {}).cotedor || []).find(c => (N(c[1]) + " ").startsWith(N(p).trimEnd()  + " ") || N(c[1]).startsWith(N(p).trimEnd())), full = c && c[1].length > p.length ? c[1] : p;
      return [full, "cotedor", id + (c ? "|" + c[1] : ""), "V", "", null, []]; }); }

  function places() {
    const o = [...new Set(allPlaces().map(r => r.country))].map(c => [cname(c), "", "c:" + c, "country", "", null, [COUNTRY[c] || c]]);
    Object.entries(GROUP).forEach(([id, g]) => o.push([t(g[0]), "", "g:" + id, "region", cname(g[1]), null, g[3]]));
    allPlaces().forEach(r => { const g = Object.values(GROUP).find(g => g[2].includes(r.id) && r.id !== "beaujolais");
      const e = [r.name, r.id, "r:" + r.id, "region", cname(r.country), null, (ALSO[r.id] || []).concat(g ? g[3] : [])]; e.sub = !!g; e.kw = ((window.ATLAS_KW || {})[r.id] || []).map(N); o.push(e); });
    return o;
  }
  function mine() { // the open region's own
    const here = st.region.id, P = st.pack, o = [];
    P.climats.filter(c => !c.unnamed).concat(pts()).forEach(c => o.push([shown(c), here, c.id, c.c === "PT" || !c.g ? c.cls : c.c, c.c === "EL" ? c.n : c.app || "", null, c.aka || []]));
    if (P.producers && st.region.ui) Object.entries(P.producers).forEach(([k, n]) => { if (!k.startsWith("x_") && P.climats.some(c => holds(c, k))) o.push([n, here, "p:" + k, "owner", "", null, []]); });
    if (window.ATLAS_CD && st.region.ui) P.villages.forEach(v => o.push(...apart(v.n, "v:" + v.id)));
    // lieux-dits, not those the climats list in the same commune
    if (st.region.ld && window.ATLAS_LDUI && ATLAS_LDUI.loaded()) { const D = ATLAS_LD[here], com = D.meta.communes || {}, seen = new Set(o.map(e => key("", e[0], e[4])));
      D.ld.forEach((l, i) => { const c = com[l[0]] || ""; if (!seen.has(key("", l[1], c))) o.push([l[1], here, "l:" + i, "ld", c, null, []]); }); }
    return o;
  }
  // everything, as it is from where you are (an MGA has a page of its own, and a commune isn't in the pack: both are
  // listed in their own region too); kept until the region or what's loaded changes, so a letter typed is quick
  let kept = null, keptFor = "";
  function entries() {
    const here = st.pack && st.region ? st.region.id : "", w = world(), k = [here, all ? 1 : w.length, !!window.ATLAS_KW, !!(window.ATLAS_LDUI && ATLAS_LDUI.loaded()), window.I18N ? I18N.lang : ""].join();
    if (k !== keptFor) { keptFor = k; words = null; kept = places().concat(here ? mine() : [], w.filter(e => e[1] !== here || e[5] || String(e[2]).startsWith("m:")));
      kept.forEach(e => { e.names ||= [e[0], ...(Array.isArray(e[e.length - 1]) ? e[e.length - 1] : [])].map(N); e.text ||= N(e.names.join(" ") + " " + (e[3] === "region" ? "" : e[4] || "")); }); }
    return kept;
  }

  // how well a name fits (the whole name, its article aside, its start, a word in it, inside a word or run together,
  // else each word in name or commune), then what it is: a country or region, a village, a vineyard or owner, a lieu-dit
  const RANK = { country: 0, region: 0, V: 1, ld: 3 }, rank = e => RANK[e[3]] ?? 2, SMALL = new Set("a d l de du des di del la le les el the of in au aux et and en".split(" "));
  const wordsOf = k => { const w = k.split(" "), big = w.filter(x => !SMALL.has(x) && x.length > 1); return big.length ? big : w; };
  function direct(k, here) {
    const whole = " " + k + " ", ws = wordsOf(k), run = k.replace(/ /g, ""), out = [];
    for (const e of entries()) {
      let m = 9;
      for (const n of e.names) { const x = n === whole || n.replace(/^ (le|la|les|l) /, " ") === whole ? 0 : n.startsWith(" " + k) ? 1 : n.includes(" " + k) ? 2 : k.length > 2 && n.includes(k) ? 3 : 9; if (x < m) m = x; }
      if (m === 9 && e.kw && e.kw.includes(whole)) { out.push([25, e]); continue; }
      if (m === 9 && ws.every(w => e.text.includes(" " + w))) m = 4;
      if (m === 9 && run.length > 4 && rank(e) < 3 && (e.run ||= e.names.map(n => n.replace(/ /g, ""))).some(n => n.startsWith(run))) m = 3;
      if (m < 9) out.push([m * 10 + rank(e) * 2 + (e.sub ? 1 : 0) + (e[1] === here || !e[1] ? 0 : 3) + Math.min(2, e[0].length / 40), e]);
    }
    return out;
  }
  // the edits (a letter wrong, missing, extra or two swapped) between a typed word and a name's word, or its start while
  // it's still being typed (half an edit more); Infinity over the limit
  function edits(a, b, max) {
    if (b.length < a.length - max) return Infinity;
    const n = Math.min(b.length, a.length + max + 1); let p2 = null, p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const r = [i]; let lo = i;
      for (let j = 1; j <= n; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1); if (r[j] < lo) lo = r[j]; }
      if (lo > max) return Infinity; p2 = p; p = r; }
    const full = n === b.length ? p[n] : Infinity, start = Math.min(...p.slice(Math.max(1, a.length - 1))) + .5, d = Math.min(full, start);
    return d > max + .5 ? Infinity : d + (a[0] === b[0] ? 0 : .5);
  }
  let words = null; // every word in every name
  function near(k, here) {
    const ws = wordsOf(k), list = entries(); if (!words) { words = new Set(); list.forEach(e => (e.ws ||= [...new Set(e.text.trim().split(" "))]).forEach(w => words.add(w))); }
    const maps = ws.map(w => { const max = w.length < 4 ? 0 : w.length < 6 ? 1 : w.length < 10 ? 2 : 3, m = new Map(); for (const v of words) { if (/^val(ley|lee)?$/.test(v) && v !== w) continue; const d = v === w ? 0 : v.startsWith(w) ? .1 : max ? edits(w, v, max) : Infinity; if (d < Infinity) m.set(v, d); } return m; });
    if (maps.some(m => !m.size)) return [];
    const out = [];
    for (const e of list) { let D = 0, off = 0;
      for (const m of maps) { let b = Infinity, bw = ""; for (const v of e.ws) { const d = m.get(v); if (d < b) b = d, bw = v; } D += b; if (D === Infinity) break; if (!e.names.some(n => n.includes(" " + bw + " "))) off++; }
      if (D < Infinity) out.push([D * 8 + rank(e) * 3 + off * 6 + (e.sub ? 1 : 0) + Math.min(6, Math.min(...e.names.map(n => n.trim().split(" ").length)) - ws.length + off) + (e[1] === here || !e[1] ? 0 : 1), e, D]); }
    return out;
  }
  const best = l => l.sort((a, b) => a[0] - b[0]).slice(0, 8);
  // the entries for what's typed; .guess when only a likeness was found
  function find(q) {
    const k = N(q).trim(); if (k.length < 2) return [];
    const here = st.pack && st.region ? st.region.id : null, d = best(direct(k, here));
    let o = d.map(x => x[1]);
    // nothing, or only small places with that word in them ("En Pomard"): the likeliest slip first
    if (d.length < 8 && !d.some(x => rank(x[1]) < 3 || x[0] < 10) && k.length > 3) { const l = near(k, here), lo = Math.min(...l.map(x => x[2])), g = best(l.filter(x => !o.includes(x[1]) && (o.length ? x[2] <= 1 && rank(x[1]) < 2 : x[2] <= lo + 1))).map(x => x[1]);
      const guess = !o.length && g.length > 0; o = g.concat(o).slice(0, 8); o.guess = guess; }
    return o;
  }
  // before anything is typed: the open region's villages or first vineyards, and regions to go to
  function suggest() {
    const l = entries(), by = id => l.find(e => e[2] === id), here = st.pack && st.region ? st.region.id : null;
    const own = !here ? [] : here === "cotedor" ? ["gevrey", "vosne", "beaune", "meursault", "puligny"].map(v => by("v:" + v)) : l.filter(e => e[1] === here && !/^[a-zA-Z]:/.test(e[2]) && !e[5]).sort((a, b) => (b[3] === "GC") - (a[3] === "GC")).slice(0, 5);
    return own.concat(["g:burgundy", "r:bordeaux", "r:champagne", "g:rhone", "r:barolo", "r:toscana", "r:mosel", "c:dk"].filter(id => id !== "r:" + here).map(by)).filter(Boolean).slice(0, 8);
  }

  const waiting = () => !window.ATLAS_INDEX || (!window.ATLAS_LDX && !!lazy.ATLAS_LDX) || !!(st.region && st.region.ld && window.ATLAS_LDUI && !ATLAS_LDUI.loaded());
  // the name with what was typed in bold
  const marked = (n, ws) => n.split(/([\p{L}\p{N}]+)/u).map(x => { const f = N(x).trim(), w = f && ws.find(w => f.startsWith(w) && f.length === x.length); return w ? `<mark>${esc(x.slice(0, w.length))}</mark>${esc(x.slice(w.length))}` : esc(x); }).join("");
  function render() {
    const k = N(sBox.value).trim(), none = !k; if (k.length === 1 || (none && document.activeElement !== sBox)) { sHits = []; sAt = -1; return shut(); }
    sHits = none ? suggest() : find(sBox.value); sAt = !none && sHits.length ? 0 : -1;
    const ws = none ? [] : wordsOf(k), hint = s => `<li class="hint" role="option" aria-disabled="true">${esc(t(s))}</li>`;
    sList.innerHTML = sHits.length ? (none ? hint("Suggestions") : sHits.guess ? hint("Did you mean:") : "") + sHits.map((e, i) => `<li role="option" id="gr${i}" data-i="${i}" aria-selected="${i === sAt}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[e[3]] || ICON.vine}"/></svg><b>${marked(e[0], ws)}</b><small>${esc([!e[1] || e[3] === "region" || e[1] === (st.region && st.region.id) ? "" : placeName(e[1]), kind(e), e[4]].filter(Boolean).join(" · "))}</small></li>`).join("")
      : `<li class="none" role="option" aria-disabled="true">${esc(t(waiting() ? "Searching…" : "Nothing by that name in the atlas."))}</li>`;
    sList.hidden = false; sBox.setAttribute("aria-expanded", "true"); sBox.setAttribute("aria-activedescendant", sAt >= 0 ? "gr" + sAt : "");
  }
  const shut = () => { sList.hidden = true; sBox.setAttribute("aria-expanded", "false"); };

  function go(e) {
    shut(); sBox.value = ""; sBox.blur();
    if (e[5]) return void (location.href = `v/${window.I18N ? I18N.lang : "en"}/${e[5]}.html`); // an MGA: its page (the Barolo map is by commune)
    const id = String(e[2]), [, p, v] = id.match(/^([a-zA-Z]):(.*)$/) || [], u = encodeURIComponent, [vid, com] = (v || "").split("|");
    if (p === "c") return void (location.hash = "#c=" + v);
    if (p === "g") return void (location.hash = `#c=${GROUP[v][1]}&g=${v}`);
    if (p === "r") { if (st.pack && st.region.id === v) { select(null); return void fit(st.home); } return goTo(v); }
    if (st.pack && st.region && e[1] === st.region.id) { if (p === "v") { ATLAS_CD.selectVillage(vid, !com); return com ? commune(com) : undefined; }
      return p === "p" ? setProd(v) : p === "l" ? ATLAS_LDUI.pick(+v, true) : p === "m" ? commune(v) : select(id, true); }
    location.hash = `#r=${e[1]}&` + (p === "L" ? `l=${u(e[0])}&lc=${v}` : p === "v" ? `v=${vid}` + (com ? "&m=" + u(com) : "") : p ? `${p}=${u(v)}` : "c=" + u(id));
  }

  /* ---------- a commune on the map: lit up, the rest under a veil, its vineyards and lieux-dits in the panel ---------- */
  const inCom = (c, n) => c.app === n && c.g, ldOf = n => window.ATLAS_LDUI && ATLAS_LDUI.loaded() ? ATLAS_LD[st.region.id].ld.map((l, i) => [l, i]).filter(([l]) => ATLAS_LD[st.region.id].meta.communes[l[0]] === n) : [];
  const shape = () => { if (st.place) return st.pack.climats.filter(c => inCom(c, st.place)).flatMap(c => c.g).concat(ldOf(st.place).map(([l]) => [l._r]));
    if (st.vsel && window.ATLAS_CD) { const v = st.pack.villages.find(v => v.id === st.vsel); return (v && v.g || []).concat(st.pack.climats.filter(c => c.v === st.vsel).flatMap(c => c.g)); } return []; };
  // one line round it all: the shapes on a grid, the roads and gaps between them closed, the village inside filled and
  // specks left out, then its edge, smoothed. (Not an SVG mask over the shapes: Safari draws that as a blur.)
  function around(g) {
    const [x0, y0, x1, y1] = bbOf(g), c = Math.max(4, Math.max(x1 - x0, y1 - y0) / 360), r = Math.ceil(50 / c), ox = x0 - (r + 2) * c, oy = y0 - (r + 2) * c, w = Math.ceil((x1 - ox) / c) + r + 3, h = Math.ceil((y1 - oy) / c) + r + 3;
    let m = new Uint8Array(w * h);
    for (const [p] of g) { const b = bbOf([[p]]), j0 = Math.floor((b[1] - oy) / c), j1 = Math.ceil((b[3] - oy) / c);
      for (let j = j0; j <= j1; j++) { const y = oy + (j + .5) * c, xs = []; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const [ax, ay] = p[i], [bx, by] = p[k]; if ((ay > y) !== (by > y)) xs.push((bx - ax) * (y - ay) / (by - ay) + ax); }
        xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let q = Math.max(0, Math.ceil((xs[i] - ox) / c - .5)); q < w && ox + (q + .5) * c <= xs[i + 1]; q++) m[j * w + q] = 1; } }
    // v spread r cells each way (1 to widen, 0 to narrow again), rows then columns
    const spread = v => { for (const [n, len, at] of [[h, w, (i, j) => i * w + j], [w, h, (i, j) => j * w + i]]) { const o = m.slice(); for (let i = 0; i < n; i++) { let last = -1e9; for (let j = 0; j < len; j++) { if (m[at(i, j)] === v) last = j; if (j - last <= r) o[at(i, j)] = v; }
      last = 1e9; for (let j = len - 1; j >= 0; j--) { if (m[at(i, j)] === v) last = j; if (last - j <= r) o[at(i, j)] = v; } } m = o; } };
    spread(1); spread(0);
    const flood = (s, from, to) => { let n = 0; const q = [s]; m[s] = to; while (q.length) { const i = q.pop(); n++; for (const k of [i - 1, i + 1, i - w, i + w]) if (k >= 0 && k < m.length && m[k] === from) m[k] = to, q.push(k); } return n; };
    flood(0, 0, 2); for (let i = 0; i < m.length; i++) m[i] = m[i] === 2 ? 0 : 1; // what the outside doesn't reach is inside
    const parts = []; for (let i = 0; i < m.length; i++) if (m[i] === 1) parts.push([flood(i, 1, parts.length + 3), parts.length + 3]);
    const big = Math.max(...parts.map(p => p[0])), keep = new Set(parts.filter(p => p[0] > big * .02).map(p => p[1])), In = (i, j) => keep.has(m[j * w + i]);
    const next = new Map(), add = (a, b) => { (next.get(a) || next.set(a, []).get(a)).push(b); }, W = w + 1;
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if (In(i, j)) { const a = j * W + i; if (!In(i, j - 1)) add(a, a + 1); if (!In(i + 1, j)) add(a + 1, a + 1 + W); if (!In(i, j + 1)) add(a + 1 + W, a + W); if (!In(i - 1, j)) add(a + W, a); }
    const rings = [];
    for (const s of next.keys()) { const o = []; let a = s; while (next.get(a) && next.get(a).length) { o.push([ox + (a % W) * c, oy + Math.floor(a / W) * c]); a = next.get(a).pop(); } if (o.length > 8) rings.push(o); }
    // the grid's steps out (Douglas–Peucker), its corners rounded (Chaikin)
    const thin = (p, e) => { if (p.length < 3) return p; const [ax, ay] = p[0], [bx, by] = p[p.length - 1], L = Math.hypot(bx - ax, by - ay); let at = 0, far = 0;
      for (let i = 1; i < p.length - 1; i++) { const d = L ? Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / L : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (d > far) far = d, at = i; }
      return far <= e ? [p[0], p[p.length - 1]] : thin(p.slice(0, at + 1), e).slice(0, -1).concat(thin(p.slice(at), e)); };
    return rings.map(o => { const k = o.length >> 1; let p = thin(o.slice(0, k + 1), c * 1.5).slice(0, -1).concat(thin(o.slice(k).concat([o[0]]), c * 1.5).slice(0, -1));
      for (let n = 0; n < 2; n++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return p; });
  }
  let lit = null, litFor = "", rings = [], box = null;
  function light() { // called with every new panel: the veil follows the commune chosen
    const k = !st.pack || st.sel || st.ld != null || !(st.place || st.vsel) ? "" : [st.region.id, st.place || "", st.vsel || ""].join("|");
    if (k === litFor && (!lit || lit.isConnected)) return; const was = lit; if (lit) lit.remove(); lit = null; rings = []; litFor = k;
    const g = k && ROT.g ? shape() : [];
    if (g.length) { rings = around(g); box = bbOf(rings.map(r => [r])); const d = rings.map(r => "M" + r.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z").join("");
      lit = el("g", { class: "clit", "pointer-events": "none" }); el("path", { class: "cveil", "fill-rule": "evenodd", d: "M-3e5-3e5H3e5V3e5H-3e5Z" + d }, lit); el("path", { class: "cedge", d }, lit);
      ROT.g.insertBefore(lit, [...ROT.g.children].find(x => x.matches("text") || x.querySelector("text")) || null); }
    if (lit || was) { layoutLabels(); if (window.ATLAS_LDUI) ATLAS_LDUI.lod(); }
  }
  // while the map shows the commune whole, only its own vineyards are named, without the lieux-dits; closer in, or
  // moved on to elsewhere, every name is back
  function calm() { if (!lit || !st.view) return false; const [x, y, w, h] = st.view, b = rotBB(box), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, full = Math.max(b[2] - b[0], (b[3] - b[1]) * w / h);
    return w > full * .6 && w < full * 5 && cx > x && cx < x + w && cy > y && cy < y + h; }
  const refit = () => { if (calm()) fit(box, .1, 360); }; // its sheet put away: the whole screen for it
  const out = p => !rings.some(r => pip(p, r));
  async function commune(n) {
    const R = st.region; if (R.ld && window.ATLAS_LDUI) await ATLAS_LDUI.want(); if (st.region !== R) return;
    st.sel = null; st.ld = null; st.place = n; const g = shape(); if (!g.length) { st.place = null; return; }
    paint(); renderSide(); syncHash(); document.body.classList.add("side-open"); fit(bbOf(g), .1, 360);
  }
  function side() {
    const n = st.place, lds = ldOf(n), s = $("side"), seen = new Set(), inside = c => inCom(c, n) || (c.lp && c.g && lds.some(([l]) => pip(c.lp, l._r)));
    const cl = st.pack.climats.filter(c => !c.unnamed && inside(c) && c.n !== n).sort((a, b) => a.n.localeCompare(b.n)), own = st.pack.climats.find(c => c.n === n && inCom(c, n));
    const list = (h, l) => l.length ? `<h3>${esc(t(h))} · ${l.length}</h3><p class="ldlist">${l.join(" · ")}</p>` : "", b = (a, v, x) => `<button type="button" class="plink" data-${a}="${esc(v)}">${esc(x)}</button>`;
    s.innerHTML = `<p><button class="btn" id="back">← ${esc(st.pack.meta.name)}</button></p><span class="pill">${esc(t("Commune"))}</span><h2>${esc(n)}</h2>`
      + list("Vineyards", (own ? [own] : []).concat(cl).map(c => b("c", c.id, shown(c)))) + list("Lieux-dits", lds.filter(([l]) => !seen.has(l[1]) && seen.add(l[1])).sort((x, y) => x[0][1].localeCompare(y[0][1], "fr")).map(([l, i]) => b("ld", i, l[1])));
    $("back").onclick = () => select(null); s.querySelectorAll("button[data-c]").forEach(x => x.onclick = () => select(x.dataset.c, true)); if (window.ATLAS_LDUI) ATLAS_LDUI.wire(s);
  }
  const pip = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  return { find, render, go, commune, side, light, calm, out, refit, group };
})();
