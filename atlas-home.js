// The atlas's start map (Europe, a country) moved by hand: a pinch, a wheel or a trackpad zooms about that point, a drag moves
// it. Zoomed in far enough on a country its map opens, on a region the region's; zoomed out, a level up. Loaded by atlas.js,
// whose EU, homeFrame, homeView, homeSize and goTo it uses; a region's own map is atlas.js's.
"use strict";
(() => {
  const on = () => !st.pack && !st.view && EU.vb && document.body.classList.contains("home");
  const P = new Map(); let g = null, last = null, timer = 0, lastType = "";
  const box = () => svg.getBoundingClientRect();
  const at = (x, y, vb = EU.vb) => { const r = box(); return [vb[0] + (x - r.left) / r.width * vb[2], vb[1] + (y - r.top) / r.height * vb[3]]; };
  // never wider than Europe and a bit, its middle never off Europe
  function show(vb) {
    cancelAnimationFrame(EU.raf); clearTimeout(timer);
    const E = homeFrame(null), k = Math.max(.02 * E[2], Math.min(E[2] * 1.15, vb[2])) / vb[2], mx = vb[0] + vb[2] / 2, my = vb[1] + vb[3] / 2;
    const w = vb[2] * k, h = vb[3] * k, cx = Math.max(E[0], Math.min(E[0] + E[2], mx)), cy = Math.max(E[1], Math.min(E[1] + E[3], my));
    EU.vb = [cx - w / 2, cy - h / 2, w, h]; svg.setAttribute("viewBox", EU.vb.map(v => v.toFixed(2)).join(" ")); homeSize(false);
  }
  const zoom = (from, k, x, y, c) => { const r = box(), E = homeFrame(null), w = Math.max(.02 * E[2], Math.min(E[2] * 1.15, from[2] * k)), h = w * from[3] / from[2]; last = c; show([c[0] - (x - r.left) / r.width * w, c[1] - (y - r.top) / r.height * h, w, h]); };
  // the nearest region to the point zoomed about
  const near = (c, cc) => EU.regs.filter(h => !cc || h.r.country === cc).map(h => [Math.min(...h.pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), h.r]).sort((a, b) => a[0] - b[0])[0];
  // the hand is still: open what was zoomed in on, or go a level up
  function settle(zoomed) {
    if (!on() || P.size || g) return; const w = EU.vb[2], E = homeFrame(null)[2], F = homeFrame(EU.c)[2], c = last || at(box().left + box().width / 2, box().top + box().height / 2);
    if (zoomed) {
      if (EU.c && w > Math.min(F * 1.6, E * .9)) { location.hash = ""; return; }
      if (!EU.c && w > E) return homeView(homeFrame(null), true);
      const n = near(c, EU.c);
      if (!EU.c && w < E * .6 && n && n[0] < w * .5) { location.hash = "#c=" + n[1].country; return; }
      if (EU.c && w < F * .5) { const any = near(c); if (any && any[1].country !== EU.c && any[0] < n[0]) { location.hash = "#c=" + any[1].country; return; } if (n && n[0] < w * .5) { goTo(n[1].id); return; } }
    }
    homeSize(true);
  }
  const soon = z => { clearTimeout(timer); timer = setTimeout(settle, 200, z); };
  svg.addEventListener("wheel", e => { if (!on()) return; e.preventDefault(); if (g) return;
    if (padScroll(e)) { const r = box(), v = EU.vb; last = null; show([v[0] + e.deltaX / r.width * v[2], v[1] + e.deltaY / r.height * v[3], v[2], v[3]]); return soon(false); }
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; zoom(EU.vb, Math.exp(Math.max(-1, Math.min(1, dy * (e.ctrlKey ? .01 : .0016)))), e.clientX, e.clientY, at(e.clientX, e.clientY)); soon(true); }, { passive: false });
  const two = () => { const [a, b] = [...P.values()]; return [Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  let drag = null, zoomed = false, far = 0;
  const begin = () => { drag = null; if (P.size === 1) { const [x, y] = [...P.values()][0]; drag = { x, y, v: EU.vb.slice() }; } else if (P.size === 2) { const [d, x, y] = two(); drag = { d, v: EU.vb.slice(), c: at(x, y) }; } };
  svg.addEventListener("pointerdown", e => { lastType = e.pointerType; if (!on()) return; if (!P.size) { zoomed = false; far = 0; } P.set(e.pointerId, [e.clientX, e.clientY]); cancelAnimationFrame(EU.raf); clearTimeout(timer); begin(); });
  svg.addEventListener("pointermove", e => { if (!P.has(e.pointerId)) return; if (!on()) { P.clear(); return; } P.set(e.pointerId, [e.clientX, e.clientY]); if (!drag) return;
    if (P.size === 2) { const [d, x, y] = two(); zoomed = true; zoom(drag.v, drag.d / d, x, y, drag.c); return; }
    const r = box(), dx = e.clientX - drag.x, dy = e.clientY - drag.y; far = Math.max(far, Math.hypot(dx, dy)); if (far < 6) return; if (!zoomed) last = null;
    show([drag.v[0] - dx / r.width * drag.v[2], drag.v[1] - dy / r.height * drag.v[3], drag.v[2], drag.v[3]]); });
  const end = e => { if (!P.delete(e.pointerId) || !on()) return; if (P.size) return begin(); drag = null; if (zoomed || far >= 6) soon(zoomed); };
  svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
  // Safari's trackpad pinch
  svg.addEventListener("gesturestart", e => { if (on() && !P.size && lastType !== "touch") g = { v: EU.vb.slice(), c: at(e.clientX, e.clientY), x: e.clientX, y: e.clientY }; });
  svg.addEventListener("gesturechange", e => { if (g && on() && e.scale > 0) zoom(g.v, 1 / e.scale, g.x, g.y, g.c); });
  svg.addEventListener("gestureend", () => { if (g) { g = null; soon(true); } });
})();
