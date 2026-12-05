// Further down the front page (the gate, when nobody is logged in): the storage planner, a card that leads to its
// demo (storage-demo.html), and AllWine for business, a card that leads to business.html. Its look and words are here, loaded only for the front page, so the cellar's first load stays as it was.
"use strict";
(function () {
  const W = {
    da: { kick: "Til erhverv", h: "Til restauranter, vinbarer, butikker og vingårde", p: "Lageret, I tæller og sælger fra, salg og avancer pr. periode, og et vinkort, der holder sig selv opdateret, online med en QR-kode.", go: "Se hvordan det virker →" },
    fr: { kick: "Pour les pros", h: "Pour les restaurants, bars à vin, cavistes et domaines", p: "Le stock que vous comptez et vendez, les ventes et les marges par période, et une carte des vins qui se tient à jour, en ligne avec un QR code.", go: "Voir comment ça marche →" },
    de: { kick: "Für Betriebe", h: "Für Restaurants, Weinbars, Läden und Weingüter", p: "Der Bestand, den Sie zählen und verkaufen, Umsatz und Margen je Zeitraum, und eine Weinkarte, die sich selbst aktuell hält, online mit QR-Code.", go: "So funktioniert es →" },
    en: { kick: "For business", h: "For restaurants, wine bars, shops and domaines", p: "The stock you count and sell from, sales and margins by period, and a wine card that keeps itself up to date, online with a QR code.", go: "See how it works →" },
  };
  const S = {
    da: { kick: "Nyt: Lager", h: "Se, hvor hver flaske står", p: "Tegn dine vinkøleskabe, reoler og kælderrum, med gange og døre, og sæt flaskerne på deres pladser. Find en flaske på sekunder, i 2D, på en plantegning eller i 3D. En flaske, du drikker, forlader sin plads af sig selv.", go: "Prøv det med en eksempelkælder →" },
    fr: { kick: "Nouveau : Rangement", h: "Voyez où est chaque bouteille", p: "Dessinez vos caves à vin, casiers et pièces de cave, avec couloirs et portes, et mettez les bouteilles à leur place. Trouvez une bouteille en quelques secondes, en 2D, sur un plan ou en 3D. Une bouteille bue quitte sa place d'elle-même.", go: "Essayer avec une cave d'exemple →" },
    de: { kick: "Neu: Lager", h: "Sehen, wo jede Flasche steht", p: "Zeichnen Sie Ihre Weinkühlschränke, Regale und Kellerräume, mit Gängen und Türen, und stellen Sie die Flaschen an ihre Plätze. Eine Flasche in Sekunden finden, in 2D, auf einem Grundriss oder in 3D. Eine getrunkene Flasche verlässt ihren Platz von selbst.", go: "Mit einem Beispielkeller ausprobieren →" },
    en: { kick: "New: Storage", h: "See where every bottle is", p: "Draw your wine fridges, racks and cellar rooms, with hallways and doors, and put the bottles in their places. Find a bottle in seconds, in 2D, on a floor plan or in 3D. A bottle you drink leaves its place by itself.", go: "Try it with a sample cellar →" },
  };
  const land = document.querySelector("#gate .landing"); if (!land || document.getElementById("bizband")) return;
  document.head.insertAdjacentHTML("beforeend", `<style>
.bizband{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:32px;align-items:center;margin:40px 0 0;padding:24px 0 0;border-top:2px solid var(--ink);color:var(--ink);text-decoration:none}
.gate a.bizband{color:var(--ink)} .bizband img{width:100%;height:auto;border:1px solid var(--line);display:block}
.bizband .kick{font-size:12.5px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--accent)}
.bizband h2{font-family:var(--serif);font-size:clamp(22px,2.4vw,30px);margin:6px 0 8px} .bizband p{margin:0 0 12px;color:var(--muted);max-width:640px} .bizband .open{color:var(--accent);font-weight:600}
.bizband:hover .open{text-decoration:underline}
@media (max-width:640px){ .bizband{grid-template-columns:1fr;gap:18px} .bizband img{max-width:220px} }</style>`);
  const a = document.createElement("a"); a.className = "bizband"; a.id = "bizband"; a.href = "business.html";
  const st = document.createElement("a"); st.className = "bizband"; st.id = "storeband"; st.href = "storage-demo.html";
  const draw = () => { const lang = (window.I18N && I18N.lang) || "en", w = W[lang] || W.en, s = S[lang] || S.en, l = lang === "da" ? "da/" : "";
    st.innerHTML = `<img src="img/storage/cellar3d.webp" alt="" width="633" height="515" loading="lazy" decoding="async">
      <div><span class="kick">${s.kick}</span><h2>${s.h}</h2><p>${s.p}</p><span class="open">${s.go}</span></div>`;
    a.innerHTML = `<img src="img/business/${l}quicksell.webp" alt="" width="1146" height="1248" loading="lazy" decoding="async">
      <div><span class="kick">${w.kick}</span><h2>${w.h}</h2><p>${w.p}</p><span class="open">${w.go}</span></div>`; };
  draw(); const foot = land.querySelector("[data-sitefoot]");
  [st, a].forEach(x => foot ? land.insertBefore(x, foot) : land.appendChild(x)); // above the footer, the new thing first
  if (window.I18N && I18N.onChange) I18N.onChange(draw);
})();
