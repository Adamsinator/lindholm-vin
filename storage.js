// The storage planner (#storage): every bottle in its place, from one wine fridge to a cellar of many rooms. Fridges,
// racks, bins, boxes and wall niches drawn from the front, laid out on a floor plan with rooms, hallways and doors,
// or walked through in 3D (three.js r128, vendor/three.min.js, loaded only for 3D). app.js loads this file the first
// time the page opens and calls STORAGE.mount(el, host). It lives in a shadow root, so its look and the cellar
// page's can't touch each other.
//   host: { wines() → the cellar's WINES, api(params), user, drink(row, n), add(wine) }   the real cellar
//   host: { demo: true }   the sample cellar of storage-demo.html, kept in this browser only
// The layout (Code.gs's "Lager" tab, API 68) holds the storages and, per place, a wine; the bottles come from the
// cellar: a bottle drunk there leaves its place here, a bottle bought waits under "Not placed".
(function () {
"use strict";
const CSS = `
:host{display:block;color-scheme:light dark;--panel:light-dark(#FFFDF9,#221B16);--field:light-dark(#FFFFFF,#1A1512);
--mute:var(--muted);--line2:light-dark(#CBBFAF,#4A3E36);--hover:light-dark(#EFE8DC,#2B231D);--hl:#E0A526;--sel:light-dark(var(--accent),#6E2433)} /* --sel: what's chosen; dark mode's accent is too light under white text */
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
:host{color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;overflow-x:clip}
button{font:inherit;cursor:pointer}
.wrap{padding-block:4px 24px}
.top{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap}
h1{font:600 clamp(32px,5vw,46px)/1.05 var(--serif);letter-spacing:-.02em;margin:0}
h2{font:600 26px/1.15 var(--serif);margin:0 0 4px}
h3{font:600 20px/1.2 var(--serif);margin:0}
h4{font:600 16px/1.3 var(--serif);margin:0 0 8px}
.lede{color:var(--mute);margin:.45em 0 0;max-width:56ch}
.tools{display:flex;gap:8px;flex-wrap:wrap}
.ur{display:inline-flex}
.b.ic{display:inline-flex;align-items:center;justify-content:center;gap:3px;min-width:44px;padding-inline:10px}.b.ic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.b.ic i{font-style:normal;font-size:12px;font-variant-numeric:tabular-nums;color:var(--mute)}.b.ic i:empty{display:none}
.more{position:relative}.more summary{list-style:none;cursor:pointer;font-size:20px;line-height:1}.more summary::-webkit-details-marker{display:none}
.more .menu{position:absolute;right:0;top:calc(100% + 6px);z-index:30;min-width:180px;max-height:70vh;overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:6px}
.mi{display:block;width:100%;text-align:left;border:0;background:none;color:var(--ink);font:inherit;padding:9px 12px;border-radius:8px;cursor:pointer}.mi:hover,.mi:focus-visible{background:var(--hover)}
.b{min-height:42px;padding:8px 10px;border-radius:3px;border:1px solid transparent;background:none;color:var(--ink);font-weight:600;white-space:nowrap;text-decoration:underline;text-decoration-color:var(--line2);text-decoration-thickness:1.5px;text-underline-offset:6px}
.b:hover{color:var(--accent);text-decoration-color:currentColor}.b.ic,.b.hq,.b.pri{text-decoration:none}
.b.pri,.b.pri:hover{background:var(--accent);border-color:var(--accent);color:#fff;padding-inline:16px}.s3 .ctl .b:not(.pri){background:var(--panel)}
.b:disabled{opacity:.45;cursor:default}
.b.warn{color:var(--accent)}
.b.sm{min-height:36px;padding:5px 11px;font-size:14px}
.b:focus-visible,.chip:focus-visible,.tab:focus-visible,.sl:focus-visible,.tile:focus-visible,.seg button:focus-visible{outline:3px solid var(--hl);outline-offset:2px}
.tabs{display:flex;gap:8px;overflow-x:auto;margin:20px 0 14px;padding:2px;scrollbar-width:none;--fl:#000;--fr:#000;-webkit-mask-image:linear-gradient(90deg,var(--fl),#000 28px,#000 calc(100% - 28px),var(--fr));mask-image:linear-gradient(90deg,var(--fl),#000 28px,#000 calc(100% - 28px),var(--fr))}
.tabs::-webkit-scrollbar{display:none}.tabs.fl{--fl:transparent}.tabs.fr{--fr:transparent}
.tab{flex:none;display:flex;flex-direction:column;align-items:flex-start;padding:7px 15px;border-radius:3px;border:1px solid var(--line);background:var(--panel);color:var(--ink);min-height:48px;line-height:1.25;text-align:left}
.tab b{font:600 17px/1.2 var(--serif)}
.tab small{color:var(--mute);font-size:13px;white-space:nowrap}
.tab.on{background:var(--sel);border-color:var(--sel);color:#fff}
.tab.on small{color:#F4DDE2}
.tgrp{flex:none;display:flex;gap:3px;padding:2px;border:1px solid var(--line);border-radius:6px;background:transparent}.tgrp>.tab{border-color:transparent}.tgrp.in{border-color:var(--sel)}
.tab.in{border-color:var(--sel)}.tab.sub{padding-left:11px}.tab.sub b{font-weight:600}.tab.sub b::before{content:'↳ ';color:var(--mute);font-weight:400}.tab.sub.on b::before{color:#F4DDE2}
.tab.add{justify-content:center;color:var(--accent);border-style:dashed;background:transparent}
.tabw{position:relative}.tab.tic{min-width:40px;align-items:center;justify-content:center;font-size:18px;color:var(--accent);padding:4px 10px}.tab.tic.on{background:var(--sel);color:var(--ink)}
.pop{position:absolute;z-index:95;width:260px;max-width:100%;max-height:70vh;overflow:auto;background:var(--panel);border:1px solid var(--line2);border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:6px}.pop[hidden]{display:none}
.pop .pn{display:flex;flex-direction:column;gap:4px;margin:6px 10px 8px;font-size:13px;color:var(--mute)}.pop .pn input{font:inherit;font-size:15px;color:var(--ink)}.pop .mi.warn{color:var(--accent);font-weight:600}.pop .pnote{margin:4px 12px 8px;font-size:13px}.pop .mh .m{text-transform:none;letter-spacing:0}
.fbox{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.wfill{grid-column:1/-1;border:1px solid var(--line);border-radius:6px;padding:8px 12px 10px;margin:10px 0 0;display:grid;gap:8px}.wfill legend{font-weight:600;padding:0 4px}.wfill .ck{display:flex;gap:10px;align-items:flex-start}.wfill .ck input{margin-top:4px}.wfill .ck>span{display:flex;flex-direction:column;gap:2px}.wfill .ck .m{font-size:13px}
.pnav{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:8px}.pnav label{display:flex;gap:8px;align-items:center}
.pprog{margin-top:12px;font-size:13px;color:var(--mute)}.pprog i{display:block;height:5px;margin-top:5px;border-radius:3px;background:linear-gradient(90deg,var(--accent) var(--p),var(--line) var(--p))}
.pw.same .pn{color:var(--accent)}
.work{display:grid;grid-template-columns:minmax(0,1fr) clamp(270px,26vw,340px);gap:20px;align-items:start}
.side{position:sticky;top:12px;display:grid;gap:10px;font-size:15px;max-height:calc(100vh - 24px);overflow:auto;padding:2px}
.panel,.find{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:16px}.side .panel,.side .find{padding:12px 14px}.side h2{font-size:20px}.side .m{font-size:13px}.side .chips{gap:5px;margin-top:8px}.side .chip{font-size:13px;min-height:30px;padding:3px 9px;gap:5px}.side .chip small{font-size:12px}
.find label{font:600 18px/1.2 var(--serif);display:block;margin-bottom:6px}
.qrow{display:flex;gap:8px}
@media(pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:16px!important}}
input,select{font:inherit;font-size:16px;padding:9px 11px;border:1px solid var(--line2);border-radius:8px;background:var(--field);color:var(--ink);width:100%}
input[type=checkbox],input[type=radio]{width:18px;height:18px;padding:0;accent-color:var(--accent)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.chip{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;border:1px solid var(--line2);background:transparent;color:var(--ink);font-size:14px;min-height:36px;text-align:left}
.chip small{color:var(--mute);font-size:13px}
.chip.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.chip.on small{color:inherit;opacity:.75}
.dot{width:11px;height:11px;border-radius:50%;background:var(--b);display:inline-block;flex:none;box-shadow:inset 0 0 0 1px light-dark(rgba(0,0,0,.25),rgba(255,255,255,.4))}
#res{margin-top:12px}
.rhead{font-size:14px;color:var(--mute);margin:0 0 4px}
.res{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:9px 4px;color:var(--ink)}
.res:hover{background:var(--hover)}
.res .n{float:right;color:var(--mute);font-variant-numeric:tabular-nums;margin-left:8px}
.res .loc{display:block;color:var(--mute);font-size:14px}
.res b{font-family:var(--serif)}
.panel p{margin:.35em 0}
.m{color:var(--mute);font-size:14px}
.card{display:grid;grid-template-columns:60px minmax(0,1fr);gap:14px;align-items:start}
.card .bt{width:56px;height:56px}
.where{font-weight:600;color:var(--accent)}
.acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.tagrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tagf{display:flex;gap:8px;margin-top:8px}
.tagf input{flex:1}
.mix{display:flex;height:12px;border-radius:6px;overflow:hidden;margin:12px 0 8px;background:var(--line)}
.leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:var(--mute);padding:0;margin:0;list-style:none}
.leg li{display:flex;align-items:center;gap:6px;white-space:nowrap}
.trayl{display:flex;flex-wrap:wrap;gap:6px}
.psrch{display:grid;gap:4px;margin:14px 0 8px}.psrch b{font:600 16px var(--serif)}
.plist{display:grid;max-height:min(46vh,360px);overflow:auto;border:1px solid var(--line);border-radius:10px;overscroll-behavior:contain}
.pw{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 9px;align-items:center;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:9px 11px;color:var(--ink);min-height:48px}.pw:first-child{border-top:0}
.pw:hover,.pw.first{background:var(--hover)}.pw .pn{font-weight:600}.pw .pm{grid-column:2;color:var(--mute);font-size:13px}
.pw.first .pm::after{content:' · ↵';opacity:.7}
.addnew{margin-top:14px;border-top:1px solid var(--line);padding-top:10px}.addnew summary{font:600 15px var(--serif);color:var(--accent)}.addnew .addf{border:0;margin:6px 0 0;padding:0}
.trq{margin:0 0 8px}
.wl{list-style:none;padding:0;margin:8px 0 0;font-size:14px}
.wl li{display:flex;gap:8px;align-items:center;padding:3px 0}
.wl li span:last-child{margin-left:auto;color:var(--mute);font-variant-numeric:tabular-nums}
.addf{display:grid;gap:10px;margin-top:14px;border-top:1px solid var(--line);padding-top:14px}
.addf label{font-size:14px;color:var(--mute);display:grid;gap:3px}
.three{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.2fr) minmax(0,.8fr);gap:8px}
.linkb{background:none;border:0;color:var(--accent);padding:0;text-decoration:underline;font-size:inherit}
.hist{list-style:none;padding:0;margin:8px 0 0;font-size:14px}
.hist li button{width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:7px 4px;color:var(--ink);display:flex;gap:8px}
.hist li button:hover{background:var(--hover)}
.hist li button span:first-child{color:var(--mute);font-variant-numeric:tabular-nums;min-width:1.6em}
.hist li.fut button{color:var(--mute);font-style:italic}
details summary{cursor:pointer;font:600 16px var(--serif)}
.keys{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}
.keys td{padding:4px 0;border-top:1px solid var(--line)}
kbd{font:13px ui-monospace,Menlo,monospace;background:var(--hover);border:1px solid var(--line2);border-radius:5px;padding:1px 5px;white-space:nowrap}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px}
.seg{display:inline-flex;gap:16px}
.seg button{border:0;border-bottom:2px solid transparent;background:none;color:var(--mute);font-weight:600;padding:7px 2px;min-height:40px}
.seg button.on{border-color:var(--accent);color:var(--ink)}
.znav{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.znav span{font:600 17px var(--serif)}
#mbar{position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--ink);color:var(--bg);padding:9px 10px 9px 15px;border-radius:11px;margin-bottom:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
#mbar .b{background:transparent;color:inherit;border-color:currentColor;min-height:36px}
.welcome{display:flex;gap:12px 18px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--accent);border-radius:12px;padding:14px 16px;margin-bottom:14px}
.welcome p{margin:0;max-width:52ch}
.compact .lede{display:none}.compact h1{font-size:clamp(28px,3.4vw,34px)}.compact .top{align-items:center}.compact .tabs{margin:12px 0 10px}
.side.act #detail{order:-1}
.b.hq{min-width:42px;padding-inline:0;font:600 17px/1 var(--serif)}
.hqs{display:inline-grid;place-items:center;width:26px;height:26px;min-height:0;padding:0;border-radius:50%;border:1px solid var(--line2);background:var(--panel);color:var(--mute);font:600 14px/1 var(--serif);vertical-align:middle;flex:none}.hqs:hover{color:var(--accent);border-color:var(--accent)}
.help{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--accent);border-radius:12px;padding:14px 16px;margin-bottom:14px}
.help .hh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px}
.help details{border-top:1px solid var(--line);padding:9px 0}.help details[open] summary{color:var(--accent)}
.help summary{font:600 16px/1.3 var(--serif)}.help ol,.help ul{margin:8px 0 2px;padding-left:1.3em}.help li{margin:4px 0}.help p{margin:6px 0}
.size{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:10px 0 4px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg)}
.size>b{font:600 15px var(--serif);width:100%;display:flex;justify-content:space-between;align-items:center}
.zh .zsz{margin-left:6px}
.size .hedit{width:100%;margin:0}.size .hedit input{width:56px}
.sedit{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px;padding:12px;border:1px dashed var(--line2);border-radius:12px}
.sedit input{width:auto}
.sedit .nm{flex:1 1 180px}
.sedit .num{width:5.2em}
.sedit .bulk{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:14px}
.zone{margin-bottom:14px}
.zh{display:flex;align-items:baseline;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;margin-bottom:8px}
.zh h3{font-size:19px}
.zh span{font-size:14px;color:var(--mute)}
.zed{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%}
.zed input{width:auto;flex:1 1 130px;padding:7px 10px}
.step{display:inline-flex;align-items:center;gap:6px;font-size:14px;white-space:nowrap}
.step button{width:36px;height:36px;border-radius:8px;border:1px solid var(--line2);background:var(--field);color:var(--ink);font-size:18px;line-height:1}
.step b{min-width:1.4em;text-align:center;font-variant-numeric:tabular-nums}
.gw{overflow-x:auto}
.g{margin-inline:auto;max-width:calc(1.6em + var(--c)*62px);user-select:none;-webkit-user-select:none}
.row{display:grid;grid-template-columns:1.6em repeat(var(--c),minmax(28px,1fr));gap:5px;align-items:center;margin-bottom:5px}
.g.nolbl .row{grid-template-columns:repeat(var(--c),minmax(28px,1fr))}
.row i{font-style:normal;font-size:13px;text-align:center;opacity:.8}
.sl{aspect-ratio:1;display:grid;place-items:center;padding:0;border:0;background:none;border-radius:50%;color:inherit}
.em{width:72%;aspect-ratio:1;border-radius:50%;border:1.5px dashed rgba(255,255,255,.22);pointer-events:none}
.sl:hover .em{border-color:rgba(255,255,255,.6)}
.tgt .sl:not([data-f]) .em,.sl.drop .em{border:2px solid var(--hl)}
.bt{width:86%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;color:#fff;pointer-events:none;background:radial-gradient(circle at 36% 30%,color-mix(in srgb,var(--b) 40%,#fff) 0 10%,var(--b) 48%,color-mix(in srgb,var(--b) 62%,#000) 100%);box-shadow:inset 0 0 0 2px rgba(0,0,0,.28),0 2px 3px rgba(0,0,0,.45)}
.bt em{font:700 13px/1 system-ui,sans-serif;font-style:normal;letter-spacing:-.03em}
.card .bt em{font-size:15px}
.g.small .bt em{display:none}
.st-red{--b:#6B1A2A}.st-white{--b:#E4D27F}.st-rose{--b:#E89AA6}.st-spark{--b:#D8B85E}.st-sweet{--b:#CF8A26}.st-fort{--b:#3E1D14}
.bt.st-white,.bt.st-rose,.bt.st-spark,.bt.st-sweet{color:#2A2126}
.bt.st-spark{box-shadow:inset 0 0 0 3px #8F6E22,0 2px 3px rgba(0,0,0,.45)}
.sl.dim .bt{opacity:.16}
.sl.hit .bt{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--hl)}
.sl.sel{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--accent)}
.sl.mv .bt{opacity:.45}
.sl.drop{box-shadow:0 0 0 3px var(--hl)}
.sl.fl .bt{animation:pop .7s ease-in-out 3}
@keyframes pop{50%{transform:scale(1.22)}}
@media(prefers-reduced-motion:reduce){.sl.fl .bt{animation:none}}
.u-fridge{position:relative;max-width:620px;margin-inline:auto;background:linear-gradient(90deg,#2B2427,#3B3236 50%,#2B2427);border-radius:22px;padding:16px 30px 0 16px;color:#EFE6DD;box-shadow:0 24px 40px -24px rgba(0,0,0,.6)}
.u-fridge::after{content:"";position:absolute;right:10px;top:28%;height:30%;width:7px;border-radius:4px;background:linear-gradient(#8C8C8C,#E0E0E0 50%,#8C8C8C)}
.u-fridge .zone{background:linear-gradient(180deg,#1C2327,#11161A);border:2px solid #4D5358;border-radius:11px;padding:0 10px 6px;margin-bottom:10px;overflow:hidden}
.u-fridge .zone::before{content:"";display:block;height:3px;margin:0 -10px 10px;background:linear-gradient(90deg,transparent,#CFE8FF,transparent);opacity:.7}
.u-fridge .zh span{color:#B6AAA6}
.z-shelf .row{padding-bottom:10px;margin-bottom:8px;background:linear-gradient(transparent calc(100% - 6px),#B88A52 calc(100% - 6px))}
.pturn{position:absolute;left:10px;top:10px;display:flex;align-items:center;gap:4px;background:var(--panel);border:1px solid var(--line2);border-radius:11px;padding:4px 4px 4px 12px;box-shadow:0 4px 14px rgba(0,0,0,.12);max-width:calc(100% - 20px);z-index:3}
.pturn b{font:600 15px var(--serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-right:4px}
.pturn button{min-width:40px;min-height:38px;border:1px solid var(--line2);border-radius:8px;background:var(--field);color:var(--ink);font-size:17px;padding:0 9px}.pturn button:last-child{font-size:14px}
.z-shelf .shf{padding-bottom:10px;margin-bottom:8px;background:linear-gradient(transparent calc(100% - 6px),#B88A52 calc(100% - 6px))}
.z-shelf .shf .row{padding:0;margin:0 0 2px;background:none}
.shf .row.bk .sl{transform:scale(.84);opacity:.92}.shf .row.bk .em{border-style:dotted}.shf .row.ro{outline:1.5px dashed var(--hl);outline-offset:-1.5px;border-radius:8px}.shf .row.ro>i{color:var(--hl);font-weight:700;opacity:1}.pro{margin:8px 0 0;padding:8px 10px;border:1px dashed var(--line2);border-radius:10px}.pro label{display:flex;gap:8px;align-items:flex-start}.pro input{width:18px;height:18px;flex:none;margin:2px 0 0;accent-color:var(--accent)}.pro p{margin:4px 0 0 26px}
.shf.st .row{grid-template-columns:1.6em repeat(var(--c),minmax(28px,2fr)) 1fr}.shf.st .row.stg{grid-template-columns:1.6em 1fr repeat(var(--c),minmax(28px,2fr))}
.grille{height:28px;margin:4px -30px 0 -16px;background:repeating-linear-gradient(90deg,#1E191B 0 4px,#3A3135 4px 8px);border-radius:0 0 22px 22px}
.u-rack .gw,.u-cellar .z-grid .gw{background:linear-gradient(135deg,#BC8D50,#8B6231);padding:10px;border-radius:7px;color:#FFF3E2;box-shadow:0 14px 24px -16px rgba(0,0,0,.6)}
.z-grid .sl{border-radius:5px;background:#24170F;box-shadow:inset 0 3px 6px rgba(0,0,0,.65)}
.z-grid .sl.sel{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--accent)}
.z-grid .sl.drop{box-shadow:0 0 0 3px var(--hl)}
.u-boxes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:0 18px;align-items:start}
.u-cellar{border-radius:14px;padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0 18px;background-color:light-dark(#E6DCD0,#231B1E);background-image:linear-gradient(light-dark(rgba(90,60,30,.09),rgba(255,255,255,.04)) 2px,transparent 2px);background-size:100% 46px}
.u-cellar .z-grid{grid-column:1/-1}
.z-case .gw{background:linear-gradient(#DDB77F,#BC8D50);border:3px solid #8B6231;border-radius:4px;padding:12px 14px;color:#4A2E14}
.z-case .g{max-width:200px}.z-case.loose .gw{background:repeating-linear-gradient(135deg,transparent 0 10px,rgba(185,138,78,.08) 10px 20px);border:2px dashed var(--line2);color:var(--ink)}.z-case.loose .g{max-width:calc(1.6em + var(--c)*62px)}
.z-case .em{border-color:rgba(70,40,15,.35)}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:10px}
.tile{display:grid;gap:5px;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);text-align:left}
.tile:hover{border-color:var(--line2)}
.tile canvas{width:100%;height:auto;image-rendering:pixelated;border-radius:4px;display:block;pointer-events:none}
.tile.hot{border-color:var(--hl);box-shadow:inset 0 0 0 2px var(--hl)}
.tile.drop{outline:3px solid var(--accent)}
.tn{font:600 15px/1.2 var(--serif)}
.tm{font-size:13px;color:var(--mute)}
.tm b{color:var(--ink)}
.ovh{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline;margin-bottom:10px}
.s3{position:relative;height:clamp(380px,calc(100vh - 140px),1100px);min-height:380px;border-radius:14px;overflow:hidden;border:1px solid var(--line)}
.s3 .cv,.s3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.s3 .tip{position:absolute;pointer-events:none;background:var(--ink);color:var(--bg);font-size:14px;padding:5px 9px;border-radius:7px;max-width:260px;z-index:2}
.s3 .msg{position:absolute;inset:0;display:grid;place-items:center;color:var(--mute);text-align:center;padding:20px}
.s3 .ctl{position:absolute;right:10px;top:10px;display:flex;gap:6px;z-index:2}
.s3 .hint{pointer-events:none;position:absolute;left:10px;bottom:10px;font-size:13px;color:var(--mute);background:color-mix(in srgb,var(--bg) 80%,transparent);padding:3px 8px;border-radius:6px;z-index:2}
.wiz{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:18px}
.presets{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 6px}
.wrow{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,2fr);gap:10px 18px;align-items:center;padding:14px 0;border-top:1px solid var(--line)}
.wt{display:flex;gap:12px;align-items:center}
.wt .mini{width:58px;height:58px;flex:none;margin:0}
.wt b{font:600 18px/1.2 var(--serif);display:block}
.wf{display:flex;flex-wrap:wrap;gap:10px;align-items:end}
.wf label{display:grid;gap:3px;font-size:14px;color:var(--mute)}
.wf input[type=number]{width:7.5em}
.ck{display:flex!important;gap:8px;align-items:center;font-size:15px;color:var(--ink)!important}
.wsum{background:var(--hover);border-radius:10px;padding:10px 12px;margin:12px 0 0}
.wsum.bad{border-left:4px solid var(--accent)}
.mini{display:block;height:96px;border-radius:9px}
.mini-fridge{border:6px solid #2E2629;background:repeating-linear-gradient(#1B2125 0 12px,#B88A52 12px 15px)}
.mini-boxes{background:linear-gradient(#B48548 0 0) 0 55%/100% 2px no-repeat,linear-gradient(90deg,#A77A42 0 48%,#7A5428 48% 52%,#A77A42 52%)}
.mini-rack{background:#8B6231 radial-gradient(circle,#24170F 4px,transparent 5px) 0 0/12px 12px}
.mini-cellar{background:radial-gradient(circle,#24170F 3px,transparent 4px) 0 0/9px 9px,linear-gradient(90deg,#9A7038 0 44%,#E6DCD0 44% 56%,#9A7038 56%)}
.ghost{position:fixed;z-index:30;pointer-events:none;background:var(--accent);color:#fff;font-size:14px;padding:4px 10px;border-radius:999px;transform:translate(12px,12px);white-space:nowrap}
.boxsel{position:fixed;z-index:29;pointer-events:none;border:2px solid var(--hl);background:rgba(224,165,38,.15);border-radius:4px}
.toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--bg);padding:9px 10px 9px 16px;border-radius:12px;display:flex;gap:10px;align-items:center;max-width:calc(100% - 32px);z-index:40;box-shadow:0 8px 24px rgba(0,0,0,.3)}
.toast button{background:none;border:1px solid currentColor;color:inherit;border-radius:8px;padding:5px 11px;white-space:nowrap}
.foot{color:var(--mute);font-size:14px;margin-top:22px}
.sgrab,.stabs,.mo{display:none}.sbody{display:contents}

.foot .lnk{border:0;background:none;padding:0;font:inherit;color:var(--accent);text-decoration:underline;cursor:pointer}
.foot a{color:var(--accent)}.svst{font-weight:600;margin-right:6px}.svst[data-k=err]{color:#C0392B}.svst:empty{display:none}
.bins{display:grid;grid-template-columns:repeat(var(--c),minmax(66px,1fr));gap:6px;max-width:calc(var(--c)*120px);margin-inline:auto;background:#2C2B2E;padding:8px;border-radius:8px}
.cub{display:grid;gap:4px;padding:6px;border-radius:5px;border:0;background:#1D1C1F;color:#EDE6E0;text-align:left;box-shadow:inset 0 3px 6px rgba(0,0,0,.6);min-height:64px}
.cub .pile{display:flex;flex-wrap:wrap;gap:2px}
.cub .pile i{width:10px;height:10px;border-radius:50%;background:var(--b)}
.cub .cn{font-size:13px;display:flex;justify-content:space-between}
.cub.sel{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--accent)}
.cub.hit{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--hl)}
.cub.dim .pile{opacity:.2}
.cub.drop{outline:3px solid var(--hl)}
.crumb{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:6px;font-size:14px;font-weight:600;color:var(--accent)}
.crumb svg{flex:none}
.s3 .sheet{position:absolute;left:10px;right:10px;bottom:10px;max-width:470px;z-index:3;background:color-mix(in srgb,var(--panel) 94%,transparent);border:1px solid var(--line);border-radius:6px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.25);backdrop-filter:blur(6px)}
.s3 .sheet .acts{margin-top:10px}
.sh1{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:start}
.sh1.nob>div{grid-column:1/3}
.sh1 .bt{width:44px;height:44px}
.sh1 b{font-family:var(--serif);font-size:17px}
.sh1 .x{border:0;background:none;color:var(--mute);font-size:24px;line-height:1;width:36px;height:36px}
.s3 .ctl{flex-wrap:wrap;justify-content:flex-end}
@media(max-width:860px){.work{grid-template-columns:minmax(0,1fr)}.side{position:static;max-height:none;overflow:visible}}
@media(max-width:600px){.s3 .hint{display:none}.u-fridge{padding:10px 20px 0 10px;border-radius:16px}.u-fridge::after{right:6px;width:5px}.grille{margin:4px -20px 0 -10px}.row{gap:4px;grid-template-columns:1.3em repeat(var(--c),minmax(26px,1fr))}.u-cellar{padding:10px}.u-rack .gw,.u-cellar .z-grid .gw{padding:7px}.three{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.wrow{grid-template-columns:minmax(0,1fr)}.s3{height:62vh}.tiles{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}}


:host{--pfloor:light-dark(#F1E9DE,#2A2124);--phall:light-dark(#E4E0DA,#26262A);--pgrid:light-dark(rgba(80,50,20,.13),rgba(255,255,255,.07));--pwall:light-dark(#4A3F3A,#BFB3AA)}
.top .tools{align-items:center}
.zname{background:none;border:0;padding:0;color:inherit;font:inherit;text-align:left;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:3px}
.zname:hover{text-decoration-color:currentColor}
.u-fridge .zname{color:#F6EDE4}
.boxcard{background:linear-gradient(#E3C08A,#C99C5E);border:3px solid #8B6231;border-radius:5px;padding:12px 14px;color:#3A2410;max-width:360px;margin-inline:auto;box-shadow:0 12px 20px -14px rgba(0,0,0,.6)}
.boxcard .stencil{font:700 17px/1.2 "Courier New",monospace;letter-spacing:.04em;text-transform:uppercase;border:2px solid rgba(70,40,15,.55);padding:6px 8px;display:inline-block;margin-bottom:8px}
.boxcard p{margin:.2em 0}.boxcard .m{color:#5a3a1c}
.boxcard.hit{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--hl)}
.boxcard.sel{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--accent)}
.boxcard.drop{outline:3px solid var(--hl)}
.boxcard .b{background:rgba(255,255,255,.55);color:#3A2410;border-color:rgba(70,40,15,.4)}
.row>span{display:block}
.price{display:flex;gap:8px;align-items:center;font-size:14px;color:var(--mute);margin-top:10px}
.price input{width:8.5em}
.bigv{font:600 24px/1.1 var(--serif);margin:.3em 0 0!important;font-variant-numeric:tabular-nums}
.wl li .v{min-width:5.5em;text-align:right}
.zc{display:grid;gap:6px}
.zc .nmi{font:600 20px var(--serif);padding:6px 10px}
.zc .nti{font-size:15px;padding:6px 10px}
.plan{position:relative;height:clamp(260px,calc(100vh - 190px),1100px);min-height:260px;border:1px solid var(--line);border-radius:6px;overflow:hidden;background:var(--panel)}
.plan svg{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none}
.plan .pi{cursor:grab}
.plan text{fill:var(--ink)}.plan .pill{fill:var(--panel);stroke:var(--line2)}.plan .pill+text{fill:var(--ink)}
.pmsg{display:grid;place-items:center;padding:32px 24px;height:auto;min-height:220px;text-align:center;color:var(--mute)}
.ptools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.ptools label{display:flex;gap:6px;align-items:center;font-size:14px;color:var(--mute);white-space:nowrap}
.ptools input{width:5.2em;padding:6px 8px}.ptsp{flex:1}.addm>summary{font:inherit;font-size:14px;line-height:1.2;display:inline-flex;align-items:center}.addm .menu{min-width:220px}.tagd{margin-top:10px}.acts.sm2{margin-top:6px}.tagd summary .m{font-size:13px}.tagd summary{cursor:pointer;color:var(--accent);font:inherit;font-size:14px}.mh{margin:6px 12px 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.wizh{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.presets{align-items:center}
.wcard{border:1px solid var(--line);border-radius:6px;padding:12px 14px;margin-top:10px;background:var(--bg)}
.wch{display:flex;gap:10px;align-items:center}
.wch .mini{width:36px;height:36px;border-radius:8px;flex:none;margin:0;border-width:3px}
.wch b{font:600 18px/1.2 var(--serif);white-space:nowrap}
.wch input{flex:1;min-width:0;padding:6px 10px;font-size:15px}
.wch .x{border:0;background:none;color:var(--mute);font-size:24px;line-height:1;width:36px;height:36px;flex:none}
.wfs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px 14px;margin-top:12px;align-items:end}
.wfld{display:grid;gap:4px;font-size:14px;color:var(--mute)}
.wfld>span{line-height:1.25}
.wfld .step{height:44px}.wfld .step button{width:44px;height:44px}.wfld input,.wfld select{height:44px}
.wfld .seg button{min-height:42px}
.wfld .seg{justify-self:start;width:max-content;max-width:100%}
.wfld .seg button{padding:7px 12px}
.wadd{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.wadd .m{align-self:center;font-size:14px}
.wroom{border:1px solid var(--line);border-radius:6px;padding:12px 14px 14px;margin-top:14px;background:var(--panel)}
.wroom .wcard{background:var(--bg)}
.wrh{display:flex;gap:10px;align-items:center}.wrh input{flex:1;min-width:0;font:600 20px/1.2 var(--serif);padding:6px 10px}
.wrh .x{border:0;background:none;color:var(--mute);font-size:24px;line-height:1;width:36px;height:36px;flex:none}
.whelp{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 4px}
.wsay[open]{flex-basis:100%}.wsay summary{display:inline-flex;list-style:none;cursor:pointer;font:inherit;font-size:14px}.wsay summary::-webkit-details-marker{display:none}
.wsay textarea{display:block;width:100%;margin-top:8px;font:inherit;font-size:15px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
.wsay>p{margin:6px 0 0}.wpre{flex-basis:100%;margin-top:4px}
.empty{padding:28px 16px;text-align:center;color:var(--mute);border:1px dashed var(--line);border-radius:14px}
.wtot{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px 18px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line);align-items:end}
.wtot .auto{font-size:13px;color:var(--mute)}
.ck{display:flex!important;gap:8px;align-items:center;font-size:15px;color:var(--ink)!important}
.imp textarea{width:100%;font:14px/1.45 ui-monospace,Menlo,monospace;padding:10px;border:1px solid var(--line2);border-radius:8px;background:var(--field);color:var(--ink);resize:vertical}
.scroll{overflow-x:auto}
.itab{width:100%;border-collapse:collapse;font-size:14px;margin-top:12px}
.itab th{text-align:left;font-weight:600;color:var(--mute);padding:6px 8px;border-bottom:1px solid var(--line2);white-space:nowrap}
.itab td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}
.itab td.n{text-align:right;font-variant-numeric:tabular-nums}
.stt{display:inline-block;font-size:13px;padding:2px 8px;border-radius:999px;white-space:nowrap}
.stt.exact,.stt.zone{background:light-dark(#E3F0E3,#203324);color:light-dark(#245C2C,#9FD3A6)}
.stt.newz,.stt.news{background:light-dark(#F6ECD4,#3a2f17);color:light-dark(#7A5410,#E8C77A)}
.stt.none{background:light-dark(#F4DEE2,#3a1e25);color:light-dark(#7C2D3E,#E3A1AE)}
.bk li{display:flex;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding:7px 0;font-size:14px}
.bk ul{list-style:none;padding:0;margin:8px 0}
.bk textarea{width:100%;font:13px ui-monospace,monospace;padding:8px;border:1px solid var(--line2);border-radius:8px;background:var(--field);color:var(--ink)}
.filebtn{position:relative;overflow:hidden;display:inline-flex;align-items:center}
.filebtn input{position:absolute;inset:0;opacity:0;cursor:pointer}
@media(max-width:600px){.itab .loc{display:none}}
.toast{width:max-content}.toast button{flex:none}
@media(max-width:600px){.wch{flex-wrap:wrap}.wch input{order:3;flex-basis:100%}.wch .x{margin-left:auto}}
.z-grid .bins{background:#5A3D22}.z-grid .cub{background:#24180F}
.cub .pile small{font-size:11px;opacity:.8;align-self:center}
.hstep{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--mute)}
.hedit{display:flex;flex-wrap:wrap;gap:6px;align-items:end;margin:8px 0}.hedit label{display:grid;gap:2px;font-size:12px;color:var(--mute)}.hedit input{width:64px;padding:6px 8px}.hedit>span{padding-bottom:8px;white-space:nowrap}
.stt.price{background:#E4EEDC;color:#335A22}
.fitf{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid var(--line);font-size:14px;color:var(--mute)}.fitf input{width:5.5em;padding:6px 8px}.find .fitf label{font:inherit;color:var(--ink);margin:0;display:inline}
.zone.fit{outline:3px solid var(--hl);outline-offset:4px;border-radius:10px}
.zroom{display:flex;gap:8px;align-items:center;font-size:14px;color:var(--mute);margin:8px 0}.zroom{white-space:nowrap}.zroom select{flex:1;min-width:0}
.plan .rh{fill:transparent;cursor:move}.plan .rh:hover,.plan .rh.on{fill:rgba(194,59,85,.12)}
.sl,.cub{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.sl.lift,.cub.lift{transform:scale(1.18);box-shadow:0 0 0 3px var(--hl);z-index:2}
.plan .wl{fill:var(--pwall)}.plan .wl.bad{fill:#D2384F}
.plan .dr{cursor:grab}.plan .dhit{fill:transparent}.plan .dr .dsw{fill:rgba(194,59,85,.06);stroke:var(--mute);pointer-events:none}.plan .dr .dth{pointer-events:none}.plan .dr .dth{stroke:var(--pfloor)}
.plan .dr:hover .dsw,.plan .dr.on .dsw{stroke:var(--accent);fill:rgba(194,59,85,.12)}
.plan .pi.lifted{filter:drop-shadow(0 4px 6px rgba(0,0,0,.35));cursor:grabbing}
.plan .guides path{stroke:var(--accent);fill:none}
.plan .pz{position:absolute;right:10px;bottom:10px;display:flex;gap:4px;z-index:2}
.plan .pz button{min-width:40px;height:40px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:600 16px/1 inherit;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.plan .pz button:hover{border-color:var(--accent)}
.dbar{background:rgba(194,59,85,.07);border-radius:10px;padding:6px 8px}
@media (pointer:coarse){.plan .pz button{min-width:44px;height:44px}}
/* a phone: the planner fills the screen; finding, details and Not placed are tabs of a sheet that slides up from the bottom
   (--stg-bot: the height of the app's own tab bar, set by the page) */
@media(max-width:640px){
  .wrap{padding-bottom:calc(var(--stg-bot,0px) + 96px)}
  .top{flex-wrap:nowrap;align-items:center}.top .lede{display:none}.top h1,.compact h1{font-size:24px;margin:0}
  .tools>[data-act=import],.tools>#editBtn,.tools>#helpBtn{display:none}.more .menu .mo{display:block}
  .tabs,.compact .tabs{margin:8px 0}.tab{min-height:40px;padding:5px 12px}
  .side{position:fixed;left:0;right:0;top:auto;bottom:var(--stg-bot,0px);z-index:40;display:flex;flex-direction:column;gap:0;max-height:none;overflow:hidden;padding:0;
    height:var(--sh);background:var(--panel);border-top:1px solid var(--line2);border-radius:18px 18px 0 0;box-shadow:0 -8px 28px rgba(0,0,0,.16);transition:height .25s cubic-bezier(.2,.8,.2,1);--sh:76px}
  .side[data-st=half]{--sh:44dvh}.side[data-st=full]{--sh:calc(100dvh - var(--stg-bot,0px) - 48px)}
  .sgrab{display:block;flex:none;padding:8px 0 6px;cursor:grab;touch-action:none}.sgrab i{display:block;width:40px;height:5px;border-radius:3px;background:var(--line2);margin:0 auto}
  .stabs{display:flex;flex:none;gap:6px;padding:0 12px 10px;touch-action:none}
  .stab{flex:1;border:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-size:14px;font-weight:600;padding:8px 4px;border-radius:10px;white-space:nowrap;min-height:40px}
  .side[data-tab=find] .stab[data-v=find],.side[data-tab=detail] .stab[data-v=detail],.side[data-tab=tray] .stab[data-v=tray]{background:var(--accent);border-color:var(--accent);color:#fff}
  .side[data-tab=find] .stab[data-v=find] .m,.side[data-tab=detail] .stab[data-v=detail] .m,.side[data-tab=tray] .stab[data-v=tray] .m{color:#fff}
  .sbody{display:block;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 12px calc(14px + env(safe-area-inset-bottom,0px))}
  .side[data-st=peek] .sbody{visibility:hidden}
  .sbody>*{display:none}.sbody>.panel,.sbody>.find{border:0;padding:4px 2px;background:none}
  .side[data-tab=find] .sbody>.find,.side[data-tab=detail] .sbody>#detail,.side[data-tab=tray] .sbody>#tray,.side[data-tab=hist] .sbody>.p-hist,.side[data-tab=bk] .sbody>.p-bk{display:block}
  .top{position:relative;z-index:45}.more .menu{z-index:70}
  .s3{height:calc(100dvh - var(--stg-bot,0px) - 214px);min-height:300px}.plan{height:calc(100dvh - var(--stg-bot,0px) - 250px);min-height:260px}
  .s3 .sheet,.s3 .hint{display:none!important}
  .s3 .ctl{left:8px;right:8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;justify-content:flex-start}.s3 .ctl .b{flex:none;padding:6px 10px;font-size:13px}
  .toast{bottom:calc(var(--stg-bot,0px) + 88px)}
}`;
const HTML = _t => `
<div class="wrap">
  <header class="top">
    <div>
      <h1>${_t('Storage planner')}</h1>
      <p class="lede">${_t('Every bottle in its place, from one fridge to a 50,000-bottle cellar. Lay out your rooms, import where things are, then find any bottle in seconds.')}</p>
    </div>
    <div class="tools">
      <button class="b" data-act="import">${_t('Import a list')}</button>
      <button class="b" id="editBtn" data-act="edit" aria-pressed="false">${_t('Customise')}</button>
      <button class="b hq" id="helpBtn" data-act="help" aria-expanded="false" aria-label="${_t('Help: how do I…')}" title="${_t('Help: how do I…')}">?</button>
      <span class="ur" role="group" aria-label="${_t('History')}"><button class="b ic" id="undoBtn" data-act="undo" disabled title="${_t('Undo (Ctrl or Cmd + Z)')}" aria-label="${_t('Undo')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><i id="undoN"></i></button><button class="b ic" id="redoBtn" data-act="redo" disabled title="${_t('Redo (Ctrl or Cmd + Shift + Z)')}" aria-label="${_t('Redo')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg></button></span>
      <details class="more"><summary class="b ic" aria-label="${_t('More')}" title="${_t('More')}">⋯</summary><div class="menu"><button class="mi mo" data-act="import">${_t('Import a list')}</button><button class="mi" data-act="export">${_t('Export a list')}</button><button class="mi mo" id="editMi" data-act="edit">${_t('Customise')}</button><button class="mi mo" data-act="sheet" data-v="hist">${_t('History')}</button><button class="mi mo" data-act="sheet" data-v="bk">${_t('Backups')}</button><button class="mi mo" data-act="help">${_t('Help')}</button></div></details>
    </div>
  </header>
  <div class="tabw"><nav id="tabs" class="tabs" aria-label="${_t('Rooms')}"></nav><div id="pop" class="pop" hidden></div></div>
  <div class="work">
    <section>
      <div id="helpbox"></div>
      <div id="welcome"></div>
      <div id="mbar" hidden></div>
      <div id="bar" class="bar"></div>
      <div id="s2d"></div>
      <div id="s3d" class="s3" hidden><div class="cv"></div><div class="tip" hidden></div><div class="msg">${_t('Loading 3D…')}</div><div class="ctl"><button class="b sm" data-act="cam" data-v="door">${_t('Doorway')}</button><button class="b sm" data-act="cam" data-v="top">${_t('From above')}</button><button class="b sm" data-act="cam" data-v="fit">${_t('Overview')}</button><button class="b sm" data-act="walls">${_t('Low walls')}</button></div><div class="hint">${_t('Drag to turn, pinch or scroll to zoom, right-drag or Shift-drag to pan')}</div><div class="sheet" hidden></div></div>
    </section>
    <aside class="side" data-tab="find" data-st="peek">
      <div class="sgrab" data-act="sgrab" role="button" aria-label="${_t('Details')}"><i></i></div>
      <div class="stabs" role="tablist"><button class="stab" data-act="stab" data-v="find" role="tab">${_t('Find')}</button><button class="stab" data-act="stab" data-v="detail" role="tab">${_t('Details')}</button><button class="stab" data-act="stab" data-v="tray" role="tab">${_t('Not placed')} <span id="stn" class="m"></span></button></div>
      <div class="sbody">
      <div class="find">
        <label for="q">${_t('Find a bottle')}</label>
        <div class="qrow"><input id="q" type="search" placeholder="${_t('Producer, vintage, region')}" autocomplete="off"><button class="b" id="clr" data-act="clearf" hidden>${_t('Clear')}</button></div>
        <div id="chips" class="chips"></div>
        <div id="res"></div>
        <form class="fitf" id="fitf"><label for="fitn">${_t('Room for')}</label><input id="fitn" type="number" min="1" max="5000" placeholder="12" inputmode="numeric"><span>${_t('bottles?')}</span><button class="b sm">${_t('Find space')}</button></form>
        <div id="fitres"></div>
      </div>
      <div id="detail" class="panel"></div>
      <div id="tray" class="panel"></div>
      <div class="panel p-hist"><details id="histBox" open><summary>${_t('History')}</summary><ul id="hist" class="hist"></ul></details></div>
      <div class="panel bk p-bk"><details id="bkBox"><summary>${_t('Backups')}</summary><div id="bk"></div></details></div>
      <div class="panel keysp"><details><summary>${_t('Keyboard and mouse')}</summary>
        <table class="keys"><tbody>
        <tr><td><kbd>Ctrl/Cmd Z</kbd></td><td>${_t('Undo')}</td></tr>
        <tr><td><kbd>Ctrl/Cmd Shift Z</kbd>, <kbd>Ctrl Y</kbd></td><td>${_t('Redo')}</td></tr>
        <tr><td>${_t('{0} click','<kbd>Ctrl/Cmd</kbd>')}</td><td>${_t('Add or remove a bottle from the selection')}</td></tr>
        <tr><td>${_t('{0} click','<kbd>Shift</kbd>')}</td><td>${_t('Select a block from the last bottle')}</td></tr>
        <tr><td>${_t('Drag on empty places')}</td><td>${_t('Box-select bottles')}</td></tr>
        <tr><td>${_t('Drag a bottle')}</td><td>${_t('Move it, or the whole selection; drop it on a rack tile or a box')}</td></tr>
        <tr><td>${_t('Press and hold')}</td><td>${_t('On a phone: lift a bottle, then drag it')}</td></tr>
        <tr><td>${_t('Drag in Plan')}</td><td>${_t('Move racks, bins and boxes; they snap to the walls, and boxes stack')}</td></tr>
        <tr><td><kbd>R</kbd></td><td>${_t('Turn the selected rack or box')}</td></tr>
        <tr><td><kbd>Ctrl/Cmd A</kbd></td><td>${_t('Select every bottle in the section')}</td></tr>
        <tr><td>${_t('{0} or {1}','<kbd>M</kbd>','<kbd>Ctrl/Cmd X</kbd>')}</td><td>${_t('Move the selection, then tap a place ({0} drops it on the focused place)','<kbd>Ctrl/Cmd V</kbd>')}</td></tr>
        <tr><td><kbd>Delete</kbd></td><td>${_t('Take the selection out (to Not placed)')}</td></tr>
        <tr><td>${_t('Arrow keys')}</td><td>${_t('Walk through places; {0} selects','<kbd>Enter</kbd>')}</td></tr>
        <tr><td><kbd>[</kbd> <kbd>]</kbd></td><td>${_t('Previous and next rack in a big cellar')}</td></tr>
        <tr><td><kbd>/</kbd></td><td>${_t('Search')}</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>${_t('Cancel moving, clear the selection')}</td></tr>
        </tbody></table></details></div>
      </div>
    </aside>
  </div>
  <p class="foot">${_t('The cellar shown is sample data, and prices are rough sample figures in Danish kroner. Changes stay in this browser; see Backups.')} <button class="linkb" data-act="sample" id="sampleBtn">${_t('Start over with the sample')}</button></p>
</div>
<div id="toast" class="toast" role="status" hidden></div>`;
const MOUNTED = new WeakMap(); // one planner per element; a new member gets a new element (app.js)
function mount(el, host) {
if (MOUNTED.has(el)) return MOUNTED.get(el);
let booted;
const R = el.attachShadow({ mode: "open" });
const HOST = host || { demo: true }, DEMO = !!HOST.demo;
// its words: English is the source; storage-i18n-<lang>.js holds the others (loaded by the page before mounting).
// _t('Moved {0} to {1}', a, b): the arguments go in as given, so a caller escapes what a member typed
const LANG = ["da", "de", "fr"].includes(HOST.lang) ? HOST.lang : "en", DICT = (window.STORAGE_I18N && window.STORAGE_I18N[LANG]) || {};
const _t = (s, ...a) => { const r = DICT[s] ?? s; return a.length ? r.replace(/\{(\d)\}/g, (m, i) => a[i] ?? m) : r; };
const LOC = { en: "en-GB", da: "da-DK", de: "de-DE", fr: "fr-FR" }[LANG];
R.innerHTML = "<style>" + CSS + "</style>" + HTML(_t);
const live = () => el.isConnected && !el.closest("[hidden]") && !document.querySelector(".modal.open") && !document.body.classList.contains("touring");
if (!DEMO) { // in the cellar: its own words, the save status, and no sample to start over with
  const q = s => R.querySelector(s);
  q("h1").textContent = _t("Storage");
  q(".lede").textContent = _t("Every bottle in its place: draw your fridges, racks and cellar rooms, put the bottles where they really are, then find any of them in seconds. The bottles come from your cellar.");
  q("header.top [data-act=import]").textContent = _t("Place by location");
  q(".foot").innerHTML = '<span id="svst" class="svst" aria-live="polite"></span> ' + _t("Your layout is saved to your account. A bottle you drink or buy in the cellar leaves or joins it here.") + ' <button type="button" class="lnk" data-act="hosttour">' + _t("Take the tour") + '</button> · <a href="storage-demo.html' + (LANG === "en" ? "" : "?lang=" + LANG) + '" target="_blank" rel="noopener">' + _t("Try the demo cellar") + '</a>';
}
const $=s=>R.querySelector(s),$$=s=>[...R.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString(LOC);
const KR=LANG==='da'?' kr.':' kr',kr=n=>fmt(Math.round(n||0))+KR;
const krS=n=>n>=1e6?(n/1e6).toLocaleString(LOC,{maximumFractionDigits:n>=1e7?0:1})+_t('m')+KR:n>=1e4?fmt(Math.round(n/1e3))+_t('k')+KR:kr(n);
const UK=DEMO?'':':'+String(HOST.user||'').toLowerCase();/* each member's own on a shared device */
const KEY='aw-storage-demo-5',UIKEY='aw-storage-ui-4'+UK,SMETA='aw-storage-snapmeta-4'+UK,SDATA='aw-storage-snap-4'+UK+'-';
const STY={red:[_t('Red'),'#6B1A2A'],white:[_t('White'),'#E4D27F'],rose:[_t('Rosé'),'#E89AA6'],spark:[_t('Sparkling'),'#D8B85E'],sweet:[_t('Sweet'),'#CF8A26'],fort:[_t('Fortified'),'#3E1D14']};
const TAG0=['Drink now','Keep','Gift','Celebrate','Weeknight']; // kept in English in the layout, shown with _t (tagN)
const tagN=g=>_t(g);
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
let uid=0;const nid=p=>p+(++uid).toString(36)+Math.floor(Math.random()*46656).toString(36);
const L=r=>r<26?String.fromCharCode(65+r):String.fromCharCode(64+Math.floor(r/26))+String.fromCharCode(65+r%26);
const pl=(n,w,pw)=>`${fmt(n)} ${n===1||(LANG==='fr'&&n===0)?_t(w):_t(pw||w+'s')}`; // the noun in this language: 'bottle' and 'bottles' are both keys
const DEG=Math.PI/180,P=.1,M=.04,BW=.27;
const pileRows=k=>{let r=0,n=0;while(n<k){n+=r%2?2:3;r++}return r};
const HP=.085;/* pitch of bottles lying stacked in a hole */
const holey=z=>z.type==='bin'||(z.type!=='shelf'&&(z.k||1)>1);
const layered=z=>(z.type==='grid'||z.type==='shelf')&&(z.k||1)>1;/* bottles behind bottles: peeled away layer by layer in 3D */
const holeOf=z=>z.hole||{a:1,h:1,d:z.k||1};
const holeTxt=z=>{const o=holeOf(z),k=z.k||1;return o.a*o.h>1?_t('{0} per hole ({1} across × {2} high × {3} deep)',k,o.a,o.h,o.d):_t('{0} deep',k)};
function setHole(z,o){o={a:Math.max(1,o.a|0),h:Math.max(1,o.h|0),d:Math.max(1,o.d|0)};const k=o.a*o.h*o.d;z.k=k;if(k>1)z.hole=o;else delete z.hole;z.slots=new Array(z.rows*z.cols*k).fill(0);return z}

/* ---------- model: wines with ids and prices; each section keeps one array of wine ids, 0 = empty ---------- */
const mkZone=(name,note,type,rows,cols,k=1,cap)=>({id:nid('z'),name,note,type,rows,cols,k,slots:new Array(cap??rows*cols*k).fill(0)});
/* bottles standing or lying freely (on the floor, a shelf, a table): a box with no box, rows of places with no lid */
const looseZone=(i,n)=>{n=Math.max(1,n);const c=n%6===0&&n<=48?6:Math.min(8,n),z=mkZone(i>1?_t('Loose bottles {0}',i):_t('Loose bottles'),'','case',Math.ceil(n/c),c,1,n);z.loose=1;return z};
const mkStore=(kind,name,zs)=>({id:nid('s'),kind,name,zones:zs.map(a=>mkZone(...a))});
function gridFor(n,lo,hi,asp){let b=null;for(let c=Math.max(1,lo);c<=Math.max(lo,hi);c++){const r=Math.ceil(n/c),sc=(r*c-n)*3+Math.abs(r/c-asp)*4;if(!b||sc<b.sc)b={r,c,sc}}return[b.r,b.c]}
const ZN={1:[[_t('Fridge'),'12 °C']],2:[[_t('Upper zone'),_t('7 °C, whites and bubbles')],[_t('Lower zone'),_t('14 °C, reds')]],3:[[_t('Top zone'),_t('6 °C, bubbles')],[_t('Middle zone'),_t('10 °C, whites')],[_t('Bottom zone'),_t('15 °C, reds')]]};
/* a fridge: 1 to 3 temperature zones of shelves. dp bottles front to back in each place on a shelf, the rows behind
   either straight behind or staggered (forskudt), sitting half a bottle over in the hollows of the row in front */
function fridgeZones(cap,zones,dp){cap=Math.max(1,Math.round(cap));zones=Math.max(1,Math.min(3,zones|0));dp=Math.max(1,Math.min(4,dp|0||1));const base=Math.floor(cap/zones),rem=cap%zones;
  return ZN[zones].map(([n,note],i)=>{const m=Math.max(1,base+(i<rem?1:0)),sp=Math.ceil(m/dp),[r,c]=gridFor(sp,Math.min(5,sp),Math.min(12,Math.max(sp,5)),zones===1?1.5:.8);return[n,note,'shelf',r,c,dp,dp>1?sp*dp:m]})}
function fridgeStore(name,cap,zones,dp,stag){const s=mkStore('fridge',name,fridgeZones(cap,zones,dp));if(stag&&(dp|0)>1)s.zones.forEach(z=>z.stag=1);return s}
function rackStore(name,cap,shape,dp){cap=Math.max(1,Math.round(cap));dp=Math.max(1,dp|0||1);
  if(shape!=='bins'&&dp>1){const h=Math.ceil(cap/dp),[r,c]=gridFor(h,Math.min(4,h),24,.6),s=mkStore('rack',name,[[_t('Rack'),_t('{0} bottles deep',dp),'grid',r,c]]);setHole(s.zones[0],{a:1,h:1,d:dp});return s}
  if(shape==='bins'){const[r,c]=gridFor(Math.ceil(cap/6),1,8,.7);return mkStore('rack',name,[[_t('Bins'),'','bin',r,c,6]])}
  const[r,c]=gridFor(cap,Math.min(4,cap),24,.6);return mkStore('rack',name,[[_t('Rack'),'','grid',r,c,1,cap]])}
const RT={'48':[6,8,_t('Bin rack, 6 × 8')],'288':[12,24,_t('Wall rack, 12 × 24')],'800':[20,40,_t('Floor-to-ceiling, 20 × 40')],'niche':[1,6,_t('Wall niches, many bottles per hole')],'custom':[0,0,_t('Custom size')]};
const racksFor=(each,per)=>Math.max(1,Math.ceil(each*1.1/Math.max(1,per)));
function cellarStore(name,each,rr,rc,cases,bins,ho,rooms){ho=ho||{a:1,h:1,d:1};const kk=ho.a*ho.h*ho.d,zs=[],n=racksFor(each,rr*rc*kk),ni=ho.a*ho.h>1;for(let i=1;i<=n;i++)zs.push([ni?_t('Niche wall {0}',i):_t('Rack {0}',i),'','grid',rr,rc]);for(let i=1;i<=cases;i++)zs.push([_t('Case {0}',i),'','case',2,3]);for(let i=1;i<=bins;i++)zs.push([bins>1?_t('Bin cabinet {0}',i):_t('Bin cabinet'),_t('Odd bottles and half cases'),'bin',2,4,6]);const s=mkStore('cellar',name,zs);if(kk>1)s.zones.slice(0,n).forEach(z=>setHole(z,ho));
  rooms=Math.max(1,Math.min(20,rooms|0||1));if(rooms>1){s.rooms=Array.from({length:rooms},(_,i)=>mkRoom(i?_t('Room {0}',i+1):_t('Main room')));s.zones.forEach((z,i)=>{z.room=s.rooms[i<n?Math.floor(i*rooms/n):0].id});s.rooms.push(mkRoom(_t('Hallway'),'hall'))}return s}
const boxGrid=q=>q<=4?[1,q]:q===6?[2,3]:q===12?[3,4]:q===24?[4,6]:gridFor(q,2,8,.7);
const blank=()=>({v:2,wines:{},nextW:1,stores:[],tags:[...TAG0],cur:null});
function addWine(st,o){const id=st.nextW++;st.wines[id]={id,p:o.p,w:o.w||'',v:o.v,s:o.s,r:o.r||'',t:[...(o.t||[])],out:0,price:Math.max(0,+o.price||0)};return st.wines[id]}

const W=[
['Krug','Grande Cuvée 171ème Édition','NV','spark','Champagne',['Celebrate'],[['fridge',0,2]],1900],
['Krug','Vintage','2008','spark','Champagne',['Keep'],[['cellar',2,6]],3600],
['Bollinger','Special Cuvée','NV','spark','Champagne',['Drink now'],[['fridge',0,2]],450],
['Pol Roger','Brut Réserve','NV','spark','Champagne',['Gift'],[['fridge',0,2],['tray',0,1]],400],
['Domaine Leflaive','Puligny-Montrachet 1er Cru Les Pucelles','2017','white','Burgundy',['Drink now'],[['fridge',0,2],['cellar',0,3]],3800],
['Raveneau','Chablis 1er Cru Montée de Tonnerre','2018','white','Burgundy',['Keep'],[['fridge',0,1],['cellar',0,2]],2600],
['Cloudy Bay','Sauvignon Blanc','2023','white','Marlborough',['Weeknight'],[['fridge',0,3],['summer',0,2]],220],
['Domaine Tempier','Bandol Rosé','2022','rose','Provence',['Drink now'],[['fridge',0,2],['summer',0,3]],280],
['Dönnhoff','Hermannshöhle Riesling GG','2019','white','Nahe',[],[['fridge',0,2]],480],
['Marcel Lapierre','Morgon','2022','red','Beaujolais',['Weeknight','Drink now'],[['fridge',1,4],['summer',0,3]],260],
['Produttori del Barbaresco','Barbaresco','2017','red','Piedmont',['Drink now'],[['fridge',1,3],['cellar',1,3]],330],
['López de Heredia','Viña Tondonia Reserva','2010','red','Rioja',['Drink now'],[['fridge',1,2],['cellar',4,3]],420],
['Vietti','Barolo Castiglione','2018','red','Piedmont',[],[['fridge',1,3],['cellar',1,3]],420],
['Armand Rousseau','Gevrey-Chambertin','2019','red','Burgundy',[],[['fridge',1,2],['cellar',0,4]],1300],
['Armand Rousseau','Gevrey-Chambertin 1er Cru Clos St-Jacques','2015','red','Burgundy',['Keep'],[['cellar',0,3]],9500],
['Jean-Louis Chave','Hermitage','2012','red','Rhône',['Keep'],[['cellar',0,2]],2700],
['Trimbach','Riesling Clos Ste Hune','2014','white','Alsace',['Keep'],[['cellar',0,2]],2100],
['Château Léoville Barton','Saint-Julien','2010','red','Bordeaux',['Keep'],[['cellar',1,6],['cellar',6,72,0]],950],
['Château Lynch-Bages','Pauillac','2016','red','Bordeaux',[],[['cellar',1,6],['rack',0,3]],1100],
['Ridge','Monte Bello','2014','red','Santa Cruz Mountains',['Gift'],[['cellar',1,2],['rack',0,1]],1700],
["Château d'Yquem",'Sauternes','2009','sweet','Bordeaux',['Celebrate'],[['cellar',1,2]],4200],
['Egon Müller','Scharzhofberger Riesling Spätlese','2016','sweet','Mosel',['Keep'],[['cellar',1,2],['tray',0,1]],1600],
["Taylor's",'Vintage Port','2011','fort','Douro',['Keep'],[['cellar',3,5],['rack',0,2]],850],
['Niepoort','Colheita Tawny','2003','fort','Douro',['Gift'],[['rack',0,1]],650],
['E. Guigal','Côtes du Rhône','2020','red','Rhône',['Weeknight'],[['rack',0,6],['cellar',4,5],['cellar',6,48,1]],130],
['CVNE','Viña Real Crianza','2019','red','Rioja',['Weeknight'],[['rack',0,5],['cellar',4,6],['cellar',6,30,2]],150],
['Hugel','Gentil','2022','white','Alsace',['Weeknight'],[['rack',0,4],['cellar',4,4]],120],
['Comte Liger-Belair','La Romanée Grand Cru','2020','red','Burgundy',['Keep'],[['cellar',5,6]],19000]];
function seedSample(){
  seed=7;const st=blank();
  const by={fridge:fridgeStore(_t('Wine fridge'),42,2),rack:mkStore('rack',_t('Kitchen rack'),[[_t('Rack'),_t('Away from the window'),'grid',6,8]]),
    cellar:mkStore('cellar',_t('Cellar'),[[_t('Rack A'),_t('Burgundy and Rhône'),'grid',5,10],[_t('Rack B'),_t('Bordeaux and Italy'),'grid',5,10],['Krug 2008',_t('Original wooden case'),'case',2,3],['Vintage Port',_t('Open case'),'case',2,3],[_t('Island bins'),_t('Odd bottles and half cases'),'bin',2,4,6],['Liger-Belair La Romanée 2020',_t('Box of 6, unopened'),'case',2,3],[_t('Wall niches'),_t('Brick niches, 3 bottles deep'),'grid',1,3]]),
    summer:fridgeStore(_t('Summer house fridge'),18,1)};
  // rooms first: the kitchen with its rack and the fridge, the cellar, and the summer house with its fridge
  by.rack.kind='room';by.rack.name=_t('Kitchen');by.rack.zones[0].name=_t('Kitchen rack');const sh={id:nid('s'),kind:'room',name:_t('Summer house'),zones:[]};
  by.fridge.at={sid:by.rack.id};by.summer.at={sid:sh.id};
  by.cellar.zones[2].closed=true;by.cellar.zones[5].closed=true;setHole(by.cellar.zones[6],{a:3,h:11,d:3});
  st.stores=[by.rack,by.fridge,by.cellar,sh,by.summer];
  W.forEach(([p,w,v,s,r,t,where,price])=>{const wn=addWine(st,{p,w,v,s,r,t,price});where.forEach(([k,zi,q,hole])=>{
    if(k==='tray'){wn.out+=q;return}
    const z=by[k].zones[zi];if(hole!=null){for(let i=0;i<q;i++)z.slots[hole*z.k+i]=wn.id;return}const fr=[];z.slots.forEach((x,i)=>{if(!x)fr.push(i)});const s0=z.type==='case'||z.type==='bin'?0:Math.floor(rnd()*fr.length);
    for(let i=0;i<q&&i<fr.length;i++)z.slots[fr[(s0+i)%fr.length]]=wn.id})});
  st.cur=st.stores[0].id;return st}

const PROD=[['Krug','Grande Cuvée','spark','Champagne',2002,2012,.6,1900],['Bollinger','La Grande Année','spark','Champagne',2002,2015,.3,900],['Pol Roger','Cuvée Sir Winston Churchill','spark','Champagne',2002,2015,0,2000],
['Domaine Leflaive','Puligny-Montrachet 1er Cru Les Pucelles','white','Burgundy',2010,2021,0,3800],['Raveneau','Chablis 1er Cru Montée de Tonnerre','white','Burgundy',2010,2021,0,2600],['Coche-Dury','Meursault','white','Burgundy',2008,2020,0,6000],
['Dönnhoff','Hermannshöhle Riesling GG','white','Nahe',2012,2022,0,480],['Trimbach','Riesling Clos Ste Hune','white','Alsace',2005,2018,0,2100],['Hugel','Riesling Grossi Laüe','white','Alsace',2010,2018,0,450],['Cloudy Bay','Sauvignon Blanc','white','Marlborough',2021,2023,0,220],
['Egon Müller','Scharzhofberger Riesling Spätlese','sweet','Mosel',2005,2021,0,1600],["Château d'Yquem",'Sauternes','sweet','Bordeaux',1990,2017,0,4200],['Domaine Tempier','Bandol Rosé','rose','Provence',2020,2023,0,280],
['Armand Rousseau','Chambertin','red','Burgundy',2005,2020,0,14000],['Armand Rousseau','Gevrey-Chambertin 1er Cru Clos St-Jacques','red','Burgundy',2005,2020,0,9500],['Domaine de la Romanée-Conti','Échézeaux','red','Burgundy',2005,2019,0,18000],
['Comte Georges de Vogüé','Chambolle-Musigny','red','Burgundy',2008,2020,0,1800],['Jean-Louis Chave','Hermitage','red','Rhône',2000,2019,0,2700],['E. Guigal','Côte-Rôtie La Landonne','red','Rhône',2000,2018,0,3500],
['Château Rayas','Châteauneuf-du-Pape','red','Rhône',2000,2018,0,9000],['Château Léoville Barton','Saint-Julien','red','Bordeaux',1995,2020,0,950],['Château Lynch-Bages','Pauillac','red','Bordeaux',1995,2020,0,1100],
['Château Latour','Pauillac','red','Bordeaux',1990,2018,0,6500],['Château Margaux','Margaux','red','Bordeaux',1990,2018,0,6000],['Château Montrose','Saint-Estèphe','red','Bordeaux',1995,2020,0,1300],
['Vietti','Barolo Rocche di Castiglione','red','Piedmont',2004,2019,0,1100],['Giacomo Conterno','Barolo Francia','red','Piedmont',2004,2019,0,1800],['Produttori del Barbaresco','Barbaresco Riserva Asili','red','Piedmont',2004,2019,0,700],
['Biondi-Santi','Brunello di Montalcino','red','Tuscany',2004,2018,0,1400],['Tenuta San Guido','Sassicaia','red','Tuscany',2000,2020,0,2500],['López de Heredia','Viña Tondonia Reserva','red','Rioja',2001,2012,0,420],
['Vega Sicilia','Único','red','Ribera del Duero',1995,2014,0,4000],['Ridge','Monte Bello','red','Santa Cruz Mountains',2000,2019,0,1700],['Marcel Lapierre','Morgon','red','Beaujolais',2018,2023,0,260],
["Taylor's",'Vintage Port','fort','Douro',1977,2017,0,850],['Niepoort','Vintage Port','fort','Douro',1985,2017,0,700]];
function makePool(st,n){
  const seen=new Set(Object.values(st.wines).map(w=>w.p+'|'+w.w+'|'+w.v)),pool=[];
  for(let k=0;k<n*4&&pool.length<n;k++){
    const[p,w,s,r,a,b,nv,base]=PROD[Math.floor(rnd()*PROD.length)],v=rnd()<nv?'NV':String(a+Math.floor(rnd()*(b-a+1))),key=p+'|'+w+'|'+v;if(seen.has(key))continue;seen.add(key);
    const age=v==='NV'?3:2026-+v,t=[];
    if((s==='red'&&age>=15)||((s==='white'||s==='rose')&&age>=4)||/Lapierre|Cloudy|Tempier/.test(p))t.push('Drink now');
    if(s==='red'&&age<10&&!/Lapierre/.test(p))t.push('Keep');
    if(s==='spark'&&rnd()<.4)t.push('Celebrate');
    if(rnd()<.05)t.push('Gift');
    if(/Lapierre|Cloudy|Tempier/.test(p))t.push('Weeknight');
    pool.push(addWine(st,{p,w,v,s,r,t,price:Math.round(base*(1+Math.max(0,age-10)*.03)/10)*10}))}
  return pool}
function fill(st,stores,total,pool){
  const caps=stores.reduce((a,s)=>a+cap(s),0);if(!caps||!pool.length)return;
  const f=Math.min(.95,total/caps),light=pool.filter(w=>/white|spark|rose/.test(w.s)),dark=pool.filter(w=>!/white|spark|rose/.test(w.s));let placed=0;
  stores.forEach(s=>s.zones.forEach(z=>{
    const tgt=Math.min(Math.round(z.slots.length*f),total-placed),pp=s.kind==='fridge'?(/upper|top/i.test(z.name)?light:/lower|bottom/i.test(z.name)?dark:pool):pool,use=pp.length?pp:pool;let i=0,n=0;
    while(n<tgt&&i<z.slots.length){const w=use[Math.floor(rnd()*use.length)],lot=z.type==='case'?6:s.kind==='fridge'?1+Math.floor(rnd()*3):[6,6,12,12,12,24][Math.floor(rnd()*6)];
      for(let j=0;j<lot&&n<tgt&&i<z.slots.length;j++){z.slots[i++]=w.id;n++}
      if(s.kind!=='fridge'&&z.type!=='case'&&rnd()<.18)i+=1+Math.floor(rnd()*2)}
    placed+=n}));
  let left=total-placed;while(left>0){const w=pool[Math.floor(rnd()*pool.length)],k=Math.min(left,6);w.out+=k;left-=k}}

/* ---------- floor plan geometry (metres). A section's plan position is its footprint centre plus a turn of 0, 90, 180 or 270 degrees; 0 faces the door ---------- */
// a fridge shelf, rows deep: straight rows lie one bottle (30 cm) behind the other, all bottoms to the glass. Staggered
// rows are turned round in turn, half a place over, and nest: the turned bottle's body lies beside the front bottles'
// necks. With places 11.4 cm apart (a 4 cm gap between 7.4 cm bottles) the pair needs 43.7 cm, not 60 — worked out on
// the 3D bottle's own profile with 3 mm air; a narrower gap gains almost nothing (51 cm at 3 cm), a wider one little.
const SGW=.114,NEST=.437,BL=.305;
const shelfD=z=>{const k=z.k||1;return z.stag&&k>1?(k%2?(k-1)/2*NEST+BL:k/2*NEST):k*BL};
function zdims(z){
  if(z.type==='cab'){const ds=z.fs.zones.map(zdims);return{w:Math.max(.5,...ds.map(d=>d.w))+.1,h:ds.reduce((a,d)=>a+d.h,0)+.3,d:Math.max(.55,...ds.map(d=>d.d))+.1,rh:P,cw:P}}
  if(z.type==='bin'){const bh=.06+.078+(pileRows(z.k||1)-1)*.066;return{w:z.cols*BW+.04,h:z.rows*bh+.04,d:.36,rh:bh,cw:BW}}
  if(z.type==='shelf'){const rh=P*1.2,k=z.k||1,sg=z.stag&&k>1,cw=sg?SGW:P;return{w:z.cols*cw+2*M+(sg?cw/2:0),h:z.rows*rh+2*M,d:Math.max(.42,shelfD(z)+.04),rh,cw}}
  if((z.k||1)>1){const o=holeOf(z),cw=Math.max(P,o.a*HP+.03),rh=Math.max(P,o.h*HP+.03);return{w:z.cols*cw+2*M,h:z.rows*rh+2*M,d:Math.max(.36,o.d*.3+.06),rh,cw}}
  return{w:z.cols*P+2*M,h:z.rows*P+2*M,d:.36,rh:P,cw:P}}
function foot(z,pp){const d=zdims(z),p=pp||z.pl,sw=p.a%180!==0,hw=(sw?d.d:d.w)/2,hd=(sw?d.w:d.d)/2;return{x0:p.x-hw,x1:p.x+hw,z0:p.z-hd,z1:p.z+hd,hw,hd}}
const ovl=(a,b)=>a.x0<b.x1-.01&&b.x0<a.x1-.01&&a.z0<b.z1-.01&&b.z0<a.z1-.01;
function toCenter(ox,oz,a,w,d){const c=Math.cos(a*DEG),s=Math.sin(a*DEG),lx=w/2,lz=-d/2;return{x:ox+lx*c+lz*s,z:oz-lx*s+lz*c}}
const wallHint=n=>/\bback|bag\b|bagerst|hinten|\bfond\b/i.test(n)?1:/\bleft|venstre|\blinks|gauche/i.test(n)?0:/\bright|højre|rechts|droite/i.test(n)?2:-1;
/* rooms: a storage can span several rooms on one floor. A room is a rectangle with its centre at (x,z); a section's pl is measured from the centre of its own room */
const roomsOf=s=>s.rooms||[];
const roomOf=(s,z)=>{const rs=roomsOf(s);return rs.find(r=>r.id===z.room)||rs[0]};
/* a fridge can stand in a room of a rack or a cellar (its at: {sid, room, x, z, a}). On that plan it is one cabinet:
   an item like a rack (type 'cab', id 'F' + the fridge's id) whose place is the fridge's at */
const hostOf=f=>f&&f.kind==='fridge'&&f.at&&S.stores.find(x=>x.id===f.at.sid&&x.kind!=='fridge')||null;
const CABS=new WeakMap();
function cabOf(f){let c=CABS.get(f);if(c)return c;c={id:'F'+f.id,type:'cab',fs:f,note:'',get name(){return f.name},get slots(){return f.zones.flatMap(z=>z.slots)},
  get pl(){return f.at&&f.at.x!=null?f.at:null},set pl(v){if(!f.at)return;if(!v){delete f.at.x;delete f.at.z;delete f.at.a}else{f.at.x=v.x;f.at.z=v.z;f.at.a=v.a}},
  get room(){return f.at&&f.at.room},set room(v){if(f.at)f.at.room=v}};CABS.set(f,c);return c}
const guests=s=>S.stores.filter(f=>hostOf(f)===s).map(cabOf);
const items=s=>s.kind==='fridge'?s.zones:[...s.zones,...guests(s)];
const unPl=z=>{if(z.type==='cab')z.pl=null;else delete z.pl};
const zonesIn=(s,r)=>items(s).filter(z=>roomOf(s,z)===r);
const mkRoom=(name,kind)=>({id:nid('r'),name,...(kind?{kind}:{})});
const WT=.2;/* wall thickness between rooms, metres */
const isHall=R=>R.kind==='hall';
const uniq=(base,more=[])=>{const re=new RegExp('^'+base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( \\d+)?$'),n=[...S.stores,...more].filter(s=>re.test(s.name)).length;return n?`${base} ${n+1}`:base};
const room1=s=>s.kind==='cellar'?_t('Main room'):s.name; // a rack's or boxes' first room is called what the place is
/* rooms first: a tab is a room, and racks, boxes and fridges stand in it. A layout from before, where a rack's storage
   was called one thing ("Wine rack") and its one room another ("Main room"), becomes that room, its rack taking the old
   name; a fridge standing on its own moves into a room: the first there is, or a new one */
const DEFRACK=new Set(['Rack',_t('Rack')]);
function roomsFirst(dry){let ch=0;
  S.stores.forEach(s=>{const R=solo(s);if(!R||R.name===s.name)return;ch++;if(dry)return;
    if(s.kind==='room'){R.name=s.name;return} // a room's name is its tab's: one name, one place
    const gz=s.zones.filter(z=>z.type==='grid');if(gz.length===1&&DEFRACK.has(gz[0].name))gz[0].name=s.name;s.name=R.name;s.kind='room'});
  const lone=S.stores.filter(f=>f.kind==='fridge'&&!hostOf(f));if(!lone.length)return ch;ch++;if(dry)return ch;
  let h=S.stores.find(x=>x.kind!=='fridge');if(!h){h={id:nid('s'),kind:'room',name:_t('Kitchen'),zones:[]};S.stores.unshift(h)}
  ensurePlan(h);const R=h.rooms.find(r=>!isHall(r))||h.rooms[0];lone.forEach(f=>{f.at={sid:h.id,room:R.id};if(S.cur===f.id)S.cur=h.id});ensurePlan(h);return ch}
const solo=s=>{const rs=roomsOf(s).filter(r=>!isHall(r));return s.kind!=='fridge'&&s.kind!=='cellar'&&rs.length===1?rs[0]:null}; // a rack's or boxes' one room is the place itself
/* doors sit on a wall of their room: f (front, the door side), b (back), l, r; t is the offset of the door's centre along that wall from the wall's middle */
const defDoors=R=>isHall(R)?[{wall:'l',t:0,w:1}]:[{wall:'f',t:0,w:.9}];
const wallLen=(R,wl)=>wl==='f'||wl==='b'?R.w:R.d;
function doorSpan(R,D){const L=wallLen(R,D.wall),w=Math.min(D.w,L-.1),t=Math.max(-L/2+w/2,Math.min(L/2-w/2,D.t));return{w,t}}
/* the floor a door needs to swing open, in room coordinates */
function doorClear(R,D){const{w,t}=doorSpan(R,D);
  return D.wall==='f'?{x0:t-w/2,x1:t+w/2,z0:R.d/2-w,z1:R.d/2}:D.wall==='b'?{x0:t-w/2,x1:t+w/2,z0:-R.d/2,z1:-R.d/2+w}:D.wall==='l'?{x0:-R.w/2,x1:-R.w/2+w,z0:t-w/2,z1:t+w/2}:{x0:R.w/2-w,x1:R.w/2,z0:t-w/2,z1:t+w/2}}
/* every wall of every room as global segments, with door openings cut out, also where a neighbour's door goes through the shared wall */
function wallSegs(s){const rs=roomsOf(s),ops=[],out=[];
  rs.forEach(R=>(R.doors||[]).forEach(D=>{const{w,t}=doorSpan(R,D),h=D.wall==='f'||D.wall==='b';
    ops.push({h,line:h?R.z+(D.wall==='f'?R.d/2:-R.d/2):R.x+(D.wall==='l'?-R.w/2:R.w/2),c0:(h?R.x:R.z)+t-w/2,c1:(h?R.x:R.z)+t+w/2})}));
  rs.forEach(R=>{const W=[['b',true,R.z-R.d/2,R.x-R.w/2,R.x+R.w/2],['f',true,R.z+R.d/2,R.x-R.w/2,R.x+R.w/2],['l',false,R.x-R.w/2,R.z-R.d/2,R.z+R.d/2],['r',false,R.x+R.w/2,R.z-R.d/2,R.z+R.d/2]];
    W.forEach(([side,h,line,a0,a1])=>{let parts=[[a0,a1]];
      ops.filter(o=>o.h===h&&Math.abs(o.line-line)<=WT+.25).forEach(o=>{parts=parts.flatMap(([p0,p1])=>o.c1<=p0||o.c0>=p1?[[p0,p1]]:[[p0,o.c0],[o.c1,p1]].filter(([q0,q1])=>q1-q0>.02))});
      const sgn=side==='b'||side==='l'?-1:1;
      parts.forEach(([p0,p1])=>{const q=line+sgn*(WT+.1),cov=rs.reduce((a,o)=>{if(o===R)return a;const c=h?o.z:o.x,hd=h?o.d/2:o.w/2,m0=(h?o.x-o.w/2:o.z-o.d/2)-WT,m1=(h?o.x+o.w/2:o.z+o.d/2)+WT;return Math.abs(q-c)<hd+.02?a+Math.max(0,Math.min(p1,m1)-Math.max(p0,m0)):a},0),inner=cov>=(p1-p0)*.5;
        out.push({R,side,h,line,p0,p1,inner,sgn})})})});
  return out}
function autoRoom(s,r){if(isHall(r)&&!zonesIn(s,r).length){r.w=r.w||4;r.d=r.d||1.4;return}
  const its=zonesIn(s,r).map(z=>({z,...zdims(z)})),g=.12,len=q=>q.reduce((a,i)=>a+i.w+g,0)-(q.length?g:0);
  its.forEach(i=>{i.z.room=r.id;unPl(i.z)});
  const set=(it,ox,oz,a)=>{it.z.pl={...toCenter(ox,oz,a,it.w,it.d),a:((a%360)+360)%360}};
  const wt=t=>t==='grid'||t==='shelf'||t==='cab',wall=its.filter(i=>wt(i.z.type)),isl=its.filter(i=>!wt(i.z.type));
  if(wall.length<=24&&len(wall)<=21){
    const runs=[[],[],[]];wall.filter(i=>wallHint(i.z.name)>=0).forEach(i=>runs[wallHint(i.z.name)].push(i));
    wall.filter(i=>wallHint(i.z.name)<0).forEach(i=>{let b=1;for(const j of[0,2])if(len(runs[j])<len(runs[b])-.01||(runs[b].length&&!runs[j].length&&j!==b))b=j;runs[b].push(i)});
    const iw=isl.reduce((a,i)=>a+i.w+.45,0)-(isl.length?.45:0),D=Math.max(len(runs[0])+1.4,len(runs[2])+1.4,isl.length?3.2:2.4),Wd=Math.max(len(runs[1])+1.8,isl.length?Math.min(iw,8)+2.6:0,2.6);
    let p=D/2-.7;runs[0].forEach(it=>{set(it,-Wd/2+it.d,p,90);p-=it.w+g});
    p=-len(runs[1])/2;runs[1].forEach(it=>{set(it,p,-D/2+it.d,0);p+=it.w+g});
    p=-D/2+.7;runs[2].forEach(it=>{set(it,Wd/2-it.d,p,270);p+=it.w+g});
    let x=-Math.min(iw,8)/2,zr=.5;isl.forEach(it=>{if(x+it.w>Math.min(iw,8)/2+.01&&x>-Math.min(iw,8)/2){x=-Math.min(iw,8)/2;zr+=.75}set(it,x,zr,0);x+=it.w+.45});
    r.w=+Wd.toFixed(2);r.d=+Math.max(D,zr+1.2).toFixed(2);return}
  const sum=its.reduce((a,i)=>a+i.w+.25,0),run=Math.max(5,Math.sqrt(sum*1.8));let x=0,row=0;
  its.forEach(it=>{if(x>0&&x+it.w>run){x=0;row++}it._x=x;it._r=row;x+=it.w+.25});
  const mx=Math.max(...its.map(i=>i._x+i.w)),nr=row+1;
  its.forEach(it=>set(it,it._x-mx/2,-(nr-1)*.9+it._r*1.8+it.d/2,0));
  r.w=+(mx+2).toFixed(2);r.d=+((nr-1)*1.8+2.8).toFixed(2)}
/* rooms side by side, back walls in line, the whole floor centred */
function layoutRooms(s){const rs=roomsOf(s).filter(r=>!isHall(r)),hs=roomsOf(s).filter(isHall),tot=rs.reduce((a,r)=>a+r.w+WT,0)-WT,md=Math.max(...rs.map(r=>r.d));let x=-tot/2;
  rs.forEach(r=>{r.x=+(x+r.w/2).toFixed(2);r.z=+(r.d/2-md/2).toFixed(2);x+=r.w+WT});
  let zf=md/2+WT;hs.forEach(h=>{h.w=+Math.max(2,tot).toFixed(2);h.d=h.d&&h.d<4?h.d:1.4;h.x=0;h.z=+(zf+h.d/2).toFixed(2);zf+=h.d+WT})}
function autoPlan(s){if(!roomsOf(s).length)s.rooms=[mkRoom(room1(s))];s.rooms.forEach(r=>autoRoom(s,r));layoutRooms(s)}
const inRoom=(f,R)=>f.x0>=-R.w/2-.001&&f.x1<=R.w/2+.001&&f.z0>=-R.d/2-.001&&f.z1<=R.d/2+.001;
function fits(s,z,p){const f=foot(z,p),R=roomOf(s,z);if(!inRoom(f,R))return false;if((R.doors||[]).some(D=>ovl(f,doorClear(R,D))))return false;return!items(s).some(x=>x!==z&&x.pl&&roomOf(s,x)===R&&ovl(f,foot(x)))}
function placeFree(s,z){
  const d=zdims(z),R=roomOf(s,z),h=wallHint(z.name),st=Math.max(.1,Math.round(Math.max(R.w,R.d)/60*10)/10),c=[];z.room=R.id;
  const along=a=>{if(a===1)for(let x=-R.w/2+d.w/2;x<=R.w/2-d.w/2+.001;x+=st)c.push({x,z:-R.d/2+d.d/2,a:0});
    if(a===0)for(let q=R.d/2-d.w/2-.6;q>=-R.d/2+d.w/2-.001;q-=st)c.push({x:-R.w/2+d.d/2,z:q,a:90});
    if(a===2)for(let q=-R.d/2+d.w/2;q<=R.d/2-d.w/2-.6+.001;q+=st)c.push({x:R.w/2-d.d/2,z:q,a:270})};
  const floor=()=>{for(let q=R.d/2-d.d/2-.4;q>=-R.d/2+d.d/2;q-=st)for(let k=0;k<=R.w/st;k++){const x=(k%2?-1:1)*Math.ceil(k/2)*st;if(Math.abs(x)<=R.w/2-d.w/2)c.push({x,z:q,a:0})}};
  if(h>=0)along(h);
  if(z.type==='grid'||z.type==='shelf'||z.type==='cab'){[1,0,2].forEach(along);floor()}else floor();
  for(const p of c)if(fits(s,z,p)){z.pl={x:+p.x.toFixed(2),z:+p.z.toFixed(2),a:p.a};return}
  if(z.type==='case'&&!z.loose){const o=s.zones.find(x=>x!==z&&x.type==='case'&&!x.loose&&x.pl&&roomOf(s,x)===R);if(o){z.pl={...o.pl};return}}
  const add=d.d+.8;R.d=+(R.d+add).toFixed(2);R.z=+((R.z||0)+add/2).toFixed(2);items(s).forEach(x=>{if(x!==z&&x.pl&&roomOf(s,x)===R)x.pl.z=+(x.pl.z-add/2).toFixed(3)});
  z.pl={x:0,z:+(R.d/2-d.d/2-.3).toFixed(2),a:0}}
function ensurePlan(s){if(!s||s.kind==='fridge')return;
  if(s.room&&!s.rooms){s.rooms=[{...mkRoom(room1(s)),w:s.room.w,d:s.room.d,x:0,z:0}];delete s.room}
  if(!roomsOf(s).length)s.rooms=[mkRoom(room1(s))];
  s.rooms.forEach(R=>{if(!R.doors)R.doors=defDoors(R)});
  items(s).forEach(z=>{if(!s.rooms.some(r=>r.id===z.room))z.room=(s.rooms.find(r=>!isHall(r))||s.rooms[0]).id});
  let lay=false;s.rooms.forEach(r=>{if(r.w==null){autoRoom(s,r);lay=true}});if(lay)layoutRooms(s);
  items(s).forEach(z=>{if(!z.pl)placeFree(s,z)})}
function floorBox(s){const rs=roomsOf(s);return{x0:Math.min(...rs.map(r=>r.x-r.w/2)),x1:Math.max(...rs.map(r=>r.x+r.w/2)),z0:Math.min(...rs.map(r=>r.z-r.d/2)),z1:Math.max(...rs.map(r=>r.z+r.d/2))}}

/* ---------- state ---------- */
let S=null;
const valid=o=>o&&o.v===2&&Array.isArray(o.stores)&&o.stores.length&&o.wines&&typeof o.wines==='object';
/* ---------- the real cellar: the wines and their bottle counts come from it (HOST.wines()), the layout from the
   account's "Lager" tab. A place holds a wine's id here; the saved layout maps each id to a key of the wine
   (producer, name, vintage, size), so a place keeps its wine when rows move in the sheet ---------- */
const wkey=w=>[w.producer,w.name,w.vintage,w.size].map(x=>String(x??'').trim().toLowerCase()).join('|');
const styK=w=>{const t=(w.style||'')+' '+(w.type||'');return /bobler|mousser|spark|champ|crémant|cava|prosecco|sekt/i.test(t)?'spark':/hedvin|fortif|port|sherry|madeira|marsala/i.test(t)?'fort':/sød|dessert|sweet|sauternes|tokaj|eiswein|auslese/i.test(t)?'sweet':/ros/i.test(t)?'rose':/hvid|white|blanc/i.test(t)?'white':'red'};
const priceOf=w=>Math.max(0,Math.round(w.value!=null?w.value:w.price!=null?w.price:0));
/* match the saved ids to the cellar's wines now: a wine gone or drunk to the last bottle leaves its places; more
   bottles placed than the cellar has (drunk on the cellar page) leave places from the end; new bottles wait in Not
   placed. Returns how many bottles left their places. */
function syncWines(meta){
  const byKey=new Map();
  (HOST.wines()||[]).filter(w=>w.left>0).forEach(w=>{const k0=wkey(w);let k=k0,n=1;while(byKey.has(k))k=k0+'#'+(++n);byKey.set(k,w)});
  const nw={},seen=new Set();
  Object.entries(meta||{}).forEach(([id,e])=>{const w=e&&byKey.get(e.k);if(!w||seen.has(e.k))return;seen.add(e.k);nw[id]=wineFrom(+id,e.k,w,e.t)});
  byKey.forEach((w,k)=>{if(!seen.has(k)){const id=S.nextW++;nw[id]=wineFrom(id,k,w,[])}});
  S.wines=nw;let gone=0;const n=new Map();
  S.stores.forEach(s=>s.zones.forEach(z=>{for(let i=0;i<z.slots.length;i++){const v=z.slots[i];if(!v)continue;if(!nw[v]){z.slots[i]=0;gone++;continue}n.set(v,(n.get(v)||0)+1)}}));
  Object.values(nw).forEach(w=>{let extra=(n.get(w.id)||0)-w.left;
    for(let si=S.stores.length-1;si>=0&&extra>0;si--){const zs=S.stores[si].zones;for(let zi=zs.length-1;zi>=0&&extra>0;zi--){const sl=zs[zi].slots;for(let i=sl.length-1;i>=0&&extra>0;i--)if(sl[i]===w.id){sl[i]=0;extra--;gone++}}}
    w.out=Math.max(0,w.left-Math.min(n.get(w.id)||0,w.left))});
  return gone}
function wineFrom(id,k,w,t){return{id,k,p:w.producer||'',w:w.name||w.commune||'',v:w.vintage===''||w.vintage==null?'NV':String(w.vintage),s:styK(w),r:w.region||'',t:[...(t||[])],out:0,price:priceOf(w),row:w.row,left:w.left,loc:w.location||''}}
// the open tab is saved as its room, so going between a fridge's shelves (Front) and its room (Plan, 3D) isn't a change
const layoutText=()=>JSON.stringify({v:2,stores:S.stores,tags:S.tags,cur:(hostOf(cur())||{}).id||S.cur,nextW:S.nextW,wines:Object.fromEntries(Object.values(S.wines).map(w=>[w.id,{k:w.k,t:w.t}]))});
// names the planner gave in English (a layout made before the page was in this language) shown in this one;
// a name the member typed is left alone
const NAME0=['Rack','Bins','Fridge','Upper zone','Lower zone','Top zone','Middle zone','Bottom zone','Loose bottles','Bin cabinet','Wine fridge','Cellar','Boxes','Kitchen rack','Summer house fridge','Rack A','Rack B','Island bins','Wall niches'],
  NOTE0=['7 °C, whites and bubbles','14 °C, reds','6 °C, bubbles','10 °C, whites','15 °C, reds','Odd bottles and half cases','Away from the window','Burgundy and Rhône','Bordeaux and Italy','Original wooden case','Open case','Box of 6, unopened','Brick niches, 3 bottles deep'];
function deEn(stores){if(LANG==='en')return;const NUMK=['Box {0}','Case {0}','Rack {0}','Loose bottles {0}','Niche wall {0}','Bin cabinet {0}','{0} bottles deep'];
  const one=(x,list)=>{if(typeof x!=='string')return x;if(list.includes(x))return _t(x);
    for(const k of NUMK){const[a,b]=k.split('{0}'),n=x.startsWith(a)&&x.endsWith(b)?x.slice(a.length,x.length-b.length):'';if(/^\d+$/.test(n))return _t(k,n)}
    const m=x.match(/^(.+) (\d+)$/);return m&&(m[1]==='Wine fridge'||m[1]==='Cellar')?_t(m[1])+' '+m[2]:x};
  stores.forEach(st=>{st.name=one(st.name,NAME0);(st.zones||[]).forEach(z=>{z.name=one(z.name,NAME0);z.note=one(z.note,NOTE0)})})}
function fromLayout(txt){let o=null;try{o=txt?JSON.parse(txt):null}catch(e){}
  S={v:2,wines:{},nextW:1,stores:[],tags:[...TAG0],cur:null};
  if(o&&Array.isArray(o.stores)){S.stores=o.stores;S.tags=Array.isArray(o.tags)?o.tags:[...TAG0];S.cur=o.cur||null;S.nextW=Math.max(1,o.nextW|0)}
  S.stores.forEach(st=>st.zones.forEach(z=>{z.slots=z.slots.map(v=>+v||0)}));deEn(S.stores);
  const meta=o&&o.wines||{};Object.keys(meta).forEach(id=>{S.nextW=Math.max(S.nextW,+id+1)});
  return syncWines(meta)}
if(DEMO){try{const raw=localStorage.getItem(KEY)||localStorage.getItem('aw-storage-demo-4');if(raw){const o=JSON.parse(raw);if(valid(o)){S=o;deEn(S.stores)}}}catch(e){}
  if(!S)S=seedSample()}
else{const g=fromLayout(HOST.layout);if(g)setTimeout(()=>toast(goneTxt(g)),400)}
let UI={view:'2d',welcome:DEMO||!S.stores.length}; // a member's saved layout: no "New here?" on a new device
try{Object.assign(UI,JSON.parse(localStorage.getItem(UIKEY)||'{}'))}catch(e){}UI.sh='peek';
const saveUI=()=>{try{localStorage.setItem(UIKEY,JSON.stringify(UI))}catch(e){}};
let fitSet=new Set(),fitN=0,peel={},multi=new Set(),anchor=null,emptySel=null,zsel=null,moving=null,q='',F=new Set(),edit=false,wiz=null,imp=null,boxForm=false,confirmK=null,selMode=false,flash=new Set(),oz={},pop=null;
let zmap=new Map(),hitSet=new Set(),wc=new Map(),isActive=false,actN=0,pq='',trq='',lastW=0;
const past=[],future=[];

const nm=w=>`${w.p}${w.w?' '+w.w:''} ${w.v}`;
const cur=()=>S.stores.find(s=>s.id===S.cur)||S.stores[0];
const cap=s=>s.zones.reduce((a,z)=>a+z.slots.length,0);
const used=z=>{let n=0;for(const v of z.slots)if(v)n++;return n};
const usedS=s=>s.zones.reduce((a,z)=>a+used(z),0);
const zval=z=>{let t=0;for(const v of z.slots)if(v)t+=S.wines[v].price||0;return t};
const sval=s=>s.zones.reduce((a,z)=>a+zval(z),0);
const allBottles=()=>S.stores.reduce((a,s)=>a+usedS(s),0)+Object.values(S.wines).reduce((a,w)=>a+w.out,0);
const allValue=()=>S.stores.reduce((a,s)=>a+sval(s),0)+Object.values(S.wines).reduce((a,w)=>a+w.out*(w.price||0),0);
const big=s=>s.zones.length>8||cap(s)>700;
// a deep fridge shelf whose rows behind can't be seen without pulling the front out: the member names what lies
// behind in any order, and it is kept as somewhere behind on that shelf (z.ro: those shelves, counted from 0)
const behind=(z,i)=>z.type==='shelf'&&(z.k||1)>1&&i%z.k>0,shelfOf=(z,i)=>Math.floor(Math.floor(i/(z.k||1))/z.cols),
  rough=(z,i)=>behind(z,i)&&Array.isArray(z.ro)&&z.ro.includes(shelfOf(z,i));
// a section's places in the order you'd walk them; on a deep fridge shelf the front row first, left to right, then the row behind
const walk=z=>{const n=z.slots.length,k=z.k||1;if(z.type!=='shelf'||k<2)return Array.from({length:n},(_,i)=>i);const o=[],sp=Math.ceil(n/k);
  for(let r=0;r*z.cols<sp;r++)for(let j=0;j<k;j++)for(let c=0;c<z.cols;c++){const cu=r*z.cols+c,i=cu*k+j;if(cu<sp&&i<n)o.push(i)}return o};
const pos=(z,i)=>{if(rough(z,i))return _t('shelf {0}, somewhere behind',shelfOf(z,i)+1);if(holey(z)){const cu=Math.floor(i/(z.k||1));return _t(z.type==='bin'?'bin {0}':'hole {0}',L(Math.floor(cu/z.cols))+(cu%z.cols+1))}const r=Math.floor(i/z.cols),c=i%z.cols;if(z.type==='shelf'&&(z.k||1)>1){const k=z.k,cu=Math.floor(i/k),j=i%k,r1=Math.floor(cu/z.cols)+1,c1=cu%z.cols+1;return j===0?_t('shelf {0}, no. {1}, front',r1,c1):k===2?_t('shelf {0}, no. {1}, behind',r1,c1):_t('shelf {0}, no. {1}, row {2} from the front',r1,c1,j+1)}return z.type==='shelf'?_t('shelf {0}, no. {1}',r+1,c+1):L(r)+(c+1)};
const PIN='<svg width="13" height="15" viewBox="0 0 13 15" aria-hidden="true"><path d="M6.5 0C3 0 .5 2.6.5 5.8c0 4 6 9.2 6 9.2s6-5.2 6-9.2C12.5 2.6 10 0 6.5 0zm0 8.1a2.3 2.3 0 110-4.6 2.3 2.3 0 010 4.6z" fill="currentColor"/></svg>';
const crumb=(s,z,i)=>`<span class="crumb">${PIN}${esc(s.name)} › ${roomsOf(s).length>1?esc(roomOf(s,z).name)+' › ':''}${esc(z.name)}${i==null?'':' › '+esc(pos(z,i))}</span>`;
const kz=(zid,i)=>zid+':'+i;
const pk=k=>{const j=k.lastIndexOf(':');return[k.slice(0,j),+k.slice(j+1)]};
const label=w=>w.v==='NV'?'NV':'’'+String(w.v).slice(-2);
const kindName={fridge:_t('Fridge'),rack:_t('Rack'),cellar:_t('Cellar'),boxes:_t('Boxes'),room:_t('Room')};
const typeName={grid:_t('Rack'),shelf:_t('Fridge zone'),case:_t('Box'),bin:_t('Bin cabinet'),cab:_t('Wine fridge')};
function goneTxt(g){return g===1?_t('1 bottle drunk or taken out in the cellar left its place here.'):_t('{0} bottles drunk or taken out in the cellar left their places here.',fmt(g))}

function matchWine(w){
  if(q.trim()){const h=[w.p,w.w,w.v,w.r,STY[w.s][0],...w.t,...w.t.map(tagN)].join(' ').toLowerCase();if(!q.toLowerCase().split(/\s+/).filter(Boolean).every(x=>h.includes(x)))return false}
  const ss=[...F].filter(f=>f[0]==='s'),ts=[...F].filter(f=>f[0]==='t');
  if(ss.length&&!ss.includes('s:'+w.s))return false;
  if(ts.length&&!ts.some(t=>w.t.includes(t.slice(2))))return false;return true}
function index(){
  zmap=new Map();wc=new Map();
  S.stores.forEach(s=>s.zones.forEach(z=>{zmap.set(z.id,{s,z});for(const v of z.slots)if(v)wc.set(v,(wc.get(v)||0)+1)}));
  S.stores.forEach(f=>{const h=hostOf(f);if(h){const c=cabOf(f);zmap.set(c.id,{s:h,z:c})}});
  isActive=!!q.trim()||F.size>0;hitSet=new Set();
  if(isActive)Object.values(S.wines).forEach(w=>{if(matchWine(w))hitSet.add(w.id)});
  multi=new Set([...multi].filter(k=>{const[a,i]=pk(k),o=zmap.get(a);return o&&o.z.slots[i]}));
  if(emptySel&&(!zmap.get(emptySel.z)||zmap.get(emptySel.z).z.slots[emptySel.i]))emptySel=null;
  if(zsel&&!zmap.get(zsel))zsel=null;
  if(moving&&moving.tray&&!(S.wines[moving.tray]&&S.wines[moving.tray].out>0))moving=null;
  if(moving&&moving.keys){moving.keys=moving.keys.filter(k=>{const[a,i]=pk(k),o=zmap.get(a);return o&&o.z.slots[i]});if(!moving.keys.length)moving=null}}
function locsOf(ids){
  const want=new Set(ids),out=new Map();
  S.stores.forEach(s=>s.zones.forEach(z=>{for(let i=0;i<z.slots.length;i++){const v=z.slots[i];if(v&&want.has(v)){if(!out.has(v))out.set(v,new Map());const m=out.get(v),k=s.name+' · '+z.name;m.set(k,(m.get(k)||0)+1)}}}));
  return out}
const locText=(m,max=3)=>{if(!m)return '';const a=[...m].sort((x,y)=>y[1]-x[1]);return a.slice(0,max).map(([k,n])=>`${k} (${n})`).join(', ')+(a.length>max?', '+_t('and {0}',pl(a.length-max,'more place')):'')};

/* ---------- history and backups ---------- */
let saveT;function save(){clearTimeout(saveT);if(!DEMO){saveT=setTimeout(push,3000);svState('wait');return}saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast(_t('This browser is out of room to save. Copy a backup under Backups to be safe.'))}},250)}
/* saving to the account: one save at a time; a save from a stale copy (another device saved since) is refused, and
   that device's layout is shown instead */
let sver=+HOST.sver||0,pushing=false,again=false,lastSent=DEMO?'':layoutText(),svTxt='';
function svState(k,msg){const el=$('#svst');svTxt=k;if(!el)return;el.dataset.k=k;el.textContent=k==='wait'||k==='busy'?_t('Saving…'):k==='ok'?_t('Saved'):k==='err'?_t('Not saved: {0}',msg||_t('try again')):''}
function push(){clearTimeout(saveT);const txt=layoutText();if(txt===lastSent){svState('ok');return}if(pushing){again=true;return}pushing=true;svState('busy');
  Promise.resolve(HOST.api({action:'setstorage',data:txt,ver:sver})).then(r=>{sver=r.sver;lastSent=txt;svState('ok');try{HOST.saved&&HOST.saved(txt)}catch(_){}}).catch(err=>{
    const d=err&&err.data;if(err&&err.message==='stale-storage'&&d){sver=+d.sver||0;fromLayout(d.storage);lastSent=layoutText();try{HOST.saved&&HOST.saved(lastSent)}catch(_){}past.length=0;future.length=0;moving=null;multi.clear();zsel=null;render();svState('ok');toast(_t('Another device changed your storage just now. This is its version; make your change again.'));return}
    svState('err',err&&err.message==='too-big'?_t('the layout is too big'):'');toast(_t('Your storage could not be saved. It is tried again with your next change.'))}).finally(()=>{pushing=false;if(again){again=false;push()}})}
addEventListener('visibilitychange',()=>{if(!DEMO&&document.visibilityState==='hidden'&&saveT)push()});
/* the cellar changed (a bottle drunk or bought on the cellar page, another device's save): the bottles here follow */
/* a wine typed in here is added to the cellar first (its bottles then wait in Not placed), and placed after */
function realWine(o,form){const vin=o.v==='NV'?'NV':Number(o.v),type={red:'Rød',white:'Hvid',rose:'Rosé',spark:'Bobler',sweet:'Hvid',fort:'Hedvin'}[o.st]||'Rød';
  const btn=form&&form.querySelector('button[type=submit],button:not([type])');if(btn)btn.disabled=true;
  return Promise.resolve(HOST.add({producer:o.name,name:'',vintage:vin,type,qty:o.qn,price:o.price||''})).then(()=>{syncWines(S.wines);const k=wkey({producer:o.name,name:'',vintage:vin,size:''});
    return Object.values(S.wines).filter(w=>w.k===k||w.k.startsWith(k+'#')).sort((a,b)=>b.row-a.row)[0]||null}).catch(err=>{toast(_t('Could not add it to the cellar: {0}',err&&err.message||err));return null}).finally(()=>{if(btn)btn.disabled=false})}
function cellarChanged(){if(DEMO)return;const g=syncWines(S.wines);if(g){toast(goneTxt(g));save()}render()}
function smeta(){try{return JSON.parse(localStorage.getItem(SMETA)||'[]')}catch(e){return[]}}
function snapNow(label){
  const meta=smeta(),id=Date.now().toString(36)+Math.floor(Math.random()*999),data=JSON.stringify(S);
  meta.unshift({id,t:Date.now(),label,b:allBottles(),val:allValue()});
  for(;;){try{localStorage.setItem(SDATA+id,data);break}catch(e){if(meta.length<2)return false;const o=meta.pop();try{localStorage.removeItem(SDATA+o.id)}catch(_){}}}
  while(meta.length>8){const o=meta.pop();try{localStorage.removeItem(SDATA+o.id)}catch(e){}}
  try{localStorage.setItem(SMETA,JSON.stringify(meta))}catch(e){}return true}
function act(label,fn,quiet){const before=JSON.stringify(S);const r=fn();if(r===false)return false;past.push({label,snap:before});if(past.length>100)past.shift();future.length=0;afterAct();if(!quiet)toast(label,true);return true}
function afterAct(){actN++;if(actN%20===0)snapNow('Automatic, every 20 changes');save();render()}
function undo(){if(!past.length)return;const p=past.pop();future.push({label:p.label,snap:JSON.stringify(S)});S=JSON.parse(p.snap);settle();toast(_t('Undid: {0}',p.label),false,true)}
function redo(){if(!future.length)return;const f=future.pop();past.push({label:f.label,snap:JSON.stringify(S)});S=JSON.parse(f.snap);settle();toast(_t('Redid: {0}',f.label),true)}
function settle(){moving=null;confirmK=null;if(!DEMO)syncWines(S.wines);save();render()}
let tt;function toast(m,u,r){const el=$('#toast');el.innerHTML=`<span>${esc(m)}</span>${u&&past.length?`<button data-act="undo">${_t('Undo')}</button>`:''}${r&&future.length?`<button data-act="redo">${_t('Redo')}</button>`:''}`;el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{el.hidden=true},5000)}
const when=t=>new Date(t).toLocaleString(LOC,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function restoreFrom(txt,label){let o;try{o=JSON.parse(txt)}catch(e){toast(_t('That is not a backup from this planner.'));return}if(!valid(o)){toast(_t('That is not a backup from this planner.'));return}
  snapNow(_t('Before restoring'));act(label,()=>{S=o;if(!DEMO)syncWines(S.wines);multi.clear();emptySel=null;zsel=null;oz={}})}

/* ---------- front view ---------- */
// tabs are rooms: each room of a rack, boxes or cellar has a tab, and under the open room sit what stands in it —
// its racks, bins, boxes, loose bottles and fridges — as sub-tabs. A fridge that stands nowhere keeps a tab of its own.
// The layout underneath is unchanged: a room still belongs to a storage, a fridge to a room by `at`.
const GRP=[['grid',n=>n>1?_t('Racks'):_t('Rack')],['bin',()=>_t('Bins')],['box',()=>_t('Boxes')],['loose',()=>_t('Loose bottles')]];
const grpOf=z=>z.type==='case'?(z.loose?'loose':'box'):z.type==='bin'?'bin':'grid';
let grpS={id:'',g:''},tabOn='';
const grpNow=s=>s&&grpS.id===s.id?grpS.g:'';
// the rooms a storage shows as tabs: its rooms, but a hallway only when something stands in it; none yet drawn → one
function tabRooms(s){const rs=roomsOf(s);if(!rs.length)return[null];const f=rs.filter(R=>!isHall(R)||s.zones.some(z=>roomOf(s,z)===R));return f.length?f:[rs[0]]}
const zsOf=(s,R)=>R?s.zones.filter(z=>roomOf(s,z)===R):s.zones;
const fridgesIn=(s,R)=>S.stores.filter(f=>hostOf(f)===s&&(!R||roomOf(s,cabOf(f))===R));
// the room open now: the fridge's room when a fridge in a room is open, else the plan's room of this storage
function roomNow(){const c=cur();if(!c)return null;const h=hostOf(c);if(h)return{s:h,R:roomOf(h,cabOf(c))||null};const rs=tabRooms(c);return{s:c,R:rs[0]===null?null:(rs.includes(selRoom(c))?selRoom(c):rs[0])}}
// the sections the front view shows: the open room's, and of them the open sub-tab's kind
function visZones(s){if(s.kind==='fridge')return s.zones;const rs=tabRooms(s);let zs=s.zones;if(rs.length>1||rs[0]){const R=rs.includes(selRoom(s))?selRoom(s):rs[0];zs=zsOf(s,R)}const g=grpNow(s);return g?zs.filter(z=>grpOf(z)===g):zs}
// a jump to a bottle (Find, Go there, a selection) opens the room and kind it is in, so it is never hidden
function heal(s){if(!s||s.kind==='fridge')return;const zs=new Set();multi.forEach(k=>zs.add(pk(k)[0]));if(emptySel)zs.add(emptySel.z);if(zsel&&zmap.get(zsel))zs.add(zsel);if(oz[s.id])zs.add(oz[s.id]);flash.forEach(k=>zs.add(pk(k)[0]));
  const mine=[...zs].map(id=>zmap.get(id)).filter(o=>o&&o.s===s&&o.z.type!=='cab');if(!mine.length)return;const vis=new Set(visZones(s));if(mine.some(o=>vis.has(o.z)))return;
  const z=mine[0].z;rsel[s.id]=(roomOf(s,z)||{}).id;grpS={id:'',g:''}}
function what(zs,fs,s){const k=[];const add=w=>{if(!k.includes(w))k.push(w)};if(s.kind==='fridge')add(_t('Fridge'));else{const n={};zs.forEach(z=>{const g=grpOf(z);n[g]=(n[g]||0)+1});GRP.forEach(([g,t])=>{if(n[g])add(t(n[g]))})}
  if(fs.length)add(_t('Fridge'));return k.length?k:[kindName[s.kind]]}
function tabs(){const live=!wiz&&!imp,c=cur(),rn=live&&c?roomNow():null;
  const cnt=zs=>{let n=0,h=0,k=0;zs.forEach(z=>{k+=z.slots.length;for(const v of z.slots)if(v){n++;if(isActive&&hitSet.has(v))h++}});return isActive?_t('{0} found',fmt(h)):_t('{0} of {1}',fmt(n),fmt(k))};
  const fz=fs=>fs.flatMap(f=>f.zones);
  $('#tabs').innerHTML=S.stores.filter(s=>!hostOf(s)).flatMap(s=>{const rs=tabRooms(s),many=rs.length>1;return rs.map(R=>{
    const zs=s.kind==='fridge'?s.zones:zsOf(s,R),fs=s.kind==='fridge'?[]:fridgesIn(s,many?R:null),open=rn&&rn.s===s&&(rn.R===R||!many),g=open&&c===s?grpNow(s):'';
    const name=many&&R?R.name:s.name,ctx=many&&R?esc(s.name)+' · ':'';
    const main=`<button class="tab${open&&c===s&&!g?' on':open?' in':''}" data-act="room" data-id="${s.id}" data-room="${R?R.id:''}"><b>${esc(name)}</b><small>${ctx}${esc(what(zs,fs,s).join(' · '))} · ${cnt([...zs,...fz(fs)])}</small></button>`;
    if(!open||s.kind==='fridge')return main;
    const subs=[];const n={};zs.forEach(z=>{const k=grpOf(z);n[k]=(n[k]||0)+1});
    GRP.forEach(([k,t])=>{if(n[k])subs.push(`<button class="tab sub${c===s&&g===k?' on':''}" data-act="grp" data-id="${s.id}" data-g="${k}"><b>${esc(n[k]===1?zs.find(z=>grpOf(z)===k).name:t(n[k]))}</b><small>${cnt(zs.filter(z=>grpOf(z)===k))}</small></button>`)});
    fs.forEach(f=>subs.push(`<button class="tab sub${c===f?' on':''}" data-act="tab" data-front="1" data-id="${f.id}" title="${esc(_t('{0} stands in {1}',f.name,name))}"><b>${esc(f.name)}</b><small>${_t('Fridge')} · ${cnt(f.zones)}</small></button>`));
    // the open room: ＋ adds things to it and ⋯ renames or removes it, from every view
    const rid=R?R.id:'',on=k=>pop&&pop.k===k&&pop.sid===s.id&&pop.room===rid?' on':'';
    subs.push(`<button class="tab sub tic${on('add')}" data-act="pop" data-k="add" data-id="${s.id}" data-room="${rid}" aria-label="${esc(_t('Add to {0}',name))}" title="${esc(_t('Add to {0}',name))}" aria-expanded="${!!on('add')}">＋</button><button class="tab sub tic${on('room')}" data-act="pop" data-k="room" data-id="${s.id}" data-room="${rid}" aria-label="${esc(_t('Rename or remove {0}',name))}" title="${esc(_t('Rename or remove {0}',name))}" aria-expanded="${!!on('room')}">⋯</button>`);
    return `<span class="tgrp in">${main}${subs.join('')}</span>`})}).join('')+
    `<button class="tab add${wiz?' on':''}" data-act="wizard">+ ${_t('Add room')}</button>`;
  // a room just opened (or made) is scrolled into the row, whole, when the row is wider than the screen
  const k=rn?rn.s.id+'|'+(rn.R?rn.R.id:''):'';if(k!==tabOn){tabOn=k;const t=$('#tabs'),a=t.querySelector('.tgrp.in,.tab.on,.tab.in');if(a){const ar=a.getBoundingClientRect(),tr=t.getBoundingClientRect();if(ar.left<tr.left||ar.right>tr.right)t.scrollLeft+=ar.left-tr.left-8}}tabEdges();popRender()}
// the ＋ and ⋯ menus of a room's tab sit under their button, outside the scrolling row so nothing cuts them off
function popRender(){const el=$('#pop');if(!el)return;const s=pop&&!wiz&&!imp&&S.stores.find(x=>x.id===pop.sid),b=s&&$(`#tabs [data-act="pop"][data-k="${pop.k}"]`);
  if(!b){pop=null;el.hidden=true;el.innerHTML='';return}
  const R=pop.room?roomsOf(s).find(r=>r.id===pop.room):null,many=tabRooms(s).length>1,name=many&&R?R.name:s.name,ctx=`data-id="${s.id}" data-room="${pop.room}"`;
  if(pop.k==='add'){const loose=S.stores.filter(f=>f.kind==='fridge'&&!hostOf(f));
    el.innerHTML=`<p class="mh">${_t('Storage in {0}',esc(name))}</p><button class="mi" data-act="addsec" data-t="grid" ${ctx}>${_t('Rack')}</button><button class="mi" data-act="addsec" data-t="bin" ${ctx}>${_t('Bin cabinet')}</button><button class="mi" data-act="addsec" data-t="niche" ${ctx}>${_t('Wall niches')}</button><button class="mi" data-act="addsec" data-t="box" ${ctx}>${_t('Empty box')}</button><button class="mi" data-act="addsec" data-t="loose" ${ctx}>${_t('Loose bottles')}</button><button class="mi" data-act="boxform" ${ctx}>${_t('A case you bought')}…</button><button class="mi" data-act="addfridge" ${ctx}>${_t('Wine fridge')}</button>${loose.map(f=>`<button class="mi" data-act="addfridge" data-f="${f.id}" ${ctx}>${esc(_t('{0}, not in a room yet',f.name))}</button>`).join('')}
    <p class="mh">${_t('The room')} <span class="m">· ${_t('opens Plan')}</span></p><button class="mi" data-act="adddoor" ${ctx}>${_t('Door')}</button><button class="mi" data-act="addroom" ${ctx}>${_t('Another room')}</button><button class="mi" data-act="addhall" ${ctx}>${_t('Hallway')}</button>`}
  else{const last=S.stores.filter(x=>x.kind!=='fridge').length<2&&!many,k=many?'dr'+pop.room:'del';
    el.innerHTML=`<label class="pn">${_t('Name')}<input id="popname" data-act="popname" ${ctx} value="${esc(name)}" maxlength="40"></label>
    <button class="mi warn" data-act="poprm" ${ctx}>${last?_t('Start over'):confirmK===k?_t('Tap again to remove'):_t('Remove {0}',esc(name))}</button><p class="m pnote">${last?_t('It is the only room, so this starts setup again. Your cellar list is not touched.'):many?_t('What stands in it moves to the next room on the plan.'):_t('What stands in it goes too; its bottles go back to Not placed yet. Undo brings it all back.')}</p>`}
  el.hidden=false;const w=el.parentNode.getBoundingClientRect(),r=b.getBoundingClientRect(),pw=Math.min(260,w.width);
  el.style.top=(r.bottom-w.top+6)+'px';el.style.maxHeight=Math.max(160,innerHeight-r.bottom-16)+'px';el.style.left=Math.max(0,Math.min(r.left-w.left,w.width-pw))+'px'}
// a row of tabs wider than the screen fades at the side that has more, so a cut-off tab reads as "scroll", not a glitch
function tabEdges(){const t=$('#tabs');if(!t)return;const m=t.scrollWidth-t.clientWidth;t.classList.toggle('fl',m>2&&t.scrollLeft>2);t.classList.toggle('fr',m>2&&t.scrollLeft<m-2)}
function slot(z,i){
  const v=z.slots[i],w=v&&S.wines[v],k=kz(z.id,i);
  const cls=['sl',multi.has(k)||(emptySel&&emptySel.z===z.id&&emptySel.i===i)?'sel':'',v&&isActive?(hitSet.has(v)?'hit':'dim'):'',v&&flash.has(k)?'fl':'',moving&&moving.keys&&moving.keys.includes(k)?'mv':''].filter(Boolean).join(' ');
  const t=pos(z,i)+': '+(w?nm(w)+(w.price?', '+kr(w.price):''):_t('empty'));
  return `<button class="${cls}" data-act="slot" data-z="${z.id}" data-i="${i}"${v?' data-f="1"':''} aria-label="${esc(t)}" title="${esc(t)}">${w?`<span class="bt st-${w.s}"><em>${label(w)}</em></span>`:'<span class="em"></span>'}</button>`}
const HD={a:_t('across'),h:_t('high'),d:_t('deep')};
const stepper=(z,d,t)=>`<span class="step">${t}<button data-act="dim" data-z="${z.id}" data-d="${d}" data-v="-1" aria-label="${_t('Fewer: {0}',t)}">−</button><b>${z[d]||1}</b><button data-act="dim" data-z="${z.id}" data-d="${d}" data-v="1" aria-label="${_t('More: {0}',t)}">+</button></span>`;
const stagBtn=z=>`<button class="b sm${z.stag?' pri':''}" data-act="stag" data-z="${z.id}" aria-pressed="${!!z.stag}">${_t('Staggered')}</button>`;
function sizeHtml(z){if(z.type==='case'){if(z.closed)return '';return `<div class="size"><b>${_t('Size')} ${hq('size',_t('Size'))}</b>${stepper(z,'rows',_t('Rows'))}${stepper(z,'cols',_t('Per row'))}</div>`}const shelf=z.type==='shelf',k=z.k||1;
  return `<div class="size"><b>${_t('Size')} ${hq(shelf?'deep':'size',_t('Size'))}</b>${stepper(z,'rows',shelf?_t('Shelves'):_t('Rows'))}${stepper(z,'cols',shelf?_t('Per shelf'):_t('Columns'))}${shelf?stepper(z,'k',_t('Bottles deep'))+(k>1?stagBtn(z):''):z.type==='bin'?stepper(z,'k',_t('Per bin')):''}${z.type==='grid'?`<div class="hedit"><span class="m">${_t('Each hole holds')}</span>${['a','h','d'].map(f=>`<label>${_t({a:'Across',h:'High',d:'Deep'}[f])}<input type="number" min="1" max="${f==='h'?60:f==='a'?12:6}" id="zh${f}-${z.id}" data-act="hole" data-z="${z.id}" data-f="${f}" value="${holeOf(z)[f]}"></label>`).join('<span>×</span>')}<span class="m">= ${z.k||1}</span></div>`:''}</div>`}
function zoneHtml(s,z){
  const lbl=z.type!=='case',shelf=z.type==='shelf',n=used(z),bin=holey(z),k=z.k||1,len=z.slots.length,val=zval(z);let body='';
  if(z.type==='case'&&z.closed){const per=new Map();z.slots.forEach(v=>{if(v)per.set(v,(per.get(v)||0)+1)});const hh=isActive&&[...per.keys()].some(v=>hitSet.has(v));
    body=`<div class="boxcard${hh?' hit':''}${zsel===z.id||[...multi].some(x=>x.startsWith(z.id+':'))?' sel':''}" data-z="${z.id}"><div class="stencil">${esc(z.name)}</div><p><b>${_t('{0} of {1} bottles',n,len)}</b> · ${kr(val)}</p>${[...per].map(([v,c])=>`<p class="m">${c} × ${esc(nm(S.wines[v]))}</p>`).join('')}<div class="acts"><button class="b sm" data-act="boxtoggle" data-z="${z.id}">${_t('Open the box')}</button><button class="b sm" data-act="zselect" data-z="${z.id}">${_t('Details')}</button></div></div>`}
  else if(bin){let h='';for(let cu=0;cu<z.rows*z.cols;cu++){const ids=[],ks=[];for(let j=0;j<k;j++){const v=z.slots[cu*k+j];if(v){ids.push(v);ks.push(kz(z.id,cu*k+j))}}
      const sl=(ks.length&&ks.every(x=>multi.has(x)))||(emptySel&&emptySel.z===z.id&&Math.floor(emptySel.i/k)===cu),hh=isActive&&ids.some(v=>hitSet.has(v)),nmb=L(Math.floor(cu/z.cols))+(cu%z.cols+1);
      h+=`<button class="cub${sl?' sel':''}${isActive&&ids.length?(hh?' hit':' dim'):''}" data-act="cub" data-z="${z.id}" data-c="${cu}" aria-label="${esc(_t(z.type==='bin'?'Bin {0}: {1} of {2}':'Hole {0}: {1} of {2}',nmb,ids.length,k)+(ids.length?', '+[...new Set(ids)].map(v=>nm(S.wines[v])).join(', '):''))}"><span class="cn"><b>${nmb}</b><span>${ids.length}/${k}</span></span><span class="pile">${ids.slice(0,k>24?20:24).map(v=>`<i class="st-${S.wines[v].s}"></i>`).join('')}${k>24&&ids.length>20?`<small>+${ids.length-20}</small>`:''}</span></button>`}
    body=`<div class="bins">${h}</div>`}
  else if(shelf&&k>1){let h='';const sp=Math.ceil(len/k);for(let r=0;r*z.cols<sp;r++){let rs='';for(let j=k-1;j>=0;j--){let x='';for(let c=0;c<z.cols;c++){const cu=r*z.cols+c,i=cu*k+j;x+=cu<sp&&i<len?slot(z,i):'<span></span>'}
        const sg=z.stag&&j%2,ro=j&&Array.isArray(z.ro)&&z.ro.includes(r);rs+=`<div class="row${j?' bk':''}${sg?' stg':''}${ro?' ro':''}"${j?` title="${esc(ro?_t('Behind, order not known'):k===2?_t('Behind'):_t('Row {0} from the front',j+1))}"`:''}><i>${ro&&j===k-1?'?':j?'':r+1}</i>${sg?'<span></span>':''}${x}${z.stag&&!sg?'<span></span>':''}</div>`}h+=`<div class="shf${z.stag?' st':''}">${rs}</div>`}
    body=`<div class="g deep" data-z="${z.id}">${h}</div>`}
  else{let rows=z.type==='grid'?`<div class="row"><i></i>${Array.from({length:z.cols},(_,c)=>`<i>${c+1}</i>`).join('')}</div>`:'';
    for(let r=0;r*z.cols<len;r++){let h='';for(let c=0;c<z.cols;c++){const i=r*z.cols+c;h+=i<len?slot(z,i):'<span></span>'}rows+=`<div class="row">${lbl?`<i>${shelf?r+1:L(r)}</i>`:''}${h}</div>`}
    body=`<div class="g${lbl?'':' nolbl'}" data-z="${z.id}">${rows}</div>`}
  const st=(d,t)=>stepper(z,d,t);
  const head=edit?`<div class="zed"><input id="zn-${z.id}" data-act="zname" data-z="${z.id}" value="${esc(z.name)}" aria-label="${_t('Section name')}"><input id="zt-${z.id}" data-act="znote" data-z="${z.id}" value="${esc(z.note)}" placeholder="${_t('Note, e.g. 12 °C')}" aria-label="${_t('Section note')}">${st('rows',shelf?_t('Shelves'):_t('Rows'))}${st('cols',shelf?_t('Per shelf'):_t('Columns'))}${shelf?st('k',_t('Bottles deep'))+(k>1?stagBtn(z):''):z.type==='bin'?st('k',_t('Per bin')):z.type==='grid'?`<span class="hstep">${_t('Each hole')} ${['a','h','d'].map(f=>`<span class="step">${HD[f]}<button data-act="hdim" data-z="${z.id}" data-f="${f}" data-v="-1" aria-label="${_t('Fewer: {0}',HD[f])}">−</button><b>${holeOf(z)[f]}</b><button data-act="hdim" data-z="${z.id}" data-f="${f}" data-v="1" aria-label="${_t('More: {0}',HD[f])}">+</button></span>`).join('')}</span>`:''}
    <button class="b sm" data-act="zmove" data-z="${z.id}" data-v="-1" aria-label="${_t('Move section up')}">↑</button><button class="b sm" data-act="zmove" data-z="${z.id}" data-v="1" aria-label="${_t('Move section down')}">↓</button><button class="b sm" data-act="zdup" data-z="${z.id}">${_t('Duplicate')}</button><button class="b sm warn" data-act="delzone" data-z="${z.id}">${confirmK==='dz'+z.id?_t('Tap again to remove'):_t('Remove')}</button></div>`
    :`<h3><button class="zname" data-act="zselect" data-z="${z.id}">${esc(z.name)}</button></h3><span>${roomsOf(s).length>1?esc(roomOf(s,z).name)+' · ':''}${esc(z.note)}${z.note?' · ':''}${z.type==='grid'&&(z.k||1)>1?holeTxt(z)+' · ':''}${shelf&&k>1?(z.stag?_t('{0} deep, staggered',k):_t('{0} deep',k))+' · ':''}${_t('{0} of {1}',fmt(n),fmt(len))}${val?' · '+krS(val):''}${z.type==='case'&&!z.closed&&!z.loose?` · <button class="linkb" data-act="boxtoggle" data-z="${z.id}">${_t('put the lid on')}</button>`:''}${z.type!=='case'?`<button class="b sm zsz" data-act="zselect" data-z="${z.id}" aria-label="${esc(_t('Size of {0}',z.name))}">${_t('Size')}</button>`:''}</span>`;
  return `<section class="zone z-${z.type}${z.loose?' loose':''}${moving?' tgt':''}${fitSet.has(z.id)?' fit':''}" data-zone="${z.id}" style="--c:${z.cols}"><header class="zh">${head}</header><div class="gw">${body}</div></section>`}
function storeEditor(s){
  const t=s.kind==='fridge'?'shelf':'grid';
  return `<div class="sedit">${hq('size',_t('Customise'))}<input class="nm" id="sname" data-act="sname" value="${esc(s.name)}" aria-label="${_t('Name')}">
  <span class="bulk">${_t('Add')} <input class="num" id="bn" type="number" min="1" max="500" value="${s.kind==='cellar'?4:1}" aria-label="${_t('How many')}"> <select id="bt" aria-label="${_t('Section type')}"><option value="${t}">${t==='shelf'?_t('zones'):_t('racks')}</option><option value="case">${_t('boxes of 6')}</option><option value="loose">${_t('places for loose bottles')}</option><option value="bin">${_t('bin cabinets')}</option></select> ${_t('of')} <input class="num" id="br" type="number" min="1" max="40" value="${t==='shelf'?3:12}" aria-label="${_t('Rows')}"> × <input class="num" id="bc" type="number" min="1" max="60" value="${t==='shelf'?7:24}" aria-label="${_t('Columns')}"><button class="b sm" data-act="bulk">${_t('Add')}</button></span>
  <button class="b sm warn" data-act="emptyall">${confirmK==='ea'?_t('Tap again to empty'):_t('Empty all places')}</button><button class="b sm warn" data-act="delstore">${confirmK==='del'?_t('Tap again to delete'):s.kind==='fridge'?_t('Remove fridge'):S.stores.filter(x=>x.kind!=='fridge').length<2?_t('Start over'):_t('Remove room')}</button></div>`}
function drawTiles(){
  $$('#s2d canvas[data-tz]').forEach(cv=>{const o=zmap.get(cv.dataset.tz);if(!o)return;const z=o.z,x=cv.getContext('2d'),k=z.k||1,cols=z.cols,rows=Math.ceil(z.slots.length/k/cols);cv.width=cols*3+1;cv.height=rows*3+1;
    x.fillStyle=z.type==='case'?'#BC8D50':'#3B2718';x.fillRect(0,0,cv.width,cv.height);
    for(let i=0;i<z.slots.length;i+=k){let v=0;for(let j=0;j<k;j++)if(z.slots[i+j]){v=z.slots[i+j];break}const cu=i/k,c=cu%cols,r=Math.floor(cu/cols);
      x.fillStyle=v?(isActive&&!hitSet.has(v)?'#6d625c':(isActive?'#F2C14E':STY[S.wines[v].s][1])):'#1A120C';x.fillRect(c*3+1,r*3+1,2,2)}})}
function bar(s){
  const open=big(s)&&oz[s.id]&&zmap.get(oz[s.id]);let nav='';
  if(open&&UI.view==='2d'){const i=s.zones.findIndex(z=>z.id===oz[s.id]);nav=`<div class="znav"><button class="b sm" data-act="ozback">← ${_t('All sections')}</button><button class="b sm" data-act="ozstep" data-v="-1" aria-label="${_t('Previous section')}" ${i<1?'disabled':''}>‹</button><span>${_t('{0} of {1}',i+1,s.zones.length)}</span><button class="b sm" data-act="ozstep" data-v="1" aria-label="${_t('Next section')}" ${i>=s.zones.length-1?'disabled':''}>›</button></div>`}
  const v=(id,t)=>`<button class="${UI.view===id?'on':''}" data-act="view" data-v="${id}" aria-pressed="${UI.view===id}">${t}</button>`;
  $('#bar').innerHTML=wiz||imp||exp?'':`<span style="display:inline-flex;gap:8px;align-items:center"><div class="seg" role="group" aria-label="${_t('View')}">${v('2d',_t('Front'))}${v('plan',_t('Plan'))}${v('3d','3D')}</div>${UI.view==='plan'?hq(s.kind==='fridge'?'together':'plan',_t('Plan')):UI.view==='2d'?hq('place',_t('Front')):''}</span>${nav}<span class="acts" style="margin:0"><button class="b sm${selMode?' pri':''}" data-act="selmode" aria-pressed="${selMode}">${selMode?_t('Selecting several'):_t('Select several')}</button>${selMode&&visZones(s).some(used)?`<button class="b sm" data-act="selstore">${_t('Select all {0}',fmt(visZones(s).reduce((a,z)=>a+used(z),0)))}</button>`:''}</span>`}
function stage(){
  const el=$('#s2d'),s=cur();heal(s);bar(s);
  $('#welcome').innerHTML=UI.welcome&&!wiz&&!imp?`<div class="welcome"><p><b>${_t('New here?')}</b> ${DEMO?_t('Tell us what you keep wine in, or import a list with locations like “fridge upper” or “cellar back rack 2”, and we draw it for you.'):_t('Tell us what you keep wine in and we draw it, then put your bottles in their places: by hand, automatically, or by the locations your wines already have.')}</p><div class="acts" style="margin:0"><button class="b pri" data-act="wizard">${_t('Add my rooms')}</button><button class="b" data-act="import">${_t('Import a list')}</button>${DEMO?`<button class="b" data-act="bigdemo">${_t('Try 50,000 bottles')}</button>`:''}<button class="b" data-act="nowelcome">${_t('Not now')}</button></div></div>`:'';
  if(wiz||imp||exp){$('#s3d').hidden=true;el.hidden=false;el.innerHTML=wiz?wizHtml():imp?impHtml():expHtml();return}
  if(UI.view==='3d'){el.hidden=true;$('#s3d').hidden=false;show3(s);return}
  $('#s3d').hidden=true;el.hidden=false;
  if(UI.view==='plan'){el.innerHTML=planHtml(s);drawPlan(s);return}
  const ed=edit?storeEditor(s):'';
  if(big(s)){
    const o=oz[s.id]&&zmap.get(oz[s.id]);
    if(o){el.innerHTML=ed+`<div class="unit u-${s.kind}">${zoneHtml(s,o.z)}</div>`;fit();return}
    const zh=new Map();if(isActive)s.zones.forEach(z=>{let h=0;for(const v of z.slots)if(v&&hitSet.has(v))h++;zh.set(z.id,h)});
    const n=usedS(s),c=cap(s);
    const vz=visZones(s);
    el.innerHTML=ed+`<div class="ovh"><h3>${esc(s.name)}: ${pl(vz.length,'section')}</h3><span class="m">${_t('{0} bottles, {1} free, worth {2}.',fmt(n),fmt(c-n),kr(sval(s)))} ${isActive?_t('Open a section to see each bottle; gold tiles hold matches.'):_t('Open a section to see each bottle.')}</span></div>
    <div class="tiles">${vz.map(z=>{const h=zh.get(z.id)||0;return `<button class="tile${h||fitSet.has(z.id)?' hot':''}" data-act="openzone" data-z="${z.id}" data-tile="${z.id}"><span class="tn">${esc(z.name)}</span><canvas data-tz="${z.id}"></canvas><span class="tm">${roomsOf(s).length>1?esc(roomOf(s,z).name)+' · ':''}${h?`<b>${_t('{0} found',fmt(h))}</b> · `:''}${fmt(used(z))}/${fmt(z.slots.length)} · ${krS(zval(z))}</span></button>`}).join('')}</div>`;
    drawTiles();return}
  if(s.kind!=='fridge'&&!s.zones.length){el.innerHTML=ed+`<div class="empty"><p>${_t('Nothing stands in {0} yet. Add racks and boxes under Customise, or a fridge in Plan with + Add.',esc(s.name))}</p></div>`;return}
  el.innerHTML=ed+`<div class="unit u-${s.kind}">${visZones(s).map(z=>zoneHtml(s,z)).join('')}${s.kind==='fridge'?'<div class="grille"></div>':''}</div>`;fit()}
function fit(){$$('#s2d .g').forEach(g=>{const s=g.querySelector('.sl');g.classList.toggle('small',!!s&&s.clientWidth<34)})}

/* ---------- plan view: an architect's floor plan of rooms, hallways and doors. Drag, zoom and pan with mouse, trackpad or fingers ---------- */
let rsel={},dsel=null,PZ={},guides=[],planRaf=0;
const coarse=matchMedia('(pointer:coarse)').matches;
const selRoom=s=>{const rs=roomsOf(s),z=zsel&&zmap.get(zsel);if(z&&z.s===s)return roomOf(s,z.z);if(dsel){const R=rs.find(r=>r.id===dsel.room);if(R)return R}return rs.find(r=>r.id===rsel[s.id])||rs[0]};
const reqPlan=s=>{if(!planRaf)planRaf=requestAnimationFrame(()=>{planRaf=0;drawPlan(s)})};
function planHtml(s){
  if(s.kind==='fridge'){const h=hostOf(s),hs=S.stores.filter(x=>x.kind!=='fridge');
    if(h){const c=cabOf(s);ensurePlan(h);return `<div class="plan pmsg"><div><h3>${esc(_t('{0} stands in {1}',s.name,h.name+(h.rooms.length>1?' › '+roomOf(h,c).name:'')))}</h3><p>${_t('It is on the floor plan there, next to the racks. Drag it or turn it on that plan.')}</p><div class="acts" style="justify-content:center"><button class="b pri" data-act="hostplan" data-f="${s.id}">${_t('Show it on the plan')}</button><button class="b" data-act="unhost" data-f="${s.id}">${_t('Take it off the plan')}</button></div></div></div>`}
    if(!hs.length)return `<div class="plan pmsg"><div><h3>${_t('Where does this fridge stand?')}</h3><p>${_t('Plan draws rooms with racks, bins and boxes. Add a room with + Add room, and the fridge can stand in it.')}</p></div></div>`;
    const opts=hs.flatMap(x=>{const rs=roomsOf(x).filter(r=>!isHall(r));return rs.length>1?rs.map(r=>[x.id+'|'+r.id,x.name+' › '+r.name]):[[x.id+'|',x.name]]});
    return `<div class="plan pmsg"><div><h3>${_t('Where does this fridge stand?')}</h3><p>${_t('Put it in the room where it really is, and it shows on that floor plan with the racks around it.')}</p><div class="acts" style="justify-content:center"><select id="hostsel" aria-label="${_t('Room')}" style="width:auto">${opts.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select><button class="b pri" data-act="hostgo" data-f="${s.id}">${_t('Put it there')}</button></div></div></div>`}
  ensurePlan(s);const R=selRoom(s),many=s.rooms.length>1,emp=!zonesIn(s,R).length,D=dsel&&dsel.room===R.id&&R.doors[dsel.i];
  return `<div class="ptools">${many?`<label>${_t('Room')} <select id="rsel" data-act="rsel" aria-label="${_t('Room to edit')}">${s.rooms.map(r=>`<option value="${r.id}"${r===R?' selected':''}>${esc(r.name)}</option>`).join('')}</select></label>`:''}
  <label>${_t('Name')} <input id="rname" data-act="rname" value="${esc(R.name)}" maxlength="30" style="width:8.5em"></label>
  <label>${_t('Width')} <input id="rw" data-act="roomw" type="number" step="0.1" min="1" max="300" value="${R.w}"> m</label><label>${_t('Depth')} <input id="rd" data-act="roomd" type="number" step="0.1" min="1" max="300" value="${R.d}"> m</label>
  <span class="ptsp"></span><details class="more addm"><summary class="b sm pri">+ ${_t('Add')}</summary><div class="menu"><p class="mh">${_t('Storage in {0}',esc(R.name))}</p><button class="mi" data-act="addsec" data-t="grid">${_t('Rack')}</button><button class="mi" data-act="addsec" data-t="bin">${_t('Bin cabinet')}</button><button class="mi" data-act="addsec" data-t="niche">${_t('Wall niches')}</button><button class="mi" data-act="addsec" data-t="box">${_t('Empty box')}</button><button class="mi" data-act="addsec" data-t="loose">${_t('Loose bottles')}</button><button class="mi" data-act="boxform">${_t('A case you bought')}…</button><button class="mi" data-act="addfridge">${_t('Wine fridge')}</button>${S.stores.filter(f=>f.kind==='fridge'&&!hostOf(f)).map(f=>`<button class="mi" data-act="addfridge" data-f="${f.id}">${esc(_t('{0}, not in a room yet',f.name))}</button>`).join('')}
  <p class="mh">${_t('The room')}</p><button class="mi" data-act="adddoor">${_t('Door')}</button><button class="mi" data-act="addroom">${_t('Another room')}</button><button class="mi" data-act="addhall">${_t('Hallway')}</button></div></details><button class="b sm" data-act="autoplan">${confirmK==='tidy'?_t('Tap again to re-arrange'):_t('Tidy up')}</button>${many?`<button class="b sm warn" data-act="delroom">${confirmK==='dr'+R.id?(emp?_t('Tap again to remove'):_t('Tap again; its racks move')):_t('Remove this room')}</button>`:''}</div>
  ${D?`<div class="ptools dbar"><b>${_t('Door in {0}',esc(R.name))}</b><label>${_t('Width')} <select id="dw" data-act="doorw">${[[.7,'70 cm'],[.8,'80 cm'],[.9,'90 cm'],[1,'1 m'],[1.2,'1.2 m'],[1.6,_t('Double, 1.6 m')],[2.4,_t('Opening, 2.4 m')]].map(([v,t])=>`<option value="${v}"${Math.abs(D.w-v)<.01?' selected':''}>${t}</option>`).join('')}</select></label><button class="b sm" data-act="doorflip">${_t('Flip the swing')}</button><button class="b sm warn" data-act="doordel">${_t('Remove door')}</button><button class="b sm" data-act="doorx">${_t('Done')}</button></div>`:''}
  <div class="plan"><svg id="psvg" role="img" aria-label="${esc(_t('Floor plan of {0}',s.name))}"></svg>${(()=>{const o=zsel&&zmap.get(zsel);return o&&o.s===s?`<div class="pturn"><b>${esc(o.z.name)}</b><button data-act="zrot" data-z="${o.z.id}" data-v="90" aria-label="${_t('Turn left')}" title="${_t('Turn left')}">⟲</button><button data-act="zrot" data-z="${o.z.id}" data-v="-90" aria-label="${_t('Turn right')}" title="${_t('Turn right')}">⟳</button>${o.z.type!=='cab'?`<button data-act="zfront" data-z="${o.z.id}">${_t('Bottles')}</button>`:`<button data-act="tab" data-id="${o.z.fs.id}">${_t('Open')}</button>`}</div>`:''})()}<div class="pz"><button data-act="pzin" aria-label="${_t('Zoom in')}">+</button><button data-act="pzout" aria-label="${_t('Zoom out')}">−</button><button data-act="pzfit">${_t('Fit')}</button></div></div>
  <p class="m">${coarse?_t('Pinch to zoom. One finger on the floor scrolls the page, or pans once zoomed in. Tap a rack to select it, then drag it, or press and hold any rack to pick it up.'):_t('Drag racks, bins, boxes and doors. Ctrl or ⌘ + scroll, or pinch on a trackpad, zooms; drag the floor to pan; double-click to zoom in.')} ${_t('Items snap to walls and line up with each other; drag a room by its name bar.')}${coarse?'':' '+_t('Arrow keys nudge the selected rack, R turns it.')}</p>`}
let planFz=null;
function planM(s,svg){if(planFz&&planFz.sid===s.id)return{...planFz,rc:svg.getBoundingClientRect()};const B=floorBox(s),pad=Math.min(.8,Math.max(.35,.06*Math.max(B.x1-B.x0,B.z1-B.z0))),bw=B.x1-B.x0+2*pad,bh=B.z1-B.z0+2*pad+.2,rc=svg.getBoundingClientRect(),k0=Math.min(rc.width/bw,rc.height/bh)||60,Z=PZ[s.id]||{s:1},cx=Z.cx??(B.x0+B.x1)/2,cz=Z.cz??(B.z0+B.z1)/2+.1;
  return{B,bw,bh,rc,k0,Z,cx,cz,k:k0*Z.s}}
const toWorld=(M,x,y)=>({x:M.cx+(x-M.rc.left-M.rc.width/2)/M.k,z:M.cz+(y-M.rc.top-M.rc.height/2)/M.k});
function setZoom(s,ns,px,py){const svg=$('#psvg');if(!svg)return;const M=planM(s,svg);ns=Math.max(.6,Math.min(14,ns));
  if(px==null){px=M.rc.left+M.rc.width/2;py=M.rc.top+M.rc.height/2}const W=toWorld(M,px,py),k=M.k0*ns;
  PZ[s.id]={s:ns,cx:W.x-(px-M.rc.left-M.rc.width/2)/k,cz:W.z-(py-M.rc.top-M.rc.height/2)/k};clampPan(s,svg);reqPlan(s)}
function clampPan(s,svg){const Z=PZ[s.id];if(!Z)return;const B=floorBox(s);Z.cx=Math.max(B.x0-1,Math.min(B.x1+1,Z.cx));Z.cz=Math.max(B.z0-1,Math.min(B.z1+1,Z.cz))}
const mStr=v=>String(+(+v).toFixed(2)); // 6.21 as typed, 3.2 not 3.20
function drawPlan(s){
  const svg=$('#psvg');if(!svg||!roomsOf(s).length)return;
  if(!planFz){const box=svg.parentNode,B=floorBox(s),hh=Math.round(Math.max(280,Math.min(innerHeight*(coarse?.6:.66),640,box.clientWidth*(B.z1-B.z0+1.8)/(B.x1-B.x0+1.6))));if(Math.abs(box.clientHeight-hh)>2)box.style.height=hh+'px'}
  const M=planM(s,svg),k=M.k,vw=M.rc.width/k,vh=M.rc.height/k;svg.setAttribute('viewBox',[M.cx-vw/2,M.cz-vh/2,vw,vh].join(' '));
  const fs=13/k,sw=1/k,SR=selRoom(s),many=s.rooms.length>1;let h='',labs='';const tags=[];const selZ=zsel||[...multi].map(x=>pk(x)[0])[0];
  s.rooms.forEach(R=>{let gp='';const st=k>90?.25:.5;for(let x=Math.ceil(-R.w/2/st)*st;x<=R.w/2+.001;x+=st)gp+=`M${x} ${-R.d/2}V${R.d/2}`;for(let z=Math.ceil(-R.d/2/st)*st;z<=R.d/2+.001;z+=st)gp+=`M${-R.w/2} ${z}H${R.w/2}`;
    h+=`<g transform="translate(${R.x} ${R.z})"><rect x="${-R.w/2}" y="${-R.d/2}" width="${R.w}" height="${R.d}" fill="${isHall(R)?'var(--phall)':'var(--pfloor)'}"/><path d="${gp}" stroke="var(--pgrid)" stroke-width="${sw}" fill="none"/></g>`;
    labs+=`<text x="${R.x}" y="${isHall(R)?R.z+fs*.35:R.z-R.d/2-WT/2-8/k}" text-anchor="middle" font-size="${fs}" style="stroke-width:${3/k}">${many||isHall(R)?`<tspan font-weight="700">${esc(R.name)}</tspan> · `:''}${mStr(R.w)} × ${mStr(R.d)} m</text>`;
    if(many)h+=`<rect class="rh${R===SR?' on':''}" data-room="${R.id}" x="${R.x-R.w/2}" y="${isHall(R)?R.z+R.d/2+WT/2+2/k:R.z-R.d/2-WT/2-22/k}" width="${R.w}" height="${Math.max(20/k,.25)}" rx="${4/k}"><title>${esc(_t('Drag to move {0}',R.name))}</title></rect>`});
  const clash=new Set();s.rooms.forEach(R=>s.rooms.forEach(o=>{if(o!==R&&ovl({x0:R.x-R.w/2,x1:R.x+R.w/2,z0:R.z-R.d/2,z1:R.z+R.d/2},{x0:o.x-o.w/2,x1:o.x+o.w/2,z0:o.z-o.d/2,z1:o.z+o.d/2}))clash.add(R)}));
  wallSegs(s).forEach(g=>{const t=WT/2,ext0=Math.abs(g.p0-(g.h?g.R.x-g.R.w/2:g.R.z-g.R.d/2))<.01?t:0,ext1=Math.abs(g.p1-(g.h?g.R.x+g.R.w/2:g.R.z+g.R.d/2))<.01?t:0,o=g.sgn>0?0:-t;
    h+=g.h?`<rect x="${g.p0-ext0}" y="${g.line+o}" width="${g.p1-g.p0+ext0+ext1}" height="${t}" class="wl${clash.has(g.R)?' bad':''}"/>`:`<rect x="${g.line+o}" y="${g.p0-ext0}" width="${t}" height="${g.p1-g.p0+ext0+ext1}" class="wl${clash.has(g.R)?' bad':''}"/>`});
  s.rooms.forEach(R=>(R.doors||[]).forEach((D,i)=>{const{w,t}=doorSpan(R,D),rot={f:0,b:180,l:90,r:-90}[D.wall],cx=D.wall==='f'||D.wall==='b'?t:D.wall==='l'?-R.w/2:R.w/2,cz=D.wall==='l'||D.wall==='r'?t:D.wall==='f'?R.d/2:-R.d/2,hx=D.flip?w/2:-w/2,on=dsel&&dsel.room===R.id&&dsel.i===i;
    h+=`<g class="dr${on?' on':''}" data-room="${R.id}" data-door="${i}" transform="translate(${R.x+cx} ${R.z+cz}) rotate(${rot})"><rect x="${-w/2}" y="${-WT/2-.06}" width="${w}" height="${WT+.12}" class="dhit"/><path d="M${hx} 0V${-w}A${w} ${w} 0 0 ${D.flip?0:1} ${-hx} 0" class="dsw" stroke-width="${(on?2.5:1.3)/k}"/><path d="M${-w/2} 0H${w/2}" class="dth" stroke-width="${2/k}"/><title>${_t('Door, {0} cm. Drag along the walls.',Math.round(w*100))}</title></g>`}));
  const all=items(s),order=[...all].sort((a,b)=>(a.type==='case')-(b.type==='case'));
  const stackN=new Map();order.filter(z=>z.type==='case'&&!z.loose).forEach((z,i,arr)=>{const f=foot(z);let n=1;arr.slice(0,i).forEach(o=>{if(o.room===z.room&&ovl(f,foot(o)))n++});stackN.set(z.id,n)});
  order.forEach(z=>{const R=roomOf(s,z),d=zdims(z),p=z.pl,f=foot(z),same=o=>o!==z&&o.pl&&o.room===z.room&&ovl(f,foot(o)),bad=(z.type!=='case'?all.some(same):all.some(o=>same(o)&&o.type!=='case'))||(R.doors||[]).some(D=>ovl(f,doorClear(R,D)));
    const out=!inRoom(f,R),hits=isActive&&z.slots.some(v=>v&&hitSet.has(v)),fitz=fitSet.has(z.id);
    const fillc=z.loose?'rgba(185,138,78,.14)':z.type==='case'?'#DDB77F':z.type==='bin'?'#3A393D':z.type==='cab'?'#D5D9DD':'#B98A4E',sel=selZ===z.id,gx=R.x+p.x,gz=R.z+p.z;
    h+=`<g class="pi${sel?' on':''}" data-pz="${z.id}" transform="translate(${gx} ${gz}) rotate(${-p.a})"><rect x="${-d.w/2}" y="${-d.d/2}" width="${d.w}" height="${d.d}" rx="${2/k}" fill="${fillc}" stroke="${sel?'var(--accent)':bad||out?'#D2384F':hits||fitz?'#E0A526':'rgba(0,0,0,.45)'}" stroke-width="${(sel||hits||fitz?4:bad||out?2.5:z.loose?1.5:1)/k}"${bad||out?` stroke-dasharray="${5/k} ${3/k}"`:z.loose?` stroke-dasharray="${6/k} ${4/k}"`:''}/><path d="M${-d.w/2} ${d.d/2}H${d.w/2}" stroke="#C23B55" stroke-width="${3.5/k}"/>${z.closed?`<path d="M${-d.w/2} ${-d.d/2}L${d.w/2} ${d.d/2}M${d.w/2} ${-d.d/2}L${-d.w/2} ${d.d/2}" stroke="rgba(70,40,15,.35)" stroke-width="${sw}"/>`:''}`;
    const n=used(z),sn=stackN.get(z.id)||1,top=!order.some(o=>o!==z&&o.type==='case'&&z.type==='case'&&!o.loose&&!z.loose&&o.room===z.room&&(stackN.get(o.id)||1)>sn&&ovl(f,foot(o))),px=(f.x1-f.x0)*k,meta=`${fmt(n)}/${fmt(z.slots.length)}${zval(z)?' · '+krS(zval(z)):''}${sn>1?' · '+_t('stacked {0}',sn):''}`;
    h+=`<title>${esc(z.name)}: ${esc(meta)}</title></g>`;if(!top)return;
    // the label: inside the piece in a colour that reads on it, or, where the name doesn't fit, whole on a tag above it
    const pzz=(f.z1-f.z0)*k,CW=7.3,ink=z.type==='bin'?'#F4EFE6':'#2B1B0F',nm=z.name.length>26?z.name.slice(0,25)+'…':z.name;if(px<10&&pzz<10)return;
    if(px>=Math.max(nm.length,meta.length)*CW+12&&pzz>=36){labs+=`<text x="${gx}" y="${gz-2/k}" text-anchor="middle" font-size="${fs}" font-weight="700" style="fill:${ink}">${esc(nm)}</text><text x="${gx}" y="${gz+fs+1/k}" text-anchor="middle" font-size="${fs*.9}" style="fill:${ink};opacity:.72">${esc(meta)}</text>`;return}
    if(px>=nm.length*CW+10&&pzz>=20){labs+=`<text x="${gx}" y="${gz+fs*.35}" text-anchor="middle" font-size="${fs}" font-weight="700" style="fill:${ink}">${esc(nm)}</text>`;return}
    // a tag above the piece, or below if that's taken; none if both are (its name is in the tooltip and the side panel)
    const tw=(nm.length*CW*.92+14)/k,th=20/k,gap=3/k,fits=y=>!tags.some(t=>gx-tw/2-gap<t.x1&&gx+tw/2+gap>t.x0&&y-gap<t.y1&&y+th+gap>t.y0);
    const ty=[f.z0-th-4/k,f.z1+4/k].find(fits);if(ty==null)return;tags.push({x0:gx-tw/2,x1:gx+tw/2,y0:ty,y1:ty+th});
    labs+=`<rect class="pill" x="${gx-tw/2}" y="${ty}" width="${tw}" height="${th}" rx="${th/2}" stroke-width="${1/k}"/><text x="${gx}" y="${ty+th/2+fs*.33}" text-anchor="middle" font-size="${fs*.92}" font-weight="700">${esc(nm)}</text>`});
  const gl=guides.map(g=>g.v?`<path d="M${g.at} ${g.a}V${g.b}"/>`:`<path d="M${g.a} ${g.at}H${g.b}"/>`).join('');
  svg.innerHTML=h+`<g class="guides" stroke-width="${1.2/k}" stroke-dasharray="${4/k} ${3/k}">${gl}</g><g pointer-events="none">${labs}</g>`}
function clampPl(s,z,p){const f=foot(z,p),R=roomOf(s,z),sn=v=>Math.round(v/.05)*.05;let x=sn(p.x),y=sn(p.z);
  x=Math.max(-R.w/2+f.hw,Math.min(R.w/2-f.hw,x));y=Math.max(-R.d/2+f.hd,Math.min(R.d/2-f.hd,y));
  if(x-f.hw+R.w/2<.15)x=-R.w/2+f.hw;if(R.w/2-(x+f.hw)<.15)x=R.w/2-f.hw;if(y-f.hd+R.d/2<.15)y=-R.d/2+f.hd;if(R.d/2-(y+f.hd)<.15)y=R.d/2-f.hd;
  return{x:+x.toFixed(3),z:+y.toFixed(3),a:p.a}}
/* line edges and centres up with other racks in the room, and show a guide where they line up */
function alignSnap(s,z,p){const R=roomOf(s,z),f=foot(z,p),T=.07,g=[];let bx=null,bz=null;
  items(s).forEach(o=>{if(o===z||!o.pl||o.room!==z.room)return;const q=foot(o),cx=(q.x0+q.x1)/2,cz=(q.z0+q.z1)/2;
    [[f.x0,q.x0],[f.x0,q.x1],[f.x1,q.x1],[f.x1,q.x0],[p.x,cx]].forEach(([a,b])=>{const d=b-a;if(Math.abs(d)<T&&(!bx||Math.abs(d)<Math.abs(bx.d)))bx={d,at:b,o:q}});
    [[f.z0,q.z0],[f.z0,q.z1],[f.z1,q.z1],[f.z1,q.z0],[p.z,cz]].forEach(([a,b])=>{const d=b-a;if(Math.abs(d)<T&&(!bz||Math.abs(d)<Math.abs(bz.d)))bz={d,at:b,o:q}})});
  const np={...p};if(bx){np.x=+(p.x+bx.d).toFixed(3);g.push({v:1,at:R.x+bx.at,a:R.z+Math.min(f.z0,bx.o.z0)-.15,b:R.z+Math.max(f.z1,bx.o.z1)+.15})}
  if(bz){np.z=+(p.z+bz.d).toFixed(3);g.push({v:0,at:R.z+bz.at,a:R.x+Math.min(f.x0,bz.o.x0)-.15,b:R.x+Math.max(f.x1,bz.o.x1)+.15})}
  return fits(s,z,np)||!fits(s,z,p)?{p:np,g}:{p,g:[]}}
/* rooms snap wall to wall, and line up with each other */
function roomSnap(s,R,x,z){const T=.3;let bx=null,bz=null;
  s.rooms.forEach(o=>{if(o===R)return;const ov=(a0,a1,b0,b1)=>a0<b1+T&&b0<a1+T;
    if(ov(z-R.d/2,z+R.d/2,o.z-o.d/2,o.z+o.d/2))[[x-R.w/2,o.x+o.w/2+WT],[x+R.w/2,o.x-o.w/2-WT]].forEach(([a,b])=>{const d=b-a;if(Math.abs(d)<T&&(!bx||Math.abs(d)<Math.abs(bx)))bx=d});
    if(ov(x-R.w/2,x+R.w/2,o.x-o.w/2,o.x+o.w/2))[[z-R.d/2,o.z+o.d/2+WT],[z+R.d/2,o.z-o.d/2-WT]].forEach(([a,b])=>{const d=b-a;if(Math.abs(d)<T&&(!bz||Math.abs(d)<Math.abs(bz)))bz=d});
    [[x-R.w/2,o.x-o.w/2],[x+R.w/2,o.x+o.w/2]].forEach(([a,b])=>{const d=b-a;if(Math.abs(d)<.15&&(bx==null||Math.abs(d)<Math.abs(bx)))bx=d});
    [[z-R.d/2,o.z-o.d/2],[z+R.d/2,o.z+o.d/2]].forEach(([a,b])=>{const d=b-a;if(Math.abs(d)<.15&&(bz==null||Math.abs(d)<Math.abs(bz)))bz=d})});
  return{x:+(x+(bx||0)).toFixed(2),z:+(z+(bz||0)).toFixed(2)}}
function pushHist(label,before){past.push({label,snap:before});if(past.length>100)past.shift();future.length=0;afterAct()}
/* one gesture handler for the plan: items, rooms, doors, panning, page scrolling on phones, pinch and wheel zoom */
let pd=null;const pts=new Map();let pinch=null,lastTap=0,inert=0;
function startItem(g){const svg=$('#psvg'),M=planM(cur(),svg);planFz={...M,sid:cur().id};const W=toWorld(M,g.x,g.y),o=zmap.get(g.el.dataset.pz);if(!o)return;const R=roomOf(o.s,o.z);
  g.mode='item';g.z=o.z;g.s=o.s;g.gx=R.x+o.z.pl.x-W.x;g.gy=R.z+o.z.pl.z-W.z;zsel=o.z.id;dsel=null;multi.clear();emptySel=null;g.el.classList.add('lifted');try{navigator.vibrate&&g.touch&&navigator.vibrate(10)}catch(_){}}
R.addEventListener('pointerdown',e=>{const svg=e.target.closest&&e.target.closest('#psvg');if(!svg)return;const s=cur();e.preventDefault();cancelAnimationFrame(inert);
  try{svg.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2){if(pd&&pd.moved&&pd.mode!=='pan'&&pd.mode!=='scroll')return;if(pd){clearTimeout(pd.hold);if(pd.before&&pd.mode!=='pan'&&pd.mode!=='scroll'){}}pd=null;guides=[];
    const[a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s0:(PZ[s.id]||{s:1}).s,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};const M=planM(s,svg);pinch.W=toWorld(M,pinch.mx,pinch.my);return}
  const t=e.target.closest('.pi,.rh,.dr'),touch=e.pointerType!=='mouse'&&e.pointerType!=='pen',M=planM(s,svg),W=toWorld(M,e.clientX,e.clientY);
  pd={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,t0:performance.now(),touch,el:t,before:JSON.stringify(S),moved:false,s,vy:0};
  if(t&&t.classList.contains('rh')){const R=s.rooms.find(r=>r.id===t.dataset.room);rsel[s.id]=R.id;zsel=null;dsel=null;planFz={...M,sid:s.id};Object.assign(pd,{mode:'room',R,ox:R.x,oy:R.z,wx:W.x,wy:W.z});return}
  if(t&&t.classList.contains('dr')){const R=s.rooms.find(r=>r.id===t.dataset.room),i=+t.dataset.door,on=dsel&&dsel.room===R.id&&dsel.i===i,go=()=>{dsel={room:R.id,i};zsel=null;multi.clear();Object.assign(pd,{mode:'door',R,D:R.doors[i]});planFz={...planM(s,svg),sid:s.id}};
    if(!touch||on){go();return}pd.mode='maybe';pd.door=go;pd.hold=setTimeout(()=>{if(pd&&pd.mode==='maybe'&&!pd.moved){go();reqPlan(s)}},320);return}
  if(t&&t.classList.contains('pi')){if(!touch||t.dataset.pz===zsel){startItem(pd);return}pd.mode='maybe';pd.hold=setTimeout(()=>{if(pd&&pd.mode==='maybe'&&!pd.moved){startItem(pd);reqPlan(s)}},320);return}
  pd.mode=touch&&!((PZ[s.id]||{s:1}).s>1.02)?'scroll':'pan'});
addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const svg=$('#psvg');if(!svg)return;const s=cur();
  if(pinch&&pts.size>=2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),ns=Math.max(.6,Math.min(14,pinch.s0*d/pinch.d)),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,M=planM(s,svg),k=M.k0*ns;
    PZ[s.id]={s:ns,cx:pinch.W.x-(mx-M.rc.left-M.rc.width/2)/k,cz:pinch.W.z-(my-M.rc.top-M.rc.height/2)/k};clampPan(s,svg);reqPlan(s);return}
  if(!pd)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y;
  if(!pd.moved&&dx*dx+dy*dy<(pd.touch?64:16))return;
  if(pd.mode==='maybe'){clearTimeout(pd.hold);pd.mode=(PZ[s.id]||{s:1}).s>1.02?'pan':'scroll'}
  pd.moved=true;const ddx=e.clientX-pd.lx,ddy=e.clientY-pd.ly;pd.lx=e.clientX;pd.ly=e.clientY;
  if(pd.mode==='scroll'){window.scrollBy(0,-ddy);pd.vy=ddy*.6+pd.vy*.4;return}
  if(pd.mode==='pan'){const M=planM(s,svg);PZ[s.id]={s:M.Z.s,cx:M.cx-ddx/M.k,cz:M.cz-ddy/M.k};clampPan(s,svg);reqPlan(s);return}
  const M=planM(s,svg),W=toWorld(M,e.clientX,e.clientY);
  if(pd.mode==='room'){const p=roomSnap(s,pd.R,Math.round((pd.ox+W.x-pd.wx)/.05)*.05,Math.round((pd.oy+W.z-pd.wy)/.05)*.05);pd.R.x=p.x;pd.R.z=p.z;reqPlan(s);return}
  if(pd.mode==='door'){const R=pd.R,lx=W.x-R.x,lz=W.z-R.z,dd={f:Math.abs(lz-R.d/2),b:Math.abs(lz+R.d/2),l:Math.abs(lx+R.w/2),r:Math.abs(lx-R.w/2)},wl=Object.keys(dd).sort((a,b)=>dd[a]-dd[b])[0];
    pd.D.wall=wl;const L=wallLen(R,wl),w=Math.min(pd.D.w,L-.1);pd.D.t=+Math.max(-L/2+w/2,Math.min(L/2-w/2,Math.round((wl==='f'||wl==='b'?lx:lz)/.05)*.05)).toFixed(2);reqPlan(s);return}
  if(pd.mode==='item'){const gx=W.x+pd.gx,gy=W.z+pd.gy,T=s.rooms.find(r=>Math.abs(gx-r.x)<=r.w/2&&Math.abs(gy-r.z)<=r.d/2)||roomOf(s,pd.z);
    pd.z.room=T.id;const p=clampPl(s,pd.z,{x:gx-T.x,z:gy-T.z,a:pd.z.pl.a}),a=alignSnap(s,pd.z,p);pd.z.pl=clampPl(s,pd.z,a.p);guides=a.g;reqPlan(s)}});
function planUp(e){if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(pinch){if(pts.size<2)pinch=null;return}
  if(!pd)return;const d=pd;pd=null;clearTimeout(d.hold);guides=[];planFz=null;const s=d.s,cancel=e.type==='pointercancel';
  if(d.mode==='scroll'||d.mode==='pan'||d.mode==='maybe'){
    if(d.mode==='scroll'&&d.moved&&Math.abs(d.vy)>1){let v=-d.vy;const step=()=>{window.scrollBy(0,v);v*=.94;if(Math.abs(v)>.5)inert=requestAnimationFrame(step)};inert=requestAnimationFrame(step)}
    if(!d.moved&&!cancel){if(d.mode==='maybe'){if(d.door){dsel={room:d.el.dataset.room,i:+d.el.dataset.door};zsel=null}else{zsel=d.el.dataset.pz;dsel=null}multi.clear();emptySel=null;render();return}
      const now=performance.now();if(d.touch&&now-lastTap<320){const Z=PZ[s.id]||{s:1};setZoom(s,Z.s*1.8,e.clientX,e.clientY);lastTap=0;return}lastTap=now;
      if(zsel||dsel||multi.size){zsel=null;dsel=null;multi.clear();render()}}
    else reqPlan(s);return}
  if(d.el)d.el.classList.remove('lifted');
  if(d.mode==='room'){if(d.moved)pushHist(_t('Moved {0}',d.R.name),d.before);else render();return}
  if(d.mode==='door'){if(d.moved){pushHist(_t('Moved a door in {0}',d.R.name),d.before);const c=doorClear(d.R,d.D),hit=zonesIn(s,d.R).find(z=>z.pl&&ovl(foot(z),c));if(hit)toast(_t('The door now swings into {0}. Move one of them, or Undo.',hit.name),true)}else render();return}
  if(d.mode==='item'){if(d.moved){const was=d.z.type==='cab'?null:JSON.parse(d.before).stores.find(x=>x.id===s.id).zones.find(x=>x.id===d.z.id),R=roomOf(s,d.z),mv=was&&was.room&&was.room!==d.z.room;
      pushHist(mv?_t('Moved {0} to {1}',d.z.name,R.name):_t('Moved {0} on the plan',d.z.name),d.before);
      const f=foot(d.z),hit=items(s).find(o=>o!==d.z&&o.pl&&o.room===d.z.room&&ovl(f,foot(o))&&!(o.type==='case'&&d.z.type==='case'));if(hit)toast(_t('{0} overlaps {1}. Move it a little, or Undo.',d.z.name,hit.name),true);
      else if((R.doors||[]).some(D=>ovl(f,doorClear(R,D))))toast(_t('{0} blocks a door. Move it a little, or Undo.',d.z.name),true)}
    else render()}}
addEventListener('pointerup',planUp);addEventListener('pointercancel',planUp);
R.addEventListener('wheel',e=>{const svg=e.target.closest&&e.target.closest('#psvg');if(!svg)return;const s=cur(),Z=PZ[s.id]||{s:1};
  if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(s,Z.s*Math.exp(-e.deltaY*(e.deltaMode?.05:.0025)),e.clientX,e.clientY);return}
  if(Z.s>1.02){e.preventDefault();const M=planM(s,svg),f=e.deltaMode?16:1;PZ[s.id]={s:Z.s,cx:M.cx+e.deltaX*f/M.k,cz:M.cz+e.deltaY*f/M.k};clampPan(s,svg);reqPlan(s)}},{passive:false});
R.addEventListener('dblclick',e=>{const svg=e.target.closest&&e.target.closest('#psvg');if(!svg||e.target.closest('.pi,.dr,.rh'))return;const s=cur(),Z=PZ[s.id]||{s:1};setZoom(s,Z.s*1.8,e.clientX,e.clientY)});

/* ---------- help: how-tos for each part, opened from the ? in the head or a small ? next to a feature ---------- */
let helpT=null;
const hq=(t,lab)=>`<button class="hqs" data-act="help" data-h="${t}" aria-label="${esc(_t('Help: {0}',lab))}" title="${esc(_t('Help: {0}',lab))}">?</button>`;
function helpTopics(){return [
 ['place',_t('Put bottles in their places'),`<ol><li>${_t('Tap a free place. The panel asks which bottle goes there: type a few letters of the producer, the wine or the vintage, and tap it (or press Enter for the first).')}</li><li>${_t('The planner moves on to the next free place, and from the end of a rack or shelf on to the next one, so you can walk your storage bottle by bottle. An empty hole: Empty here, skip. The same wine again: with the search empty it is first, so Enter places it. Untick “Then go on to the next free place” to stop after each.')}</li><li>${_t('A wine whose bottles are all placed can still be picked: one bottle moves here from where it is.')}</li><li>${_t('Or tap a wine under Not placed yet, then tap free places; or press Find places for all to let the planner choose.')}</li><li>${_t('Your wines have locations in the cellar already? Place by location (Import a list in the demo) puts them where the text says.')}</li></ol>`],
 ['size',_t('Change the size of a fridge, rack or section'),`<ol><li>${_t('Tap the name of a section (a fridge zone, a rack, a bin cabinet), or Size next to it. Its panel has + and − for rows or shelves, places per row, and how deep.')}</li><li>${_t('Customise changes every section at once, adds or removes sections, and renames the room.')}</li><li>${_t('A rack whose holes take several bottles: set Each hole holds (across, high, deep).')}</li><li>${_t('Making something smaller moves the bottles that no longer fit to Not placed. Undo brings everything back.')}</li></ol>`],
 ['deep',_t('Bottles behind each other, straight or staggered'),`<p>${_t('Many fridges take two or three bottles front to back. Set Bottles deep on a fridge zone (in its panel, or in Customise). Staggered puts each row behind half a bottle over, in the hollows of the row in front, as in most wine fridges.')}</p><p>${_t('The front view shows the rows behind smaller, above the front row. In 3D, Hide front layer lets you see behind.')}</p><p>${_t('Can’t see the row behind without taking the front out? Tap a free place behind and tick Order not known: name what lies behind on that shelf in any order, and Find shows those bottles as somewhere behind on it. Placing goes along the front row first, then the row behind.')}</p>`],
 ['plan',_t('Floor plan: move, turn, rooms and doors'),`<ul><li>${_t('Drag a rack, bin cabinet, box or fridge to move it; it snaps to the walls and lines up with the others.')}</li><li>${_t('Tap one to select it: the bar at the top of the plan turns it (⟲ ⟳). On a computer, R turns it too, and the arrow keys nudge it.')}</li><li>${_t('Width and depth of the room are above the plan. + Add puts in racks, boxes and loose bottles, or a door, another room or a hallway; drag a door along the walls, drag a room by its name bar.')}</li><li>${_t('Pinch or Ctrl/⌘ + scroll zooms; Fit shows everything.')}</li></ul>`],
 ['together',_t('A fridge and a rack in the same room'),`<p>${_t('A tab is a room, and what stands in it is listed under it: racks, boxes, fridges. On the room’s Plan, + Add › Wine fridge stands another fridge in it. Tap a fridge under the tab for its shelves; on the plan and in 3D it is one cabinet you can drag and turn.')}</p>`],
 ['boxes',_t('Boxes and loose bottles'),`<p>${_t('In setup, a room takes + Boxes (of 6) and + Loose bottles like anything else. In a room you have: on its Plan, + Add › Empty box (6 places; Size makes it 12) or Loose bottles, and drag them where they are. Customise adds several at once.')}</p><p>${_t('A case you bought (under + Add) is for a new case of one wine: it adds the wine to your cellar as well.')}</p>`],
 ['find',_t('Find a bottle, or room for new ones'),`<p>${_t('Type in Find a bottle: the matches light up in gold and the list says where they are; tap one to go there. Room for … bottles? shows the sections with that many free places together.')}</p>`],
 ['move',_t('Move, take out or drink bottles'),`<ul><li>${_t('Tap a bottle, then Move and tap where it goes (a full place swaps). On a computer you can drag it.')}</li><li>${_t('Select several picks more bottles at once; Ctrl/⌘-click and Shift-click do too.')}</li><li>${_t('Take out puts a bottle in Not placed. Drunk it marks it drunk in the cellar as well.')}</li><li>${_t('Many bottles in the wrong places: Select several, then Select all (or a section’s Select all), tap the few that are right to leave them out, and Take out. They wait under Not placed yet, to place again.')}</li></ul>`],
 ['cellar',_t('Between the cellar and storage'),`<p>${_t('A bottle’s panel has Open it in the cellar. In the cellar, a wine that has a place here shows a pin with where it is; tap it to come straight here. Bottles you drink or buy in the cellar leave or join storage by themselves.')}</p>`],
 ['del',_t('Remove a room or a fridge, or start over'),`<p>${_t('A room: tap ⋯ on its tab, then Remove (tap twice). A room goes with what stands in it. A fridge, rack or box: select it (in Front, Plan or 3D) and tap Remove twice, or press Delete twice. The bottles go back to Not placed yet; your cellar list is not touched, and Undo brings it all back.')}</p><p>${_t('To start over: ⋯ on your last room says Start over; or tap + Add room, set up what you have, and pick Replace everything at the bottom. Untick “Put my … unplaced bottles in them” to place each bottle yourself.')}</p><p>${_t('Empty all places (next to Remove room) keeps the room and takes its bottles out. Undo brings any of it back.')}</p>`],
 ['undo',_t('Undo and backups'),`<p>${_t('Every change can be undone (the arrow in the head, or Ctrl/⌘ + Z); History lists them. Backups keeps copies in this browser, and your layout is saved with your account.')}</p>`]]}
function helpHtml(){if(!helpT)return '';return `<div class="help" role="region" aria-label="${_t('Help')}"><div class="hh"><h3>${_t('How do I…')}</h3><button class="b sm" data-act="help">${_t('Close')}</button></div>${helpTopics().map(([k,t,b])=>`<details data-h="${k}"${helpT===k?' open':''}><summary>${t}</summary>${b}</details>`).join('')}</div>`}

/* ---------- side panel ---------- */
function chips(){
  const sc={},tc={};Object.values(S.wines).forEach(w=>{const n=(wc.get(w.id)||0)+w.out;sc[w.s]=(sc[w.s]||0)+n;w.t.forEach(t=>tc[t]=(tc[t]||0)+n)});
  const ch=(k,lab,pre,c)=>!c&&!F.has(k)?'':`<button class="chip${F.has(k)?' on':''}" data-act="filter" data-f="${esc(k)}" aria-pressed="${F.has(k)}">${pre}${esc(lab)} <small>${fmt(c||0)}</small></button>`;
  $('#chips').innerHTML=Object.entries(STY).map(([k,v])=>ch('s:'+k,v[0],`<i class="dot st-${k}"></i>`,sc[k])).join('')+S.tags.map(t=>ch('t:'+t,tagN(t),'',tc[t])).join('')}
function results(){
  $('#fitres').innerHTML=fitHtml();
  const el=$('#res');if(!isActive){el.innerHTML='';return}
  const list=Object.values(S.wines).filter(w=>hitSet.has(w.id)).map(w=>({w,n:(wc.get(w.id)||0)+w.out})).filter(o=>o.n).sort((a,b)=>b.n-a.n||a.w.p.localeCompare(b.w.p));
  if(!list.length){el.innerHTML=`<p class="m">${_t('Nothing matches. Try a producer, a vintage or a region.')}</p>`;return}
  const tot=list.reduce((a,o)=>a+o.n,0),tv=list.reduce((a,o)=>a+o.n*(o.w.price||0),0),show=list.slice(0,10),lm=locsOf(show.map(o=>o.w.id));
  el.innerHTML=`<p class="rhead">${_t('{0}, {1}, worth {2}. Tap one to go there.',pl(tot,'bottle'),pl(list.length,'wine'),kr(tv))}</p>`+show.map(({w,n})=>`<button class="res" data-act="goto" data-w="${w.id}"><span class="n">×${fmt(n)}${w.price?' · '+krS(n*w.price):''}</span><b>${esc(w.p)}</b> ${esc(w.w)} ${esc(w.v)}<span class="loc">${esc(locText(lm.get(w.id))||'')}${w.out?`${lm.get(w.id)?', ':''}${_t('{0} not placed',w.out)}`:''}</span></button>`).join('')+(list.length>10?`<p class="m">${_t('and {0}. Narrow the search to see them.',pl(list.length-10,'more wine'))}</p>`:'')}
function tagRow(ws){return `<div class="tagrow">${S.tags.map(t=>{const on=ws.every(w=>w.t.includes(t));return `<button class="chip${on?' on':''}" data-act="tag" data-t="${esc(t)}" aria-pressed="${on}">${esc(tagN(t))}</button>`}).join('')}</div>
  <form class="tagf" id="tagf"><input id="newtag" maxlength="24" placeholder="${_t('New tag, e.g. Anniversary')}" aria-label="${_t('New tag')}"><button class="b">${_t('Add')}</button></form>`}
function boxFormHtml(){const sts=S.stores.filter(s=>s.kind!=='fridge'),c=cur();
  return `<form class="addf" id="boxf" style="border:0;margin:0;padding:0"><h3>${_t('Add a box')}</h3><p class="m">${_t('A case of one wine, say 6 bottles of Liger-Belair La Romanée 2020. It lands on a free spot on the floor; drag it anywhere in Plan.')}</p>
  <label>${_t('Wine')}<input id="bw" required placeholder="${_t('e.g. Comte Liger-Belair La Romanée')}"></label>
  <div class="three"><label>${_t('Vintage')}<input id="bv" inputmode="numeric" placeholder="${_t('2020 or NV')}"></label><label>${_t('Style')}<select id="bs">${Object.entries(STY).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label><label>${_t('Price per bottle, kr')}<input id="bp" type="number" min="0" step="10" placeholder="0"></label></div>
  <div class="three"><label>${_t('Bottles in each box')}<input id="bq" type="number" min="1" max="48" value="6"></label><label>${_t('Boxes')}<input id="bn2" type="number" min="1" max="40" value="1"></label><label>${_t('Put it in')}<select id="bst">${sts.map(s=>`<option value="${s.id}"${s===c?' selected':''}>${esc(s.name)}</option>`).join('')}</select></label></div>
  <label class="ck"><input id="blid" type="checkbox" checked> ${_t('Keep the lid on')}</label>
  <div class="acts" style="margin-top:0"><button class="b pri">${_t('Add box')}</button><button type="button" class="b" data-act="boxx">${_t('Cancel')}</button></div></form>`}
/* the cellar's wines by name, for placing: the ones waiting in Not placed first, then the placed ones (one can move) */
const fold=t=>String(t??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
function findWines(qq,max,onlyOut){const words=fold(qq).split(/\s+/).filter(Boolean),ws=Object.values(S.wines).filter(w=>onlyOut?w.out>0:(wc.get(w.id)||0)+w.out>0);
  const hit=words.length?ws.filter(w=>{const h=fold([w.p,w.w,w.v,w.r,STY[w.s][0]].join(' '));return words.every(x=>h.includes(x))}):ws.filter(w=>w.out>0);
  hit.sort((a,b)=>(b.out>0)-(a.out>0)||nm(a).localeCompare(nm(b),LOC));return{list:hit.slice(0,max),n:hit.length}}
function placeList(){const{list,n}=findWines(pq,40);
  if(!list.length)return `<p class="m">${pq.trim()?_t('No wine in your cellar matches “{0}”.',esc(pq)):_t('Every bottle has a place. Search for a wine to move one here.')}</p>`;
  const lm=locsOf(list.filter(w=>!w.out).map(w=>w.id)),lw=!pq.trim()&&S.wines[lastW]&&S.wines[lastW].out>0?S.wines[lastW]:null;
  return `<div class="plist" role="list">${lw?`<button class="pw first same" data-act="placehere" data-w="${lw.id}"><i class="dot st-${lw.s}"></i><span class="pn">↻ ${esc(_t('Same again: {0}',nm(lw)))}</span><span class="pm">${esc(_t('{0} not placed',fmt(lw.out)))}</span></button>`:''}${list.filter(w=>w!==lw).map((w,j)=>`<button class="pw${j===0&&pq.trim()?' first':''}" data-act="placehere" data-w="${w.id}"><i class="dot st-${w.s}"></i><span class="pn">${esc(nm(w))}</span><span class="pm">${w.out?esc(_t('{0} not placed',fmt(w.out))):esc(_t('All placed. Move one here from {0}',locText(lm.get(w.id),1)))}</span></button>`).join('')}</div>${n>list.length?`<p class="m">${_t('{0} more. Type more of the name.',fmt(n-list.length))}</p>`:''}`}
function trayList(){const{list,n}=findWines(trq,trq.trim()?60:24,true);
  return list.length?`<div class="trayl">${list.map(w=>`<button class="chip${moving&&moving.tray===w.id?' on':''}" data-act="pick" data-w="${w.id}"><i class="dot st-${w.s}"></i>${esc(nm(w))}${w.out>1?` <small>×${w.out}</small>`:''}</button>`).join('')}</div>${n>list.length?`<p class="m">${_t('and {0}',pl(n-list.length,'more wine'))}</p>`:''}`:`<p class="m">${_t('No wine in your cellar matches “{0}”.',esc(trq))}</p>`}
/* after placing a bottle in a free place: on to the next free place in the same section, ready for the next bottle */
function nextFree(z,i){const ks=kz(z.id,i);flash=new Set([ks]);setTimeout(()=>{flash.delete(ks);$$('.sl.fl').forEach(x=>x.classList.remove('fl'))},2400);
  if(UI.pnext===false){multi=new Set([ks]);emptySel=null;return}
  const n=nextSpot(z,i);if(n){multi.clear();emptySel=n;return}
  multi=new Set([ks]);emptySel=null}
// the free place after z's place i, as you'd walk it (a deep fridge shelf: its front row, then the row behind): on along this section, then the next sections of the same storage
// in their order (rack 1, then rack 2), then round to the places passed over
function nextSpot(z,i){const o=zmap.get(z.id),zs=o?o.s.zones.filter(x=>!(x.type==='case'&&x.closed)):[z],at=Math.max(0,zs.indexOf(z)),seq=[];
  for(let k=0;k<=zs.length;k++){const y=zs[(at+k)%zs.length]||z,w=walk(y),p=w.indexOf(i);seq.push(...(k===0?w.slice(p+1):k<zs.length?w:w.slice(0,Math.max(0,p))).map(j=>[y,j]))}
  const f=seq.find(([y,j])=>!y.slots[j]);return f?{z:f[0].id,i:f[1]}:null}
function detail(){
  const el=$('#detail'),s=cur();
  if(boxForm){el.innerHTML=S.stores.some(x=>x.kind!=='fridge')?boxFormHtml():`<p>${_t('Add a rack or cellar first; boxes stand on a floor.')}</p><button class="b" data-act="boxx">${_t('Close')}</button>`;return}
  if(multi.size===1){
    const[zid,i]=pk([...multi][0]),{s:ss,z}=zmap.get(zid),w=S.wines[z.slots[i]],tot=(wc.get(w.id)||0)+w.out,lm=locsOf([w.id]).get(w.id);
    el.innerHTML=`<div class="card"><span class="bt st-${w.s}"><em>${label(w)}</em></span><div><h3>${esc(w.p)}</h3><p>${esc(w.w)} ${esc(w.v)}</p><p class="m">${STY[w.s][0]}${w.r?' · '+esc(w.r):''}</p>${crumb(ss,z,i)}
    ${tot>1?`<p class="m">${_t('{0} of this wine: {1}',pl(tot,'bottle'),esc(locText(lm,4)))}${w.out?`, ${_t('{0} not placed',w.out)}`:''}</p>`:''}</div></div>
    ${DEMO?'':`<p class="m"><button class="linkb" data-act="incellar" data-w="${w.id}">${_t('Open it in the cellar')}</button></p>`}
    <div class="acts"><button class="b pri" data-act="move">${_t('Move')}</button><button class="b" data-act="out">${_t('Take out')}</button><button class="b warn" data-act="drunk">${confirmK==='dr'?_t('Tap again to confirm'):_t('Drunk it')}</button></div>
    <div class="acts sm2">${tot>1?`<button class="b sm" data-act="selwine" data-w="${w.id}">${_t('Select all {0}',fmt(wc.get(w.id)||0))}</button>`:''}<button class="b sm" data-act="zselect" data-z="${z.id}">${_t({grid:'Its rack',shelf:'Its fridge zone',case:'Its box',bin:'Its bin cabinet'}[z.type])}</button><button class="b sm" data-act="close">${_t('Close')}</button></div>
    <details class="tagd" data-k="pt"${UI.ptOpen?' open':''}><summary>${DEMO?_t('Price and tags'):_t('Tags')}${w.price||w.t.length?` <span class="m">· ${[w.price?kr(w.price):'',...w.t.map(tagN)].filter(Boolean).map(esc).join(', ')}</span>`:''}</summary>
    ${DEMO?`<label class="price">${_t('Price per bottle')} <input id="pp-${w.id}" data-act="price" data-pw="${w.id}" type="number" min="0" step="10" value="${w.price||''}" placeholder="0"> kr</label>
    <p class="m">${tot>1?_t('All {0} bottles: {1}.',tot,kr(tot*(w.price||0)))+' ':''}${_t('Price comes from you, or later from an external source with a date.')}</p>`:w.price?`<p class="m">${tot>1?_t('{0} a bottle, {1} for all {2}, from the cellar\'s value or price.',kr(w.price),kr(tot*w.price),tot):_t('{0} a bottle, from the cellar\'s value or price.',kr(w.price))}</p>`:''}${tagRow([w])}</details>`;return}
  if(multi.size>1){
    const per=new Map();[...multi].forEach(k=>{const[a,i]=pk(k),v=zmap.get(a).z.slots[i];per.set(v,(per.get(v)||0)+1)});
    const ws=[...per.keys()].map(v=>S.wines[v]),rows=[...per].sort((a,b)=>b[1]*(S.wines[b[0]].price||0)-a[1]*(S.wines[a[0]].price||0)),val=rows.reduce((a,[v,n])=>a+n*(S.wines[v].price||0),0);
    el.innerHTML=`<h3>${_t('{0} selected',pl(multi.size,'bottle'))}</h3><p class="m">${_t('{0}, worth {1}. Drag them, or press Move and tap where the first should go.',pl(per.size,'wine'),kr(val))}</p>${selMode?`<p class="m">${_t('Tap a bottle to leave it out of the selection, or to add it. Take out puts them under Not placed yet, to place again.')}</p>`:''}
    <ul class="wl">${rows.slice(0,6).map(([v,n])=>`<li><i class="dot st-${S.wines[v].s}"></i><span>${esc(nm(S.wines[v]))}</span><span>×${n}</span></li>`).join('')}${rows.length>6?`<li class="m">${_t('and {0}',pl(rows.length-6,'more wine'))}</li>`:''}</ul><details class="tagd"><summary>${_t('Tags for these bottles')}</summary>${tagRow(ws)}</details>
    <div class="acts"><button class="b pri" data-act="move">${_t('Move')}</button><button class="b" data-act="out">${_t('Take out')}</button><button class="b warn" data-act="drunk">${confirmK==='dr'?_t('Tap again to confirm'):_t('Drunk them')}</button><button class="b" data-act="close">${_t('Clear selection')}</button></div>`;return}
  if(emptySel){
    const{s:ss,z}=zmap.get(emptySel.z);
    el.innerHTML=`<h3 style="display:flex;justify-content:space-between;gap:8px"><span>${esc(_t('{0} is free',pos(z,emptySel.i)))}</span>${hq('place',_t('Put bottles in their places'))}</h3>${crumb(ss,z,emptySel.i)}
    <label class="psrch"><b>${_t('Which bottle goes here?')}</b><input id="pq" type="search" value="${esc(pq)}" placeholder="${_t('Search your cellar: producer, wine, vintage')}" autocomplete="off" enterkeyhint="go"></label>
    <div id="plist">${placeList()}</div>
    <div class="pnav"><button class="b sm" data-act="pskip">${_t('Empty here, skip')}</button><label class="m"><input id="pnext" type="checkbox"${UI.pnext!==false?' checked':''}> ${_t('Then go on to the next free place')}</label></div>
    ${behind(z,emptySel.i)?(()=>{const r=shelfOf(z,emptySel.i),on=rough(z,emptySel.i);return `<div class="pro"><label><input id="pro" type="checkbox" data-z="${z.id}" data-r="${r}"${on?' checked':''}> ${_t('Can’t see behind without taking bottles out? Order not known on shelf {0}',r+1)}</label><p class="m">${on?_t('Name what lies behind on shelf {0} in any order. Find shows them as shelf {0}, somewhere behind.',r+1):_t('Then you just name what lies behind, in any order.')}</p></div>`})():''}
    ${(()=>{const o=unplaced(),t=allBottles();return o?`<div class="pprog"><span>${_t('{0} of {1} bottles placed',fmt(t-o),fmt(t))}</span><i style="--p:${Math.round((t-o)/t*100)}%"></i></div>`:''})()}
    <details class="addnew"><summary>${_t('Not in your cellar yet? Add new bottles here')}</summary><form class="addf" id="addf"><label>${_t('Wine')}<input id="fw" required placeholder="${_t('Producer and wine')}"></label>
    <div class="three"><label>${_t('Vintage')}<input id="fv" inputmode="numeric" placeholder="${_t('2019 or NV')}"></label><label>${_t('Style')}<select id="fs">${Object.entries(STY).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label><label>${_t('Bottles')}<input id="fq" type="number" min="1" max="600" value="1"></label></div>
    <label>${_t('Price per bottle, kr')}<input id="fp" type="number" min="0" step="10" placeholder="0"></label>
    <div class="acts" style="margin-top:0"><button class="b pri">${_t('Add and place')}</button></div><p class="m">${_t('Extra bottles fill the next free places in this section; what doesn\'t fit waits in Not placed.')}</p></form></details>
    <div class="acts"><button type="button" class="b sm" data-act="close">${_t('Close')}</button></div>`;return}
  if(zsel&&zsel[0]==='F'&&zmap.get(zsel)){const{s:ss,z}=zmap.get(zsel),f=z.fs,n=usedS(f),c=cap(f);
    el.innerHTML=`<div class="zc"><span class="m">${_t('Fridge in {0}',esc(ss.name))}</span><input class="nmi" id="fn-${f.id}" data-act="fname" data-f="${f.id}" value="${esc(f.name)}" maxlength="40" aria-label="${_t('Name')}"></div>
    ${fridgeWhere(f)}
    <p class="bigv">${kr(sval(f))}</p><p class="m">${_t('{0} of {1} places filled',fmt(n),fmt(c))}. ${_t('Tap it under the room’s tab for its shelves and bottles.')}</p>
    <div class="acts"><button class="b sm pri" data-act="tab" data-front="1" data-id="${f.id}">${_t('Open {0}',esc(f.name))}</button><button class="b sm" data-act="zrot" data-z="${z.id}" data-v="90" aria-label="${_t('Turn left')}">⟲ ${_t('Turn')}</button><button class="b sm" data-act="zrot" data-z="${z.id}" data-v="-90" aria-label="${_t('Turn right')}">${_t('Turn')} ⟳</button>${fridgeDel(f)}<button class="b sm" data-act="close">${_t('Close')}</button></div>`;return}
  if(zsel){
    const{s:ss,z}=zmap.get(zsel),n=used(z),len=z.slots.length,val=zval(z),per=new Map();z.slots.forEach(v=>{if(v)per.set(v,(per.get(v)||0)+1)});
    const rows=[...per].sort((a,b)=>b[1]*(S.wines[b[0]].price||0)-a[1]*(S.wines[a[0]].price||0));
    el.innerHTML=`<div class="zc"><span class="m">${_t('{0} in {1}',(z.loose?_t('Loose bottles'):typeName[z.type]),esc(ss.name))}</span><input class="nmi" id="zsn-${z.id}" data-act="zname" data-z="${z.id}" value="${esc(z.name)}" aria-label="${_t('Name')}"><input class="nti" id="zsnote-${z.id}" data-act="znote" data-z="${z.id}" value="${esc(z.note)}" placeholder="${_t('Add a note, e.g. 12 °C or bought 2024')}" aria-label="${_t('Note')}"></div>
    ${roomsOf(ss).length>1?`<label class="zroom">${_t('Room')} <select id="zr-${z.id}" data-act="zroom" data-z="${z.id}">${ss.rooms.map(R=>`<option value="${R.id}"${R===roomOf(ss,z)?' selected':''}>${esc(R.name)}</option>`).join('')}</select></label>`:''}${sizeHtml(z)}<p class="bigv">${kr(val)}</p><p class="m">${_t('{0} of {1} places filled',fmt(n),fmt(len))}${z.type==='case'&&!z.loose?', '+(z.closed?_t('lid on'):_t('lid off')):''}${z.type==='grid'?'; '+_t('{0} holes, {1}',z.rows*z.cols,holeTxt(z)):''}.</p>
    ${n?`<ul class="wl">${rows.slice(0,8).map(([v,c])=>{const w=S.wines[v];return `<li><i class="dot st-${w.s}"></i><span>${esc(nm(w))}</span><span>×${c}</span><span class="v">${w.price?krS(c*w.price):''}</span></li>`}).join('')}${rows.length>8?`<li class="m">${_t('and {0}',pl(rows.length-8,'more wine'))}</li>`:''}</ul>`:`<p class="m">${_t('Nothing in it yet.')}</p>`}
    <div class="acts">${z.type==='case'&&!z.loose?`<button class="b sm pri" data-act="boxtoggle" data-z="${z.id}">${z.closed?_t('Open the box'):_t('Put the lid on')}</button>`:''}${n?`<button class="b sm" data-act="selzone" data-z="${z.id}">${_t('Select all {0}',fmt(n))}</button>`:''}<button class="b sm" data-act="zfront" data-z="${z.id}">${_t('Front view')}</button><button class="b sm" data-act="zzoom" data-z="${z.id}">${_t('Zoom in 3D')}</button>${UI.view==='3d'&&z.type!=='case'?peelBtns(z):''}${ss.kind!=='fridge'?`<button class="b sm" data-act="zplan" data-z="${z.id}">${_t('Plan')}</button><button class="b sm" data-act="zrot" data-z="${z.id}" data-v="90" aria-label="${_t('Turn left')}">⟲ ${_t('Turn')}</button><button class="b sm" data-act="zrot" data-z="${z.id}" data-v="-90" aria-label="${_t('Turn right')}">${_t('Turn')} ⟳</button>`:''}<button class="b sm" data-act="zdup" data-z="${z.id}">${_t('Duplicate')}</button><button class="b sm warn" data-act="delzone" data-z="${z.id}">${confirmK==='dz'+z.id?_t('Tap again to remove'):_t('Remove')}</button><button class="b sm" data-act="close">${_t('Close')}</button></div>`;return}
  const fs=s.kind==='fridge'?[]:fridgesIn(s,null),zs=[...s.zones,...fs.flatMap(f=>f.zones)],n=usedS(s)+fs.reduce((a,f)=>a+usedS(f),0),c=cap(s)+fs.reduce((a,f)=>a+cap(f),0),cnt={};let dn=0;zs.forEach(z=>{for(const v of z.slots)if(v){const w=S.wines[v];cnt[w.s]=(cnt[w.s]||0)+1;if(w.t.includes('Drink now'))dn++}});
  const per=new Map();zs.forEach(z=>z.slots.forEach(v=>{if(v)per.set(v,(per.get(v)||0)+1)}));const top=[...per].map(([v,k])=>[S.wines[v],k]).sort((a,b)=>b[1]*(b[0].price||0)-a[1]*(a[0].price||0)).slice(0,3);
  el.innerHTML=`<h3>${esc(s.name)}</h3><p class="bigv">${kr(sval(s)+fs.reduce((a,f)=>a+sval(f),0))}</p><p class="m">${_t('{0} bottles, {1} free places of {2}, in {3}.',fmt(n),fmt(c-n),fmt(c),pl(zs.length,'section'))}</p>
  <div class="mix">${Object.keys(STY).map(k=>cnt[k]?`<span class="st-${k}" style="flex:${cnt[k]};background:var(--b)" title="${STY[k][0]}: ${cnt[k]}"></span>`:'').join('')}${c-n?`<span style="flex:${c-n}"></span>`:''}</div>
  <ul class="leg">${Object.keys(STY).filter(k=>cnt[k]).map(k=>`<li><i class="dot st-${k}"></i>${STY[k][0]} ${fmt(cnt[k])}</li>`).join('')}</ul>
  ${top.length?`<h4 style="margin-top:14px">${_t('Worth the most here')}</h4><ul class="wl">${top.map(([w,k])=>`<li><i class="dot st-${w.s}"></i><span>${esc(nm(w))} ×${k}</span><span class="v">${krS(k*(w.price||0))}</span></li>`).join('')}</ul>`:''}
  ${dn?`<p style="margin-top:10px">${_t('{0} here tagged Drink now.',pl(dn,'bottle'))} <button class="linkb" data-act="showdrink">${_t('Show them')}</button></p>`:''}
  ${s.kind==='fridge'?`<div class="fbox">${fridgeWhere(s)}<div class="acts">${fridgeDel(s)}</div></div>`:''}
  <p class="m" style="margin-top:10px">${_t('All rooms: {0} bottles worth {1}.',fmt(allBottles()),kr(allValue()))} ${_t('Tap a rack\'s name, or a rack in Plan or 3D, to rename it and see what it holds.')}</p>`}
// where a fridge stands: any room of any storage, one list
function fridgeWhere(f){const o=S.stores.filter(x=>x.kind!=='fridge').flatMap(h=>{const rs=roomsOf(h).filter(r=>!isHall(r)||(f.at&&f.at.room===r.id)),many=rs.length>1;
  return(rs.length?rs:[null]).map(r=>`<option value="${h.id}|${r?r.id:''}"${f.at&&f.at.sid===h.id&&(!r||f.at.room===r.id)?' selected':''}>${esc(many?h.name+' · '+r.name:h.name)}</option>`)}).join('');
  return `<label class="zroom">${_t('Stands in')} <select id="fm-${f.id}" data-act="fmove" data-f="${f.id}">${o}</select></label>`}
const fridgeDel=f=>`<button class="b sm warn" data-act="fdel" data-f="${f.id}">${confirmK==='fd'+f.id?_t('Tap again to remove'):_t('Remove fridge')}</button>`;
function tray(){
  const un=Object.values(S.wines).filter(w=>w.out>0),tot=un.reduce((a,w)=>a+w.out,0);
  $('#tray').innerHTML=`<h4>${_t('Not placed yet')} <span class="m">${fmt(tot)}</span></h4>${un.length?`${un.length>8?`<input id="trq" class="trq" type="search" value="${esc(trq)}" placeholder="${_t('Find a wine in Not placed')}" aria-label="${_t('Find a wine in Not placed')}" autocomplete="off">`:''}<div id="trl">${trayList()}</div><p class="m">${_t('Tap one, then tap free places, or let the planner suggest places.')}</p><div class="acts" style="margin-top:6px"><button class="b sm" data-act="autoplace">${_t('Find places for all {0}',fmt(tot))}</button></div>`:`<p class="m">${_t('Every bottle has a place.')}</p>`}`}
function hist(){
  const fut=future.slice(-3).reverse().map(f=>`<li class="fut"><button data-act="redo"><span>↷</span><span>${esc(f.label)}</span></button></li>`).join('');
  const ps=past.slice(-8).reverse().map((p,j)=>`<li><button data-act="histgo" data-n="${j+1}" title="${_t('Undo back to before this')}"><span>${past.length-j}</span><span>${esc(p.label)}</span></button></li>`).join('');
  $('#hist').innerHTML=fut+ps||`<li class="m">${_t('Nothing changed yet. Every change lands here, and each one can be undone.')}</li>`}
function backups(){
  const m=smeta();
  $('#bk').innerHTML=`<p class="m">${_t('A backup is kept automatically when you open the planner, every 20 changes, and before big steps like setup, import and restore. The 8 newest are kept in this browser.')}</p>
  <ul>${m.map((x,i)=>`<li><span><b>${when(x.t)}</b><br><span class="m">${esc(x.label)} · ${_t('{0} bottles',fmt(x.b))}${x.val?' · '+krS(x.val):''}</span></span><button class="b sm" data-act="snaprestore" data-i="${x.id}">${confirmK==='sr'+x.id?_t('Tap again to restore'):_t('Restore')}</button></li>`).join('')||`<li class="m">${_t('No backups yet.')}</li>`}</ul>
  <div class="acts"><button class="b sm" data-act="snapnow">${_t('Back up now')}</button><button class="b sm" data-act="copybk">${_t('Copy backup as text')}</button><span class="b sm filebtn">${_t('Restore from a file')}<input type="file" id="bkfile" accept=".json,.txt,application/json,text/plain" aria-label="${_t('Restore from a backup file')}"></span></div>
  <label class="m" for="bkpaste" style="display:block;margin-top:10px">${_t('Or paste a backup')}</label><textarea id="bkpaste" rows="3" placeholder="${_t('Paste backup text here')}"></textarea><div class="acts" style="margin-top:6px"><button class="b sm" data-act="pasterestore">${_t('Restore pasted backup')}</button></div>
  <p class="m">${DEMO?_t('In AllWine itself the layout would also be saved with your account, next to your cellar.'):_t('Your layout is also saved with your account, next to your cellar.')}</p>`}
function mbar(){
  const mb=$('#mbar');mb.hidden=!moving;if(!moving)return;
  if(moving.tray){const w=S.wines[moving.tray];mb.innerHTML=`<span>${_t('Placing {0}, {1} left. Tap free places.','<b>'+esc(nm(w))+'</b>',w.out)}</span><span class="acts" style="margin:0"><button class="b" data-act="fillzone">${_t('Fill free places here')}</button><button class="b" data-act="cancelmove">${_t('Done')}</button></span>`}
  else mb.innerHTML=`<span>${moving.keys.length>1?_t('Moving {0}. Tap where the first should go; the rest follow into the next free places.',pl(moving.keys.length,'bottle')):_t('Moving 1 bottle. Tap where it should go, or a bottle to swap.')}</span><button class="b" data-act="cancelmove">${_t('Cancel')}</button>`}
/* Plan shows rooms: a fridge that stands in a rack's or cellar's room is shown on that room's plan, selected, not on a
   plan of its own */
// a fridge that stands in a room: its Plan and its 3D are that room's, the fridge selected (and, in 3D, flown to)
function planHost(){if((UI.view!=='plan'&&UI.view!=='3d')||wiz||imp||exp)return;const f=cur();if(!f||f.kind!=='fridge')return;const h=hostOf(f);if(!h)return;
  S.cur=h.id;zsel='F'+f.id;multi.clear();emptySel=null;toast(_t('{0} stands in {1}',f.name,h.name)+' · '+(UI.view==='3d'?_t('shown in its room'):_t('shown on its plan')));
  if(UI.view==='3d')setTimeout(()=>fly3('F'+f.id),0)}
// the phone's bottom sheet: which tab, how far up (peek, half, full). A new selection opens Details; moving bottles lowers it
const phone=()=>matchMedia('(max-width:640px)').matches;let selK='';
function sheetSync(){const sd=$('.side'),tn=R.querySelector('#tray h4 .m');$('#stn').textContent=tn&&tn.textContent!=='0'?tn.textContent:'';
  const em=$('#editMi');if(em)em.textContent=edit?_t('Done customising'):_t('Customise');
  const k=multi.size+'|'+(zsel||'')+'|'+(emptySel?emptySel.z+':'+emptySel.i:'')+'|'+(boxForm?1:0);
  if(phone()){if(moving)UI.sh='peek';else if(k!==selK&&(multi.size||zsel||emptySel||boxForm)){UI.stab='detail';if(!UI.sh||UI.sh==='peek')UI.sh='half'}}
  selK=k;sd.dataset.tab=UI.stab||'find';sd.dataset.st=UI.sh||'peek'}
// a room with nothing but a fridge in it opens on that fridge's shelves in Front: there is nothing else to show
function jumpIn(){if(wiz||imp||exp||UI.view!=='2d')return;const c=cur();if(!c||c.kind==='fridge'||c.zones.length)return;const f=fridgesIn(c)[0];if(f)S.cur=f.id}
function render(){if(S.stores.length&&roomsFirst())save();jumpIn();planHost();
  const fe=R.activeElement,fk=fe&&fe.classList&&fe.classList.contains('sl')?[fe.dataset.z,fe.dataset.i]:null,fid=fe&&(fe.id==='pq'||fe.id==='trq')?fe.id:null;
  index();if(UI.view!=='2d')ensurePlan(cur());
  $('.wrap').classList.toggle('compact',S.stores.length>0&&!UI.welcome);$('.side').classList.toggle('act',!!(multi.size||emptySel||zsel||boxForm));
  $('#helpbox').innerHTML=helpHtml();$('#helpBtn').setAttribute('aria-expanded',!!helpT);$('#helpBtn').classList.toggle('pri',!!helpT);
  tabs();stage();chips();results();detail();tray();hist();backups();mbar();sheet3();
  $('#undoBtn').disabled=!past.length;$('#redoBtn').disabled=!future.length;
  $('#undoN').textContent=past.length||'';$('#undoBtn').setAttribute('aria-label',past.length?`${_t('Undo')} (${past.length})`:_t('Undo'));
  const eb=$('#editBtn');eb.setAttribute('aria-pressed',edit);eb.classList.toggle('pri',edit);eb.textContent=edit?_t('Done customising'):_t('Customise');
  $('#clr').hidden=!isActive;sheetSync();
  if($('#sampleBtn'))$('#sampleBtn').textContent=confirmK==='sample'?_t('Tap again to replace everything with the sample'):_t('Start over with the sample');
  if(fk){const t=R.querySelector(`.sl[data-z="${fk[0]}"][data-i="${fk[1]}"]`);if(t)t.focus({preventScroll:true})}
  if(fid){const t=$('#'+fid);if(t){t.focus({preventScroll:true});try{t.setSelectionRange(t.value.length,t.value.length)}catch(_){}}}}

/* ---------- actions ---------- */
function select(zid,i,e){
  const{z}=zmap.get(zid),v=z.slots[i],k=kz(zid,i);zsel=null;boxForm=false;
  if(moving){dropAt(zid,i);return}
  if(v&&e&&(e.ctrlKey||e.metaKey||selMode)){multi.has(k)?multi.delete(k):multi.add(k);emptySel=null;anchor={z:zid,i};render();return}
  if(v&&e&&e.shiftKey&&anchor&&anchor.z===zid&&!holey(z)&&(z.k||1)===1){const r0=Math.floor(anchor.i/z.cols),c0=anchor.i%z.cols,r1=Math.floor(i/z.cols),c1=i%z.cols;
    for(let r=Math.min(r0,r1);r<=Math.max(r0,r1);r++)for(let c=Math.min(c0,c1);c<=Math.max(c0,c1);c++){const j=r*z.cols+c;if(z.slots[j])multi.add(kz(zid,j))}emptySel=null;render();return}
  if(v){multi=new Set([k]);emptySel=null}else{multi.clear();if(!emptySel||emptySel.z!==zid||emptySel.i!==i)pq='';emptySel={z:zid,i}}
  anchor={z:zid,i};confirmK=null;render();
  if(innerWidth<=860&&!selMode&&UI.view!=='3d')$('#detail').scrollIntoView({block:'nearest',behavior:'smooth'})}
function dropAt(zid,i){
  if(moving.tray){const w=S.wines[moving.tray],{z}=zmap.get(zid);if(z.slots[i]){toast(_t('That place is taken. Pick a free one.'));return}
    act(_t('Placed {0} at {1}',nm(w),pos(z,i)),()=>{z.slots[i]=w.id;w.out--},true);return}
  const keys=moving.keys;moving=null;moveKeys(keys,zid,i)}
function moveKeys(keys,zid,i){
  const src=keys.map(k=>{const[a,j]=pk(k),o=zmap.get(a);return o&&o.z.slots[j]?{z:o.z,i:j}:null}).filter(Boolean),tz=zmap.get(zid).z;
  if(!src.length)return;
  if(src.length===1){const a=src[0];if(a.z===tz&&a.i===i){render();return}const here=tz.slots[i],v=a.z.slots[a.i];
    act(here?_t('Swapped {0} and {1}',nm(S.wines[v]),nm(S.wines[here])):_t('Moved {0} to {1} {2}',nm(S.wines[v]),tz.name,pos(tz,i)),()=>{a.z.slots[a.i]=here;tz.slots[i]=v;multi=new Set([kz(tz.id,i)])});return}
  let left=0;
  act(_t('Moved {0} to {1}',pl(src.length,'bottle'),tz.name),()=>{
    const ws=src.map(o=>o.z.slots[o.i]);src.forEach(o=>{o.z.slots[o.i]=0});
    const fr=[];for(let k=0;k<tz.slots.length;k++){const j=(i+k)%tz.slots.length;if(!tz.slots[j])fr.push(j)}
    const nk=new Set();ws.forEach((v,n)=>{if(fr[n]!==undefined){tz.slots[fr[n]]=v;nk.add(kz(tz.id,fr[n]))}else{S.wines[v].out++;left++}});multi=nk});
  if(left)toast(_t('{0} did not fit and went to Not placed',pl(left,'bottle')),true)}
function selKeys(){return[...multi].map(k=>{const[a,i]=pk(k);return{z:zmap.get(a).z,i}})}
function takeOut(){const ks=selKeys();if(!ks.length)return;act(_t('Took out {0}',ks.length>1?pl(ks.length,'bottle'):nm(S.wines[ks[0].z.slots[ks[0].i]])),()=>{ks.forEach(o=>{S.wines[o.z.slots[o.i]].out++;o.z.slots[o.i]=0});multi.clear()})}
function startMove(){if(multi.size){moving={keys:[...multi]};render()}}
function zoneFor(s){return(oz[s.id]&&zmap.get(oz[s.id])?.z)||(emptySel&&zmap.get(emptySel.z)?.z)||(zsel&&zmap.get(zsel)?.z)||s.zones.find(z=>z.slots.some(v=>!v))}
function resize(z,rows,cols,k=z.k||1){const ok=z.k||1,ns=new Array(rows*cols*k).fill(0);let out=0;z.slots.forEach((v,i)=>{if(!v)return;const cu=Math.floor(i/ok),j=i%ok,r=Math.floor(cu/z.cols),c=cu%z.cols;if(r<rows&&c<cols&&j<k)ns[(r*cols+c)*k+j]=v;else{S.wines[v].out++;out++}});z.rows=rows;z.cols=cols;z.k=k;z.slots=ns;return out}
function reHole(z,o){const old=z.slots,ok=z.k||1;let out=0;setHole(z,o);const k=z.k;old.forEach((v,i)=>{if(!v)return;const cu=Math.floor(i/ok),j=i%ok,ni=cu*k+j;if(j<k&&ni<z.slots.length)z.slots[ni]=v;else{S.wines[v].out++;out++}});return out}
/* free places for bottles waiting in Not placed: next to the same wine first, whites and bubbles in the cool fridge zones, reds in racks and cellars */
function autoPlace(){let placed=0;const keys=[];const light=s=>/white|spark|rose/.test(s);
  const zs=[];S.stores.forEach(s=>s.zones.forEach(z=>{if(!(z.type==='case'&&z.closed))zs.push({s,z})}));
  const score=(o,w)=>{const{s,z}=o;let sc=0;if(z.slots.includes(w.id))sc+=100;if(z.type==='case')sc-=50;
    if(s.kind==='fridge'){sc+=light(w.s)?(/upper|top/i.test(z.name)?30:20):(/lower|bottom/i.test(z.name)?12:-5)}else sc+=light(w.s)?0:15;return sc};
  Object.values(S.wines).filter(w=>w.out>0).sort((a,b)=>b.out-a.out).forEach(w=>{
    const order=zs.map(o=>({o,sc:score(o,w)})).sort((a,b)=>b.sc-a.sc);
    for(const{o}of order){if(!w.out)break;const z=o.z;let st=z.slots.lastIndexOf(w.id);st=st<0?0:st;
      for(let k=0;k<z.slots.length&&w.out;k++){const j=(st+k)%z.slots.length;if(!z.slots[j]){z.slots[j]=w.id;w.out--;placed++;keys.push(kz(z.id,j))}}}});
  return{placed,keys}}
function emptyZone(z){let n=0;z.slots.forEach((v,i)=>{if(v){S.wines[v].out++;z.slots[i]=0;n++}});return n}
function two(key){if(confirmK===key){confirmK=null;return true}confirmK=key;render();return false}
const zoneKeys=z=>{const o=[];z.slots.forEach((v,i)=>{if(v)o.push(kz(z.id,i))});return o};
function cubKeys(zid,cu){const{z}=zmap.get(zid),k=z.k||1,o=[];for(let j=0;j<k;j++)if(z.slots[cu*k+j])o.push(kz(zid,cu*k+j));return o}
function cubFree(zid,cu){const{z}=zmap.get(zid),k=z.k||1;for(let j=0;j<k;j++)if(!z.slots[cu*k+j])return cu*k+j;return cu*k}
const firstFree=zid=>{const{z}=zmap.get(zid),i=walk(z).find(j=>!z.slots[j]);return i==null?0:i};
function cubClick(zid,cu,e){const ks=cubKeys(zid,cu);zsel=null;if(moving){dropAt(zid,cubFree(zid,cu));return}
  if(ks.length){if(e&&(e.ctrlKey||e.metaKey||e.shiftKey||selMode)){const all=ks.every(x=>multi.has(x));ks.forEach(x=>all?multi.delete(x):multi.add(x))}else multi=new Set(ks);emptySel=null}else{multi.clear();pq='';emptySel={z:zid,i:cubFree(zid,cu)}}
  confirmK=null;render();if(innerWidth<=860&&!selMode&&UI.view!=='3d')$('#detail').scrollIntoView({block:'nearest',behavior:'smooth'})}
function goWine(wid){
  const s0=cur();let hitZ=null,keys=[];
  for(const s of[s0,...S.stores.filter(x=>x!==s0)]){for(const z of s.zones){const ks=[];z.slots.forEach((v,i)=>{if(v===wid)ks.push(kz(z.id,i))});if(ks.length>keys.length){hitZ={s,z};keys=ks}}if(hitZ)break}
  if(!hitZ){toast(_t('That wine is waiting in Not placed'));return}
  S.cur=hitZ.s.id;wiz=null;imp=null;boxForm=false;if(big(hitZ.s))oz[hitZ.s.id]=hitZ.z.id;const shut=hitZ.z.type==='case'&&hitZ.z.closed;multi=shut?new Set():new Set(keys);emptySel=null;zsel=shut?hitZ.z.id:null;flash=new Set(keys);save();render();
  if(UI.view==='3d')fly3(hitZ.z.id,hitZ.z.type==='case'&&hitZ.z.closed?null:+pk(keys[0])[1]);
  else if(UI.view==='2d'){const el=R.querySelector('.sl.sel,.cub.sel,.boxcard.sel');if(el)el.scrollIntoView({block:'center',behavior:'smooth'})}
  setTimeout(()=>{flash.clear();$$('.sl.fl').forEach(x=>x.classList.remove('fl'))},2400)}

/* ---------- setup: room by room, and what stands in each (a rack, a fridge, boxes, loose bottles, a cellar's racks) ---------- */
const LDEF={fridge:{kind:'fridge',n:1,cap:42,zones:2,dp:1,stag:0,name:''},rack:{kind:'rack',n:1,cap:48,shape:'cubby',dp:1,name:''},boxes:{kind:'boxes',n:1,boxes:3,name:''},loose:{kind:'loose',n:1,loose:12,name:''},cellar:{kind:'cellar',n:1,each:1000,rack:'288',rr:12,rc:24,dp:1,na:3,nh:11,nd:3,cases:2,bins:1,rooms:1,name:''}};
const L_=(k,o)=>({...LDEF[k],...o});
const PRE=[
 {name:_t('One fridge'),rooms:[_t('Kitchen')],lines:[L_('fridge',{r:0})]},
 {name:_t('A room with a fridge, a rack and boxes'),rooms:[_t('Living room')],lines:[L_('rack',{r:0}),L_('fridge',{r:0}),L_('boxes',{r:0})]},
 {name:_t('Collector, about 2,000'),rooms:[_t('Living room'),_t('Cellar')],lines:[L_('fridge',{r:0,cap:100}),L_('rack',{r:0,cap:96}),L_('cellar',{r:1,each:1800,cases:4})]},
 {name:_t('Cellar in three rooms'),rooms:[_t('Cellar')],lines:[L_('fridge',{r:0}),L_('cellar',{r:0,each:3000,rooms:3,cases:4})]},
 {name:_t('Big cellar, 50,000'),rooms:[_t('Cellar')],lines:[L_('fridge',{r:0,n:2,cap:180,zones:3}),L_('cellar',{r:0,each:50000,cases:10,bins:2})]}];
const blankWiz=()=>({rooms:[{name:''}],lines:[],total:null,fill:DEMO,mode:'add',say:'',heard:''});
const newWiz=p=>({rooms:PRE[p].rooms.map(name=>({name})),lines:JSON.parse(JSON.stringify(PRE[p].lines)),total:null,fill:DEMO,mode:'add',say:'',heard:''});
const rcOf=l=>l.rack==='custom'||l.rack==='niche'?[Math.max(1,l.rr|0),Math.max(1,l.rc|0)]:RT[l.rack].slice(0,2);
const lineHole=l=>l.rack==='niche'?{a:Math.max(1,l.na|0),h:Math.max(1,l.nh|0),d:Math.max(1,l.nd|0)}:{a:1,h:1,d:Math.max(1,l.dp|0)};
function lineInfo(l){
  if(l.kind==='fridge'){const c1=fridgeZones(l.cap,l.zones,l.dp).reduce((a,x)=>a+x[6],0);return{cap:l.n*c1,want:l.n*l.cap,txt:_t('{0} of {1} bottles, {2}',pl(l.n,'fridge'),fmt(l.cap),pl(l.zones,'temperature zone'))+(l.n>1?' '+_t('each'):'')+((l.dp|0)>1?', '+(l.stag?_t('{0} deep, staggered',l.dp|0):_t('{0} deep',l.dp|0)):'')}};
  if(l.kind==='boxes'){const nb=Math.max(1,l.boxes|0);return{cap:nb*6,want:nb*6,txt:_t('{0} of 6',pl(nb,'box','boxes'))}}
  if(l.kind==='loose'){const lo=Math.max(1,l.loose|0);return{cap:lo,want:lo,txt:_t('{0} loose bottles',fmt(lo))}}
  if(l.kind==='rack'){const dp=Math.max(1,l.dp|0),c=l.shape==='bins'?Math.ceil(l.cap/6)*6:dp>1?(()=>{const h=Math.ceil(l.cap/dp),[r,cc]=gridFor(h,Math.min(4,h),24,.6);return r*cc*dp})():l.cap;return{cap:l.n*c,want:l.n*l.cap,txt:_t('{0} of {1} bottles',pl(l.n,'rack'),fmt(c))+(l.shape==='bins'?' '+_t('in bins of 6'):dp>1?', '+_t('{0} deep',dp):'')}}
  const[r,c]=rcOf(l),ho=lineHole(l),kk=ho.a*ho.h*ho.d,per=racksFor(l.each,r*c*kk),one=per*r*c*kk+l.cases*6+l.bins*48,ni=l.rack==='niche';
  return{cap:one,want:l.each,txt:_t('{0} of {1} × {2}',pl(per,ni?'niche wall':'rack'),r,c)+(ni?' '+_t('holes holding {0} each',kk):kk>1?' '+_t('holes, {0} deep',kk):'')+(l.cases?', '+pl(l.cases,'box','boxes'):'')+(l.bins?', '+pl(l.bins,'bin cabinet'):'')+(l.rooms>1?', '+_t('in {0} rooms',l.rooms):'')}}
const wroomName=(r,i)=>(wiz.rooms[i]&&wiz.rooms[i].name||'').trim()||_t('Room {0}',i+1);
function wizCalc(){const ls=wiz.lines.filter(l=>l.n>0&&wiz.rooms[l.r]).map(lineInfo),cap=ls.reduce((a,x)=>a+x.cap,0),auto=ls.reduce((a,x)=>a+x.want,0);return{ls,cap,auto,total:wiz.total??auto}}
function wizSum(){const c=wizCalc();if(!wiz.rooms.length)return{t:_t('Add a room.'),bad:true};
  const per=wiz.rooms.map((R,i)=>{const t=wiz.lines.filter(l=>l.r===i&&l.n>0).map(l=>lineInfo(l).txt);return wroomName(R,i)+': '+(t.length?t.join(', '):_t('nothing yet'))});
  let t=_t('Creates {0}. Room for {1} bottles.',per.join('; '),fmt(c.cap)),bad=false;
  if(c.total>c.cap){t+=' '+_t('That is {0} short of {1} bottles; add more storage.',fmt(c.total-c.cap),fmt(c.total));bad=true}else if(c.total&&c.cap)t+=' '+_t('{0} bottles fill about {1}%.',fmt(c.total),Math.round(c.total/c.cap*100));
  return{t,bad}}
const KT={fridge:_t('Wine fridge'),rack:_t('Rack'),boxes:_t('Boxes'),loose:_t('Loose bottles'),cellar:_t('Cellar racks')};
function lineHtml(l,i){
  const id=f=>`id="w-${i}-${f}" data-wl="${i}" data-wf="${f}"`,num=(f,lab,min,max,step=1)=>`<label class="wfld"><span>${_t(lab)}</span><input type="number" ${id(f)} min="${min}" max="${max}" step="${step}" value="${l[f]}"></label>`;
  const title=KT[l.kind],many=l.kind==='fridge'||l.kind==='rack';let f=many?`<div class="wfld"><span>${_t('How many')}</span><span class="step"><button data-act="wstep" data-i="${i}" data-v="-1" aria-label="${_t('Fewer')}">−</button><b>${l.n}</b><button data-act="wstep" data-i="${i}" data-v="1" aria-label="${_t('More')}">+</button></span></div>`:'';
  if(l.kind==='fridge')f+=num('cap','Bottles in each',1,5000)+`<div class="wfld"><span>${_t('Temperature zones')}</span><span class="seg">${[1,2,3].map(v=>`<button class="${l.zones===v?'on':''}" data-act="wzones" data-i="${i}" data-v="${v}" aria-pressed="${l.zones===v}">${v}</button>`).join('')}</span></div>`+num('dp','Bottles deep on a shelf',1,4)+((l.dp|0)>1?`<div class="wfld"><span>${_t('Rows behind')}</span><span class="seg">${[[0,_t('Straight')],[1,_t('Staggered')]].map(([v,t])=>`<button class="${(l.stag|0)===v?'on':''}" data-act="wstag" data-i="${i}" data-v="${v}" aria-pressed="${(l.stag|0)===v}">${t}</button>`).join('')}</span></div>`:'');
  if(l.kind==='boxes')f+=num('boxes','Boxes of 6',1,500);
  if(l.kind==='loose')f+=num('loose','Loose bottles, about',1,5000);
  if(l.kind==='rack')f+=num('cap','Bottles in each',1,5000)+(l.shape==='cubby'?num('dp','Bottles deep per hole',1,6):'')+`<div class="wfld"><span>${_t('Holds bottles')}</span><span class="seg">${[['cubby',_t('One per hole')],['bins',_t('In bins of 6')]].map(([v,t])=>`<button class="${l.shape===v?'on':''}" data-act="wshape" data-i="${i}" data-v="${v}" aria-pressed="${l.shape===v}">${t}</button>`).join('')}</span></div>`;
  if(l.kind==='cellar'){f+=num('each','Bottles, about',1,500000,50)+`<label class="wfld"><span>${_t('Rack type')}</span><select ${id('rack')}>${Object.entries(RT).map(([k,v])=>`<option value="${k}"${l.rack===k?' selected':''}>${v[2]}</option>`).join('')}</select></label>`;
    if(l.rack==='custom')f+=num('rr','Rows per rack',1,40)+num('rc','Columns per rack',1,60)+num('dp','Bottles deep per hole',1,6);
    else if(l.rack==='niche')f+=num('rr','Rows of holes',1,20)+num('rc','Holes per row',1,40)+num('na','Bottles across a hole',1,12)+num('nh','Bottles high',1,60)+num('nd','Bottles deep',1,6);
    else f+=num('dp','Bottles deep per hole',1,6);
    f+=num('rooms','Rooms',1,20)+num('cases','Wooden boxes',0,500)+num('bins','Bin cabinets',0,50)}
  return `<div class="wcard"><div class="wch"><span class="mini mini-${l.kind==='loose'?'boxes':l.kind}"></span><b>${title}</b><input ${id('name')} value="${esc(l.name)}" placeholder="${_t('Name (optional)')}" aria-label="${_t('Name')}"><button class="x" data-act="wdel" data-i="${i}" aria-label="${_t('Remove: {0}',title)}">×</button></div><div class="wfs">${f}</div></div>`}
function wroomHtml(R,ri){const add=k=>`<button class="b sm" data-act="wline" data-k="${k}" data-r="${ri}">+ ${KT[k]}</button>`;
  return `<section class="wroom"><div class="wrh"><input id="w-r${ri}" data-wr="${ri}" value="${esc(R.name)}" placeholder="${_t('Room name, e.g. Living room')}" aria-label="${_t('Room name')}">${wiz.rooms.length>1?`<button class="x" data-act="wrdel" data-r="${ri}" aria-label="${_t('Remove: {0}',wroomName(R,ri))}">×</button>`:''}</div>
  ${wiz.lines.map((l,i)=>l.r===ri?lineHtml(l,i):'').join('')}<div class="wadd"><span class="m">${_t('What stands here?')}</span>${['rack','fridge','boxes','loose','cellar'].map(add).join('')}</div></section>`}
const unplaced=()=>Object.values(S.wines).reduce((a,w)=>a+w.out,0);
function wizHtml(){
  const sm=wizSum(),c=wizCalc(),n=DEMO?(wiz.total??c.auto):unplaced();
  return `<div class="wiz"><div class="wizh"><div><h2>${_t('Your rooms, and what stands in them')}</h2><p class="m">${_t('Name a room, then add the racks, fridges and boxes in it. Everything can be changed later.')}</p></div></div>
  <div class="whelp"><button class="b sm" data-act="wsuggest"${n>0?'':' disabled'}>${_t('Suggest for my {0} bottles',fmt(n))}</button>
  <details class="wsay"${wiz.say?' open':''}><summary class="b sm">${_t('Describe it in your own words')}</summary><textarea id="w-say" rows="3" placeholder="${esc(_t('e.g. Living room: a rack 6×8, a fridge for 42 bottles and 3 boxes. Cellar: 2 racks and some loose bottles.'))}">${esc(wiz.say)}</textarea><div class="acts" style="margin:6px 0 0"><button class="b sm pri" data-act="wsay">${_t('Draw it')}</button></div>${wiz.heard?`<p class="m">${esc(wiz.heard)}</p>`:''}</details>
  <span class="m wpre">${_t('Or start from')}</span>${PRE.map((p,i)=>`<button class="chip" data-act="preset" data-i="${i}">${p.name}</button>`).join('')}</div>
  ${wiz.rooms.map(wroomHtml).join('')}
  <div class="wadd"><button class="b sm" data-act="wroom">+ ${_t('Another room')}</button></div>
  <div class="wtot"><label class="wfld"><span>${_t('Bottles you own, about')}</span><input id="w-tot" type="number" min="0" max="2000000" step="10" value="${c.total}"><span class="auto" id="w-auto">${wiz.total==null?_t('Adds up from the rooms above'):`${_t('You typed this.')} <button class="linkb" data-act="wauto">${_t('Use the sum, {0}',fmt(c.auto))}</button>`}</span></label>
  ${DEMO?`<label class="ck"><input id="w-fill" type="checkbox"${wiz.fill?' checked':''}> ${_t('Fill with sample bottles so I can try it')}</label>`:unplaced()?`<fieldset class="wfill"><legend>${_t('Your {0} bottles not placed yet',fmt(unplaced()))}</legend>
    <label class="ck"><input type="radio" name="wf" id="w-fill-me" value="0"${wiz.fill?'':' checked'}><span><b>${_t('I’ll put them in their places myself')}</b><span class="m">${_t('Shows where they really are. Start at the first place: type a few letters of the wine that lies there, press Enter, and go on to the next.')}</span></span></label>
    <label class="ck"><input type="radio" name="wf" id="w-fill-auto" value="1"${wiz.fill?' checked':''}><span><b>${_t('Place them for me')}</b><span class="m">${_t('Done at once, but not where they really lie. Fine for trying it out; you can move them later.')}</span></span></label></fieldset>`:''}
  ${S.stores.length&&!wiz.first?`<div class="wfld"><label class="ck"><input type="radio" name="wm" id="w-add" value="add"${wiz.mode==='add'?' checked':''}> ${_t('Add to my rooms')}</label><label class="ck"><input type="radio" name="wm" id="w-fresh" value="fresh"${wiz.mode==='fresh'?' checked':''}> ${_t('Replace everything')}</label></div>`:''}</div>
  <p id="wsum" class="wsum${sm.bad?' bad':''}">${esc(sm.t)}</p>
  <div class="acts"><button class="b pri" id="wgo" data-act="wizgo"${wiz.rooms.length?'':' disabled'}>${_t('Create')}</button>${S.stores.length&&!wiz.first?`<button class="b" data-act="wizx">${_t('Cancel')}</button>`:''}</div></div>`}
function wizRefresh(){const sm=wizSum(),c=wizCalc(),t=$('#w-tot');$('#wsum').textContent=sm.t;$('#wsum').classList.toggle('bad',sm.bad);if(wiz.total==null&&t&&R.activeElement!==t)t.value=c.auto;$('#wgo').disabled=!wiz.rooms.length}
/* "suggest for my N bottles": what most people with that many have, with about a fifth spare */
const r6=n=>Math.ceil(n/6)*6;
function suggestFor(n){n=Math.max(1,n|0);const want=Math.ceil(n*1.2);
  if(want<=60)return{rooms:[{name:_t('Kitchen')}],lines:[L_('fridge',{r:0,cap:Math.max(24,r6(want)),zones:want>40?2:1})]};
  if(want<=200){const fc=want<=100?42:66;return{rooms:[{name:_t('Living room')}],lines:[L_('fridge',{r:0,cap:fc}),L_('rack',{r:0,cap:Math.max(24,r6(want-fc))})]}}
  if(want<=700){const rk=Math.ceil((want-100)/288),each=r6((want-100)/rk);return{rooms:[{name:_t('Living room')}],lines:[L_('fridge',{r:0,cap:100,zones:2}),L_('rack',{r:0,n:rk,cap:each}),L_('boxes',{r:0,boxes:2})]}}
  return{rooms:[{name:_t('Living room')},{name:_t('Cellar')}],lines:[L_('fridge',{r:0,cap:100,zones:2}),L_('cellar',{r:1,each:Math.max(300,n-100),cases:Math.min(20,Math.ceil(n/500))})]}}
/* "describe it in your own words": rooms and the things in them, read from plain Danish, English, German or French.
   Nothing leaves the browser; what was understood is said back, and the cards can be fixed by hand */
const NUMW={en:1,et:1,ein:1,eine:1,einen:1,un:1,une:1,one:1,a:1,an:1,to:2,two:2,zwei:2,deux:2,tre:3,three:3,drei:3,trois:3,fire:4,four:4,vier:4,quatre:4,fem:5,five:5,fünf:5,cinq:5,seks:6,six:6,sechs:6,syv:7,seven:7,sieben:7,sept:7,otte:8,eight:8,acht:8,huit:8,ni:9,nine:9,neun:9,neuf:9,ti:10,ten:10,zehn:10,dix:10,tolv:12,twelve:12,zwölf:12,douze:12};
const SAYK=[['fridge',/k[øo]le|vinsk|fridge|cabinet|k[üu]hl|weinschrank|frigo|cave [àa] vin|armoire/],['cellar',/k[æa]lderreol|cellar rack|kellerregal/],['rack',/reol|rack|regal|casier|stativ|hylde(?!r)|shelf unit/],['boxes',/kass|box|kart|kiste|caisse|carton|trækass|crate/],['loose',/l[øo]s|loose|lose|freistehend|vrac|gulv|floor|boden|sol\b/]];
const ROOMW=/^(stue|stuen|køkken|køkkenet|kælder|kælderen|garage|garagen|bryggers|kontor|soveværelse|gang|gangen|entré|spisestue|living room|lounge|kitchen|cellar|basement|garage|office|study|bedroom|hall|hallway|dining room|pantry|wohnzimmer|küche|keller|arbeitszimmer|flur|salon|cuisine|cave|bureau|chambre|couloir)\b/i;
function sayParse(txt){const out={rooms:[],lines:[]},heard=[];let ri=-1;const room=nm=>{out.rooms.push({name:nm});ri=out.rooms.length-1;return ri};
  const segs=String(txt||'').split(/\n|;|\.(?=\s|$)/).map(s=>s.trim()).filter(Boolean);
  for(const seg0 of segs){let seg=seg0;const m=seg.match(/^([^:,]{2,30}):\s*(.*)$/);
    if(m){room(m[1].trim().replace(/^./,c=>c.toUpperCase()));seg=m[2]}
    else{const w=seg.match(ROOMW)||seg.match(/\b(?:i|in|im|dans|en) (?:the |der |dem |la |le )?([a-zæøåäöüé]+(?: room)?)\b/i);
      if(w&&ROOMW.test(w[1]||w[0])){const nm=(w[1]||w[0]).trim();if(!out.rooms.some(r=>r.name.toLowerCase()===nm.toLowerCase()))room(nm.replace(/^./,c=>c.toUpperCase()));else ri=out.rooms.findIndex(r=>r.name.toLowerCase()===nm.toLowerCase())}}
    for(const part of seg.split(/,|\+|\bog\b|\band\b|\bund\b|\bet\b(?= \d| [a-z]{3,})|\bsamt\b|\bplus\b|\bwith\b|\bmed\b|\bmit\b|\bavec\b/i)){const p=part.trim().toLowerCase();if(!p)continue;
      const kk=SAYK.find(([,re])=>re.test(p));if(!kk)continue;const k=kk[0];if(ri<0)room(_t('Living room'));
      const words=p.split(/[\s-]+/),kw=words.findIndex(x=>kk[1].test(x)),before=kw>0?words[kw-1]:'',cnt=/^\d+$/.test(before)?+before:NUMW[before]||(/^(some|nogle|flere|several|einige|quelques)$/.test(before)?0:1);
      const dim=p.match(/(\d+)\s*[x×]\s*(\d+)/),bt=p.match(/(\d[\d.,]*)\s*(?:flasker|fl\b|bottles|btl|flaschen|bouteilles)/),cap=bt?+bt[1].replace(/[.,]/g,''):dim?dim[1]*dim[2]:0;
      if(k==='fridge'){const zn=p.match(/(\d)\s*(?:zoner|zones|zonen)/);out.lines.push(L_('fridge',{r:ri,n:Math.max(1,cnt),cap:cap||42,zones:zn?Math.max(1,Math.min(3,+zn[1])):cap>60?2:1}))}
      if(k==='rack')out.lines.push(L_('rack',{r:ri,n:Math.max(1,cnt),cap:cap||48}));
      if(k==='cellar')out.lines.push(L_('cellar',{r:ri,each:cap||1000}));
      if(k==='boxes')out.lines.push(L_('boxes',{r:ri,boxes:Math.max(1,cnt||3)}));
      if(k==='loose')out.lines.push(L_('loose',{r:ri,loose:cap||(cnt>1?cnt:12)}));
      heard.push(out.rooms[ri].name+': '+lineInfo(out.lines[out.lines.length-1]).txt)}}
  out.rooms=out.rooms.filter((r,i)=>out.lines.some(l=>l.r===i)||!out.lines.length);const keep=[];out.lines.forEach(l=>{keep[l.r]=1});
  const map=[];let j=0;keep.forEach((v,i)=>{if(v)map[i]=j++});out.lines.forEach(l=>{l.r=map[l.r]});out.heard=heard;return out}
function wizGo(){
  const w=wiz,c=wizCalc(),t0=performance.now();let landed=null,start=null;if(w.mode==='fresh')snapNow(_t('Before setting up from scratch'));
  act(w.mode==='fresh'?_t('Set up from scratch'):_t('Added rooms from setup'),()=>{
    if(w.mode==='fresh'){S.stores=[];if(DEMO){S.wines={};S.nextW=1;S.tags=[...TAG0]}else syncWines(S.wines)}
    const news=[],fr=[],taken=()=>[...S.stores,...news,...fr];
    const nmk=base=>{const re=new RegExp('^'+base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( \\d+)?$'),n=taken().filter(s=>re.test(s.name)).length;return n?`${base} ${n+1}`:base};
    w.rooms.forEach((R0,ri)=>{const ls=w.lines.filter(l=>l.r===ri&&l.n>0),nm=nmk(wroomName(R0,ri)),cl=ls.find(l=>l.kind==='cellar');
      let s;if(cl){const[r,cc]=rcOf(cl);s=cellarStore(nm,cl.each,r,cc,cl.cases|0,cl.bins|0,lineHole(cl),cl.rooms|0);if(cl.name.trim())s.zones.forEach(z=>{if(z.type==='grid')z.name=z.name.replace(_t('Rack'),cl.name.trim())})}
      else s={id:nid('s'),kind:'room',name:nm,zones:[]};
      let nb=0,nl=0;const named=(l,i,def)=>l.name.trim()?(l.n>1?`${l.name.trim()} ${i+1}`:l.name.trim()):def;
      ls.forEach(l=>{for(let i=0;i<(l.kind==='fridge'||l.kind==='rack'?l.n:1);i++){
        if(l.kind==='rack'){const rs=rackStore('',l.cap,l.shape,l.dp),dn=s.zones.filter(z=>grpOf(z)===(l.shape==='bins'?'bin':'grid')).length;rs.zones.forEach(z=>{z.name=named(l,i,dn?z.name+' '+(dn+1):z.name)});s.zones.push(...rs.zones)}
        if(l.kind==='boxes')for(let b=0;b<Math.max(1,l.boxes|0);b++){nb++;s.zones.push(mkZone(l.name.trim()?(l.boxes>1?`${l.name.trim()} ${b+1}`:l.name.trim()):_t('Box {0}',nb),'','case',2,3))}
        if(l.kind==='loose'){nl++;const z=looseZone(nl,l.loose|0);if(l.name.trim())z.name=l.name.trim();s.zones.push(z)}
        if(l.kind==='fridge'){const f=fridgeStore(named(l,i,nmk(_t('Wine fridge'))),l.cap,l.zones,l.dp,l.stag);f._in=s;fr.push(f)}}});
      news.push(s)});
    S.stores.push(...news);news.forEach(ensurePlan);
    fr.forEach(f=>{const h=f._in;delete f._in;const R=h.rooms.find(r=>!isHall(r))||h.rooms[0];f.at={sid:h.id,room:R.id};S.stores.push(f)});news.forEach(ensurePlan);
    const all=[...news,...fr];
    if(DEMO&&w.fill&&c.total>0){seed=11;fill(S,all,c.total,makePool(S,Math.min(600,Math.max(24,Math.round(c.total/70)))))}
    if(!DEMO&&w.fill)autoPlace(all)
    landed=news.reduce((a,s)=>!a||cap(s)+fridgesIn(s).reduce((q,f)=>q+cap(f),0)>cap(a)+fridgesIn(a).reduce((q,f)=>q+cap(f),0)?s:a,null);S.cur=landed.id;wiz=null;multi.clear();emptySel=null;zsel=null;oz={};
    // placing them yourself: straight to the first free place, the search ready for the bottle that lies there
    if(!DEMO&&!w.fill&&unplaced()){const t=[landed,...fridgesIn(landed)].find(x=>x.zones.some(z=>z.slots.some(v=>!v))),z=t&&t.zones.find(z=>z.slots.some(v=>!v));
      if(z){S.cur=t.id;emptySel={z:z.id,i:walk(z).find(j=>!z.slots[j])};UI.view='2d';saveUI();start={z,i:emptySel.i}}}},true);
  if(start){toast(_t('Start at {0} in {1}: which bottle lies there?',pos(start.z,start.i),start.z.name),true);return}
  toast(_t('Now {0}, {1} bottles, made in {2} ms',pl(S.stores.filter(s=>s.kind!=='fridge').length,'room'),fmt(allBottles()),Math.round(performance.now()-t0)),true)}

/* ---------- import: a list with loose locations becomes a placement you approve, then fine-tune ---------- */
const IMP_EX={en:`wine;vintage;bottles;location;price
Domaine Dujac Clos de la Roche;2016;6;cellar back rack 2;2400
Dom Pérignon;2013;3;fridge upper;1700
Château Rayas Châteauneuf-du-Pape;2011;2;Cellar > Rack A > E9;4800
Keller G-Max Riesling;2019;1;fridge upper shelf 1;9000
Roagna Barbaresco Pajè;2015;6;cellar bins;900
López de Heredia Viña Tondonia Rosado Gran Reserva;2012;2;fridge lower;800
Clos Rougeard Le Bourg;2014;3;summer house fridge;3200
Penfolds Grange;2010;2;cellar left rack 3;5500
Billecart-Salmon Brut Rosé;NV;6;kitchen rack;550
Mystery bottle from a friend;2005;1;garage shelf;`,
da:`vin;årgang;flasker;placering;pris
Domaine Dujac Clos de la Roche;2016;6;kælder bag reol 2;2400
Dom Pérignon;2013;3;køleskab øverst;1700
Château Rayas Châteauneuf-du-Pape;2011;2;Kælder > Reol A > E9;4800
Keller G-Max Riesling;2019;1;køleskab øverst hylde 1;9000
Roagna Barbaresco Pajè;2015;6;kælder rumreol;900
López de Heredia Viña Tondonia Rosado Gran Reserva;2012;2;køleskab nederst;800
Clos Rougeard Le Bourg;2014;3;sommerhusets køleskab;3200
Penfolds Grange;2010;2;kælder venstre reol 3;5500
Billecart-Salmon Brut Rosé;NV;6;køkkenreol;550
Flaske fra en ven;2005;1;garagen, hylden;`,
de:`wein;jahrgang;flaschen;lagerort;preis
Domaine Dujac Clos de la Roche;2016;6;Keller hinten Regal 2;2400
Dom Pérignon;2013;3;Kühlschrank oben;1700
Château Rayas Châteauneuf-du-Pape;2011;2;Keller > Regal A > E9;4800
Keller G-Max Riesling;2019;1;Kühlschrank oben Boden 1;9000
Roagna Barbaresco Pajè;2015;6;Keller Fächer;900
López de Heredia Viña Tondonia Rosado Gran Reserva;2012;2;Kühlschrank unten;800
Clos Rougeard Le Bourg;2014;3;Kühlschrank im Ferienhaus;3200
Penfolds Grange;2010;2;Keller links Regal 3;5500
Billecart-Salmon Brut Rosé;NV;6;Küchenregal;550
Flasche von einem Freund;2005;1;Garage, Ablage;`,
fr:`vin;millésime;bouteilles;emplacement;prix
Domaine Dujac Clos de la Roche;2016;6;cave fond casier 2;2400
Dom Pérignon;2013;3;armoire à vin haut;1700
Château Rayas Châteauneuf-du-Pape;2011;2;Cave > Casier A > E9;4800
Keller G-Max Riesling;2019;1;armoire à vin haut clayette 1;9000
Roagna Barbaresco Pajè;2015;6;cave compartiments;900
López de Heredia Viña Tondonia Rosado Gran Reserva;2012;2;armoire à vin bas;800
Clos Rougeard Le Bourg;2014;3;armoire de la maison de vacances;3200
Penfolds Grange;2010;2;cave gauche casier 3;5500
Billecart-Salmon Brut Rosé;NV;6;casier de la cuisine;550
Bouteille offerte par un ami;2005;1;garage, étagère;`}[LANG];
const KW={fridge:/(?:wine\s*)?fridge|vinkøleskab|køleskab|cooler|kühlschrank|réfrigérateur|frigo|armoire/i,cellar:/cellar|vinkælder|kælder|keller|\bcave\b/i,rack:/\brack\b|\breol\b|stativ|\bregal\b|casier/i};
const title=t=>t.replace(/\s+/g,' ').trim().replace(/(^|\s)\S/g,m=>m.toUpperCase());
function guessStyle(t){t=t.toLowerCase();if(/rosé|rose\b|rosado|rosato/.test(t))return'rose';if(/champagne|brut|crémant|cremant|cava|sekt|pérignon|perignon|krug|bollinger|cuvée/.test(t))return'spark';if(/\bport\b|porto|madeira|sherry|tawny|colheita/.test(t))return'fort';if(/sauternes|tokaji|spätlese|auslese|eiswein|beerenauslese/.test(t))return'sweet';if(/blanc|riesling|chablis|meursault|montrachet|sauvignon|chardonnay|grüner|albariño|sancerre/.test(t))return'white';return'red'}
function splitLine(line,d){const o=[];let cur='',qt=false;for(const ch of line){if(ch==='"'){qt=!qt;continue}if(ch===d&&!qt){o.push(cur.trim());cur='';continue}cur+=ch}o.push(cur.trim());return o}
function parseImport(text){
  const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);if(!lines.length)return[];
  const d=lines[0].includes('\t')?'\t':lines[0].includes(';')?';':',';let cols=['wine','vintage','qty','loc','price','style'],start=0;
  const h=splitLine(lines[0],d).map(x=>x.toLowerCase());
  if(h.some(x=>/^(wine|vin|name|navn|location|placering|place|wein|lagerort|emplacement)$/.test(x))){start=1;cols=h.map(x=>/wine|vin$|name|navn|wein|^nom$/.test(x)?'wine':/vintage|årgang|year|jahrgang|millésime/.test(x)?'vintage':/qty|bottles|antal|flasker|count|quantity|flaschen|anzahl|bouteilles|quantité/.test(x)?'qty':/loc|placering|place|plads|lagerort|^ort$/.test(x)?'loc':/price|pris|preis|prix/.test(x)?'price':/style|type|farve|color|colour|^art$|^typ$|couleur/.test(x)?'style':'x')}
  return lines.slice(start).map(line=>{const c=splitLine(line,d),o={};cols.forEach((k,i)=>{if(c[i]!=null&&!o[k])o[k]=c[i]});
    let w=o.wine||'',v=(o.vintage||'').trim();if(!v){const m=w.match(/\b(19|20)\d{2}\b/);v=m?m[0]:/\bNV\b/i.test(w)?'NV':'NV';w=w.replace(/\b(19|20)\d{2}\b/,'').trim()}
    if(!/^\d{4}$/.test(v))v='NV';const sy=(o.style||'').toLowerCase(),st=Object.keys(STY).find(k=>STY[k][0].toLowerCase()===sy||{red:'red',white:'white',rose:'rosé',spark:'sparkling',sweet:'sweet',fort:'fortified'}[k]===sy)||guessStyle(w+' '+(o.style||''));
    return{wine:w,v,q:Math.max(1,Math.min(10000,parseInt(o.qty,10)||1)),loc:o.loc||'',price:Math.max(0,parseFloat(String(o.price||'').replace(/[^\d.]/g,''))||0),s:st}}).filter(r=>r.wine)}
const cleanLoc=t=>' '+String(t).toLowerCase().replace(/[›>\/,|;:–-]+/g,' ').replace(/(?<![\p{L}])(in|the|i|på|on|at|hole|im|der|dans|le|la|au|à)(?![\p{L}])/gu,' ').replace(/\s+/g,' ').trim()+' ';
function resolveLoc(raw,ctx){
  const t=(raw||'').trim(),low=t.toLowerCase();if(!t)return{st:'none',why:_t('No location')};
  const stores=[...S.stores.map(s=>({name:s.name,kind:s.kind,s})),...ctx.newStores];
  let st=stores.filter(x=>low.includes(x.name.toLowerCase())).sort((a,b)=>b.name.length-a.name.length)[0],rest=low;
  if(st)rest=low.replace(st.name.toLowerCase(),' ');
  else{const kind=['fridge','cellar','rack'].find(k=>KW[k].test(low));if(!kind)return{st:'none',why:_t('No fridge, rack or cellar named')};
    const num=(low.match(new RegExp('(?:'+KW[kind].source+')\\s*(\\d+)','i'))||[])[1],same=stores.filter(x=>x.kind===kind);
    st=num?same[num-1]:same[0];
    if(!st){st={name:_t(kind==='fridge'?'Wine fridge':kind==='cellar'?'Cellar':'Rack')+(num?' '+num:''),kind,isNew:true,zones:[]};ctx.newStores.push(st)}
    rest=low.replace(KW[kind],' ');if(num)rest=rest.replace(new RegExp('^\\s*'+num),' ')}
  let r=null,c=null;const code=t.match(/(?:^|[\s›>,/])([A-Z]{1,2})(\d{1,2})(?=$|[\s,])/);
  if(code&&st.kind!=='fridge'){r=code[1].length===1?code[1].charCodeAt(0)-65:(code[1].charCodeAt(0)-64)*26+code[1].charCodeAt(1)-65;c=+code[2]-1;rest=rest.replace(code[1].toLowerCase()+code[2],' ')}
  const shelf=low.match(/(?:shelf|hylde|row|række|boden|reihe|clayette|étagère|rangée)\s*(\d+)(?:\D+(\d+))?/);
  if(shelf&&st.kind==='fridge'){r=+shelf[1]-1;c=shelf[2]?+shelf[2]-1:null;rest=rest.replace(shelf[0],' ')}
  if(st.kind==='fridge'){const rk=rest.match(/rack\s*(\d+)/);if(rk&&r==null){r=+rk[1]-1;rest=rest.replace(rk[0],' ')}}
  let room=null;if(st.s&&roomsOf(st.s).length>1){room=st.s.rooms.filter(R=>rest.includes(R.name.toLowerCase())).sort((a,b)=>b.name.length-a.name.length)[0]||null;if(room)rest=rest.replace(room.name.toLowerCase(),' ')}
  rest=cleanLoc(rest).trim();const rp=' '+rest+' ';
  const zones=st.s?st.s.zones.filter(z=>!room||z.room===room.id).map(z=>({name:z.name,type:z.type,z})):st.zones.concat(ctx.newZones.filter(x=>x.store===st));
  let zone=null;
  if(rest){zone=zones.filter(x=>rp.includes(cleanLoc(x.name))||(cleanLoc(x.name).includes(rp)&&rest.length>2)).sort((a,b)=>b.name.length-a.name.length)[0];
    if(!zone){const kw=[[/upper|top|øverst|oben|obere|haut/,/upper|top|øverst|obere|haut/i],[/lower|bottom|nederst|unten|untere|\bbas\b/,/lower|bottom|nederst|untere|\bbas\b/i],[/middle|midt|mitte|milieu/,/middle|midt|mittlere|milieu/i],[/\bbins?\b|bin cabinet|rumreol|fächer|compartiment/,/bin/i],[/\bbox|\bcase|kasse|kiste|caisse/,/box|case/i]].find(([a])=>a.test(rest));
      if(kw)zone=zones.find(x=>kw[1].test(x.name)||(kw[1].source.includes('bin')&&x.type==='bin')||(kw[1].source.includes('box')&&x.type==='case'))}
    if(!zone){const rn=rest.match(/^(?:rack|reol|regal|casier)\s*(\d+)$/);if(rn)zone=zones.find(x=>new RegExp('^(?:rack|reol|regal|casier) '+rn[1]+'$').test(x.name.toLowerCase()))}}
  if(st.kind==='fridge'&&!zone&&r!=null&&st.s){let acc=0;for(const x of zones){const rows=Math.ceil(x.z.slots.length/x.z.cols);if(r<acc+rows){zone=x;r-=acc;break}acc+=rows}}
  if(!zone&&rest&&rest.length>1){const nm0=title(rest),type=/\bbin|rumreol|fächer|compartiment/.test(rest)?'bin':/\bbox|\bcase|kasse|kiste|caisse/.test(rest)?'case':st.kind==='fridge'?'shelf':'grid';
    zone={name:nm0,type,isNew:true,store:st,room:room&&room.id};ctx.newZones.push(zone);if(!st.s)st.zones.push(zone)}
  const status=st.isNew?'news':zone&&zone.isNew?'newz':zone&&r!=null?'exact':'zone';
  return{st:status,store:st,zone,r,c,room}}
const findWine=(name,v)=>{const key=(name+' '+v).toLowerCase();return Object.values(S.wines).find(x=>(`${x.p}${x.w?' '+x.w:''} ${x.v}`).toLowerCase()===key)};
function impPlan(){
  const rows=imp.host?Object.values(S.wines).filter(w=>w.out>0&&w.loc).map(w=>({wine:`${w.p}${w.w?' '+w.w:''}`,v:w.v,q:w.out,loc:w.loc,price:0,s:w.s,wid:w.id})):parseImport(imp.text),ctx={newStores:[],newZones:[]};
  imp.rows=rows.map(row=>{if(imp.prices){const w=findWine(row.wine,row.v);return{...row,w,res:{st:!w?'none':row.price?'price':'none',why:!w?_t('No such wine in your storage'):_t('No price on this line')}}}return{...row,res:resolveLoc(row.loc,ctx)}});imp.ctx=ctx}
const where=res=>res.st==='none'?res.why:`${res.store.name}${res.zone?' › '+res.zone.name:''}${res.r!=null?' › '+(res.store.kind==='fridge'?(res.c!=null?_t('shelf {0}, no. {1}',res.r+1,res.c+1):_t('shelf {0}',res.r+1)):L(res.r)+(res.c!=null?res.c+1:'')):''}`;
const STT={price:_t('New price'),exact:_t('Exact place'),zone:_t('In that section'),newz:_t('New section'),news:_t('New storage'),none:_t('Not placed')};
function impTable(rs){return `<div class="scroll"><table class="itab"><thead><tr><th>${_t('Wine')}</th><th>${_t('Bottles')}</th><th class="loc">${_t('You wrote')}</th><th>${imp.prices?_t('Price'):_t('Goes to')}</th><th></th></tr></thead><tbody>${rs.map(r=>`<tr><td>${esc(r.wine)} ${esc(r.v)}${r.price?`<br><span class="m">${_t('{0} each',kr(r.price))}</span>`:''}</td><td class="n">${r.q}</td><td class="loc">${esc(r.loc)}</td><td>${r.res.st==='price'?`${kr(r.price)}${r.w.price&&r.w.price!==r.price?` <span class="m">${_t('was {0}',kr(r.w.price))}</span>`:''}`:imp.prices?esc(r.res.why):esc(where(r.res))}</td><td><span class="stt ${r.res.st}">${STT[r.res.st]}</span></td></tr>`).join('')}</tbody></table></div>`}
function impHtml(){
  const rs=imp.rows||[],tot=rs.reduce((a,r)=>a+r.q,0),cnt=k=>rs.filter(r=>r.res.st===k).reduce((a,r)=>a+r.q,0);
  if(imp.host)return `<div class="wiz imp"><h2>${_t('Place bottles by their locations')}</h2>
  <p class="m">${_t('Your wines\' locations in the cellar, like “Kælder, reol 3” or “fridge upper”, suggest where their bottles waiting in Not placed go. New racks and fridges are made where a location names one that isn\'t here yet. Nothing moves until you press Place.')}</p>
  ${rs.length?`<p>${_t('{0} from {1}: {2} go where the location says',pl(tot,'bottle'),pl(rs.length,'wine'),fmt(cnt('exact')+cnt('zone')))}${cnt('newz')+cnt('news')?', '+_t('{0} go into {1}',fmt(cnt('newz')+cnt('news')),pl(imp.ctx.newZones.length+imp.ctx.newStores.length,'new section')):''}${cnt('none')?', '+_t('{0} stay in Not placed',fmt(cnt('none'))):''}.</p>${impTable(rs)}
  <div class="acts"><button class="b pri" data-act="impapply">${_t('Place {0}',pl(tot,'bottle'))}</button><button class="b" data-act="impx">${_t('Cancel')}</button></div>`:`<p>${_t('No bottle waiting in Not placed has a location in the cellar. Give wines a location there, or place them here by hand.')}</p><div class="acts"><button class="b" data-act="impx">${_t('Close')}</button></div>`}</div>`;
  return `<div class="wiz imp"><h2>${_t('Import where your bottles are')}</h2>
  <p class="m">${_t('Paste a list or pick a file: CSV, or rows copied from a spreadsheet. One line per wine with wine, vintage, bottles, location, and optionally price and style. Locations can be loose, like “fridge upper”, “cellar back rack 2” or “Cellar › Rack A › C4”. You get a suggested placement to approve, then fine-tune by hand.')}</p>
  <textarea id="imptext" rows="9" spellcheck="false" aria-label="${_t('List to import')}">${esc(imp.text)}</textarea>
  <label class="ck"><input type="checkbox" id="impprices"${imp.prices?' checked':''}> ${_t('Only update prices; leave every bottle where it is')}</label>
  <div class="acts"><button class="b" data-act="impsample">${_t('Use an example list')}</button><span class="b filebtn">${_t('Choose a file')}<input type="file" id="impfile" accept=".csv,.tsv,.txt,text/csv,text/plain" aria-label="${_t('Choose a file to import')}"></span><button class="b pri" data-act="imprun">${_t('Suggest placements')}</button><button class="b" data-act="impx">${_t('Cancel')}</button></div>
  ${rs.length&&imp.prices?`<h3 style="margin-top:18px">${_t('New prices')}</h3><p>${_t('{0} get a new price; {1} could not be matched.',pl(rs.filter(r=>r.res.st==='price').length,'wine'),pl(rs.filter(r=>r.res.st!=='price').length,'line'))}</p>${impTable(rs)}<div class="acts"><button class="b pri" data-act="impprice"${rs.some(r=>r.res.st==='price')?'':' disabled'}>${_t('Update prices')}</button></div>`:''}
  ${rs.length&&!imp.prices?`<h3 style="margin-top:18px">${_t('Suggested placement')}</h3><p>${_t('{0} from {1}: {2} go where you said',pl(tot,'bottle'),pl(rs.length,'line'),fmt(cnt('exact')+cnt('zone')))}${cnt('newz')+cnt('news')?', '+_t('{0} go into {1}',fmt(cnt('newz')+cnt('news')),pl(imp.ctx.newZones.length+imp.ctx.newStores.length,'new section or storage','new sections or storages')):''}${cnt('none')?', '+_t('{0} wait in Not placed',fmt(cnt('none'))):''}.</p>
  ${impTable(rs)}
  <p class="m">${_t('New racks named back, left or right go against that wall. Taken places move to the nearest free one. After placing, everything can be dragged, moved or undone.')}</p>
  <div class="acts"><button class="b pri" data-act="impapply">${_t('Place {0}',pl(tot,'bottle'))}</button></div>`:''}</div>`}
function impApply(){
  const rows=imp.rows,ctx=imp.ctx;let keys=[],placed=0,outN=0;snapNow(_t('Before importing a list'));
  act(_t('Imported {0} from a list',pl(rows.reduce((a,r)=>a+r.q,0),'bottle')),()=>{
    const smap=new Map(),zmap2=new Map();
    ctx.newStores.forEach(ns=>{const s=mkStore(ns.kind,ns.name,[]);S.stores.push(s);smap.set(ns,s)});
    const need=new Map();rows.forEach(r=>{if(r.res.zone&&r.res.zone.isNew)need.set(r.res.zone,(need.get(r.res.zone)||0)+r.q)});
    ctx.newZones.forEach(nz=>{const s=nz.store.s||smap.get(nz.store),n=need.get(nz)||6;let z;
      if(nz.type==='bin'){const[r,c]=gridFor(Math.ceil(n*1.25/6),1,8,.7);z=mkZone(nz.name,_t('From your list'),'bin',r,c,6)}
      else if(nz.type==='case'){const[r,c]=boxGrid(n);z=mkZone(nz.name,_t('Box of {0}',n),'case',r,c,1,n)}
      else if(nz.type==='shelf'){const[r,c]=gridFor(Math.ceil(n*1.25),5,10,.8);z=mkZone(nz.name,_t('From your list'),'shelf',r,c)}
      else{const[r,c]=gridFor(Math.max(24,Math.ceil(n*1.5)),6,24,.5);z=mkZone(nz.name,_t('From your list'),'grid',r,c)}
      if(nz.room)z.room=nz.room;s.zones.push(z);zmap2.set(nz,z)});
    rows.forEach(row=>{
      const key=(row.wine+' '+row.v).toLowerCase();let w=row.wid?S.wines[row.wid]:Object.values(S.wines).find(x=>(`${x.p}${x.w?' '+x.w:''} ${x.v}`).toLowerCase()===key);
      if(!w&&!DEMO)return;/* the cellar holds the wines: a line that names none is left out */
      if(!w)w=addWine(S,{p:row.wine,w:'',v:row.v,s:row.s,price:row.price});else if(row.price&&DEMO)w.price=row.price;
      const res=row.res,s=res.store&&(res.store.s||smap.get(res.store));let left=row.q;if(!DEMO){left=Math.min(row.q,w.out);w.out-=left}
      if(s&&res.st!=='none'){let zs=res.zone?[res.zone.z||zmap2.get(res.zone)]:[...s.zones].sort((a,b)=>(b.slots.length-used(b))-(a.slots.length-used(a)));
        for(const z of zs){if(!left)break;const len=z.slots.length;let st0=0;
          if(res.r!=null)st0=Math.min(len-1,Math.max(0,(res.r*z.cols+(res.c||0))*(z.k||1)));
          for(let k=0;k<len&&left;k++){const j=(st0+k)%len;if(!z.slots[j]){z.slots[j]=w.id;keys.push(kz(z.id,j));left--;placed++}}}}
      w.out+=left;outN+=left});
    imp=null;multi=new Set(keys);zsel=null;emptySel=null;const s0=keys.length?S.stores.find(s=>s.zones.some(z=>z.id===pk(keys[0])[0])):null;if(s0)S.cur=s0.id},true);
  flash=new Set(keys);toast(_t('Placed {0}',pl(placed,'bottle'))+(outN?', '+_t('{0} wait in Not placed',outN):'')+'. '+_t('They are selected; check them in Plan or 3D, then adjust.'),true);setTimeout(()=>{flash.clear();$$('.sl.fl').forEach(x=>x.classList.remove('fl'))},2400)}

/* ---------- export: the same columns the import reads, so a list can go out, be edited and come back ---------- */
let exp=null;
const csvq=t=>/[;"\n]/.test(t)?'"'+String(t).replace(/"/g,'')+'"':t;
function exportCSV(){const L0=['wine;vintage;bottles;location;price;style'],row=(w,n,loc)=>L0.push([csvq(w.p+(w.w?' '+w.w:'')),w.v,n,csvq(loc),w.price||'',STY[w.s][0]].join(';'));
  S.stores.forEach(s=>s.zones.forEach(z=>{const many=roomsOf(s).length>1,base=`${s.name} › ${many?roomOf(s,z).name+' › ':''}${z.name}`;let i=0;
    while(i<z.slots.length){const v=z.slots[i];if(!v){i++;continue}let j=i+1;while(j<z.slots.length&&z.slots[j]===v&&(!holey(z)||Math.floor(j/(z.k||1))===Math.floor(i/(z.k||1))))j++;row(S.wines[v],j-i,`${base} › ${pos(z,i)}`);i=j}}));
  Object.values(S.wines).forEach(w=>{if(w.out)row(w,w.out,'')});return L0.join('\n')}
function expHtml(){const lines=exp.text.split('\n').length-1;
  return `<div class="wiz imp"><h2>${_t('Export your layout')}</h2><p class="m">${_t('{0}: every run of the same wine with its exact place, then what waits in Not placed. The columns are the ones Import a list reads, so you can open it in a spreadsheet, change it and import it again.',pl(lines,'line'))}</p>
  <textarea id="exptext" rows="12" spellcheck="false" readonly aria-label="${_t('Exported list')}">${esc(exp.text)}</textarea>
  <div class="acts"><button class="b pri" data-act="expcopy">${_t('Copy')}</button><button class="b" data-act="expx">${_t('Close')}</button></div><p class="m">${_t('Copy it and paste it into a spreadsheet or a .csv file.')}</p></div>`}
/* ---------- space finder: sections with room for n bottles, best fit first ---------- */
function findSpace(n){const out=[];
  S.stores.forEach(s=>s.zones.forEach(z=>{if(z.type==='case'&&z.closed)return;let free=0,run=0,best=0,bi=-1,st=0;
    z.slots.forEach((v,i)=>{if(v){run=0;return}free++;if(!run)st=i;run++;if(run>best){best=run;bi=st}});
    if(free>=n)out.push({s,z,free,best,bi,together:best>=n})}));
  return out.sort((a,b)=>(b.together-a.together)||(a.free-b.free)).slice(0,8)}
function fitHtml(){if(!fitN)return '';const l=findSpace(fitN);
  return l.length?`<p class="rhead">${l.some(o=>o.together)?_t('Best fit first. Tap one to put the cursor there.'):_t('No section has that many free places side by side; these have enough in total.')}</p>`+l.map(o=>`<button class="res" data-act="fitgo" data-z="${o.z.id}" data-i="${o.together?o.bi:o.z.slots.indexOf(0)}"><span class="n">${_t('{0} free',fmt(o.free))}</span><b>${esc(o.z.name)}</b><span class="loc">${esc(o.s.name)}${roomsOf(o.s).length>1?' › '+esc(roomOf(o.s,o.z).name):''} · ${o.together?_t('{0} together from {1}',fmt(o.best),esc(pos(o.z,o.bi))):_t('spread out')}</span></button>`).join('')+`<button class="linkb" data-act="fitx">${_t('Clear')}</button>`
    :`<p class="m">${_t('No section has {0} free places.',fmt(fitN))} <button class="linkb" data-act="fitx">${_t('Clear')}</button></p>`}

/* ---------- events ---------- */
let noClick=false;
// swipe the sheet's handle or tabs up or down to raise or lower it
{let sy=null;const zone=e=>e.target.closest&&e.target.closest('.sgrab,.stabs');
  R.addEventListener('pointerdown',e=>{sy=zone(e)?e.clientY:null},true);
  R.addEventListener('pointerup',e=>{if(sy==null)return;const dy=e.clientY-sy;sy=null;if(Math.abs(dy)<28)return;const o=['peek','half','full'],i=o.indexOf(UI.sh||'peek');
    UI.sh=o[Math.max(0,Math.min(2,i+(dy<0?1:-1)))];noClick=true;setTimeout(()=>{noClick=false},350);sheetSync()},true)}
R.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('details.tagd[data-k=pt]'))UI.ptOpen=d.open},true);
// remove a room of a plan (what stands in it moves to the next room), or a whole room with its fridges; the last room starts over
function delRoom(s){const R=selRoom(s);if(!R||!s.rooms||s.rooms.length<2)return;if(two('dr'+R.id)){const to=s.rooms.find(x=>x!==R);pop=null;act(_t('Removed {0}',R.name),()=>{s.rooms=s.rooms.filter(x=>x!==R);items(s).forEach(z=>{if(z.room===R.id){z.room=to.id;unPl(z);placeFree(s,z)}});rsel[s.id]=to.id;zsel=null})}}
function delStore(s){const rooms=S.stores.filter(x=>x.kind!=='fridge');
  if(s.kind!=='fridge'&&rooms.length<2){pop=null;wiz={...blankWiz(),mode:'fresh'};imp=null;exp=null;render();return}
  if(two('del')){const fs=s.kind==='fridge'?[s]:[s,...fridgesIn(s)],h=hostOf(s);pop=null;snapNow(_t('Before deleting {0}',s.name));
    act(_t('Deleted {0}',s.name),()=>{fs.forEach(x=>x.zones.forEach(emptyZone));const gone=new Set(fs.map(x=>x.id));S.stores=S.stores.filter(x=>!gone.has(x.id));S.cur=(h||S.stores.find(x=>x.kind!=='fridge')).id;zsel=null})}}
R.addEventListener('click',e=>{R.querySelectorAll('details.more[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.menu [data-act]'))d.open=false})
  if(pop&&!e.target.closest('#pop,[data-act="pop"]')){pop=null;confirmK=null;tabs()}
  if(noClick){noClick=false;return}
  const t=e.target.closest('[data-act]');if(!t||t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA')return;
  const a=t.dataset.act,d=t.dataset;
  // a pick from a room tab's ＋ or ⋯ acts on that room; door, room and hallway are drawn in Plan
  if(d.id&&t.closest('#pop')){S.cur=d.id;if(d.room)rsel[d.id]=d.room;zsel=null;dsel=null;multi.clear();emptySel=null;if(a!=='poprm')pop=null;if(['adddoor','addroom','addhall'].includes(a)){UI.view='plan';saveUI()}}
  const s=cur();
  if(!['delstore','drunk','delzone','sample','emptyall','snaprestore','autoplan','poprm','fdel'].includes(a))confirmK=null;
  switch(a){
    case 'room':S.cur=d.id;if(d.room)rsel[d.id]=d.room;grpS={id:'',g:''};delete oz[d.id];dsel=null;flash.clear();wiz=null;imp=null;exp=null;multi.clear();emptySel=null;zsel=null;save();render();break;
    case 'grp':S.cur=d.id;grpS={id:d.id,g:d.g};delete oz[d.id];flash.clear();UI.view='2d';saveUI();wiz=null;imp=null;exp=null;multi.clear();emptySel=null;zsel=null;save();render();break;
    case 'tab':S.cur=d.id;if(d.front){UI.view='2d';saveUI()}wiz=null;imp=null;exp=null;multi.clear();emptySel=null;zsel=null;save();render();break;
    case 'wizard':wiz=blankWiz();imp=null;exp=null;boxForm=false;render();$('#s2d').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'bigdemo':wiz=newWiz(PRE.length-1);wiz.mode='fresh';imp=null;render();$('#s2d').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'hosttour':if(HOST.tour)HOST.tour();break;
    case 'nowelcome':UI.welcome=false;saveUI();render();break;
    case 'preset':{const m=wiz.mode,fl=wiz.fill,f1=wiz.first;wiz=newWiz(+d.i);wiz.mode=m;wiz.fill=fl;wiz.first=f1;render();break}
    case 'wstep':{const l=wiz.lines[+d.i];l.n=Math.max(0,Math.min(200,l.n+ +d.v));render();break}
    case 'wzones':wiz.lines[+d.i].zones=+d.v;render();break;
    case 'wshape':wiz.lines[+d.i].shape=d.v;render();break;
    case 'wstag':wiz.lines[+d.i].stag=+d.v;render();break;
    case 'wline':wiz.lines.push(L_(d.k,{r:+d.r||0}));render();break;
    case 'wroom':wiz.rooms.push({name:''});render();setTimeout(()=>{const f=$('#w-r'+(wiz.rooms.length-1));if(f)f.focus()},0);break;
    case 'wrdel':{const k=+d.r;wiz.rooms.splice(k,1);wiz.lines=wiz.lines.filter(l=>l.r!==k);wiz.lines.forEach(l=>{if(l.r>k)l.r--});render();break}
    case 'wsuggest':{const n=DEMO?(wiz.total??wizCalc().auto):unplaced(),o=suggestFor(n);Object.assign(wiz,{rooms:o.rooms,lines:o.lines,total:DEMO?n:null,heard:''});render();break}
    case 'wsay':{const t=$('#w-say'),o=sayParse(t?t.value:'');wiz.say=t?t.value:'';if(!o.lines.length){wiz.heard=_t('No racks, fridges or boxes found in that. Try e.g. “Kitchen: a fridge for 42 bottles. Cellar: 2 racks and 3 boxes.”');render();break}
      Object.assign(wiz,{rooms:o.rooms,lines:o.lines,total:null,heard:_t('Read as: {0}. Fix anything below.',o.heard.join('; '))});render();break}
    case 'wdel':wiz.lines.splice(+d.i,1);render();break;
    case 'wauto':wiz.total=null;render();break;
    case 'wizgo':UI.welcome=false;saveUI();wizGo();break;
    case 'wizx':wiz=null;render();break;
    case 'import':imp=DEMO?{text:''}:{text:'',host:true};if(imp.host)impPlan();wiz=null;exp=null;boxForm=false;render();$('#s2d').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'impsample':imp.text=IMP_EX;impPlan();render();break;
    case 'imprun':imp.text=$('#imptext').value;impPlan();render();if(!imp.rows.length)toast(_t('No lines with a wine name were found.'));break;
    case 'impapply':UI.welcome=false;saveUI();impApply();break;
    case 'impx':imp=null;render();break;
    case 'incellar':{const w=S.wines[d.w];if(w&&HOST.show)HOST.show(w.row);break}
    case 'impprice':{const rs=imp.rows.filter(x=>x.res.st==='price');act(_t('Updated {0} from a list',pl(rs.length,'price')),()=>{rs.forEach(x=>{const w=S.wines[x.w.id];if(w)w.price=x.price});imp=null});break}
    case 'export':exp={text:exportCSV()};imp=null;wiz=null;render();$('#s2d').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'expx':exp=null;render();break;
    case 'expcopy':{const ta=$('#exptext');try{navigator.clipboard.writeText(exp.text).then(()=>toast(_t('Copied. Paste it into a spreadsheet or a .csv file.')),()=>{ta.focus();ta.select();toast(_t('Copying was blocked here. The text is selected; copy it with Ctrl or Cmd + C.'))})}catch(_){ta.focus();ta.select()}break}
    case 'fitgo':{const o=zmap.get(d.z);S.cur=o.s.id;wiz=null;imp=null;exp=null;boxForm=false;if(big(o.s))oz[o.s.id]=d.z;multi.clear();zsel=null;emptySel={z:d.z,i:+d.i};save();render();
      if(UI.view==='3d')fly3(d.z,+d.i);else if(UI.view==='plan'){}else{const el=R.querySelector('.sl.sel,.cub.sel');if(el)el.scrollIntoView({block:'center',behavior:'smooth'})}break}
    case 'fitx':fitN=0;fitSet=new Set();$('#fitn').value='';render();break;
    case 'edit':edit=!edit;render();break;
    case 'stab':{const v=d.v,open=UI.sh&&UI.sh!=='peek';if(open&&UI.stab===v)UI.sh='peek';else{UI.stab=v;if(!open)UI.sh='half'}sheetSync();break}
    case 'sgrab':UI.sh={peek:'half',half:'full',full:'peek'}[UI.sh||'peek'];sheetSync();break;
    case 'sheet':UI.stab=d.v;UI.sh='half';sheetSync();break;
    case 'help':{const t=d.h||'';if(!t&&helpT){helpT=null;render();break}helpT=t||'all';render();const hb=$('#helpbox');if(hb)hb.scrollIntoView({block:'start',behavior:'smooth'});break}
    case 'undo':undo();break;
    case 'redo':redo();break;
    case 'histgo':{const n=+d.n;for(let k=0;k<n;k++){if(!past.length)break;const p=past.pop();future.push({label:p.label,snap:JSON.stringify(S)});S=JSON.parse(p.snap)}settle();toast(_t('Went back {0}',pl(n,'step')),false,true);break}
    case 'view':UI.view=d.v;saveUI();render();if(phone()&&d.v!=='2d')$('#tabs').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'selmode':selMode=!selMode;render();break;
    case 'slot':select(d.z,+d.i,e);break;
    case 'cub':cubClick(d.z,+d.c,e);break;
    case 'cam':view3(d.v);break;
    case 'walls':UI.walls=wallMode(s)==='up'?'low':'up';saveUI();show3(s);break;
    case 'zoom3':{const[zid,i]=pk([...multi][0]);fly3(zid,i);break}
    case 'front':{const k=[...multi][0]||(emptySel&&kz(emptySel.z,emptySel.i));UI.view='2d';saveUI();if(k){const[zid]=pk(k);if(big(s))oz[s.id]=zid}render();const el=R.querySelector('.sl.sel,.cub.sel,.boxcard.sel');if(el)el.scrollIntoView({block:'center',behavior:'smooth'});break}
    case 'todetail':$('#detail').scrollIntoView({block:'start',behavior:'smooth'});setTimeout(()=>{const f=$('#fw');if(f)f.focus({preventScroll:true})},400);break;
    case 'openzone':if(moving&&moving.keys){const k=moving.keys;moving=null;moveKeys(k,d.z,firstFree(d.z));break}oz[s.id]=d.z;render();$('#s2d').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'ozback':oz[s.id]=null;render();break;
    case 'ozstep':{const i=s.zones.findIndex(z=>z.id===oz[s.id])+ +d.v;if(s.zones[i]){oz[s.id]=s.zones[i].id;render()}break}
    case 'filter':F.has(d.f)?F.delete(d.f):F.add(d.f);render();break;
    case 'showdrink':F=new Set(['t:Drink now']);render();break;
    case 'clearf':F.clear();q='';$('#q').value='';render();break;
    case 'goto':goWine(+d.w);break;
    case 'tag':{const ws=[...new Set(selKeys().map(o=>o.z.slots[o.i]))].map(v=>S.wines[v]),tg=d.t,on=ws.every(w=>w.t.includes(tg));
      act(_t(on?'Removed tag {0}':'Added tag {0}',tagN(tg)),()=>ws.forEach(w=>{w.t=on?w.t.filter(y=>y!==tg):[...new Set([...w.t,tg])]}));break}
    case 'move':startMove();break;
    case 'pick':moving=moving&&moving.tray===+d.w?null:{tray:+d.w};multi.clear();emptySel=null;zsel=null;render();if(moving&&innerWidth<=860)$('#mbar').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'fillzone':{const w=S.wines[moving.tray],z=zoneFor(s);if(!z){toast(_t('No free places in this storage'));break}
      act(_t('Filled {0} with {1}',z.name,nm(w)),()=>{for(let i=0;i<z.slots.length&&w.out>0;i++)if(!z.slots[i]){z.slots[i]=w.id;w.out--}});break}
    case 'autoplace':{let res;act(_t('Found places for bottles in Not placed'),()=>{res=autoPlace();multi=new Set(res.keys);moving=null;zsel=null;emptySel=null},true);
      const left=Object.values(S.wines).reduce((a,w)=>a+w.out,0);toast(_t('Placed {0}',pl(res.placed,'bottle'))+(left?'; '+_t('{0} still need room',fmt(left)):'')+'. '+_t('They are selected so you can check them.'),true);break}
    case 'cancelmove':moving=null;render();break;
    case 'close':multi.clear();emptySel=null;zsel=null;render();break;
    case 'out':takeOut();break;
    case 'selwine':{const v=+d.w,ks=new Set();S.stores.forEach(x=>x.zones.forEach(z=>z.slots.forEach((y,i)=>{if(y===v)ks.add(kz(z.id,i))})));multi=ks;render();break}
    case 'drunk':if(two('dr')){const ks=selKeys();
      if(!DEMO){/* the cellar counts the bottles: they're marked drunk there, and leave their places here */
        const by=new Map(),was=ks.map(o=>[o.z,o.i,o.z.slots[o.i]]);ks.forEach(o=>{const v=o.z.slots[o.i];by.set(v,(by.get(v)||0)+1);o.z.slots[o.i]=0});multi.clear();render();
        Promise.resolve(HOST.drink([...by].map(([id,n])=>({row:S.wines[id].row,n})))).then(()=>{toast(ks.length>1?_t('Marked {0} as drunk in the cellar',pl(ks.length,'bottle')):_t('Drank {0}',nm(S.wines[was[0][2]]||{p:'',w:'',v:''})));save()})
          .catch(err=>{was.forEach(([z,i,v])=>{if(!z.slots[i])z.slots[i]=v});render();toast(_t('Could not mark it as drunk: {0}',err&&err.message||err))});break}
      act(ks.length>1?_t('Marked {0} as drunk',pl(ks.length,'bottle')):_t('Drank {0}',nm(S.wines[ks[0].z.slots[ks[0].i]])),()=>{ks.forEach(o=>{o.z.slots[o.i]=0});multi.clear()})}break;
    case 'placehere':{if(!emptySel)break;const{z}=zmap.get(emptySel.z),i=emptySel.i,w=S.wines[+d.w],kb=!coarse&&R.activeElement&&R.activeElement.id==='pq';if(!w||z.slots[i])break;
      lastW=w.id;
      if(w.out>0){act(_t('Placed {0} at {1}',nm(w),pos(z,i)),()=>{z.slots[i]=w.id;w.out--;pq='';nextFree(z,i)});if(!unplaced())toast(_t('Every bottle has a place.'))}
      else{let src=null;S.stores.forEach(x=>x.zones.forEach(y=>y.slots.forEach((v,j)=>{if(v===w.id&&!(y===z&&j===i))src={z:y,i:j}})));if(!src)break;
        act(_t('Moved {0} to {1} {2}',nm(w),z.name,pos(z,i)),()=>{src.z.slots[src.i]=0;z.slots[i]=w.id;pq='';nextFree(z,i)})}
      if(emptySel){const el=R.querySelector('.sl.sel,.cub.sel');if(el&&UI.view==='2d'&&innerWidth>860)el.scrollIntoView({block:'nearest',behavior:'smooth'});if(kb){const f=$('#pq');if(f)f.focus({preventScroll:true})}}break}
    case 'pskip':{if(!emptySel)break;const{z}=zmap.get(emptySel.z),n=nextSpot(z,emptySel.i);if(n)emptySel=n;pq='';render();const el=R.querySelector('.sl.sel,.cub.sel');if(el&&UI.view==='2d'&&innerWidth>860)el.scrollIntoView({block:'nearest',behavior:'smooth'});if(!coarse){const f=$('#pq');if(f)f.focus({preventScroll:true})}break}
    case 'bulk':{const n=Math.max(1,Math.min(500,parseInt($('#bn').value,10)||1)),t=$('#bt').value,r=Math.max(1,Math.min(40,parseInt($('#br').value,10)||1)),c=Math.max(1,Math.min(60,parseInt($('#bc').value,10)||1));
      if(t==='loose'){act(_t('Added loose bottles to {0}',s.name),()=>{s.zones.push(looseZone(s.zones.filter(z=>z.loose).length+1,n))});break}
      act(_t('Added {0} to {1}',pl(n,t==='case'?'box':t==='bin'?'bin cabinet':t==='shelf'?'zone':'rack',t==='case'?'boxes':null),s.name),()=>{const k0=s.zones.filter(z=>z.type===t).length;for(let i=1;i<=n;i++)s.zones.push(t==='case'?mkZone(_t('Box {0}',k0+i),'','case',2,3):t==='bin'?mkZone(_t('Bin cabinet {0}',k0+i),'','bin',r,c,6):mkZone(_t(t==='shelf'?'Zone {0}':'Rack {0}',k0+i),'',t,r,c))});break}
    case 'addsec':{let nz;act(d.t==='box'?_t('Added a box to {0}',s.name):d.t==='loose'?_t('Added loose bottles to {0}',s.name):_t(d.t==='bin'?'Added a bin cabinet to {0}':d.t==='niche'?'Added wall niches to {0}':'Added a rack to {0}',s.name),()=>{const k0=s.zones.filter(z=>d.t==='loose'?z.loose:d.t==='box'?z.type==='case'&&!z.loose:z.type===(d.t==='bin'?'bin':'grid')).length+1;nz=d.t==='box'?mkZone(_t('Box {0}',k0),'','case',2,3):d.t==='loose'?looseZone(k0,12):d.t==='bin'?mkZone(_t('Bin cabinet {0}',k0),'','bin',2,4,6):d.t==='niche'?setHole(mkZone(_t('Wall niches {0}',k0),'','grid',1,4),{a:3,h:11,d:3}):mkZone(_t('Rack {0}',k0),'','grid',8,12);ensurePlan(s);nz.room=selRoom(s).id;s.zones.push(nz);ensurePlan(s);zsel=nz.id;multi.clear()});break}
    case 'addroom':{let R;act(_t('Added a room to {0}',s.name),()=>{ensurePlan(s);R=mkRoom(_t('Room {0}',s.rooms.length+1));R.w=3.5;R.d=3;const B=floorBox(s);R.x=+(B.x1+.3+R.w/2).toFixed(2);R.z=+(B.z0+R.d/2).toFixed(2);s.rooms.push(R);rsel[s.id]=R.id;zsel=null;multi.clear()});break}
    case 'addhall':{let R;act(_t('Added a hallway to {0}',s.name),()=>{ensurePlan(s);const B=floorBox(s);R=mkRoom(_t('Hallway')+(s.rooms.some(isHall)?' '+(s.rooms.filter(isHall).length+1):''),'hall');R.w=+Math.max(2,B.x1-B.x0).toFixed(2);R.d=1.4;R.x=+((B.x0+B.x1)/2).toFixed(2);R.z=+(B.z1+WT+R.d/2).toFixed(2);R.doors=defDoors(R);s.rooms.push(R);rsel[s.id]=R.id;zsel=null;dsel=null;multi.clear()});break}
    case 'adddoor':{const R=selRoom(s);if(!R)break;let D=null;
      for(const wl of ['f','r','l','b']){const L=wallLen(R,wl);if(L<1)continue;for(const t of [0,-L/4,L/4,-L/3,L/3]){const c={wall:wl,t:+t.toFixed(2),w:Math.min(.9,L-.2)},sp=doorSpan(R,c);
        const busy=(R.doors||[]).some(o=>o.wall===wl&&Math.abs(doorSpan(R,o).t-sp.t)<(doorSpan(R,o).w+sp.w)/2+.1)||zonesIn(s,R).some(z=>z.pl&&ovl(foot(z),doorClear(R,c)));if(!busy){D=c;break}}if(D)break}
      if(!D){toast(_t('There is no free wall in {0} for another door. Move a rack first.',R.name),true);break}
      act(_t('Added a door to {0}',R.name),()=>{R.doors=R.doors||[];R.doors.push(D);dsel={room:R.id,i:R.doors.length-1};zsel=null;multi.clear()});break}
    case 'doorflip':{const R=selRoom(s),D=dsel&&R&&R.doors[dsel.i];if(D)act(_t('Flipped a door in {0}',R.name),()=>{D.flip=!D.flip});break}
    case 'doordel':{const R=selRoom(s),D=dsel&&R&&R.doors[dsel.i];if(D)act(_t('Removed a door from {0}',R.name),()=>{R.doors.splice(dsel.i,1);dsel=null});break}
    case 'doorx':dsel=null;render();break;
    case 'pzin':case 'pzout':{const Z=PZ[s.id]||{s:1};setZoom(s,Z.s*(a==='pzin'?1.5:1/1.5));break}
    case 'pzfit':delete PZ[s.id];reqPlan(s);break;
    case 'delroom':delRoom(s);break;
    case 'pop':{const k={k:d.k,sid:d.id,room:d.room||''};pop=pop&&pop.k===k.k&&pop.sid===k.sid&&pop.room===k.room?null:k;confirmK=null;tabs();if(pop&&pop.k==='add'&&!matchMedia('(pointer:coarse)').matches){const b=$('#pop .mi');if(b)b.focus()}break}
    case 'poprm':if(d.room&&tabRooms(s).length>1)delRoom(s);else delStore(s);break;
    case 'fdel':{const f=S.stores.find(x=>x.id===d.f);if(!f||f.kind!=='fridge')break;if(two('fd'+f.id)){const h=hostOf(f);snapNow(_t('Before deleting {0}',f.name));
      act(_t('Deleted {0}',f.name),()=>{f.zones.forEach(emptyZone);S.stores=S.stores.filter(x=>x!==f);if(S.cur===f.id)S.cur=(h||S.stores.find(x=>x.kind!=='fridge')).id;zsel=null})}break}
    case 'peel':{const z=zmap.get(d.z).z;peel[d.z]=+d.v?(peel[d.z]||0)+1:0;render();toast(z.name+': '+(peel[d.z]?(layered(z)?_t('front {0} hidden in 3D',pl(peel[d.z],'layer')):_t('bottles hidden in 3D')):_t('all bottles shown')));break}
    case 'autoplan':if(two('tidy'))act(_t('Re-arranged {0} automatically',s.name),()=>{items(s).forEach(unPl);autoPlan(s)});break;
    case 'dim':{const{z}=zmap.get(d.z),dd=d.d,cv=z[dd]||1,nv=Math.max(1,Math.min(dd==='rows'?40:dd==='k'?(z.type==='shelf'?4:12):60,cv+ +d.v));if(nv===cv)break;let out=0;
      act(`${z.name}: ${_t(dd==='rows'?(z.type==='shelf'?'shelves':'rows'):dd==='k'?(z.type==='shelf'?'bottles deep':'bottles per bin'):(z.type==='shelf'?'places per shelf':'columns'))} ${cv} → ${nv}`,()=>{out=dd==='rows'?resize(z,nv,z.cols):dd==='k'?resize(z,z.rows,z.cols,nv):resize(z,z.rows,nv)});if(out)toast(_t('{0} moved to Not placed',pl(out,'bottle')),true);break}
    case 'hdim':{const{z}=zmap.get(d.z),o={...holeOf(z)},f=d.f,lim={a:12,h:60,d:6}[f];o[f]=Math.max(1,Math.min(lim,o[f]+ +d.v));if(o[f]===holeOf(z)[f])break;let out=0;
      act(`${z.name}: ${_t('each hole')} ${o.a} × ${o.h} × ${o.d} = ${o.a*o.h*o.d}`,()=>{out=reHole(z,o)});if(out)toast(_t('{0} moved to Not placed',pl(out,'bottle')),true);break}
    case 'stag':{const{z}=zmap.get(d.z);act(z.stag?_t('{0}: rows straight behind',z.name):_t('{0}: rows staggered',z.name),()=>{if(z.stag)delete z.stag;else z.stag=1});break}
    case 'zmove':{const i=s.zones.findIndex(z=>z.id===d.z),j=i+ +d.v;if(j<0||j>=s.zones.length)break;act(_t(+d.v<0?'Moved {0} up':'Moved {0} down',s.zones[i].name),()=>{const[z]=s.zones.splice(i,1);s.zones.splice(j,0,z)});break}
    case 'zdup':{const i=s.zones.findIndex(z=>z.id===d.z),z=s.zones[i];if(!z)break;act(_t('Duplicated {0}',z.name),()=>{const c=mkZone(_t('{0} copy',z.name),z.note,z.type,z.rows,z.cols,z.k||1,z.slots.length);c.closed=z.closed;if(z.hole)setHole(c,z.hole);c.room=z.room;s.zones.splice(i+1,0,c);if(s.rooms)placeFree(s,c);zsel=c.id});break}
    case 'delzone':if(s.kind==='fridge'&&s.zones.length<2){toast(_t('A fridge keeps at least one shelf. To take the fridge away, use Remove fridge.'));break}
      if(two('dz'+d.z)){const i=s.zones.findIndex(z=>z.id===d.z);if(i<0)break;act(_t('Removed {0}',s.zones[i].name),()=>{emptyZone(s.zones[i]);s.zones.splice(i,1);if(oz[s.id]===d.z)oz[s.id]=null;zsel=null})}break;
    case 'zselect':multi.clear();emptySel=null;boxForm=false;zsel=d.z;render();if(innerWidth<=860&&UI.view!=='3d')$('#detail').scrollIntoView({block:'start',behavior:'smooth'});break;
    case 'selzone':{const o=zmap.get(d.z);multi=new Set(zoneKeys(o.z));zsel=null;selMode=true;render();break}
    case 'selstore':{const s=cur();multi=new Set(visZones(s).flatMap(zoneKeys));zsel=null;emptySel=null;selMode=true;render();break}
    case 'zfront':{const o=zmap.get(d.z);UI.view='2d';saveUI();if(big(o.s))oz[o.s.id]=d.z;render();const el=R.querySelector(`[data-zone="${d.z}"]`);if(el)el.scrollIntoView({block:'start',behavior:'smooth'});break}
    case 'zzoom':UI.view='3d';saveUI();render();fly3(d.z);break;
    case 'hostgo':{const f=S.stores.find(x=>x.id===d.f),[sid,rid]=($('#hostsel').value||'').split('|'),h=S.stores.find(x=>x.id===sid);if(!f||!h)break;
      act(_t('Put {0} in {1}',f.name,h.name),()=>{ensurePlan(h);const R=h.rooms.find(r=>r.id===rid)||h.rooms.find(r=>!isHall(r))||h.rooms[0];f.at={sid:h.id,room:R.id};ensurePlan(h);S.cur=h.id;UI.view='plan';zsel='F'+f.id;multi.clear();emptySel=null});saveUI();break}
    case 'addfridge':{if(s.kind==='fridge')break;const R=selRoom(s);let f=d.f&&S.stores.find(x=>x.id===d.f);
      act(_t('Put {0} in {1}',f?f.name:_t('Wine fridge'),R.name),()=>{if(!f){f=fridgeStore(uniq(_t('Wine fridge')),42,2,1,0);S.stores.push(f)}f.at={sid:s.id,room:R.id};ensurePlan(s);zsel='F'+f.id;multi.clear();emptySel=null});break}
    case 'hostplan':{const f=S.stores.find(x=>x.id===d.f),h=hostOf(f);if(!h)break;S.cur=h.id;UI.view='plan';saveUI();zsel='F'+f.id;multi.clear();emptySel=null;save();render();break}
    case 'unhost':{const f=S.stores.find(x=>x.id===d.f);if(!f||!f.at)break;act(_t('Took {0} off the plan',f.name),()=>{delete f.at;if(zsel==='F'+f.id)zsel=null});break}
    case 'zplan':UI.view='plan';saveUI();zsel=d.z;render();break;
    case 'zrot':{const o=zmap.get(d.z);if(!o||o.s.kind==='fridge')break;ensurePlan(o.s);act(_t('Turned {0}',o.z.name),()=>{const p=o.z.pl;o.z.pl=clampPl(o.s,o.z,{x:p.x,z:p.z,a:((p.a+ +d.v)%360+360)%360})});break}
    case 'boxtoggle':{const o=zmap.get(d.z);act(_t(o.z.closed?'Opened {0}':'Put the lid on {0}',o.z.name),()=>{o.z.closed=!o.z.closed});break}
    case 'boxform':boxForm=true;multi.clear();emptySel=null;zsel=null;render();$('#detail').scrollIntoView({block:'start',behavior:'smooth'});setTimeout(()=>{const f=$('#bw');if(f)f.focus({preventScroll:true})},350);break;
    case 'boxx':boxForm=false;render();break;
    case 'emptyall':if(two('ea'))act(_t('Emptied {0}',s.name),()=>{s.zones.forEach(emptyZone)});break;
    case 'delstore':delStore(s);break;
    case 'sample':if(two('sample')){snapNow(_t('Before restoring the sample'));act(_t('Restored the sample cellar'),()=>{S=seedSample();oz={};zsel=null})}break;
    case 'snapnow':toast(snapNow(_t('Saved by you'))?_t('Backup saved in this browser'):_t('This browser is out of room for another backup. Copy it as text instead.'));render();break;
    case 'snaprestore':if(two('sr'+d.i)){let txt=null;try{txt=localStorage.getItem(SDATA+d.i)}catch(_){}if(!txt){toast(_t('That backup is gone from this browser.'));break}const m=smeta().find(x=>x.id===d.i);restoreFrom(txt,_t('Restored the backup from {0}',m?when(m.t):_t('earlier')))}break;
    case 'copybk':{const txt=JSON.stringify(S);const ok=()=>toast(_t('Copied a {0} KB backup. Paste it into a note or a file to keep it safe.',Math.max(1,Math.round(txt.length/1024))));
      const fail=()=>{const ta=$('#bkpaste');ta.value=txt;ta.focus();ta.select();toast(_t('Copying was blocked here. The backup is in the box below; select all and copy it.'))};
      try{navigator.clipboard.writeText(txt).then(ok,fail)}catch(_){fail()}break}
    case 'pasterestore':{const txt=$('#bkpaste').value.trim();if(!txt){toast(_t('Paste a backup into the box first.'));break}restoreFrom(txt,_t('Restored a pasted backup'));break}
  }});
R.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='addf'&&emptySel){
    const name=$('#fw').value.trim();if(!name)return;const vv=$('#fv').value.trim(),v=/^\d{4}$/.test(vv)?vv:'NV',st=$('#fs').value,qn=Math.max(1,Math.min(600,parseInt($('#fq').value,10)||1)),price=+$('#fp').value||0;
    const{z}=zmap.get(emptySel.z),i=emptySel.i;let placed=0;
    const put=w=>{if(!w)return;act(_t('Added {0} of {1}',pl(qn,'bottle'),name),()=>{if(DEMO)w=addWine(S,{p:name,w:'',v,s:st,r:'',t:[],price});else w=S.wines[w.id];const nk=new Set();
      for(let k=0;k<z.slots.length&&placed<qn;k++){const j=(i+k)%z.slots.length;if(!z.slots[j]){z.slots[j]=w.id;nk.add(kz(z.id,j));placed++}}
      w.out=Math.max(0,(DEMO?qn:w.out)-placed);multi=nk;emptySel=null});
      if(placed<qn)toast(_t('{0} did not fit and wait in Not placed',pl(qn-placed,'bottle')),true)};
    if(DEMO)put({});else realWine({name,v,st,price,qn},f).then(put)}
  if(f.id==='boxf'){
    const name=$('#bw').value.trim();if(!name)return;const vv=$('#bv').value.trim(),v=/^\d{4}$/.test(vv)?vv:'NV',st=$('#bs').value,price=+$('#bp').value||0,qn=Math.max(1,Math.min(48,parseInt($('#bq').value,10)||6)),bn=Math.max(1,Math.min(40,parseInt($('#bn2').value,10)||1)),lid=$('#blid').checked,sto=S.stores.find(x=>x.id===$('#bst').value)||cur();
    let last=null;
    const put=w=>{if(!w)return;act(_t('Added {0} of {1}',bn>1?pl(bn,'box','boxes'):_t('a box'),name+' '+v),()=>{if(DEMO)w=addWine(S,{p:name,w:'',v,s:st,price});else{w=S.wines[w.id];w.out=Math.max(0,w.out-qn*bn)}ensurePlan(sto);const room=selRoom(sto).id;
      for(let b=0;b<bn;b++){const[r,c]=boxGrid(qn),z=mkZone(`${name} ${v}`.slice(0,40)+(bn>1?` · ${b+1}`:''),_t('Box of {0}',qn),'case',r,c,1,qn);z.closed=lid;z.slots.fill(w.id);z.room=room;sto.zones.push(z);placeFree(sto,z);last=z}
      S.cur=sto.id;boxForm=false;zsel=last.id;multi.clear();emptySel=null},true);
    toast(bn>1?_t('Added {0} to the floor of {1}. Drag them in Plan to where they really are.',pl(bn,'box','boxes'),sto.name):_t('Added the box to the floor of {0}. Drag it in Plan to where it really is.',sto.name),true);if(UI.view==='3d')fly3(last.id)};
    if(DEMO)put({});else realWine({name,v,st,price,qn:qn*bn},f).then(put)}
  if(f.id==='fitf'){fitN=Math.max(0,Math.min(5000,parseInt($('#fitn').value,10)||0));fitSet=new Set(fitN?findSpace(fitN).map(o=>o.z.id):[]);render();return}
  if(f.id==='tagf'){const t=$('#newtag').value.trim().slice(0,24);if(!t)return;const ws=[...new Set(selKeys().map(o=>o.z.slots[o.i]))].map(v=>S.wines[v]);
    act(_t('Added tag {0}',t),()=>{if(!S.tags.includes(t))S.tags.push(t);ws.forEach(w=>{if(!w.t.includes(t))w.t.push(t)})})}});
function wizField(t){if(t.dataset.wr!=null){const R=wiz.rooms[+t.dataset.wr];if(R)R.name=t.value;return}const i=+t.dataset.wl,f=t.dataset.wf,l=wiz.lines[i];if(!l)return;l[f]=f==='name'||f==='rack'?t.value:Math.max(0,Math.floor(+t.value||0));if(f==='rack'&&t.value==='niche'){l.rr=1;l.rc=6}else if(f==='rack'&&t.value==='custom'){l.rr=12;l.rc=24}}
R.addEventListener('change',e=>{
  const t=e.target,a=t.dataset.act;
  if(wiz&&t.dataset.wr!=null){wizField(t);wizRefresh();return}
  if(wiz&&t.id==='w-say'){wiz.say=t.value;return}
  if(wiz&&t.dataset.wl!=null){wizField(t);if(t.dataset.wf==='rack'||t.dataset.wf==='dp')setTimeout(render);else wizRefresh();return} // later: a field taken out by a redraw fires its change on the way out
  if(wiz&&t.id==='w-fill'){wiz.fill=t.checked;return}
  if(wiz&&t.name==='wf'){wiz.fill=t.value==='1';return}
  if(t.id==='pnext'){UI.pnext=t.checked;saveUI();return}
  if(t.id==='pro'){const o=zmap.get(t.dataset.z);if(!o)return;const z=o.z,r=+t.dataset.r,on=t.checked;
    act(on?_t('Shelf {0}: order behind not known',r+1):_t('Shelf {0}: order behind known',r+1),()=>{const a=(Array.isArray(z.ro)?z.ro:[]).filter(x=>x!==r);if(on)a.push(r);if(a.length)z.ro=a.sort((x,y)=>x-y);else delete z.ro});
    if(!coarse){const f=$('#pq');if(f)f.focus({preventScroll:true})}return}
  if(wiz&&t.name==='wm'){wiz.mode=t.value;return}
  if(t.id==='impprices'){imp.prices=t.checked;imp.text=$('#imptext').value;if(imp.rows)impPlan();render();return}
  if(t.id==='impfile'&&t.files[0]){const r=new FileReader();r.onload=()=>{imp.text=String(r.result);impPlan();render()};r.readAsText(t.files[0]);return}
  if(t.id==='bkfile'&&t.files[0]){const r=new FileReader();r.onload=()=>restoreFrom(String(r.result),_t('Restored a backup file'));r.readAsText(t.files[0]);return}
  if(a==='hole'){const{z}=zmap.get(t.dataset.z),o={...holeOf(z)},lim={a:12,h:60,d:6}[t.dataset.f];o[t.dataset.f]=Math.max(1,Math.min(lim,Math.round(+t.value||1)));if(o.a*o.h*o.d!==(z.k||1)||JSON.stringify(o)!==JSON.stringify(holeOf(z))){let out=0;act(`${z.name}: ${_t('each hole')} ${o.a} × ${o.h} × ${o.d} = ${o.a*o.h*o.d}`,()=>{out=reHole(z,o)});if(out)toast(_t('{0} moved to Not placed',pl(out,'bottle')),true)}}
  if(a==='price'){const w=S.wines[+t.dataset.pw],v=Math.max(0,Math.round(+t.value||0));if(w&&v!==w.price)act(_t('Price of {0} set to {1}',nm(w),kr(v)),()=>{w.price=v})}
  if(a==='roomw'||a==='roomd'){const s=cur(),R=selRoom(s),v=Math.max(1,Math.min(300,+t.value||1)),k=a==='roomw'?'w':'d';if(R&&v!==R[k])act(`${R.name}: ${k==='w'?_t('width'):_t('depth')} ${v} m`,()=>{R[k]=v})}
  if(a==='doorw'){const s=cur(),R=selRoom(s),D=dsel&&R&&R.doors[dsel.i],v=+t.value;if(D&&v!==D.w)act(_t('Door in {0}: {1} cm wide',R.name,Math.round(v*100)),()=>{D.w=v;const sp=doorSpan(R,D);D.t=sp.t})}
  if(a==='rsel'){rsel[cur().id]=t.value;zsel=null;dsel=null;multi.clear();render()}
  if(a==='rname'){const s=cur(),R=selRoom(s),v=t.value.trim().slice(0,30);if(R&&v&&v!==R.name)act(_t('Renamed {0} to {1}',R.name,v),()=>{if(solo(s)===R)s.name=v;R.name=v})}
  if(a==='zroom'){const o=zmap.get(t.dataset.z),R=o&&o.s.rooms.find(x=>x.id===t.value);if(R&&R.id!==o.z.room)act(_t('Moved {0} to {1}',o.z.name,R.name),()=>{o.z.room=R.id;unPl(o.z);placeFree(o.s,o.z)})}
  if(a==='popname'){const st=S.stores.find(x=>x.id===t.dataset.id),v=t.value.trim().slice(0,40);pop=null;tabs();if(st&&v){const many=tabRooms(st).length>1,Rr=many&&roomsOf(st).find(r=>r.id===t.dataset.room),old=Rr?Rr.name:st.name;
    if(v!==old)act(_t('Renamed {0} to {1}',old,v),()=>{if(Rr){Rr.name=v;return}const R1=solo(st);if(R1)R1.name=v;st.name=v})}}
  if(a==='fname'){const f=S.stores.find(x=>x.id===t.dataset.f),v=t.value.trim().slice(0,40);if(f&&v&&v!==f.name)act(_t('Renamed {0} to {1}',f.name,v),()=>{f.name=v})}
  if(a==='fmove'){const f=S.stores.find(x=>x.id===t.dataset.f),[sid,rid]=t.value.split('|'),h=S.stores.find(x=>x.id===sid);if(f&&h&&(!f.at||f.at.sid!==sid||f.at.room!==rid)){const was=S.cur===f.id;
    act(_t('Moved {0} to {1}',f.name,h.name),()=>{ensurePlan(h);const Rr=h.rooms.find(r=>r.id===rid)||h.rooms.find(r=>!isHall(r))||h.rooms[0];f.at={sid:h.id,room:Rr.id};ensurePlan(h);if(!was){S.cur=h.id;rsel[h.id]=Rr.id;zsel='F'+f.id}})}}
  if(a==='sname'){const s=cur(),v=t.value.trim().slice(0,40);if(v&&v!==s.name)act(_t('Renamed {0} to {1}',s.name,v),()=>{const R=solo(s);if(R)R.name=v;s.name=v})}
  if(a==='zname'||a==='znote'){const{z}=zmap.get(t.dataset.z),v=t.value.trim().slice(0,a==='zname'?40:60);if(a==='zname'&&v&&v!==z.name)act(_t('Renamed {0} to {1}',z.name,v),()=>{z.name=v});if(a==='znote'&&v!==z.note)act(_t('Changed the note on {0}',z.name),()=>{z.note=v})}});
R.addEventListener('input',e=>{const t=e.target;
  if(wiz&&t.dataset.wl!=null&&t.type==='number'){wizField(t);wizRefresh();return}
  if(wiz&&t.id==='w-tot'){wiz.total=Math.max(0,Math.floor(+t.value||0));const c=wizCalc();$('#w-auto').innerHTML=`${_t('You typed this.')} <button class="linkb" data-act="wauto">${_t('Use the sum, {0}',fmt(c.auto))}</button>`;wizRefresh();return}
  if(imp&&t.id==='imptext')imp.text=t.value;
  if(t.id==='pq'){pq=t.value;$('#plist').innerHTML=placeList();return}
  if(t.id==='trq'){trq=t.value;$('#trl').innerHTML=trayList();return}});
R.addEventListener('keydown',e=>{const t=e.target;if(t&&(t.id==='popname'||t.dataset.act==='fname')&&e.key==='Enter'){e.preventDefault();t.blur();return}if(t&&t.id==='pq'&&e.key==='Enter'){e.preventDefault();const b=R.querySelector('#plist .pw');if(b)b.click()}});
$('#q').addEventListener('input',e=>{q=e.target.value;render()});

const onKey=e=>{if(!live())return;const et=e.composedPath()[0]||e.target;
  const tag=e.target.tagName,inField=tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT',mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&k==='z'&&!inField){e.preventDefault();e.shiftKey?redo():undo();return}
  if(mod&&k==='y'&&!inField){e.preventDefault();redo();return}
  if(e.key==='Escape'){if(inField)e.target.blur();if(pop){pop=null;confirmK=null;tabs();return}if(wiz)wiz=null;else if(imp)imp=null;else if(exp)exp=null;else if(boxForm)boxForm=false;else if(moving)moving=null;else{multi.clear();emptySel=null;zsel=null;dsel=null}confirmK=null;render();return}
  if(inField)return;
  const fe=R.activeElement,onSlot=fe&&fe.classList.contains('sl');
  // Delete takes the selected bottles out; with a rack, box or fridge selected it is that thing's Remove (press twice, Undo brings it back)
  if(e.key==='Delete'||e.key==='Backspace'){if(multi.size){e.preventDefault();takeOut()}else if(zsel||dsel){const b=$(dsel?'.dbar [data-act="doordel"]':'#detail [data-act="delzone"],#detail [data-act="fdel"]');if(b){e.preventDefault();b.click()}}return}
  if(!mod&&k==='r'&&zsel){const o=zmap.get(zsel);if(o&&o.s.kind!=='fridge'){ensurePlan(o.s);act(_t('Turned {0}',o.z.name),()=>{const p=o.z.pl;o.z.pl=clampPl(o.s,o.z,{x:p.x,z:p.z,a:(p.a+(e.shiftKey?90:270))%360})},true)}return}
  if(mod&&k==='a'){const zid=(onSlot&&fe.dataset.z)||(anchor&&anchor.z)||zsel||(oz[cur().id])||(cur().zones.length===1&&cur().zones[0].id);const o=zid&&zmap.get(zid);if(o){e.preventDefault();multi=new Set(zoneKeys(o.z));emptySel=null;zsel=null;render()}return}
  if((mod&&k==='x')||(!mod&&k==='m')){if(multi.size){e.preventDefault();startMove()}return}
  if(mod&&k==='v'){if(moving&&onSlot){e.preventDefault();dropAt(fe.dataset.z,+fe.dataset.i)}else if(moving&&emptySel){e.preventDefault();dropAt(emptySel.z,emptySel.i)}return}
  if(e.key==='/'){e.preventDefault();$('#q').focus();return}
  if((e.key==='['||e.key===']')&&big(cur())&&oz[cur().id]){const s=cur(),i=s.zones.findIndex(z=>z.id===oz[s.id])+(e.key===']'?1:-1);if(s.zones[i]){oz[s.id]=s.zones[i].id;render()}return}
  if(UI.view==='plan'&&zsel&&!onSlot&&e.key.startsWith('Arrow')){const o=zmap.get(zsel);if(o&&o.s.kind!=='fridge'){e.preventDefault();const st=e.shiftKey?.5:.05,[dx,dz]={ArrowUp:[0,-st],ArrowDown:[0,st],ArrowLeft:[-st,0],ArrowRight:[st,0]}[e.key];ensurePlan(o.s);act(_t('Nudged {0}',o.z.name),()=>{const p=o.z.pl;o.z.pl=clampPl(o.s,o.z,{x:p.x+dx,z:p.z+dz,a:p.a})},true)}return}
  if(onSlot&&e.key.startsWith('Arrow')){const{z}=zmap.get(fe.dataset.z),i=+fe.dataset.i,r=Math.floor(i/z.cols),c=i%z.cols;if((z.k||1)>1)return;
    const[nr,nc]={ArrowUp:[r-1,c],ArrowDown:[r+1,c],ArrowLeft:[r,c-1],ArrowRight:[r,c+1]}[e.key];const ni=nr*z.cols+nc;
    if(nr>=0&&nc>=0&&nc<z.cols&&ni<z.slots.length){e.preventDefault();const t=R.querySelector(`.sl[data-z="${z.id}"][data-i="${ni}"]`);if(t)t.focus()}}};
R.addEventListener('keydown',onKey);
R.addEventListener('scroll',e=>{if(e.target.id==='tabs')tabEdges()},true);addEventListener('resize',()=>{if(live())tabEdges()});
// focus on the page itself (after a click on empty space): the planner's keys still work while it is on screen
document.addEventListener('keydown',e=>{if(e.target===document.body||e.target===document.documentElement)onKey(e)});

/* drag a bottle (or the selection) to move it; drag across empty places to box-select. Mouse and pen. */
let drag=null;
$('#s2d').addEventListener('pointerdown',e=>{
  if(e.button!==0||moving||UI.view!=='2d')return;const cb=e.target.closest('.cub');
  if(e.pointerType==='touch'){/* phones: press and hold a bottle for a moment, then drag it */
    const sl=e.target.closest('.sl[data-f]'),el=sl||(cb&&cb.querySelector('.pile i')?cb:null);if(!el)return;
    const k0=cb&&!sl?zmap.get(cb.dataset.z).z.k:1;
    drag={x:e.clientX,y:e.clientY,sl:sl||{dataset:{z:cb.dataset.z,i:String(+cb.dataset.c*k0)}},cubKeys:sl?null:cubKeys(cb.dataset.z,+cb.dataset.c),bottle:true,on:false,touch:true,armed:false,lift:el};
    drag.timer=setTimeout(()=>{if(!drag||!drag.touch)return;drag.armed=true;el.classList.add('lift');try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}},380);return}
  if(cb&&cb.querySelector('.pile i')){const k0=zmap.get(cb.dataset.z).z.k;drag={x:e.clientX,y:e.clientY,sl:{dataset:{z:cb.dataset.z,i:String(+cb.dataset.c*k0)}},cubKeys:cubKeys(cb.dataset.z,+cb.dataset.c),bottle:true,on:false};return}
  const sl=e.target.closest('.sl'),g=e.target.closest('.g');if(!g)return;
  drag={x:e.clientX,y:e.clientY,sl,z:g.dataset.z,bottle:!!(sl&&sl.dataset.f),on:false,add:e.shiftKey||e.ctrlKey||e.metaKey}});
addEventListener('pointermove',e=>{
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.touch&&!drag.armed){if(dx*dx+dy*dy>100){clearTimeout(drag.timer);drag=null}return}
  if(!drag.on){if(dx*dx+dy*dy<49)return;drag.on=true;
    if(drag.bottle){const k=kz(drag.sl.dataset.z,drag.sl.dataset.i);drag.keys=drag.cubKeys?(drag.cubKeys.every(x=>multi.has(x))?[...multi]:drag.cubKeys):multi.has(k)?[...multi]:[k];drag.el=document.createElement('div');drag.el.className='ghost';drag.el.textContent=_t('Moving {0}',pl(drag.keys.length,'bottle'));R.appendChild(drag.el)}
    else{drag.el=document.createElement('div');drag.el.className='boxsel';R.appendChild(drag.el)}}
  if(drag.bottle){drag.el.style.left=e.clientX+'px';drag.el.style.top=e.clientY+'px';drag.cx=e.clientX;drag.cy=e.clientY;dropTarget(drag);if(!autoS)autoS=requestAnimationFrame(edgeScroll)}
  else{const x=Math.min(e.clientX,drag.x),y=Math.min(e.clientY,drag.y);Object.assign(drag.el.style,{left:x+'px',top:y+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'})}});
/* while a bottle is dragged near the top or bottom of the screen, the page scrolls so far-away places can be reached */
let autoS=0;const dropTarget=d=>{const t=R.elementFromPoint(d.cx,d.cy),tg=t&&t.closest('.sl,.tile,.cub,.boxcard');if(d.tg!==tg){d.tg&&d.tg.classList.remove('drop');tg&&tg.classList.add('drop');d.tg=tg}};
function edgeScroll(){if(!drag||!drag.on||!drag.bottle){autoS=0;return}const y=drag.cy,E=Math.min(90,innerHeight*.12),v=y<E?-Math.pow((E-y)/E,1.5)*22:y>innerHeight-E?Math.pow((y-innerHeight+E)/E,1.5)*22:0;
  if(v){const y0=scrollY;scrollBy(0,v);if(scrollY!==y0)dropTarget(drag)}autoS=requestAnimationFrame(edgeScroll)}
const endTouch=d=>{clearTimeout(d.timer);if(d.lift)d.lift.classList.remove('lift')};
R.addEventListener('touchmove',e=>{if(drag&&drag.touch&&drag.armed)e.preventDefault()},{passive:false});
R.addEventListener('contextmenu',e=>{if(drag&&drag.touch)e.preventDefault()});
addEventListener('pointercancel',()=>{if(drag){endTouch(drag);drag.el&&drag.el.remove();drag.tg&&drag.tg.classList.remove('drop');drag=null}});
addEventListener('pointerup',e=>{
  if(!drag)return;const d=drag;drag=null;if(d.touch)endTouch(d);if(d.touch&&d.armed&&!d.on){noClick=true;setTimeout(()=>{noClick=false},350);const k=kz(d.sl.dataset.z,d.sl.dataset.i);multi=new Set(d.cubKeys||[k]);emptySel=null;zsel=null;render();return}if(!d.on)return;noClick=true;setTimeout(()=>{noClick=false},0);d.el&&d.el.remove();d.tg&&d.tg.classList.remove('drop');
  if(d.bottle){if(!d.tg)return;const c=d.tg.classList;
    if(c.contains('tile'))moveKeys(d.keys,d.tg.dataset.tile,firstFree(d.tg.dataset.tile));else if(c.contains('cub'))moveKeys(d.keys,d.tg.dataset.z,cubFree(d.tg.dataset.z,+d.tg.dataset.c));else if(c.contains('boxcard'))moveKeys(d.keys,d.tg.dataset.z,firstFree(d.tg.dataset.z));else moveKeys(d.keys,d.tg.dataset.z,+d.tg.dataset.i);return}
  const x0=Math.min(e.clientX,d.x),x1=Math.max(e.clientX,d.x),y0=Math.min(e.clientY,d.y),y1=Math.max(e.clientY,d.y);
  if(!d.add)multi=new Set();
  $$(`.sl[data-z="${d.z}"][data-f]`).forEach(b=>{const r=b.getBoundingClientRect();if(r.right>x0&&r.left<x1&&r.bottom>y0&&r.top<y1)multi.add(kz(d.z,b.dataset.i))});
  emptySel=null;zsel=null;render()});
new ResizeObserver(()=>{fit();if(UI.view==='plan'&&!wiz&&!imp)drawPlan(cur())}).observe($('#s2d'));

/* ---------- 3D: three.js r128, loaded only when 3D is chosen. Racks, bins and boxes stand where the plan puts them; every bottle is one instance ---------- */
let G=null,threeP=null;
function load3(){if(window.THREE)return Promise.resolve();if(!threeP)threeP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/three.min.js?v=1';s.onload=res;s.onerror=()=>{threeP=null;rej()};document.head.appendChild(s)});return threeP}
function msg3(t){const m=$('#s3d .msg');m.hidden=!t;m.textContent=t||''}
function show3(s){if(matchMedia('(pointer:coarse)').matches&&!UI.tip3){UI.tip3=1;saveUI();setTimeout(()=>toast(_t('One finger moves the room; pinch to zoom, twist to turn, two fingers up or down to tilt.')),600)}
  if(!window.THREE)msg3(_t('Loading 3D…'));
  load3().then(()=>{if(!G&&!init3())return;msg3('');build3(cur());upd3(cur())}).catch(()=>msg3(_t('The 3D view could not load its graphics library. Check the connection and try again.')))}
function init3(){
  const T=THREE;let r;try{r=new T.WebGLRenderer({antialias:true})}catch(e){msg3('3D needs WebGL, which this browser has turned off.');return false}
  r.setPixelRatio(Math.min(devicePixelRatio||1,2));$('#s3d .cv').appendChild(r.domElement);
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.05,900);
  sc.add(new T.HemisphereLight(0xfff6ea,0x40302a,.68));const dl=new T.DirectionalLight(0xffffff,.5);dl.position.set(3,7,6);sc.add(dl);
  const pt=new T.PointLight(0xffe2b8,.35,0);pt.position.set(0,2.3,.5);sc.add(pt);
  // a Bordeaux bottle turned on a lathe: punt toward the viewer, neck into the rack
  // (a punt pushed up into the base, a rounded heel, high shoulders, a neck with a lip; foil and label are their own meshes)
  const prof=[[0,.014],[.012,.012],[.022,.006],[.03,.001],[.0345,0],[.0366,.004],[.0371,.014],[.0371,.19],[.0362,.2],[.0335,.208],[.028,.217],[.021,.227],[.0165,.238],[.0149,.252],[.0146,.284],[.0163,.287],[.0163,.297],[.0148,.3],[0,.3]].map(([x,y])=>new T.Vector2(x,y));
  const lathe=new T.LatheGeometry(prof,20);lathe.rotateX(-Math.PI/2);
  const cap=new T.CylinderGeometry(.0169,.0158,.05,14);cap.translate(0,.2765,0);cap.rotateX(-Math.PI/2);
  const lab=new T.CylinderGeometry(.0376,.0376,.085,20,1,true);lab.translate(0,.11,0);lab.rotateX(-Math.PI/2);
  const cyl=new T.CylinderGeometry(.036,.036,.3,8);cyl.rotateX(Math.PI/2);cyl.translate(0,0,-.15);
  const mk=new T.ConeGeometry(.15,.32,4);mk.rotateX(Math.PI);
  const ol=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),new T.LineBasicMaterial({color:0xd2384f}));ol.matrixAutoUpdate=false;ol.visible=false;sc.add(ol);
  const ob=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xd2384f,transparent:true,opacity:.1,depthWrite:false}));ob.matrixAutoUpdate=false;ob.visible=false;sc.add(ob);
  const sh=new T.PlaneGeometry(1,1);sh.rotateX(-Math.PI/2);
  G={T,r,sc,cam,box:new T.BoxGeometry(1,1,1),sh,lathe,capG:cap,labG:lab,cyl,emp:new T.CircleGeometry(.028,12),mk,ol,ob,grp:null,badges:null,key:'',sid:null,its:[],room:null,bmap:[],emap:[],C:{th:-.55,ph:1.05,rad:6,tgt:new T.Vector3()},anim:null,raf:0,rc:new T.Raycaster(),hoverT:0};
  ctl3();new ResizeObserver(size3).observe($('#s3d'));size3();return true}
function size3(){if(!G)return;const h=$('#s3d'),w=h.clientWidth,ht=h.clientHeight;if(!w||!ht)return;G.r.setSize(w,ht,false);G.cam.aspect=w/ht;G.cam.updateProjectionMatrix();req3()}
function req3(){if(G&&!G.raf)G.raf=requestAnimationFrame(()=>{G.raf=0;const a=G.anim;if(a){const k=Math.min(1,(performance.now()-a.t0)/700),e=k<.5?2*k*k:1-(-2*k+2)**2/2;G.C.tgt.lerpVectors(a.f,a.t,e);G.C.rad=a.fr+(a.tr-a.fr)*e;G.C.th=a.fth+(a.tth-a.fth)*e;G.C.ph=a.fph+(a.tph-a.fph)*e;if(k>=1)G.anim=null}cam3(true);pills3();G.r.render(G.sc,G.cam);if(G.anim)req3()})}
function cam3(noReq){const{C,cam}=G;cam.position.set(C.tgt.x+C.rad*Math.sin(C.ph)*Math.sin(C.th),C.tgt.y+C.rad*Math.cos(C.ph),C.tgt.z+C.rad*Math.sin(C.ph)*Math.cos(C.th));cam.lookAt(C.tgt);if(!noReq)req3()}
function go3(t,rad,th,ph,now){const C=G.C;if(now){C.tgt.copy(t);C.rad=rad;C.th=th;C.ph=ph;G.anim=null;cam3();return}
  let tth=th;while(tth-C.th>Math.PI)tth-=2*Math.PI;while(C.th-tth>Math.PI)tth+=2*Math.PI;
  G.anim={f:C.tgt.clone(),t,fr:C.rad,tr:rad,fth:C.th,tth,fph:C.ph,tph:ph,t0:performance.now()};req3()}
function lay3(s){
  const T=G.T,its=s.zones.map(z=>({z,...zdims(z)}));
  if(s.kind==='fridge'){let y=.16;const mw=Math.max(...its.map(i=>i.w)),cd=Math.max(.5,...its.map(i=>i.d+.08));[...its].reverse().forEach(it=>{it.y=y;it.mat=new T.Matrix4().setPosition(-it.w/2,y,cd/2-.04);y+=it.h+.05});
    return{its,room:{x0:-1.4,x1:1.4,z0:Math.min(-.35,-cd/2-.1),z1:1.8,H:Math.max(2.4,y+.5),cab:{w:mw+.14,h:y+.06,d:cd}}}}
  ensurePlan(s);const done=[];
  its.forEach(it=>{const R=roomOf(s,it.z),p=it.z.pl,a=p.a*DEG,c=Math.cos(a),sn=Math.sin(a),lx=it.w/2,lz=-it.d/2;let y=0;
    if(it.z.type==='case'&&!it.z.loose){const f=foot(it.z);done.forEach(o=>{if(o.z.type==='case'&&!o.z.loose&&o.z.room===it.z.room&&ovl(f,foot(o.z)))y=Math.max(y,o.y+o.h)})}
    it.y=y;it.mat=new T.Matrix4().makeRotationY(a).setPosition(R.x+p.x-(lx*c+lz*sn),y,R.z+p.z-(-lx*sn+lz*c));done.push(it)});
  const B=floorBox(s),H=Math.max(2.4,...its.map(i=>i.y+i.h+.5));
  return{its,room:{...B,H,rooms:s.rooms.map(R=>({name:R.name,x0:R.x-R.w/2,x1:R.x+R.w/2,z0:R.z-R.d/2,z1:R.z+R.d/2}))}}}
function slotLocal(it,i,o){
  const z=it.z;slotLocal.rev=false; // rev: a turned bottle (neck to the glass), its base at o
  if(z.type==='bin'){const k=z.k||1,cu=Math.floor(i/k),r=Math.floor(cu/z.cols),c=cu%z.cols;let row=0,j=i%k;while(j>=(row%2?2:3)){j-=row%2?2:3;row++}
    const x=.02+c*BW+(BW-.02)/2+(j-((row%2?2:3)-1)/2)*.078;
    return o.set(x,.02+(z.rows-1-r)*it.rh+.012+.039+row*.066,0)}
  const k=z.k||1,cu=Math.floor(i/k),r=Math.floor(cu/z.cols),c=cu%z.cols;if(k===1)return o.set(M+(c+.5)*it.cw,it.h-M-(r+.5)*it.rh,0);
  if(z.type==='shelf'){const j=i%k;if(z.stag){const rv=j%2;slotLocal.rev=!!rv;return o.set(M+(c+.5+(rv?.5:0))*it.cw,it.h-M-(r+.5)*it.rh,-Math.floor((j+1)/2)*NEST)}return o.set(M+(c+.5)*it.cw,it.h-M-(r+.5)*it.rh,-j*BL)}
  const ho=holeOf(z),j=i%k,per=ho.a*ho.h,ly=Math.floor(j/per),rm=j%per,row=Math.floor(rm/ho.a),col=rm%ho.a;
  return o.set(M+c*it.cw+(it.cw-ho.a*HP)/2+(col+.5)*HP,it.h-M-(r+1)*it.rh+.015+(row+.5)*HP,-ly*.3)}
function cellTop(it,cu,o){const z=it.z,r=Math.floor(cu/z.cols),c=cu%z.cols;return z.type==='bin'?o.set(.02+c*BW+BW/2,.02+(z.rows-r)*it.rh-.04,.03):o.set(M+c*it.cw+it.cw/2,it.h-M-r*it.rh-.035,.03)}
function textTex(t,font,fg,bg,w=512,h=96){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.font=font;const fw=x.measureText(t).width;if(fw>w-16)x.font=font.replace(/(\d+)px/,(_,n)=>Math.floor(n*(w-16)/fw)+'px');x.textAlign='center';x.textBaseline='middle';if(bg){x.lineWidth=10;x.strokeStyle=bg;x.strokeText(t,w/2,h/2)}x.fillStyle=fg;x.fillText(t,w/2,h/2);return new G.T.CanvasTexture(c)}
// a name tag for the 3D view: drawn at twice the size it shows, kept the same size on screen (pills3, each frame)
const PILL_W=640,PILL_H=180,PILL_PX=34;
function pillTex(a,b,hot){const c=document.createElement('canvas');c.width=PILL_W;c.height=PILL_H;const x=c.getContext('2d'),r=44,W=PILL_W-4,H=PILL_H-4;
  x.beginPath();x.moveTo(r+2,2);x.arcTo(W,2,W,H,r);x.arcTo(W,H,2,H,r);x.arcTo(2,H,2,2,r);x.arcTo(2,2,W,2,r);x.closePath();
  x.fillStyle=hot?'rgba(232,174,48,.97)':'rgba(30,22,25,.9)';x.fill();x.lineWidth=3;x.strokeStyle=hot?'rgba(90,60,10,.5)':'rgba(255,255,255,.22)';x.stroke();
  x.textAlign='center';x.textBaseline='middle';x.fillStyle=hot?'#22170c':'#fff';x.font='600 62px Georgia, serif';let t=a;while(x.measureText(t).width>PILL_W-60&&t.length>4)t=t.slice(0,-2);if(t!==a)t=t.slice(0,-1)+'…';x.fillText(t,PILL_W/2,68);
  x.font='500 44px system-ui, sans-serif';x.fillStyle=hot?'#3a2810':'#e8d9c4';x.fillText(b,PILL_W/2,134);const tx=new G.T.CanvasTexture(c);tx.anisotropy=4;return tx}
// the tags keep PILL_PX tall whatever the zoom, and one that would cover a nearer (or lit-up) one waits until there's room
function pills3(){const el=G.r.domElement,Hc=el.clientHeight,Wc=el.clientWidth;if(!Hc)return;const P11=G.cam.projectionMatrix.elements[5],sy=PILL_PX/(P11*Hc/2),sx=sy*PILL_W/PILL_H,pw=PILL_PX*PILL_W/PILL_H;
  const v=new G.T.Vector3(),all=[];G.sc.traverse(o=>{if(o.isSprite&&o.userData.pill){o.scale.set(sx,sy,1);v.copy(o.position);o.parent.localToWorld(v);const d=v.distanceTo(G.cam.position);v.project(G.cam);
    all.push({o,d,hot:o.userData.hot,x:(v.x+1)/2*Wc,y:(1-v.y)/2*Hc,behind:v.z>1})}});
  all.sort((a,b)=>(b.hot-a.hot)||a.d-b.d);const put=[];
  all.forEach(p=>{const r={x0:p.x-pw/2-3,x1:p.x+pw/2+3,y0:p.y-PILL_PX-3,y1:p.y+3};p.o.visible=!p.behind&&!put.some(q=>r.x0<q.x1&&r.x1>q.x0&&r.y0<q.y1&&r.y1>q.y0);if(p.o.visible)put.push(r)})}
// faint wood grain for every board (the board's own colour shows through; dark parts barely change)
function grainTex(){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);
  let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<46;i++){const y0=r()*128,a=2+r()*5,f=.02+r()*.05,l=200+Math.floor(r()*45);x.strokeStyle=`rgba(${l-20},${l-30},${l-45},${.35+r()*.4})`;x.lineWidth=.6+r()*1.6;x.beginPath();
    for(let X=0;X<=128;X+=4){const Y=y0+Math.sin(X*f+i)*a;X?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()}
  const t=new G.T.CanvasTexture(c);t.wrapS=t.wrapT=G.T.RepeatWrapping;return t}
function floorTex(dark){const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');
  for(let i=0;i<8;i++){const l=dark?40+((i*37)%9):150+((i*53)%22);x.fillStyle=`rgb(${l+28},${l+12},${l-4})`;x.fillRect(0,i*32,256,32);x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,i*32,256,2);const o=(i*97)%256;x.fillRect(o,i*32,2,32)}
  const t=new G.T.CanvasTexture(c);t.wrapS=t.wrapT=G.T.RepeatWrapping;return t}
function tileTex(dark){const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.fillStyle=dark?'#3a3a3e':'#bdb6ad';x.fillRect(0,0,256,256);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){const l=dark?52+((i*3+j*5)%3)*4:196+((i*7+j*3)%4)*6;x.fillStyle=`rgb(${l},${l-3},${l-8})`;x.fillRect(i*128+3,j*128+3,122,122)}
  const t=new G.T.CanvasTexture(c);t.wrapS=t.wrapT=G.T.RepeatWrapping;return t}
const wallMode=s=>UI.walls||(roomsOf(s).length>1?'low':'up');
function build3(s){
  const wb=R.querySelector('#s3d [data-act=walls]');if(wb){wb.hidden=s.kind==='fridge';wb.textContent=wallMode(s)==='up'?_t('Low walls'):_t('Full walls')}
  const key=s.id+'|'+JSON.stringify(s.rooms||s.room||0)+'|'+wallMode(s)+'|'+s.zones.map(z=>z.id+':'+z.rows+'x'+z.cols+'x'+(z.k||1)+'x'+z.slots.length+(z.closed?'c':'')+z.name+(z.pl?z.pl.x+','+z.pl.z+','+z.pl.a:'')).join(',')+'|'+guests(s).map(g=>g.id+':'+g.room+':'+g.pl.x+','+g.pl.z+','+g.pl.a+':'+g.fs.zones.map(z=>z.rows+'x'+z.cols+'x'+(z.k||1)+(z.stag?'s':'')).join('/')).join(',');if(G.key===key)return;G.key=key;
  const T=G.T;if(G.grp){G.sc.remove(G.grp);G.grp.traverse(o=>{if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}})}
  const grp=new T.Group();G.grp=grp;G.sc.add(grp);const{its,room}=lay3(s);G.its=its;G.room=room;
  const cs=getComputedStyle(document.body),bgc=new T.Color(cs.backgroundColor),dark=bgc.r+bgc.g+bgc.b<1.2;G.sc.background=bgc;
  const B=[],BW3=[],SH=[],v=new T.Vector3(),q=new T.Quaternion(),sv=new T.Vector3(),m=new T.Matrix4();
  const addW=(cx,cy,cz,w,h,d,c)=>{BW3.push([new T.Matrix4().compose(v.set(cx,cy,cz),q,sv.set(w,h,d)),c])};
  const addL=(it,cx,cy,cz,w,h,d,c)=>{B.push([new T.Matrix4().multiplyMatrices(it.mat,m.compose(v.set(cx,cy,cz),q,sv.set(w,h,d))),c])};
  const{H}=room,wc=dark?0x4a3e40:0xe9e2da,sk=dark?0x1c1618:0xcfc4b6;
  const wmode=wallMode(s),up=wmode==='up',LOW=.45;
  if(room.cab){const{x0,x1,z0,z1}=room;addW((x0+x1)/2,-.02,(z0+z1)/2,x1-x0+.2,.04,z1-z0+.2,dark?0x241c1e:0xa98a6a);
    const wall=(w,cx,cz,ry,c)=>{const p=new T.Mesh(new T.PlaneGeometry(w,H),new T.MeshLambertMaterial({color:c}));p.position.set(cx,H/2,cz);p.rotation.y=ry;grp.add(p)};
    wall(x1-x0,(x0+x1)/2,z0,0,dark?0x423739:0xe1d9cf);wall(z1-z0,x0,(z0+z1)/2,Math.PI/2,wc);wall(z1-z0,x1,(z0+z1)/2,-Math.PI/2,wc)}
  else{
    s.rooms.forEach(R=>{const hall=isHall(R),fl=new T.Mesh(new T.PlaneGeometry(R.w,R.d),new T.MeshLambertMaterial({map:hall?tileTex(dark):floorTex(dark)}));fl.rotation.x=-Math.PI/2;fl.position.set(R.x,0,R.z);fl.material.map.repeat.set(R.w/(hall?1.2:1.6),R.d/(hall?1.2:1.6));grp.add(fl);
      if(s.rooms.length>1){const sp=new T.Sprite(new T.SpriteMaterial({map:pillTex(R.name,`${mStr(R.w)} × ${mStr(R.d)} m`,false),depthWrite:false,sizeAttenuation:false}));sp.userData.pill=true;sp.center.set(.5,0);sp.position.set(R.x,(up?H:LOW)+.05,hall?R.z:R.z-R.d/2);grp.add(sp)}});
    const wtop=dark?0x5a4d4f:0xcfc4b6,full=g=>up&&!g.inner&&g.side!=='f';
    wallSegs(s).forEach(g=>{const len=g.p1-g.p0,mid=(g.p0+g.p1)/2,t=WT/2,off=g.line+g.sgn*t/2;
      if(full(g)){const p=new T.Mesh(new T.PlaneGeometry(len+(g.h?2*t:0),H),new T.MeshLambertMaterial({color:g.side==='b'?(dark?0x423739:0xe1d9cf):wc}));p.position.set(g.h?mid:g.line,H/2,g.h?g.line:mid);p.rotation.y=g.side==='b'?0:g.side==='l'?Math.PI/2:-Math.PI/2;grp.add(p);
        addW(g.h?mid:off,H,g.h?off:mid,g.h?len+2*t:t,.02,g.h?t:len,wtop)}
      else addW(g.h?mid:off,LOW/2,g.h?off:mid,g.h?len+2*t:t,LOW,g.h?t:len,wc)});
    s.rooms.forEach(R=>(R.doors||[]).forEach(D=>{const{w,t}=doorSpan(R,D),hz=D.wall==='f'||D.wall==='b',
        O={f:[R.x+t,R.z+R.d/2],b:[R.x+t,R.z-R.d/2],l:[R.x-R.w/2,R.z+t],r:[R.x+R.w/2,R.z+t]}[D.wall],
        a={f:[1,0],b:[-1,0],l:[0,1],r:[0,-1]}[D.wall],n={f:[0,-1],b:[0,1],l:[1,0],r:[-1,0]}[D.wall],hx=D.flip?w/2:-w/2;
      const seg=wallSegs(s).find(g=>g.R===R&&g.side===D.wall),isFull=seg?full(seg):up&&D.wall!=='f',lh=isFull?2.05:LOW;
      if(isFull&&H>2.1){const p=new T.Mesh(new T.PlaneGeometry(w,H-2.05),new T.MeshLambertMaterial({color:wc}));p.position.set(O[0],(H+2.05)/2,O[1]);p.rotation.y=D.wall==='b'?0:D.wall==='l'?Math.PI/2:D.wall==='r'?-Math.PI/2:Math.PI;grp.add(p)}
      const Px=O[0]+a[0]*hx,Pz=O[1]+a[1]*hx,cx=Px+n[0]*w/2-a[0]*Math.sign(hx)*.025,cz=Pz+n[1]*w/2-a[1]*Math.sign(hx)*.025,lt=Math.min(2,lh-.03);
      addW(cx,lt/2,cz,n[0]?w:.04,lt,n[0]?.04:w,dark?0x6b4a33:0x9b7148);
      addW(O[0],.004,O[1],hz?w:WT,.008,hz?WT:w,dark?0x4a3f3a:0xb9ab9c)}))}
  its.forEach(it=>{if(it.z.loose)return;const{w,h,d}=it,t=.02,k=it.z.type,
    fc=k==='shelf'?0x2b2427:k==='case'?0xa77a42:k==='bin'?0x2c2b2e:0x8b6231,sc2=k==='case'?0xc99c5e:k==='bin'?0x3a393d:0xbc8d50,bc=k==='shelf'?0x141a1e:k==='case'?0x8b6231:k==='bin'?0x1d1c1f:0x2a1c14;
    addL(it,w/2,h/2,-d+.005,w,h,.01,bc);addL(it,t/2,h/2,-d/2,t,h,d,fc);addL(it,w-t/2,h/2,-d/2,t,h,d,fc);addL(it,w/2,t/2,-d/2,w,t,d,fc);
    if(k!=='case')addL(it,w/2,h-t/2,-d/2,w,t,d,fc);
    // furniture details: a plinth set back under a rack or bin cabinet and a moulding on top; a fridge shelf's wooden front
    if((k==='grid'||k==='bin')&&!room.cab){addL(it,w/2,h+.011,-d/2+.004,w+.024,.022,d+.016,fc);addL(it,w/2,h+.025,-d/2+.008,w+.012,.008,d+.006,sc2);addL(it,w/2,.03,.008,w-.02,.06,.016,bc)}
    if(k==='case'&&!it.z.loose){[t/2,w-t/2].forEach(x=>{addL(it,x+(x<w/2?-.008:.008),h/2,-.03,.016,h,.03,0x8b6231);addL(it,x+(x<w/2?-.008:.008),h/2,-d+.03,.016,h,.03,0x8b6231);addL(it,x+(x<w/2?-.0105:.0105),h*.72,-d/2,.004,.03,.09,0x3a2414)})}
    if(k==='grid'){const th=(it.z.k||1)>1?.02:.006;for(let r=1;r<it.z.rows;r++)addL(it,w/2,h-M-r*it.rh,-d/2,w-2*t,th,d,sc2);for(let c=1;c<it.z.cols;c++)addL(it,M+c*it.cw,h/2,-d/2,th,h-2*t,d,sc2)}
    if(k==='shelf')for(let r=1;r<=it.z.rows;r++){addL(it,w/2,h-M-r*it.rh+.008,-d/2,w-2*t,.012,d*.9,0xb88a52);addL(it,w/2,h-M-r*it.rh+.01,-.011,w-2*t,.026,.022,0xd6a86c)}
    if(k==='case'){addL(it,w/2,.035,-.01,w,.07,.02,fc);if(it.z.closed){addL(it,w/2,h/2,-.01,w,h,.02,0xb48548);addL(it,w/2,h+.008,-d/2,w+.01,.016,d+.01,0xc0915a)}}
    if(k==='bin'){for(let r=1;r<it.z.rows;r++)addL(it,w/2,.02+r*it.rh,-d/2,w-2*t,.016,d,sc2);for(let c=1;c<it.z.cols;c++)addL(it,.02+c*BW,h/2,-d/2,.016,h-2*t,d,sc2)}
    if(it.y<.01&&!room.cab)SH.push(new T.Matrix4().multiplyMatrices(it.mat,m.compose(v.set(w/2,.003,-d/2),q,sv.set(w+.16,1,d+.16))))});
  // a wine fridge, its front at local z=0: dark cabinet, a frame round the glass door, a warm LED strip inside, a small display,
  // a vent grille in the kick plate, a steel handle on two standoffs and four feet
  const LED=[],fridge3=(mat,w,h,d,op)=>{const it={mat},k=0x2b2427,fr=0x1b1719,st=0xc9ccd1;
    addL(it,w/2,h/2,-d+.01,w,h,.02,0x3a3638);addL(it,.025,h/2,-d/2,.05,h,d,k);addL(it,w-.025,h/2,-d/2,.05,h,d,k);addL(it,w/2,h-.025,-d/2,w,.05,d,k);addL(it,w/2,.08,-d/2,w,.16,d,0x1e191b);
    addL(it,w/2,h-.035,.012,w,.07,.024,fr);addL(it,w/2,.175,.012,w,.03,.024,fr);addL(it,.025,h/2+.08,.012,.05,h-.16,.024,fr);addL(it,w-.025,h/2+.08,.012,.05,h-.16,.024,fr);
    for(let i=0;i<5;i++)addL(it,w/2,.04+i*.022,.004,w-.12,.008,.01,0x0b0a0b);
    addL(it,w/2,h-.035,.026,.11,.032,.004,0x0d1014);LED.push([it.mat,w/2,h-.035,.029,.05,.012,.002,0x9fd8ff]);
    LED.push([it.mat,w/2,h-.085,-.06,w-.14,.008,.012,0xfff1d6]);
    [h*.42,h*.72].forEach(y=>addL(it,w-.09,y,.035,.018,.018,.022,st));addL(it,w-.09,h*.57,.05,.022,h*.36,.022,st);
    [[.05,-.05],[w-.05,-.05],[.05,-d+.05],[w-.05,-d+.05]].forEach(([x,z])=>addL(it,x,.008,z,.04,.016,.04,0x111111));
    const gl=new T.Mesh(new T.PlaneGeometry(w-.1,h-.26),new T.MeshPhongMaterial({color:0xa9cddf,transparent:true,opacity:op,depthWrite:false,shininess:120,specular:0xffffff}));gl.applyMatrix4(new T.Matrix4().multiplyMatrices(mat,new T.Matrix4().makeTranslation(w/2,(h+.12)/2,.006)));grp.add(gl)};
  // a fridge that stands in this room: its cabinet, glass door and handle (its shelves are on its own tab)
  G.gits=[];G.gcab=[];
  if(!room.cab)guests(s).forEach(g=>{const{w,h,d}=zdims(g),Rm=roomOf(s,g),p=g.pl,a=p.a*DEG,c=Math.cos(a),sn=Math.sin(a),lx=w/2,lz=-d/2,k=0x2b2427,
      it={mat:new T.Matrix4().makeRotationY(a).setPosition(Rm.x+p.x-(lx*c+lz*sn),0,Rm.z+p.z-(-lx*sn+lz*c))};
    // its shelves stand inside as on its own tab (centred, .16 up, fronts .04 behind the glass), so its bottles show through the door
    G.gcab.push({z:g,w,h,d,mat:it.mat});{const L3=lay3(g.fs),off=new T.Matrix4().makeTranslation(w/2,0,-L3.room.cab.d/2);L3.its.forEach(fi=>{fi.mat=new T.Matrix4().multiplyMatrices(it.mat,off).multiply(fi.mat);fi.cab=g.id;G.gits.push(fi)})}
    fridge3(it.mat,w,h,d,.22);
    SH.push(new T.Matrix4().multiplyMatrices(it.mat,m.compose(v.set(w/2,.003,-d/2),q,sv.set(w+.16,1,d+.16))))});
  if(room.cab){const c=room.cab;fridge3(new T.Matrix4().makeTranslation(-c.w/2,0,c.d/2),c.w,c.h,c.d,.12)}
  const col=new T.Color(),wood=new T.InstancedMesh(G.box,new T.MeshPhongMaterial({color:0xffffff,map:grainTex(),shininess:14,specular:0x1a1612}),B.length);
  if(LED.length){const led=new T.InstancedMesh(G.box,new T.MeshBasicMaterial({color:0xffffff}),LED.length);LED.forEach(([mt,x,y,z,w,h,d,c],i)=>{led.setMatrixAt(i,new T.Matrix4().multiplyMatrices(mt,m.compose(v.set(x,y,z),q,sv.set(w,h,d))));led.setColorAt(i,col.setHex(c))});led.frustumCulled=false;grp.add(led)}
  B.forEach(([mm,c],i)=>{wood.setMatrixAt(i,mm);wood.setColorAt(i,col.setHex(c))});wood.frustumCulled=false;grp.add(wood);
  // walls, floors' edges and doors: plain paint, no grain
  if(BW3.length){const wl=new T.InstancedMesh(G.box,new T.MeshLambertMaterial({color:0xffffff}),BW3.length);BW3.forEach(([mm,c],i)=>{wl.setMatrixAt(i,mm);wl.setColorAt(i,col.setHex(c))});wl.frustumCulled=false;grp.add(wl)}
  if(SH.length){const shm=new T.InstancedMesh(G.sh,new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:dark?.35:.16,depthWrite:false}),SH.length);SH.forEach((mm,i)=>shm.setMatrixAt(i,mm));shm.frustumCulled=false;shm.renderOrder=-1;grp.add(shm)}
  // invisible proxies: clicking a rack or box anywhere selects that section
  G.pits=[...its,...G.gcab];G.prox=new T.InstancedMesh(G.box,new T.MeshBasicMaterial(),G.pits.length);G.pits.forEach((it,i)=>G.prox.setMatrixAt(i,new T.Matrix4().multiplyMatrices(it.mat,m.compose(v.set(it.w/2,it.h/2,-it.d/2),q,sv.set(it.w,it.h+.02,it.d)))));G.prox.visible=false;grp.add(G.prox);
  const n=Math.max(1,cap(s)+G.gits.reduce((a,it)=>a+it.z.slots.length,0));
  G.bott=new T.InstancedMesh(n>8000?G.cyl:G.lathe,new T.MeshPhongMaterial({color:0xffffff,shininess:110,specular:0x6a6a6a}),n);G.bott.setColorAt(0,col.setHex(0xffffff));G.bott.frustumCulled=false;grp.add(G.bott);
  // up to 8,000 bottles each get a foil (the wine's colour, darker; gold for bubbles) and a paper label; past that, plain bottles
  G.cap=G.lab=null;if(n<=8000){G.cap=new T.InstancedMesh(G.capG,new T.MeshPhongMaterial({color:0xffffff,shininess:80,specular:0x777777}),n);G.cap.setColorAt(0,col.setHex(0xffffff));G.cap.frustumCulled=false;grp.add(G.cap);
    G.lab=new T.InstancedMesh(G.labG,new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),n);G.lab.setColorAt(0,col.setHex(0xffffff));G.lab.frustumCulled=false;grp.add(G.lab)}
  G.empt=new T.InstancedMesh(G.emp,new T.MeshLambertMaterial({color:0x3a2c24}),n);G.empt.frustumCulled=false;grp.add(G.empt);
  G.mark=new T.InstancedMesh(G.mk,new T.MeshLambertMaterial({color:0xe0a526,emissive:0x6a4a08}),its.length);G.mark.frustumCulled=false;grp.add(G.mark);
  its.filter(it=>it.z.type==='case'&&!it.z.loose).forEach(it=>{const pm=new T.Mesh(new T.PlaneGeometry(it.w*.9,.06),new T.MeshLambertMaterial({map:textTex(it.z.name.toUpperCase(),'bold 46px "Courier New", monospace','#5a3414',null,512,64),transparent:true}));
    pm.matrixAutoUpdate=false;pm.matrix.multiplyMatrices(it.mat,new T.Matrix4().makeTranslation(it.w/2,it.z.closed?it.h*.55:.035,.003));grp.add(pm)});
  G.badges=new T.Group();grp.add(G.badges);if(G.sid!==s.id){G.sid=s.id;view3('fit',true)}}
// a bottle's three parts at instance nb: the glass in the wine's colour, the foil darker (gold on bubbles), the label cream
function putB(nb,m,v,k){const col=putB.c||(putB.c=new G.T.Color()),h=col3(v,k),dim=isActive&&!hitSet.has(v);G.bott.setMatrixAt(nb,m);G.bott.setColorAt(nb,col.setHex(h));
  if(!G.cap)return;G.cap.setMatrixAt(nb,m);G.lab.setMatrixAt(nb,m);const w=S.wines[v];
  G.cap.setColorAt(nb,multi.has(k)?col.setHex(0xffe7a0):dim?col.setHex(0x3a3433):w&&w.s==='spark'?col.setHex(0xc9a227):col.setHex(h).multiplyScalar(.45));
  G.lab.setColorAt(nb,col.setHex(dim?0x6a625e:multi.has(k)?0xfff4cf:0xefe6d2))}
function col3(v,k){if(multi.has(k))return 0xffe7a0;if(moving&&moving.keys&&moving.keys.includes(k))return 0xbbbbbb;if(isActive&&!hitSet.has(v))return 0x4f4744;return parseInt(STY[S.wines[v].s][1].slice(1),16)}
function upd3(s){
  if(!G||!G.bott)return;build3(s);const T=G.T,m=new T.Matrix4(),lv=new T.Vector3(),col=new T.Color();let nb=0,ne=0;G.bmap=[];G.emap=[];
  G.badges.children.forEach(b=>{b.material.map.dispose();b.material.dispose()});G.badges.clear();
  const sel=[...multi].map(pk),selZ=zsel||(sel[0]&&sel[0][0])||(emptySel&&emptySel.z),labels=s.kind!=='fridge'&&G.its.length<=80;
  G.its.forEach((it,ii)=>{const z=it.z,k=z.k||1,shut=z.type==='case'&&z.closed;let h=0;
    const pe=peel[z.id]||0,per=layered(z)?(z.type==='shelf'?1:holeOf(z).a*holeOf(z).h):Infinity;for(let i=0;i<z.slots.length;i++){const v=z.slots[i];if(v&&isActive&&hitSet.has(v))h++;if(shut)continue;if(pe&&Math.floor((i%(z.k||1))/per)<pe||pe&&per===Infinity)continue;slotLocal(it,i,lv);
      if(v){const kk=kz(z.id,i);if(multi.has(kk))lv.z+=.12;m.makeRotationY(slotLocal.rev?Math.PI:0).setPosition(lv.x,lv.y,lv.z).premultiply(it.mat);putB(nb,m,v,kk);G.bmap[nb++]=[z.id,i]}
      else{if(holey(z)&&i%k!==0&&!z.slots[i-1])continue;m.makeTranslation(lv.x,lv.y,-.12).premultiply(it.mat);G.empt.setMatrixAt(ne,m);G.emap[ne++]=[z.id,i]}}
    if(holey(z)&&z.cols*z.rows<=64)for(let cu=0;cu<z.rows*z.cols;cu++){let n=0;for(let j=0;j<k;j++)if(z.slots[cu*k+j])n++;if(!n)continue;
      const sp=new T.Sprite(new T.SpriteMaterial({map:textTex(k>9?`${n}/${k}`:String(n),'bold 54px system-ui, sans-serif','#fff','#2a2126',128,72),depthWrite:false}));sp.scale.set(k>9?.13:.09,.05,1);
      sp.position.copy(cellTop(it,cu,lv).applyMatrix4(it.mat));G.badges.add(sp)}
    if(labels&&!G.its.some(o=>o!==it&&o.z.type==='case'&&it.z.type==='case'&&o.y>it.y&&ovl(foot(o.z),foot(it.z)))){
      const n=used(z),val=zval(z),sp=new T.Sprite(new T.SpriteMaterial({map:pillTex(z.name,`${fmt(n)}/${fmt(z.slots.length)}${val?' · '+krS(val):''}`,h>0||selZ===z.id),depthWrite:false,depthTest:false,sizeAttenuation:false}));
      sp.renderOrder=5;sp.userData.pill=true;sp.userData.hot=h>0||selZ===z.id;sp.position.copy(lv.set(it.w/2,it.h+.12,-it.d/2).applyMatrix4(it.mat));sp.center.set(.5,0);G.badges.add(sp)}
    if(h)m.makeTranslation(it.w/2,it.h+(labels?.62:.45),-it.d/2).premultiply(it.mat);else m.makeScale(0,0,0);G.mark.setMatrixAt(ii,m)});
  // a fridge standing in the room carries its count like the racks, so its back rows need no counting through the glass
  if(labels)G.gcab.forEach(g=>{const z=g.z,n=used(z),val=zval(z),hot=isActive&&z.slots.some(v=>v&&hitSet.has(v))||selZ===z.id,sp=new T.Sprite(new T.SpriteMaterial({map:pillTex(z.name,`${fmt(n)}/${fmt(z.slots.length)}${val?' · '+krS(val):''}`,hot),depthWrite:false,depthTest:false,sizeAttenuation:false}));
    sp.renderOrder=5;sp.userData.pill=true;sp.userData.hot=hot;sp.position.copy(lv.set(g.w/2,g.h+.12,-g.d/2).applyMatrix4(g.mat));sp.center.set(.5,0);G.badges.add(sp)});
  G.gits.forEach(it=>it.z.slots.forEach((v,i)=>{if(!v)return;slotLocal(it,i,lv);m.makeRotationY(slotLocal.rev?Math.PI:0).setPosition(lv.x,lv.y,lv.z).premultiply(it.mat);putB(nb,m,v,kz(it.z.id,i));G.bmap[nb++]={zone:it.cab}}));
  G.bott.count=nb;G.empt.count=ne;if(G.cap){for(const x of[G.cap,G.lab]){x.count=nb;x.instanceMatrix.needsUpdate=true;if(x.instanceColor)x.instanceColor.needsUpdate=true}}G.bott.instanceMatrix.needsUpdate=true;if(G.bott.instanceColor)G.bott.instanceColor.needsUpdate=true;G.empt.instanceMatrix.needsUpdate=true;G.mark.instanceMatrix.needsUpdate=true;
  const it=selZ&&G.pits.find(x=>x.z.id===selZ);G.ol.visible=G.ob.visible=!!it;
  if(it){const bm=new T.Matrix4().compose(lv.set(it.w/2,it.h/2,-it.d/2),new T.Quaternion(),new T.Vector3(it.w+.05,it.h+.05,it.d+.05)).premultiply(it.mat);G.ol.matrix.copy(bm);G.ob.matrix.copy(bm)}
  req3()}
function view3(kind,now){
  if(!G||!G.room)return;const T=G.T,{x0,x1,z0,z1,H}=G.room,cx=(x0+x1)/2,cz=(z0+z1)/2,span=Math.max(x1-x0,z1-z0);
  if(G.room.cab){const c=G.room.cab;return go3(new T.Vector3(0,c.h*.5,0),c.h*1.55+.6,kind==='top'?0:-.45,kind==='top'?.3:1.32,now)}
  if(kind==='door'){const s=cur(),R=(s.rooms||[]).find(r=>!isHall(r)&&(r.doors||[]).length),D=R&&R.doors[0];
    if(D){const{t}=doorSpan(R,D),P={f:[R.x+t,R.z+R.d/2],b:[R.x+t,R.z-R.d/2],l:[R.x-R.w/2,R.z+t],r:[R.x+R.w/2,R.z+t]}[D.wall],n={f:[0,-1],b:[0,1],l:[1,0],r:[-1,0]}[D.wall],dep=(n[0]?R.w:R.d)*.5;
      return go3(new T.Vector3(P[0]+n[0]*dep,.95,P[1]+n[1]*dep),dep+1.1,{f:0,b:Math.PI,l:-Math.PI/2,r:Math.PI/2}[D.wall],1.32,now)}
    go3(new T.Vector3(cx,.95,cz-.2),(z1-z0)*.62+1.1,0,1.32,now)}
  else if(kind==='top')go3(new T.Vector3(cx,0,cz),span*1.25+1,0,.06,now);
  else go3(new T.Vector3(cx,H*.3,cz),span*1.15+1.4,-.6,.95,now)}
function fly3(zid,i){if(!G||!G.its.length||!G.bott)return setTimeout(()=>fly3(zid,i),400);const it=(G.pits||G.its).find(x=>x.z.id===zid);if(!it)return;const T=G.T,p=new T.Vector3();
  if(i!=null)slotLocal(it,i,p);else p.set(it.w/2,it.h/2,0);p.applyMatrix4(it.mat);
  const a=Math.atan2(it.mat.elements[8],it.mat.elements[10]);go3(p,i!=null?1.1:Math.max(it.w,it.h)*1.5+.8,a,i!=null?1.35:1.15)}
function ray3(e){const el=G.r.domElement,b=el.getBoundingClientRect(),v=new G.T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);G.rc.setFromCamera(v,G.cam);
  const hs=G.rc.intersectObjects([G.bott,G.empt,G.prox],false).filter(h=>h.instanceId!=null);if(!hs.length)return null;
  const bh=hs.find(h=>h.object!==G.prox),ph=hs.find(h=>h.object===G.prox);
  if(bh&&(!ph||bh.distance<=ph.distance+.5))return(bh.object===G.bott?G.bmap:G.emap)[bh.instanceId];
  return{zone:G.pits[ph.instanceId].z.id}}
function ctl3(){
  const el=G.r.domElement,pts=new Map(),C=G.C;let moved=0,pinch=0;el.style.touchAction='none';
  const dist=()=>{const a=[...pts.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};
  el.addEventListener('contextmenu',e=>e.preventDefault());
  // fingers work as in a map app: one drags the floor (the spot under it stays under it), two pinch to zoom,
  // twist to turn and slide up or down together to tilt. A mouse or pen orbits (right button or Shift pans)
  const T=G.T,fl=new T.Plane(new T.Vector3(0,1,0),0),ndc=new T.Vector2(),h0=new T.Vector3(),h1=new T.Vector3();
  const floorAt=(x,y,o)=>{const b=el.getBoundingClientRect();ndc.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);G.rc.setFromCamera(ndc,G.cam);return G.rc.ray.intersectPlane(fl,o)};
  const two=()=>{const[a,b]=[...pts.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x)}};let g2=null;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,t:e.pointerType==='touch'});moved=0;G.anim=null;if(pts.size===2){pinch=dist();g2=two()}});
  el.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){hover3(e);return}const dx=e.clientX-p.x,dy=e.clientY-p.y,px=p.x,py=p.y;moved+=Math.abs(dx)+Math.abs(dy);p.x=e.clientX;p.y=e.clientY;
    if(p.t){if(pts.size===1){if(floorAt(px,py,h0)&&floorAt(p.x,p.y,h1)){h0.sub(h1);const mx=C.rad*.5;if(h0.length()>mx)h0.setLength(mx);h0.y=0;C.tgt.add(h0)}}
      else if(pts.size===2&&g2){const n=two();let da=n.a-g2.a;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;
        if(n.d>0)C.rad=Math.max(.3,Math.min(500,C.rad*g2.d/n.d));C.th+=da;C.ph=Math.max(.05,Math.min(1.55,C.ph-(n.y-g2.y)*.006));g2=n}
      cam3();return}
    if(pts.size===1){if(p.b===2||e.shiftKey){const k=C.rad*.0017,rt=new G.T.Vector3(Math.cos(C.th),0,-Math.sin(C.th)),fw=new G.T.Vector3(-Math.sin(C.th),0,-Math.cos(C.th));C.tgt.addScaledVector(rt,-dx*k);C.tgt.y+=dy*k*Math.sin(C.ph);C.tgt.addScaledVector(fw,dy*k*Math.cos(C.ph))}
      else{C.th-=dx*.006;C.ph=Math.max(.05,Math.min(1.55,C.ph-dy*.006))}}
    else if(pts.size===2){const d=dist();if(pinch)C.rad=Math.max(.3,Math.min(500,C.rad*pinch/d));pinch=d}
    cam3()});
  const up=e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);if(pts.size<2){pinch=0;g2=null}if(!(p&&e.type==='pointerup'&&moved<6&&!pts.size))return;const h=ray3(e);
    if(h&&h.zone){if(moving&&moving.keys){const k=moving.keys;moving=null;moveKeys(k,h.zone,firstFree(h.zone));return}multi.clear();emptySel=null;boxForm=false;zsel=h.zone;render();return}
    if(h){if(big(cur()))oz[cur().id]=h[0];const plain=!(e.ctrlKey||e.metaKey||e.shiftKey||selMode||moving);select(h[0],h[1],e);if(plain&&zmap.get(h[0]).z.slots[h[1]])fly3(h[0],h[1])}
    else if(!moving){multi.clear();emptySel=null;zsel=null;render()}};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('pointerleave',()=>{$('#s3d .tip').hidden=true});
  el.addEventListener('wheel',e=>{e.preventDefault();G.anim=null;C.rad=Math.max(.3,Math.min(500,C.rad*Math.exp(e.deltaY*.0012)));cam3()},{passive:false})}
function hover3(e){const now=performance.now();if(now-G.hoverT<110)return;G.hoverT=now;const tip=$('#s3d .tip'),h=ray3(e);if(!h){tip.hidden=true;return}
  const b=$('#s3d').getBoundingClientRect();
  if(h.zone){const{z}=zmap.get(h.zone);tip.textContent=`${z.name}: ${_t('{0} of {1}',fmt(used(z)),fmt(z.slots.length))}${zval(z)?', '+kr(zval(z)):''}${z.closed?', '+_t('lid on'):''}`}
  else{const{z}=zmap.get(h[0]),v=z.slots[h[1]],w=v&&S.wines[v];tip.textContent=`${z.name} · ${pos(z,h[1])}: ${w?nm(w)+(w.price?', '+kr(w.price):''):_t('empty')}`}
  tip.hidden=false;tip.style.left=Math.min(e.clientX-b.left+14,b.width-270)+'px';tip.style.top=(e.clientY-b.top+14)+'px'}
function peelBtns(z){const deep=layered(z)?(z.type==='shelf'?z.k:holeOf(z).d):1,pe=peel[z.id]||0;
  return deep>1?`${pe<deep-1?`<button class="b sm" data-act="peel" data-z="${z.id}" data-v="1">${_t('Hide front layer')}</button>`:''}${pe?`<button class="b sm" data-act="peel" data-z="${z.id}" data-v="0">${_t('Show all {0} layers',deep)}</button>`:''}`
    :`<button class="b sm" data-act="peel" data-z="${z.id}" data-v="${pe?0:1}">${pe?_t('Show bottles'):_t('Hide bottles')}</button>`}
function sheet3(){
  const el=$('#s3d .sheet');if(UI.view!=='3d'||wiz||imp||boxForm||(!multi.size&&!emptySel&&!zsel)){el.hidden=true;return}el.hidden=false;
  if(multi.size===1){const[zid,i]=pk([...multi][0]),{s,z}=zmap.get(zid),w=S.wines[z.slots[i]];
    el.innerHTML=`<div class="sh1"><span class="bt st-${w.s}"><em>${label(w)}</em></span><div><b>${esc(w.p)}</b> ${esc(w.w)} ${esc(w.v)}${w.price?` <span class="m">· ${kr(w.price)}</span>`:''}${crumb(s,z,i)}</div><button class="x" data-act="close" aria-label="${_t('Close')}">×</button></div>
    <div class="acts"><button class="b pri sm" data-act="move">${_t('Move')}</button><button class="b sm" data-act="zoom3">${_t('Zoom to it')}</button><button class="b sm" data-act="out">${_t('Take out')}</button><button class="b sm" data-act="front">${_t('Front view')}</button></div>`;return}
  if(multi.size>1){el.innerHTML=`<div class="sh1 nob"><div><b>${_t('{0} selected',pl(multi.size,'bottle'))}</b><span class="m"> ${_t('Tap a bottle with Ctrl or Cmd, or turn on Select several, to add more.')}</span></div><button class="x" data-act="close" aria-label="${_t('Close')}">×</button></div><div class="acts"><button class="b pri sm" data-act="move">${_t('Move')}</button><button class="b sm" data-act="out">${_t('Take out')}</button><button class="b sm" data-act="front">${_t('Front view')}</button></div>`;return}
  if(zsel){const{s,z}=zmap.get(zsel),per=new Map();z.slots.forEach(v=>{if(v)per.set(v,(per.get(v)||0)+1)});const inside=[...per].sort((x,y)=>y[1]-x[1]).slice(0,3).map(([v,c])=>`${c} × ${esc(nm(S.wines[v]))}`).join('<br>')+(per.size>3?'<br>'+_t('and {0}',pl(per.size-3,'more wine')):'');
  el.innerHTML=`<div class="sh1 nob"><div><b>${esc(z.name)}</b> <span class="m">${(z.loose?_t('Loose bottles'):typeName[z.type])} · ${_t('{0} of {1}',fmt(used(z)),fmt(z.slots.length))}${zval(z)?' · '+kr(zval(z)):''}</span>${inside?`<p class="m" style="margin:4px 0 0">${inside}</p>`:''}</div><button class="x" data-act="close" aria-label="${_t('Close')}">×</button></div>
    <div class="acts">${z.type==='cab'?`<button class="b sm pri" data-act="tab" data-front="1" data-id="${z.fs.id}">${_t('Open {0}',esc(z.name))}</button><button class="b sm" data-act="zrot" data-z="${z.id}" data-v="90">⟲ ${_t('Turn')}</button><button class="b sm" data-act="zplan" data-z="${z.id}">${_t('Move in Plan')}</button></div>`:`${z.type==='case'&&!z.loose?`<button class="b sm pri" data-act="boxtoggle" data-z="${z.id}">${z.closed?_t('Open the box'):_t('Put the lid on')}</button>`:''}<button class="b sm" data-act="zzoom" data-z="${z.id}">${_t('Zoom in')}</button>${z.type!=='case'?peelBtns(z):''}${s.kind!=='fridge'?`<button class="b sm" data-act="zrot" data-z="${z.id}" data-v="90">⟲ ${_t('Turn')}</button><button class="b sm" data-act="zplan" data-z="${z.id}">${_t('Move in Plan')}</button>`:''}<button class="b sm" data-act="zfront" data-z="${z.id}">${_t('Front view')}</button></div>`}`;return}
  const{s,z}=zmap.get(emptySel.z);el.innerHTML=`<div class="sh1 nob"><div><b>${_t('Free place')}</b>${crumb(s,z,emptySel.i)}</div><button class="x" data-act="close" aria-label="${_t('Close')}">×</button></div><div class="acts"><button class="b pri sm" data-act="todetail">${_t('Add bottles here')}</button></div>`}


// a member's first visit: a starter fridge (nothing is saved until they change something) and the setup wizard open on it
if(!S.stores.length){const n=unplaced(),kit={id:nid('s'),kind:'room',name:_t('Kitchen'),zones:[]},st=fridgeStore(_t('Wine fridge'),Math.min(200,Math.max(24,Math.ceil(n/6)*6)),1);
  S.stores=[kit,st];ensurePlan(kit);st.at={sid:kit.id,room:kit.rooms[0].id};ensurePlan(kit);S.cur=kit.id;wiz=n>0?{...blankWiz(),...suggestFor(n)}:newWiz(0);wiz.mode='fresh';wiz.first=1;UI.welcome=false}
else if(roomsFirst(true))snapNow(_t('Before rooms came first'));
{const m=smeta();if(!m.length||Date.now()-m[0].t>6*3600e3)snapNow(_t('When you opened the planner'))}
render();
booted = { stats: () => ({ stores: S.stores.length, placed: S.stores.reduce((a, s) => a + usedS(s), 0), out: Object.values(S.wines).reduce((a, w) => a + w.out, 0), wines: Object.keys(S.wines).length, wizard: !!wiz, sver }), // what the tests read
  cam3: () => G ? { th: G.C.th, ph: G.C.ph, rad: G.C.rad, x: G.C.tgt.x, z: G.C.tgt.z } : null,
  place3: (zid, i) => { const o = zmap.get(zid); if (!o) return null; const it = { z: o.z, ...zdims(o.z) }, v = { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }; slotLocal(it, i, v); return { x: +v.x.toFixed(4), z: +v.z.toFixed(4), rev: slotLocal.rev, d: +it.d.toFixed(3), cw: it.cw }; },
  walk: zid => { const o = zmap.get(zid); return o ? walk(o.z) : null; }, // the order placing goes through a section
  bottles3: () => G && G.bmap ? { all: G.bmap.length, inGuests: G.bmap.filter(x => x && !Array.isArray(x)).length, drawn: G.bott.count, foils: G.cap ? G.cap.count : 0, labels: G.lab ? G.lab.count : 0 } : null,
  cellarChanged, flush: () => { if (!DEMO && saveT) push(); }, pending: () => !DEMO && (!!saveT && svTxt !== 'ok' || pushing),
  state: () => ({ layout: DEMO ? '' : layoutText(), sver }),
  goRow: row => { const w = Object.values(S.wines).find(x => x.row === row); if (w) { if (UI.view === 'plan') UI.view = '2d'; goWine(w.id); } else toast(_t('That wine is waiting in Not placed')); } }; // the cellar's pin: to its place // to mount again, say in another language, without asking the server
MOUNTED.set(el, booted);
return booted;
}
window.STORAGE = { mount };
})();
