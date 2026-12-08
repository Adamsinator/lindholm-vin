// storage-demo.html: the storage planner with its sample cellar. Nothing is sent anywhere; it stays in this browser.
// Its language: ?lang= first, then the one picked on the site, then the browser's; English is built into storage.js.
"use strict";
(function () {
  const LANGS = ["en", "da", "de", "fr"];
  const pick = () => {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem("lang"); if (LANGS.includes(s)) return s; } catch (e) {}
    const n = (navigator.language || "en").slice(0, 2).toLowerCase();
    return LANGS.includes(n) ? n : "en";
  };
  const lang = pick();
  const PAGE = {
    en: { cta: "Plan your own cellar →", title: "AllWine — Storage planner demo", langs: "Language" },
    da: { cta: "Planlæg din egen kælder →", title: "AllWine — Demo af lagerplanlæggeren", langs: "Sprog" },
    de: { cta: "Planen Sie Ihren eigenen Keller →", title: "AllWine — Demo des Lagerplaners", langs: "Sprache" },
    fr: { cta: "Organisez votre propre cave →", title: "AllWine — Démo du planificateur de rangement", langs: "Langue" }
  }[lang];
  document.documentElement.lang = lang;
  document.title = PAGE.title;
  const cta = document.querySelector(".demohead .cta"); if (cta) cta.textContent = PAGE.cta;
  // the language switch: links, so each language has its own address
  const nav = document.getElementById("langs");
  if (nav) nav.setAttribute("aria-label", PAGE.langs);
  if (nav) nav.innerHTML = LANGS.map(l => l === lang ? `<b aria-current="true">${l.toUpperCase()}</b>`
    : `<a href="?lang=${l}" hreflang="${l}" lang="${l}">${l.toUpperCase()}</a>`).join("");
  const mount = () => STORAGE.mount(document.getElementById("planner"), { demo: true, lang });
  if (lang === "en") { mount(); return; }
  const s = document.createElement("script"); s.src = `storage-i18n-${lang}.js?v=15`;
  s.onload = mount; s.onerror = mount; // English if the texts can't load
  document.head.appendChild(s);
})();
