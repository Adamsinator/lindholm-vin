// Moving the atlas by hand (atlas.js, atlas-home.js): Safari's trackpad pinch and twist (gesture events, simulated here: the
// tests run in Chromium), a turn in the middle of a zoom, the right mouse button, and the start map, which a pinch, a wheel
// and a drag move too: zoomed in on a country or a region it opens, zoomed out it goes a level up.
//   (cd .. && python3 -m http.server 8765) & node tools/atlas-gesture-ui-test.js
"use strict";
const { chromium } = require("./pw");
const BASE = process.env.BASE || "http://localhost:8765/";
const results = []; const check = (name, ok, extra = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (opt, hash) => { const ctx = await b.newContext(opt), p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); await p.route(/^https:\/\//, r => r.abort());
    await p.goto(BASE + "atlas.html" + hash); await p.waitForFunction(h => typeof st === "object" && (h ? st.view : EU.vb && window.ATLAS_OUTLINES) && [...document.scripts].some(s => /atlas-home/.test(s.src)), !!hash.includes("r="), { timeout: 30000 }); await p.waitForTimeout(700); return [p, ctx]; };
  const region = p => p.waitForFunction(() => st.view && st.pack, null, { timeout: 20000 }).then(() => p.waitForTimeout(500));
  // ── a computer, in a region ──
  let [p] = await open({ viewport: { width: 1300, height: 850 } }, "#r=cotedor");
  const V = () => p.evaluate(() => st.view.slice()), A = () => p.evaluate(() => ROT.a);
  const R = await p.$eval("#map", e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), X = R[0] + R[2] * .3, Y = R[1] + R[3] * .6;
  const under = () => p.evaluate(([x, y]) => unrotP(toSvg({ clientX: x, clientY: y })), [X, Y]);
  const safari = (steps) => p.evaluate(async ([x, y, steps]) => { const f = (n, s, r) => { const e = new Event(n, { bubbles: true, cancelable: true }); Object.assign(e, { scale: s, rotation: r, clientX: x, clientY: y }); document.getElementById("map").dispatchEvent(e); return e.defaultPrevented; };
    const stop = f("gesturestart", 1, 0); let mid = ""; for (const [s, r] of steps) { f("gesturechange", s, r); await new Promise(q => setTimeout(q, 16)); mid = document.getElementById("mapview").style.transform; } const last = steps[steps.length - 1]; f("gestureend", last[0], last[1]); await new Promise(q => setTimeout(q, 400)); return { stop, mid }; }, [X, Y, steps]);
  const ramp = (s, r, n = 12) => Array.from({ length: n }, (_, i) => [1 + (s - 1) * (i + 1) / n, r * (i + 1) / n]);
  let v0 = await V(), u0 = await under(), g = await safari(ramp(2.5, 5)), v1 = await V(), u1 = await under();
  check("Safari's trackpad pinch zooms, and keeps the page from zooming", g.stop && Math.abs(v0[2] / v1[2] - 2.5) < .05 && await A() === 0, v0[2] / v1[2] + " " + await A());
  check("…the point under the pointer stays put", Math.hypot(u0[0] - u1[0], u0[1] - u1[1]) < v1[2] * .004, JSON.stringify([u0, u1]));
  u0 = await under(); g = await safari(ramp(1, 50)); u1 = await under();
  check("a twist turns it, drawn as a picture while it turns, about the pointer", Math.abs(await A() - 38) <= 1 && /rotate\(/.test(g.mid) && Math.hypot(u0[0] - u1[0], u0[1] - u1[1]) < v1[2] * .004, await A() + " " + g.mid + JSON.stringify([u0, u1]));
  await safari(ramp(1, -48)); check("turned back to nearly north: north", await A() === 0, String(await A()));
  await safari(ramp(.6, 45)); check("a zoom and a turn in one movement", Math.abs(await A()) > 15, String(await A())); await p.evaluate(() => rotateTo(0));
  await p.mouse.move(X, Y); await p.mouse.down({ button: "right" }); await p.mouse.move(X + 100, Y, { steps: 6 }); await p.mouse.up({ button: "right" }); await p.waitForTimeout(300);
  check("the right button and a drag turns it", Math.abs(await A() - 40) <= 2 && !(await p.evaluate(() => mapview.style.transform)), String(await A())); await p.click("#compass"); check("…the compass puts it back", await A() === 0);
  // a long drag redraws under way: never more than a strip of the map bare for long
  await p.evaluate(() => fit(st.home)); await p.waitForTimeout(300); await p.evaluate(([x, y]) => zoomAt(.2, ...toSvg({ clientX: x, clientY: y })), [X, Y]); await p.waitForTimeout(400);
  const vb = () => p.getAttribute("#map", "viewBox"); const b0 = await vb(); await p.mouse.move(X + 300, Y); await p.mouse.down(); let redrawn = false; for (let i = 0; i < 30; i++) { await p.mouse.move(X + 300 - i * 14, Y); await p.waitForTimeout(16); redrawn = redrawn || await vb() !== b0; } await p.mouse.up();
  check("a long drag is redrawn while the button is down", redrawn);
  await p.evaluate(() => fit(st.home)); await p.waitForTimeout(400); await p.mouse.move(X, Y); await p.keyboard.down("Control"); for (let i = 0; i < 60 && /r=/.test(p.url()); i++) { await p.mouse.wheel(0, 40); await p.waitForTimeout(16); } await p.keyboard.up("Control"); await p.waitForTimeout(900);
  check("zoomed out past the region: its country", /#c=fr$/.test(p.url()) && await p.evaluate(() => EU.c === "fr"), p.url());
  // ── the start map ──
  const spot = id => p.evaluate(id => { const h = EU.regs.find(h => h.r.id === id), r = svg.getBoundingClientRect(); return [r.left + (h.xy[0] - EU.vb[0]) / EU.vb[2] * r.width, r.top + (h.xy[1] - EU.vb[1]) / EU.vb[3] * r.height]; }, id);
  const pinchTo = async (x, y, dy, n) => { await p.mouse.move(x, y); await p.keyboard.down("Control"); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, dy); await p.waitForTimeout(16); } await p.keyboard.up("Control"); await p.waitForTimeout(1000); };
  let s = await spot("alsace"); await pinchTo(s[0], s[1], -20, 6); let E = await p.evaluate(() => EU.vb[2] / homeFrame("fr")[2]);
  check("a country's map zooms under the pointer", E > .2 && E < .6 && /c=fr/.test(p.url()) || /r=alsace/.test(p.url()), E + p.url());
  if (/c=fr/.test(p.url())) { s = await spot("alsace"); await pinchTo(s[0], s[1], -20, 5); } await region(p); check("…and in on a region opens it", /r=alsace/.test(p.url()), p.url());
  await p.goto(BASE + "atlas.html"); await p.waitForTimeout(900); const e0 = await p.evaluate(() => EU.vb.slice());
  await p.mouse.move(X, Y); await p.mouse.down(); await p.mouse.move(X + 120, Y + 30, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400); const e1 = await p.evaluate(() => EU.vb.slice());
  check("a drag moves it, and opens nothing", e1[0] < e0[0] && e1[2] === e0[2] && !/#./.test(p.url()), JSON.stringify([e0, e1]) + p.url());
  s = await spot("rioja"); await pinchTo(s[0], s[1], -20, 5); check("Europe zoomed in on Rioja: Spain", /#c=es$/.test(p.url()), p.url());
  await pinchTo(X, Y, 20, 12); check("…and out: Europe again", !/#c/.test(p.url()) && await p.evaluate(() => !EU.c), p.url());
  s = await spot("chianti").catch(() => spot("barolo")); await p.mouse.click(...await p.$eval('#map text.cn.on[data-c="it"]', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 8]; })); await p.waitForTimeout(900); check("a click on a country still opens it", /#c=it$/.test(p.url()), p.url());
  // ── a phone ──
  [p] = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, ""); const cdp = await p.context().newCDPSession(p);
  const pinch = async (x, y, d0, d1, turn) => { const T = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }), two = (d, a) => [[x - d / 2 * Math.cos(a), y - d / 2 * Math.sin(a)], [x + d / 2 * Math.cos(a), y + d / 2 * Math.sin(a)]];
    await T("touchStart", two(d0, .5)); for (let i = 1; i <= 12; i++) { await T("touchMove", two(d0 + (d1 - d0) * i / 12, .5 + turn * Math.PI / 180 * i / 12)); await p.waitForTimeout(16); } await T("touchEnd", []); await p.waitForTimeout(1100); };
  s = await spot("cotedor"); await pinch(s[0], s[1], 60, 160, 0); check("a phone: a pinch on Europe opens the country", /#c=fr$/.test(p.url()), p.url());
  s = await spot("cotedor"); await pinch(s[0], s[1], 60, 200, 0); await region(p); check("…and on a region, the region", /r=/.test(p.url()), p.url());
  await pinch(195, 420, 80, 200, 60); check("…where a pinch that turns as well zooms and turns", Math.abs(await A()) > 20 && Math.abs(await A()) < 60, String(await A()));
  check("no page errors", !errs.length, errs.join(" | "));
  await b.close(); const n = results.filter(Boolean).length; console.log(`\n${n}/${results.length} passed`); process.exit(n === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
