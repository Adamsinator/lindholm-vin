# AllWine — cellar site

A static web app (GitHub Pages) that reads and writes the wine collection in a
private Google Sheet through a Google Apps Script API.

> Formerly **Lindholm Vin**. The app is being renamed **AllWine** and moving to
> **https://allwine.dk** — see [Domain](#domain-allwinedk) for the cutover.

- **The Google Sheet stays private** — it is never shared or published.
- The Apps Script web app is the only way in; it requires an **access code**
  for every request.
- This repo contains only UI code: no wine data, no codes.

## Setup (one time)

### 1. The API (in your Google account)

1. Open the Google Sheet with the wine list.
2. Extensions → Apps Script.
3. Delete any starter code and paste in `apps-script/Code.gs`.
4. Add a second file with **＋ → Script**, name it `Settings`, and paste in `apps-script/Settings.gs`. Your settings
   live there, so updating the API later means replacing `Code.gs` only:
   - `SHEET_NAME`: the tab that holds the wine list (default `Ark1`).
   - `SIGNUP_CODE`: an invite code for friends to create their own accounts. `''` turns signups off.
   - `ATLAS_EDITORS`: who may correct holdings in the Burgundy atlas. `''` means anyone signed in;
     otherwise list usernames, e.g. `'adam,anna'`.
   - `ACCESS_CODE`: the old single-user code. Leave it `''` (off) if you log in with a username and password.
     The template's placeholder `CHANGE-ME` never works, since it is public.
5. Deploy → New deployment → type **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Authorize when prompted, then copy the web app URL
   (`https://script.google.com/macros/s/…/exec`).

> "Anyone" only means the URL doesn't require a Google login. The script itself rejects every request without a
> valid login (or the access code, if you set one).

**Updating the API:** paste the new `Code.gs` over the old one. Leave `Settings.gs` as it is. Then go to
Deploy → Manage deployments → ✏️ → Version: **New version** → Deploy. This keeps the same URL.

**When a change needs a redeploy:** the web app runs a frozen copy of *every* file in the project, made when you
deployed, so a change to `Settings.gs` (e.g. blanking `SIGNUP_CODE`) only reaches the site after another
Manage deployments → ✏️ → New version → Deploy. Functions you run from the editor (`makeInvites`,
`installDailyBackup`, `restoreFromBackup`, …) and the daily backup trigger always use the code as last saved, so
they need no redeploy. Those editor functions print what they did in the execution log at the bottom of the editor.

### 2. The site

Open the site, and on first visit enter the web app URL and the access code.
Both are remembered in that browser.

## Prices

Prices are **shown by default**. The **Hide prices** button masks them (for
showing the site to someone over your shoulder); pressing **Show prices**
brings them straight back — no extra code. The choice is remembered per
browser.

## Current value

Beyond the purchase price, you can track what each wine is **worth now**. Open a
wine and type a figure in the **Value kr** box (shown when prices are visible).
It saves to a **Værdi kr** column in the sheet, created automatically the first
time you set one; clearing the box removes it.

The overview then adds two figures, computed over just the wines you've valued:

- **Current value** — the cellar's worth today (value per bottle × bottles left).
- **Unrealised gain / loss** — that current value vs. what you paid for the same
  wines, in kroner and percent.

Wines you leave blank simply don't count toward those totals, so you can value
only the bottles you care about. Update a figure whenever you like — it's your
own number, no external service involved.

## Collection over time

Two date columns are tracked automatically (created on demand): **Anskaffet**
(when a wine was acquired) and **Drukket dato** (when it was last drunk).
Acquired is set to the date you enter when adding a wine (defaulting to today),
and the drunk date is stamped whenever you mark a bottle as drunk. Both are
editable in the app — open any wine and use the date pickers in its detail to
set the **Acquired** date, or the **Last drunk** date (shown once a bottle's
been drunk); handy on the Enjoyed page for fixing when something was actually
opened. You can also backfill or correct either straight in the sheet.

The overview's **Collection over time** chart draws from these: a running line
of how many bottles you held since your first acquisition, with a green dot for
each addition and a red dot for each drink. Wines without an acquired date
aren't plotted (the caption says how many) — add dates to include them.

## Enjoyed

The **Enjoyed** tab is a permanent record of everything you've finished — a wine
doesn't vanish when its last bottle is drunk, it moves here. Its own totals sit
on top (**bottles enjoyed**, **value enjoyed** at purchase price, your
**most-enjoyed producer**), followed by three visuals: a **by-style** donut, a
**most-enjoyed producers** bar list, and a **drinking-over-time** chart (bottles
enjoyed per month, stacked by style). Click a slice or a producer bar to filter
the list below. The table lists every wine with `drukket > 0` — searchable and
sortable, each row expanding to the full detail (rating, price, acquired/
last-drunk dates, journal link). Wines still in the cellar keep showing under
**Cellar**; a partly-drunk wine appears in both.

It also covers wines you drank but never owned. Press **＋ Add a wine I've had**
to record one from a restaurant or a friend's table — it's saved as an
already-drunk row, so it shows in Enjoyed but never in the live cellar. And when
you write a **journal** entry, an **Also add to Enjoyed** box (on by default for
a wine you don't own, off when logging one from your cellar) does the same in one
step, keeping journal and Enjoyed in sync.

**Classification.** Every way of logging a wine has a **Classification** field (AOC, 1. cru, Grand cru, Special
club) and a **Commune**: the journal, *Add a wine I've had*, and a wine's details. For Burgundy, the app
suggests a classification from the name and commune, using the atlas's climats and INAO's premiers crus
(`burgundy-match.js`, shared with the atlas):
- "Clos St-Jacques" in Gevrey → 1. cru, and "Chambertin" → Grand cru.
- "Gevrey-Chambertin" stays village (AOC).
- A premier cru needs its commune, because there are three Les Cras.
- Outside Burgundy, only an explicit "Grand cru" / "1er cru" on the label counts.

The suggestion is pre-selected until you pick one yourself. In the lists, an unsaved suggestion shows as
"≈ Grand cru" with a dashed underline. A wine that already has a classification is never changed.

**Fill in the ones already logged.** The Enjoyed page lists every wine (cellar, Enjoyed and journal) that has
no classification but a confident suggestion. **Fill them in** writes them all in one go, blank ones only.

**Autofill.** Typing a producer and a wine you've logged before fills in the empty fields from last time:
country, region, commune, grape, classification and type. The form says what it filled. The wine field
suggests the names you've used for that producer.

**Filters.** The Enjoyed list filters by classification (Grand cru / 1. cru / Village / Other) and by where the
bottle came from (from my cellar / elsewhere). The totals add your average score and the bottles drunk
elsewhere.

### How the cellar, Enjoyed and the journal stay in step

- **A bottle is counted once.** If you mark a bottle drunk and then write its journal entry, or the reverse,
  the entry sees a bottle of that wine was drunk that day and doesn't drink another or add a duplicate row.
  This also covers the last-bottle prompt.
- **Your score carries over.** A score given in the journal becomes the cellar wine's score if it had none.
- **Editing an entry.**
  - "Also add to Enjoyed" is no longer pre-ticked, so fixing an old note never drinks another bottle.
  - If the entry created its Enjoyed row (a wine drunk elsewhere), the row follows the edit: name, vintage,
    date, score, price, place, note and classification.
  - For a cellar bottle, only the drunk date moves.
- **Deleting an entry** asks whether its Enjoyed row goes too. A wine drunk elsewhere is removed; a cellar
  bottle is put back.
- **A wine drunk elsewhere** gets a *Drukket ude* marker column. Older rows are recognised by their shape:
  one bottle, drunk, no acquired date. These wines offer **Remove from Enjoyed** instead of *Undo drink*,
  which would have invented a bottle in the cellar.

`tools/cellar-flow-test.js` walks all of this in a browser. It runs against the real `Code.gs`, executed in Node
by `tools/gas-harness.js` on an in-memory sheet.

## Cellar insights

The overview shows a **Cellar insights** strip of at-a-glance facts about what's
in the cellar: oldest vintage, priciest bottle, top region and grape, your
average score, and how many bottles are in their drink window right now. It's
all derived from the wines you already have — nothing to fill in.

## Bottle formats

A wine can be held in something other than a 75 cl bottle — pick a **Format**
when adding it, or change it later in the wine's detail. The choices run
Piccolo, Half, Bottle, Magnum, Jeroboam, Rehoboam, Methuselah, Salmanazar,
Balthazar, Nebuchadnezzar. It saves to a **Størrelse** column in the sheet,
created automatically the first time you set one; blank means an ordinary
bottle, so nothing needs migrating.

Anything that isn't a plain bottle gets a small chip on its row, and once the
cellar holds one, the *Bottles in cellar* KPI shows the total volume in litres
alongside the count. **Counts stay counts** — a magnum is one bottle, the way a
cellar book counts it — and prices stay per bottle.

Format is a record of what's in the rack, nothing more: it does **not** touch
drink windows. A magnum and a bottle of the same wine get the same window.

## Drink windows

Every wine gets a **drink window** so the app can tell you when to open it —
each cellar bottle shows a badge: **Too young**, **Drink now** (or **Drink soon**
when it's closing this year or next), or **Past peak**. The cellar filters gain a
readiness dropdown so you can pull up, say, everything ready now or closing soon.

**It's automatic by default.** With no input from you, the app *estimates* a
window from the wine's type, origin and vintage — red Burgundy scaled by cru
level, white Burgundy shorter, vintage Champagne vs NV, Barolo/Bordeaux/Riesling
longer-lived, rosé young, and sensible fallbacks otherwise. Estimated badges show
with a dashed outline (and the detail shows the guessed years as a placeholder)
so you can tell them from ones you've set.

**Override any wine** by typing your own years in the *Drink window* boxes in its
detail (*Drik fra* / *Drik til*); a set window always wins over the estimate and
loses the dashed styling. Editing is inline and the row stays open while you set
both years. The estimates are frontend-only, so they work immediately; saving
your own window needs the API redeploy.

**When-to-drink timeline.** Above the cellar table, a *When to drink* chart draws
every wine as a bar across its drink window — coloured too young / soon / now /
past, with a line at today. The year axis stays pinned as you scroll. It
**follows the current filters**, so narrow the list (a region, "Drink now", a
search) and the chart narrows with it. Click a bar to jump to that producer.

## Journal

The **Journal** tab is a tasting log for any wine, anywhere — bottles from the
cellar (open a wine → "Log in journal" prefills it), or wines had at a
restaurant or a friend's place. Entries have a date, place, 1–10 rating and a
note, and live in a separate **Journal** tab in the same Google Sheet
(auto-created on first use).

Each entry can be reopened and revised: press **✏️** to edit any field (or
its photo — replace it, or **Remove photo**), or **🗑** to delete it.

### Photos

Each entry can carry a **photo** — a label, the bottle, the table. Pick one when
writing the entry; the browser shrinks it before upload, so big phone photos are
fine. It's stored privately in a **Journalfotos** folder next to your own sheet in your
Google Drive (never shared), and the sheet's **Foto** column just holds the
file's id. The site loads photos back through the same access-code API, so only
someone with the code can see them; tap a thumbnail to view it full-size.
Deleting an entry also removes its photo from Drive.

> **One-time re-authorization:** because the script now writes to Drive, the
> next redeploy will ask you to allow Drive access (in addition to Sheets).
> That's expected — it only touches the photos folder it creates.

## Wishlist

The **Wishlist** tab is for wines you're after but don't own yet. Add a wish
(producer, cuvée, vintage, region, target price, note), edit or remove it, and
when you actually buy a bottle press **＋ Add to cellar** — it copies the wine
into the cellar (1 bottle, acquired today) and clears it from the list. Lives in
its own **Ønskeliste** tab in the same Google Sheet, auto-created on first use.

## Journal ↔ cellar

The two halves talk to each other. Open a cellar wine and, if you've logged it
before, its **journal entries show right in the detail** (date, place, score,
note) — matched by producer with the wine name or vintage. And when you drink a
wine's **last** bottle, the app offers to log a tasting note, prefilled from the
wine, so the memory is captured before it leaves the cellar.

## Front page

allwine.dk opens on a front page with two ways in: the **Wine atlas**,
open to everyone with no login, and **Your cellar**, the login form. Logging
in goes to the cellar as before, and anyone already logged in skips the front
page and lands straight in their cellar. The atlas preview picture is
`atlas-preview.jpg`; re-shoot it if the map's look changes a lot.

## The Côte d'Or (in the Wine atlas)

The Côte d'Or is one of the Wine atlas's regions: `atlas.html#r=cotedor`, on the same engine as the others, with its
own tools on top. `burgundy.html`, its old page, only forwards there now (`burgundy-fwd.js`), keeping `?lang=` and every
link it took: `#c=` a climat, `#v=` a commune, `#p=` an owner, `#l=` a lieu-dit (by its old key), `#color=…&y=…`.

- **The data** is still kept in the `burgundy-*.js` files (climats, owners and notes in `burgundy-data*.js`, INAO
  outlines in `burgundy-geo.js`, IGN roads and names in `burgundy-topo*.js`, BRGM geology, IGN terrain, the cadastre's
  lieux-dits, the vintages). `tools/cotedor-pack.js` turns them into the region's packs (`atlas-cotedor*.js`), moved
  into Lambert-93 like the other French regions. **Re-run it after changing any `burgundy-*.js` file**;
  `tools/cotedor-atlas-ui-test.js` checks the packs against their sources.
- **Owners** (`atlas-cotedor-ui.js`, loaded with this region only): each climat's owners with their hectares and share,
  leased / buys grapes, monopoles; a click on a name shows everything they hold, and **Compare with** another owner;
  who owns the grands crus. To correct a figure, edit the `p:` list of that climat in `burgundy-data*.js`
  (a third element `"f"` marks a lease, `"s"` bought grapes) and re-run the pack, or use **✎** on the page when logged
  in: corrections go to the cellar's sheet (`ATLAS_EDITORS`) and show for everyone.
- **Colour by** (the Map panel, `atlas-color.js`): classification, altitude, slope, the way it faces, size, your
  bottles, and here also commune, number of owners, Lavalle 1855 and vintage (with ◀ ▶ through the years).
- **Vintages and weather**: each climat's Côte and colour's ratings, the frost, hail and heat that hit its commune,
  Météo-France's weather at Dijon-Longvic and the warming chart.
- **Lieux-dits** (`atlas-ld.js`): drawn and named zoomed in, listed in a climat's panel, opened with a tap.
- **Your cellar**: if you're logged in on the Cellar page in the same browser, your bottles land on their climats
  through `burgundy-match.js`, the matcher the cellar uses (a premier cru needs its commune on the label).

## Region atlas (Burgundy beyond the Côte d'Or, Champagne, Alsace, the Rhône, the Loire, the Jura, Provence, Bordeaux, Germany)

**More regions ↗** (tab bar) opens `atlas.html`: one wine region at a time, from INAO's own vineyard outlines. The
engine is generic, so a new region is a data file, not new code; a region's own tools come as a module (the Côte d'Or).

- **On the map:** grands crus, premiers crus, the village appellations and the regional land; pan, zoom (wheel, pinch,
  ＋ − ⌂), click a vineyard for its classification, appellation and INAO area. Filters for grand / premier cru and
  "Only my bottles"; a search box; the address keeps the region and vineyard (`#r=chablis&c=les_clos`).
- **Your bottles** (logged in on the Cellar page in this browser, encrypted cellars decrypted here): matched by the
  region's names on the label, then the longest vineyard name; a vineyard whose appellation is on the label too wins
  over a namesake. The cellar's **🗺 On the map** sends a Chablis, Mercurey, Pouilly-Fuissé… bottle here
  (`#w=<its name>`), and **＋ Add a bottle from here** fills in the cellar's add form, as in the Burgundy atlas.
- **The data:** `node tools/region-build.js <chablis|chalonnaise|maconnais>` → `atlas-<id>.js`. It reads INAO's
  *Délimitation parcellaire des AOC viticoles* from IGN's Géoplateforme (WFS `AOC-VITICOLES:aire_parcellaire`, Lambert-93,
  Licence Ouverte) and IGN BD TOPO's place names; each piece of land goes to its highest appellation (named grand cru,
  named premier cru, unnamed premier cru, village, regional); pieces are merged per climat and simplified (3 m for crus,
  coarser for the background). Downloads are cached in `tools/.region-cache`. Checked against published figures:
  Chablis grands crus 108 ha (Les Clos 27), Pouilly-Fuissé's 22 premiers crus 194 ha, Clos des Myglands 6.3 ha.
- **Chablis's unnamed premiers crus:** INAO's map names only 10 of Chablis's premiers crus. The rest of the premier
  cru land takes the climat whose name lies inside it or within 600 m on IGN's map, using the official list of the 17
  premiers crus and the 23 names sold under them (Chapelot → Montée de Tonnerre, Forêts → Montmains…); those are marked
  "inferred" (*) and say which place name did it. What no name ties to a climat stays "unnamed by INAO".
- **Alsace:** its 51 grands crus, each its own appellation on INAO's map ("Alsace grand cru Rangen"), over the rest of
  AOC Alsace. INAO's outlines can be smaller than the figures often quoted (Hengst 53.5 ha on the map).
- **The Northern Rhône:** no crus inside its appellations, so each cru appellation (Côte-Rôtie, Condrieu,
  Château-Grillet, Hermitage, Cornas, Crozes-Hermitage, Saint-Joseph, Saint-Péray) is itself a "climat", class
  `AOC` ("Cru appellation", its own colour and filter), over the Côtes du Rhône around them. A label's longest name
  wins, so "Crozes-Hermitage" isn't taken for Hermitage.
- **Champagne:** INAO's map has no Champagne (its delimitation was never published as data), and its grands and
  premiers crus are whole villages (the échelle des crus: 17 and 42). So a cru is the vines on IGN's BD TOPO
  (vegetation "Vigne") inside the village's boundary (IGN ADMIN EXPRESS), grouped by Montagne de Reims, Côte des Blancs
  and Vallée de la Marne; the other vines in the box are drawn behind. A village that has merged into a new commune
  uses its old boundary (a *commune déléguée*: Aÿ, Mareuil-sur-Aÿ, Bisseuil, Oger, Vertus, Voipreux…); Coligny merged
  into Val-des-Marais before IGN's oldest map, so it takes that commune's boundary and says so. Chouilly (grand cru for
  Chardonnay) and Tours-sur-Marne (for Pinot Noir) carry a note. Grand cru vines come to 4 410 ha, against the
  ≈4 400 usually quoted. A bottle lands on a village from its commune field (Aÿ), and "Add a bottle from here"
  leaves the name for the cuvée.
- **The Jura and Provence:** the same model as the Rhône, each cru appellation its own climat. The Jura: Château-Chalon,
  L'Étoile, Arbois and its dénomination Arbois Pupillin (listed first, so it keeps its own land) on the Côtes du Jura.
  Provence by the sea: Bandol and Palette over the Côtes de Provence, with Sainte-Victoire as its own land. INAO's map
  has no Cassis (not by any spelling, nor round the town; checked November 2026), so the side panel says it isn't
  drawn. INAO's areas are the land entitled to the name, planted or not: Bandol 9 600 ha and Palette 1 860 ha on the
  map, against about 1 500 ha and 46 ha of vines usually quoted. Geology from BRGM's maps for départements 039, 013 and 083.
- **Bordeaux:** 14 cru appellations as "Cru appellation" climats (Saint-Estèphe, Pauillac, Saint-Julien, Margaux,
  Listrac, Moulis, Pessac-Léognan, Barsac, Sauternes, Saint-Émilion Grand Cru, Pomerol, Lalande-de-Pomerol,
  Canon-Fronsac, Fronsac) over Haut-Médoc, Médoc and Graves; the Bordeaux / Bordeaux supérieur land under the whole
  Gironde is left out. A parcel's first appellation in the list wins (Barsac before Sauternes, Canon-Fronsac before
  Fronsac). **The 1855 classification** (61 reds, 27 Sauternes and Barsac) is drawn as points: each château is placed on
  IGN BD TOPO's château of that name (nature "Château", else an inhabited place "Château Rieussec"), and only inside
  or within 1.5 km of its own appellation, so a namesake elsewhere (there are many Château Lamothe) is never taken.
  77 of 88 are on IGN's map under their own name; the rest are listed, marked °, without a point (Pichon Comtesse,
  Duhart-Milon, Clerc Milon, Haut-Batailley… share or lack a named building). A bottle lands on a château by its
  producer or wine name, the longest name winning; "Add a bottle from here" fills in the château as producer and its
  1855 rank as the classification. Each placed château has its own vineyard page.
- **Germany (Mosel, Nahe, Pfalz, Rheinhessen, Mittelrhein, Ahr):** every Einzellage of the *Weinbergsrolle*, the
  official register, from the Landwirtschaftskammer Rheinland-Pfalz's own GeoJSON download (geodaten.lwk-rlp.de,
  `weinlagen_recht`). Licence: Datenlizenz Deutschland – Namensnennung 2.0, which asks for the credit
  "©Landwirtschaftskammer RLP (year), dl-de/by-2-0, weinlagen.lwk-rlp.de [Daten bearbeitet]": it is the pack's source
  line, shown in the atlas and at the foot of every German vineyard page. Each site is shown as a label writes it
  (Wehlen + Sonnenuhr → "Wehlener Sonnenuhr"), with its Großlage, Gemarkung(en), Bereich and the register's vine area
  beside the outline's area (the outline also takes in unplanted land: about twice the vines, at the median).
  "Einzellagenfrei" land is left out. No ranking: the VDP's Grosse Lage is a private association's. A bottle needs one
  of the site's villages on it ("Wehlen", or "Niederhäuser" for Niederhausen) before its site name counts, as there
  are five Sonnenuhrs. These packs are on a local metric grid round `meta.origin` (`meta.proj: "eq"`), not
  Lambert-93. **Not here:** the Rheingau (Hessen hasn't published its register) and the Scharzhofberg, which is an
  Ortsteil, not an Einzellage.
- **Piedmont (Barolo, Barbaresco): names, no map.** Regione Piemonte doesn't publish the MGA boundaries as open
  data (its catalogue has no such dataset; its servers also refuse this build machine), OpenStreetMap doesn't have them,
  and the maps that exist (the Consorzio's, Masnaghetti's) are copyrighted. So `tools/mga-build.js` reads the
  *menzioni geografiche aggiuntive* straight from the production rules (Barolo art. 8, Barbaresco art. 7, in the AIS
  copy) into `piemonte-mga.js`: Barolo's 170 MGA and 11 village mentions, Barbaresco's 66, with their other names
  ("Cannubi Boschis o Cannubi") and the rules (grape, ageing, yields). The text's own slips are put right in `FIX` (a
  missing comma between Gallaretto and Garretti, "Manforte"), and the law's "Rabaja'" is written Rabajà, but not
  "Ca' Grossa". Not in it: which commune each MGA lies in (that's in the rules' annex, which the copy leaves out).
  Each MGA has a vineyard page; a cellar bottle naming one ("Barolo Cannubi") links to it, and the add form says
  which MGA it recognised. If the Consorzio ever allows its outlines, they'd go into a region pack like the others.
- **The growing seasons** (`atlas-wx.js`, texts in `atlas-wx-i18n.js`): every region's panel has its weather since
  the 1950s from one or two long-running stations in or by the vineyards. The chart is each April–September against
  the station's own 1991–2020 average, with the trend since 1981. ◀ ▶, a bar or a year in the table opens one season:
  mean temperature, the Huglin index and its class (Tonietto & Carbonneau), days ≥ 30 °C and ≥ 35 °C (June–August),
  rain and September's rain, spring frost nights (≤ −1 °C, 1 April–15 May) and hail (Météo-France's manned stations).
  `node tools/region-weather.js <Météo-France folder> <DWD folder> [region …]` writes `atlas-<id>-wx.js`. The inputs
  are Météo-France's daily files per département (`Q_<dd>_previous-1950-…` and `Q_<dd>_latest-…`, both
  `RR-T-Vent` and `autres-parametres`, from meteo.data.gouv.fr, Licence Ouverte) and DWD's daily climate zips
  (`tageswerte_KL_<id>_*_hist.zip` and `_akt.zip` from opendata.dwd.de, CC BY 4.0). The stations are listed at the
  top of the tool. Re-run it, and `tools/vintage-weather.js` for the Côte d'Or, once each October to add the new
  season. `tools/atlas-wx-ui-test.js` checks the figures hold together.
- **Geology in the German regions** (`atlas-<id>-geol.js` for Mosel, Nahe, Pfalz, Rheinhessen, Mittelrhein, Ahr; all in
  Rhineland-Palatinate): the Landesamt für Geologie und Bergbau's Geologische Übersichtskarte 1:300 000 (GÜK300), from its
  WFS (mapserver.lgb-rlp.de/cgi-bin/mc_guek300), Datenlizenz Deutschland – Namensnennung 2.0. The credit
  "©Landesamt für Geologie und Bergbau Rheinland-Pfalz (year), dl-de/by-2-0, www.lgb-rlp.de [Daten bearbeitet]" is in each
  pack and shown with the geology, in the region's sources, on exported images and on every German vineyard page.
  `node tools/region-geol.js --de all` writes them (the GML is cached in `tools/.geol-cache`). LGB's descriptions
  (stratigraphy: petrography) are German; the build adds a short label in English, Danish and French from their own
  words (rock types, then the age: "Slate, claystone and siltstone · Lower Devonian"); a unit whose name says Schiefer
  (Hunsrückschiefer) is slate. No colours come with the data, so each unit has its period's colour from the ICS chart,
  shaded apart from its neighbours. Water is drawn but not counted under a site. At 1:300 000 a unit is a few hundred
  metres across at the least, as each site's note says. Two sites have none: the Mittelrhein's Insel Heylesen Werth (an
  island) and the Mosel's Liebfrauenberg, where the map has river.
- **Lieux-dits** (every French region; `atlas-ld.js`, as on the Côte d'Or): the cadastre's named places on the crus
  and village appellations, drawn and named once zoomed in, listed in a climat's panel, opened with a tap, and found
  by the search. `node tools/region-ld.js [region …]` writes `atlas-<id>-ld.js`. It takes the communes from
  geo.api.gouv.fr, keeps those that reach the region's crus and villages, then takes each commune's lieux-dits from the
  Etalab cadastre (Licence Ouverte; cached in `tools/.cadastre-cache`). It undoes the cadastre's capitals and
  letter-spacing, takes accents from the region's own names, and drops parcel codes. A download that fails stops it;
  run it again and the rest comes from the cache. Unlike the Côte d'Or's, these have no measured terrain.
  `tools/region-ld-ui-test.js` checks them.
- **Owners outside the Côte d'Or** (Chablis's grands crus, and 14 of Alsace's 51 from Zind-Humbrecht, Weinbach and
  Trimbach so far; `atlas-owners.js`): a climat's owners with their
  areas and shares, each with a ↗ link to the page it comes from. The list is `data/owners/<id>.json`, and it holds
  **only what a domaine's own website says it owns**: `[domaine, hectares or null, page, what the page says]`. null
  means the page lists the wine as its own vineyard but gives no area. Figures from merchants or the press aren't
  used; domaines whose sites couldn't be read go under `to_verify` (William Fèvre, the largest Chablis grand cru
  owner, for one). `node tools/region-owners.js <region>` writes `atlas-<id>-own.js`. It refuses a climat the pack
  doesn't have, a holding without a page, and holdings that add up to more than the climat.
  `tools/region-owners-ui-test.js` checks them. A new region needs `own: "atlas-<id>-own.js?v=1"` in its `REGIONS`
  entry.
- **A new region:** add it to `REGIONS` in `tools/region-build.js` (its box, village appellations and regional
  appellations), build it, then list it in `atlas.js` (`REGIONS`) and in `app.js` (`ATLAS_REGIONS`) for "On the map".
  Tested in `tools/region-atlas-ui-test.js`. Then rebuild the vineyard pages (next section).

## Vineyard pages for search engines

`v/<lang>/<vineyard>.html` holds one plain page per named vineyard on the atlases (about 700: the Côte d'Or's
climats and INAO's other premiers crus, plus the region packs), in English, French, German and Danish, with
`v/<lang>/index.html` listing them all. A page shows the vineyard's outline from INAO's map among its neighbours
(each a link), its appellation, commune, area, colour, altitude, slope and aspect, the atlas note and soil, the
owners on file, its nearest neighbours, and a button into the interactive map in the same language
(`atlas.html?lang=fr#r=…&c=…`; `?lang=` sets the language on any page).

They carry no scripts: a strict CSP of their own, one shared `v/page.css`, a canonical link, hreflang links to the
other three languages, and schema.org `Place` data with the coordinates (Lambert-93 or the atlas's metres turned
back into latitude and longitude; checked against IGN). `sitemap.xml` lists every page with its languages, and
`robots.txt` points at it. The front page, the atlases, the domaine pages and the privacy page are open to search
engines too; the cellar itself is behind the login, so nothing private is indexed.

- **After changing the atlas data or a region pack:** `node tools/pages-build.js` (it rewrites what changed and
  removes pages that no longer exist). `tools/pages-test.js` fails when the pages on disk don't match the data,
  and checks every page's head, links, coordinates and the sitemap; `tools/pages-ui-test.js` opens them.
- **Search Console:** add `allwine.dk` in Google Search Console (a DNS TXT record at the domain's registrar),
  then submit `https://allwine.dk/sitemap.xml`. Bing Webmaster Tools can import it from there.

## Changing a wine's details

Add and "mark as drunk" happen in the site, along with score, current value, acquired/drunk dates, drink window
and bottle format, all inline in the wine's detail.

**✏️ Edit details** in the same panel renames a wine or fixes its producer, vintage, commune, classification,
region, country, grape or type. If journal entries were written under the old name, a tick-box renames them too.
Only the fields you changed are written.

These features need **API version 26** or later (27 = settings in Settings.gs): paste the new `apps-script/Code.gs` into the script and redeploy.
They are:
- editing details;
- filling in classifications;
- keeping Enjoyed in step when a journal entry is edited;
- the classification and commune columns in the journal.

Until you redeploy, the site says so instead of failing silently.

## Importing and exporting a cellar list (API 29)

**⬆ Import** in the cellar adds many wines at once, one wine per row. It reads:
- an Excel workbook (`.xlsx`, any sheet);
- a CSV, with `,` `;` tab or `|`, in UTF-8 or the Windows-1252 that Danish Excel writes;
- a text file, either tab-separated or a plain list such as `3 x Domaine Roulot - Meursault Perrières 2020`.

An old `.xls`, Numbers or `.ods` file gets the advice to save as `.xlsx` or CSV first.

`import.js` does the reading in the browser. **The file is never uploaded**; only the resulting wines go in, through
the same path as "Add wine", so an encrypted cellar stays encrypted.

- **Columns.** The header row is found even under a title row. Its headings are matched in Danish, English and
  French (Producent / Producer / Producteur, Årgang / Vintage / Millésime …), plus the CellarTracker and Vivino
  export columns. Every column can be re-pointed in the dialog, and the preview follows. With no headings, a
  one-column file is read as a list of wines.
- **Values.**
  - Prices: `1.250,00 kr` and `1,250.00`.
  - Dates: Excel dates, `24.12.2025` and ISO.
  - Vintages: `NV`, and CellarTracker's 1001.
  - Formats: `1.5L` / `150 cl` → Magnum.
  - Type, country and region are put in the site's terms: Red → Rød, France → Frankrig, Burgundy → Bourgogne.
  - Appellations like "Chambolle-Musigny 1er Cru" are split into commune and classification.
  - Ratings on a 5- or 100-point scale become 1–10.
- **Bottles.** Use *Antal* + *Drukket* (a number, or `x`/`ja` for all), *Antal* + *Tilbage*, or *Tilbage* alone.
  Drunk-out rows go in as cellar rows, exactly like your own sheet's. Rows with no producer or 0 bottles are left
  out and counted.
- **Already in the cellar** (same producer, wine, vintage and format, ignoring case and accents)? Each import asks
  whether to **add the bottles** to the existing row or **skip** them.
- `addmany` in `Code.gs` writes the rows in one go, at most 5 000 per call. On an unencrypted cellar the site sends
  400 at a time. Text starting with `=`, `+` or `@` is stored as text, so a file can't plant a formula in a sheet.
- **Big lists** (up to 25 000 rows a file) are sent in parts, so each Apps Script call finishes well within its
  6-minute limit:
  - a plain sheet takes 400 new wines a call, 1 000 rows that get bottles added, 800 Tidy-up edits or 300 merges;
  - an encrypted cellar runs the same code in the browser and takes 4 000 a call;
  - merges in later parts follow the rows that earlier parts deleted.

  API 33 makes these calls read the sheet once and then only write (Apps Script flushes its queued writes on every
  read), and saves an encrypted cellar's parts in one write. The 10 000-wine test list is 1.8 MB of ciphertext
  encrypted (more with long notes); the limit is 8 MB.
- **Producers with a prefix:** "Roulot" joins "Domaine Roulot", but "Domaine Leroy" and "Maison Leroy" (estate and
  négociant) are two producers, so a bare "Leroy" is left alone. Weingut, Bodega, Château… likewise.

**Messy lists.** Before anything is saved, the import cleans the file and shows what it changed. Each change can be
unticked (`tidy.js`, using the reference in `wine-kb.js` and the atlas's communes, vineyards and producers):
- **Spelling slips and other languages' names:**
  - regions: "bourgugndy", "Burgundy", "Burgund", "BOURGOGNE" → Bourgogne;
  - countries: "frankriig", "France", "Untied States" → Frankrig, USA;
  - grapes: "chardonay", "Cabernet Sauvignion" → Chardonnay, Cabernet Sauvignon;
  - communes: "Vosne Romanee", "Chateauneuf du Pape" → Vosne-Romanée, Châteauneuf-du-Pape.
- **Slip tolerance:** short names must match exactly. Longer ones may have one to three slips, and only when a
  single name is that close.
- **Capitals:** SHOUTED or all-lower-case names become Title Case, and lost accents come back
  ("CHATEAU MARGAUX" → Château Margaux, "MEURSAULT PERRIERES" → Meursault Perrières). Text typed in mixed case is
  left as it is.
- **One producer, one spelling:** "Domaine Roulot", "DOMAINE ROULOT" and "Roulot" become the spelling the cellar
  (or the rest of the file) already uses. A typo in a long name joins the right one ("Bonneau du Matray").
- **The same wine on several rows** (producer, wine, vintage and format) becomes one wine:
  - bottles add up;
  - price and value are the bottle-weighted mean of the rows that have one;
  - notes, locations and sources are kept side by side.

  The merge can be turned off.
- **Left out:** total rows ("Total", "I alt", "Summe"), a repeated heading row, blank rows, and Excel errors
  (`#N/A`) in place of a value. Headings with typos ("Producnet", "Vintgae", "Pirce") are still recognised.

**🧹 Tidy up** does the same for the cellar you already have:
- it lists the spelling fixes and the wines that sit in several rows, and joins each ticked group into one row;
- `setinfomany` writes only the cells that change, so formulas elsewhere in the sheet are left alone;
- `mergerows` adds the bottles together, weights the price by bottles, keeps notes and locations, and deletes the
  extra rows;
- it needs API 32; API 33 makes it fast enough for thousands of rows.

**⬇ Export** saves a copy, built in the browser by `export.js` from the (decrypted) cellar:
- **Excel workbook (.xlsx):** sheets *Kælder*, *Journal* and *Ønskeliste*, with real numbers and dates, bold
  headings and a frozen top row;
- **CSV:** the cellar only, with semicolons and decimal commas so a Danish Excel opens it in columns.

Both use the columns of the original sheet (Producent … Note, then Rating, Værdi kr, Anskaffet, Drukket dato,
Størrelse, Drik fra/til, Drukket ude). So an export imports straight back, and the tests check that wine by wine.
Note that an export of an encrypted cellar is *not* encrypted.

Tests:
- `node tools/import-test.js`: 47 checks on the sample files in `tools/fixtures`. Regenerate them with
  `python3 tools/make-import-fixtures.py`.
- `node tools/export-test.js`: 19 checks. An independent reader (Python's openpyxl and csv) opens the files, and
  both are round-tripped through the importer.
- `node tools/import-ui-test.js`: 27 checks on both dialogs.
- `node tools/messy-test.js`: 30 checks with a deliberately messy workbook (`tools/fixtures/messy.xlsx`) and a
  messy cellar, on a plain sheet and an encrypted one.
- `node tools/tidy-ui-test.js`: 15 checks on the corrections and Tidy up in the browser.
- `node tools/big-import-test.js`: 18 checks with a 10 000-row list (`python3 tools/make-big-import.py` writes
  `tools/fixtures/big.xlsx`: 1 500 producers, typos, repeated headings, a totals row). It runs through the real
  Code.gs in parts, then the same list again (bottles added), then Tidy up in parts, and checks that every bottle
  is kept.
- `node tools/big-import-ui-test.js`: 13 checks on the same list in the browser:
  - a plain sheet: import 25 parts, page through 10 000 wines, search, Tidy up;
  - an encrypted cellar: import, then log in again.

**Big cellars in the page.** The cellar and Enjoyed tables show 200 wines at a time with *Show more* and *Show all*.
A wine's details are built when it's opened, and search waits for a pause in typing once a cellar has more than
2 000 wines. With 10 000 wines the cellar opens in about 3 s; it used to take 35 s.

## Where the bottles are (API 31)

Each wine can have a **location**: free text such as "Kælder, reol 3, hylde 2" or "Køleskab, række 4".
- **Setting it:** inline under 📍 in the wine's details, in the Add form, or in ✏️ Edit details (which now also
  edits the source and note). Earlier locations are offered as suggestions.
- **Seeing it:** it shows under the wine's name in the table, and search finds it.
- **Filtering:** the location filter groups wines by the part before the first comma ("Kælder", "Køleskab"), and
  offers "No location yet".
- **The sheet:** it lives in a `Placering` column, created the first time you use it.
- **Import and export:** import maps `Placering` / `Location` / `Bin` / `Lagerort` / `Hylde`… to it, joining
  CellarTracker's Location and Bin. Export writes the column, so it round-trips.

## Storage: fridges, racks and cellar rooms (API 68)

The **Storage** page (`#storage`, a tab next to Journal and in the phone's bar) draws what the wine is kept in, with
every bottle in its place: wine fridges with zones, racks, bin cabinets, wall niches, wooden cases, and cellar rooms
with hallways and doors, seen from the front, on a floor plan or in 3D. Bottles move by drag and drop, by tapping a
bottle and then a place, or all at once by their location (*Place by location*: "fridge upper", "cellar rack 2").
It is in all four languages, like the page around it, the tours and the front page.

- **The code:** `storage.js`, loaded the first time the page opens, mounts the planner in a shadow root, so its
  styles and ids stay apart from the cellar page's. The 3D view uses three.js r128, kept in `vendor/three.min.js`
  (MIT, its licence header kept; the CSP allows only the site's own scripts).
- **The bottles are the cellar's:** a layout names wines by producer, name, vintage and size, never by row. Opening
  the page, and every change in the cellar, reconciles the two: a bottle drunk or deleted in the cellar leaves its
  place; a new one waits under *Not placed yet*. *Drunk* on the Storage page marks it drunk in the cellar, and a wine
  added there is added to the cellar. It opens only once the cellar has loaded, so an empty list is never taken
  for "everything drunk".
- **Saving:** the layout is JSON in a `Lager` tab (`storage`/`setstorage`), written after a 3-second pause in the
  work (and at once on leaving the page or the tab), without the site's waiting mark (`cellar-qol.js` leaves
  `setstorage` out),
  in 40,000-character parts, at most 4 MB. Each save carries the version it started from; if another device saved
  in between, the server says `stale-storage`, the page shows that device's layout and asks to redo the change.
  An encrypted cellar keeps `Lager` among its sealed tabs (`vault.js`), so the server never sees it.
- **Languages:** the planner's texts are English in `storage.js`, wrapped in `_t()` (with `{0}` for what's filled
  in) and nouns counted by `pl()`; `storage-i18n-da.js`, `-de.js` and `-fr.js` hold the translations and load with it
  in the member's language. Picking another language while the page is open draws the planner again from the
  layout it holds (after its save has finished), without asking the server. Names the member gave (a rack, a room)
  stay as they are; new ones are made in the member's language. *Place by location* and *Import a list* read
  locations in all four languages ("køleskab øverst", "Keller hinten Regal 2", "cave gauche casier 3").
  `node tools/storage-i18n-keys.js` lists every text, and `i18n-test.js` checks each dictionary has them all, with
  the same `{0}`s. `storage-demo.html` takes `?lang=`, else the language picked on the site, else the browser's.
- **Placing what's already on the shelf:** tapping a free place asks *Which bottle goes here?*: the bottles waiting
  under *Not placed yet* are listed first, and typing searches every wine in the cellar (accents and case ignored).
  A wine whose bottles all have a place can still be picked: one moves here from where it was. Enter takes the first
  match, and with *Then go to the next free place* on, the panel moves on, so a rack is filled one name after the
  other. *Not placed yet* gets the same search once it holds more than 8 wines.
- **Mapping a real collection:** setup asks what to do with the bottles not placed yet. *I'll put them in their places
  myself* is picked for a member (the demo fills with samples instead): Create opens straight on the first free place
  with the search ready, so you stand at the rack with the phone and go row by row. From the end of a rack the panel goes
  on to the next rack (in a fridge, from the upper zone to the lower), then back to places passed over. *Empty here, skip* passes a hole that is empty in real life;
  with the search empty, the wine just placed is first as *Same again* (Enter places it), for six of the same in a
  row; a line under it counts *143 of 250 bottles placed*. *Place them for me* still places everything at once
  (quick, but not where the bottles really lie).
- **Rows behind in a fridge:** placing walks a deep shelf as you see it, the front row left to right, then the row
  behind. When the row behind can't be seen without taking the front out, a free place behind offers *Order not known
  on shelf N*: you name what lies behind in any order, the row is outlined with a ?, and Find calls those bottles
  *shelf N, somewhere behind* (kept per shelf in the layout as `ro`; Undo takes it back).
- **Sizes:** each section's header has *Size* (rows, columns, shelves, bottles per shelf, bottles deep, what a hole
  holds); *Customize* changes everything at once. A fridge shelf can be up to 4 bottles deep, the rows behind straight
  or *staggered* (half a bottle over, as most fridges stack them), drawn back row first and named "behind" / "row 3
  from the front"; the setup wizard asks for both.
  In 3D the rows lie as in a real fridge: straight rows one bottle (30 cm) behind the other, bottoms to the glass;
  staggered rows turned round in turn, half a place over, the turned bottle's body beside the front bottles' necks.
  Places are then 11.4 cm apart (a 4 cm gap), which lets a pair nest in 43.7 cm instead of 60: worked out on the
  3D bottle's own profile (a narrower gap saves almost nothing, 51 cm at 3 cm). A fridge in a room carries its count.
- **Rooms first:** a tab is a room, and racks, bins, boxes, loose bottles and fridges stand in it. Underneath, a room
  is a store of kind `room` (or a `cellar` with several rooms, shown as *Cellar › Room 2*); its sections are what
  stands in it, and a fridge is its own store standing in it by `at: {sid, room, x, z, a}`, drawn as one cabinet on
  the plan and in 3D. Every fridge stands in a room: there is no fridge tab of its own. A room's name is its tab's
  and its plan's *Name*: one name, one place.
- **Layouts from before** are converted when they load, a backup *Before rooms came first* kept first: a rack's or
  boxes' storage whose one room had another name ("Vinreol" with its room "Hovedrum") becomes the room, its one rack
  taking the old name, and a fridge that stood nowhere moves into the first room (or a new *Kitchen*). It runs once.
- **Setup is room by room:** *+ Add room* (the one way in, at the end of the tabs) opens a room to name and its
  *What stands here?* buttons (rack, wine fridge, boxes, loose bottles, cellar racks), then *Another room*. Two
  helpers fill it in: *Suggest for my N bottles* (from the bottles not placed yet; in the demo the total) picks a
  fridge, racks and boxes with about a fifth spare, and *Describe it in your own words* reads plain Danish, English,
  German or French ("Stue: en vinreol 6x8, et køleskab til 66 flasker og 3 kasser. Kælder: 2 reoler") into rooms
  and cards, says back what it read, and leaves the rest to fix by hand. It runs in the browser, no server.
- **No dead ends:** a room may be empty (its front view says how to fill it); a fridge keeps at least one shelf but
  *Remove fridge* takes it away; *Remove room* takes the room and what stands in it, the bottles to *Not placed yet*;
  on the last room the same button says *Start over* and opens setup with *Replace everything*. A room with only a
  fridge in it opens on the fridge's shelves.
- **The same controls in every view:** the open room's tab ends in ＋ and ⋯. ＋ is the *+ Add* menu for that room
  from Front, Plan or 3D (a door, another room or a hallway switches to Plan, where they are drawn); ⋯ renames the
  room or removes it (tap twice; Undo brings it back). A selected rack, box or fridge has its panel in every view:
  name, *Stands in* (for a fridge: any room of any storage, one list), turn, *Remove* or *Remove fridge* (tap
  twice). *Delete* does the same as that Remove, also twice, and Escape closes a menu.
- **The plan:** *Plan* on a fridge shows its room with it selected. The selected item has a bar with ⟲ ⟳ to turn
  it, as well as dragging and *R*.
- **One + Add menu:** the plan's toolbar is one row (room, name, size, *+ Add*, *Tidy up*); *+ Add* holds what can
  stand in that room (rack, bin cabinet, wall niches, empty box, loose bottles, a case you bought, a wine fridge) and
  the room itself (door, another room, hallway).
- **Tabs are rooms:** under the open room sit what stands in it as sub-tabs: a thing's own name when it's the only
  one of its kind (*Vinreol*), else the kind (↳ *Racks*, *Bins*, *Boxes*, *Loose bottles*), and each fridge, with
  their counts. The room's own tab shows all of it, a kind's sub-tab only those sections, a fridge's its shelves.
  Plan and 3D always show the whole room. A jump to a bottle (Find, Go there) opens the room and kind it is in.
- **A fridge in a room, in 3D:** a fridge that stands in a room has that room as its Plan and its 3D (the fridge
  selected, the camera flown to it); its shelves and bottles show behind the glass door. Open on it goes to its own
  shelves in Front view. Names the planner gave in English (Rack, Upper zone, Box 2, the sample's) show in the page's
  language when a layout loads; names a member typed stay as typed.
- **On a phone:** the planner fills the screen. Find, Details and Not placed are tabs of a sheet at the bottom (tap a
  tab or swipe the handle: lowered, half, full); a tapped bottle opens Details. Set up, Import, Customize, History,
  Backups and Help are in ⋯. In 3D a finger moves the room, as in a map app: pinch to zoom, twist to turn, two
  fingers up or down to tilt (a mouse still orbits). In the app the sheet sits on the tab bar (`--stg-bot`) and the
  sommelier button steps aside on Storage.
- **Boxes and loose bottles:** a rack's or cellar's plan adds an empty box (6 places, *Size* makes it more) or
  loose bottles (a `case` zone with `loose: 1`: places with no box, no lid and no stacking, drawn dashed on the plan
  and as bare bottles in 3D); *Customize* adds several, and the wizard's rack card asks for both. *A case you
  bought* is the other thing: a new case of one wine, added to the cellar too.
- **Many bottles at once:** *Select several* › *Select all*, tap the few that are right to leave them out, *Take
  out*: they wait under *Not placed yet*.
- **Help:** a *?* by the title opens *How do I…* (placing, sizes, depth, the plan, moving, the cellar, deleting or starting over, undo), and
  small *?*s by the views, a free place, *Customize* and *Size* open their topic.
- **The rest of the site knows:** app.js reads the saved layout itself (`stgInfo()`, matching wines as `syncWines`
  does), so the cellar's list shows each wine's place as a pin (a wine's own row and the sommelier get the exact places:
  "Rack: row C, column 5", "Wine fridge › Upper zone: shelf 2, no. 3, behind") (*Show it in Storage*, which opens the page with its
  bottles selected), as does a wine's own row. The sommelier gets the places as locations, and `ctx.storage` (the
  sections with what's free, what waits for a place) answers "where is there room for 6 bottles?", "where should I
  put the Leflaive?" (next to its own, else a fridge for white and bubbles) and "what is not placed?" in four
  languages.
- **Undo and history** are the planner's own, per device; logging out drops the planner, and the next member gets
  a new one.
- **Telling members:** the front page has a card for it (`landing-biz.js`, above the one for business) that leads to
  `storage-demo.html`, the planner with a sample cellar that stays in the browser. A member who has seen the intro
  tour gets a one-time note; *Show me* opens the page and its own tour (`TOUR.start(0, "storage")`, 7 steps). The
  intro tour has a stop on the tab.
- **Tests:** `tools/storage-ui-test.js` (the first visit, saving, the cellar leading, a stale save, a phone, the
  note and the tour, the front page card, the demo, an encrypted account, the planner in Danish, German and
  French, placing by search, the cellar's pins, a staggered fridge standing in a room) and the storage questions in
  `tools/sommelier-test.js`.

## Suggestions in Add wine

As soon as the name, commune or region says where a wine is from, the empty fields fill themselves in:
- **What fills in:** the grape for the colour, the colour itself, the region and the country, plus the commune and
  classification for a Burgundy vineyard.
- **Examples:**
  - a red Bourgogne is Pinot Noir and a white one Chardonnay, but Bourgogne Aligoté and Bouzeron are Aligoté;
  - Meursault is white, Mosel is a white Riesling from Tyskland, Barolo is Nebbiolo from Piemonte, Champagne is
    sparkling;
  - "Clos St-Jacques" finds Gevrey-Chambertin and 1. cru.
- **How it works:** `WINE_KB.suggest` in `wine-kb.js` picks the longest appellation written in the fields;
  `BURG_MATCH.place` in `burgundy-match.js` knows the atlas's climats. A premier cru needs its commune, unless no
  other vineyard has its name.
- **Your changes win:** suggested fields have a dashed border and a ✨ note saying where they came from. They keep
  following your changes (pick White and Pinot Noir becomes Chardonnay) until you type in them yourself. Nothing you
  typed is overwritten.
- **A wine you already have** still fills in from the cellar first.
- Test: `node tools/add-suggest-ui-test.js` (23 checks, including what is saved and the wider page).

## More views of the cellar

Four panels in the overview, each shown once there's something in it. Money only shows with **Show prices**.
- **When they need drinking:** bottles by the year their drink window closes. Past windows come first, then this
  year and next, then two years at a time, then five (to 25 years out), then later. The coming two years are
  marked. It uses your own windows, or estimates. For top producers the estimate is stretched in proportion to
  the wine's own span (icon +35 %, top +20 %, well regarded +15 %), not by a fixed number of years.
  A click on a bar shows those bottles in the list (again, or Clear filters, takes it off).
- **Value against what you paid:** for bottles with both a price and a value: what you paid, what they're worth,
  the difference in kr and %, and the biggest gains.
- **Bought and drunk by year:** bottles in by acquired date and out by drunk date, for the last ten years, with
  what was spent.
- **Price bands:** bottles by what one cost: under 200, 200–500, 500–1.500, 1.500–5.000 and 5.000+ kr.

Tested in `tools/layout-ui-test.js`: every bottle is counted once, and the value panel waits for a value.

## Your own overview

The overview starts with six panels: **Cellar insights**, **When they need drinking**, **Regions**, **Map**,
**Vintages** and **Value against what you paid**. **✎ Customise** at its top lists them with ↑ ↓ to move and ✕ to remove, and
the rest under **＋ Add a chart**. **Reset to default** puts the six back. Enjoyed has its own (all three to start).
The layout is kept on the device and, for an encrypted account, as one small encrypted record in the vault
(`meta:prefs`), so it follows to other devices. When the two differ, the one changed last wins. It holds panel names
only, never wines.

## Members, sign-up and the owner's admin page

- **Business accounts (API 56):** one business kind (a restaurant, a bar, a shop or a domaine; the restaurant,
  merchant and winemaker of before open as it). A member gets it when the owner presses **Make business** beside
  their name in Admin (after they've written and agreed a price, see `business.html`); their Account then offers
  *A business*. **Business: on** turns it back to a private cellar; nothing stored is deleted either way. The
  owner, test users and staff logins may choose it anyway. Needs `Code.gs` 56 deployed (a `Business` column is
  added to the users sheet by itself). The front page shows *For business* below the login (`landing-biz.js`,
  loaded only there), and every page's footer links to `business.html`.

- **Private for now:** with `SOCIAL` off (the default in `Settings.gs`) there is no feed, no sharing and no
  follows, and no answer from the server names another account. `SOCIAL: 'on'` brings the feed back.
- **Sign-up** asks for a username (3–24 letters, numbers, `.` `_` `-`), an email (required; only the owner sees
  it), the invite code and the password twice. An eye shows the password. The password needs at least 10
  characters, may not be the username, and may not be a common password. All of this is checked in the page
  before anything is sent; the server checks the username and email again and refuses a taken name.
- **Admin** (only for the owner, by Account): the members with email, sign-up date and the day they last used
  the site; invite codes made 1–10 at a time with a note, a ready invitation to copy (link and code), and a way
  to withdraw an unused code. What's in a cellar is never there: it's encrypted. `makeInvites()` in the Apps
  Script editor still works too.
- **Usage** (Admin, last 30 days): members active each day as bars, and totals of logins, sign-ups, cellar saves,
  atlas visits, the pages opened, imports, exports and sommelier questions. They come from a `Stats` tab in the master
  sheet, a row a day and a column per count, kept about 400 days. The server counts its own events; a page may only
  add page counts (at most 50 of each per call) and never a name, an address or anything from a cellar.
- **Remove a member** (Admin → Remove, then type their username): the same clean-up as the member deleting
  their own account. Their Drive folder goes to the bin (30 days), their name comes off their invite code, their
  row leaves `Users`, and every device they're logged in on is signed out. The owner's own account can't be
  removed this way.
- **Account help** (Admin → Account help → Turn on, once): for a member who has lost both their password and their
  recovery code. The owner's browser makes an RSA-OAEP key pair; the public half and its fingerprint go in the owner's
  `Users` row, the private half too but encrypted with the owner's own data key (so it follows the owner's login to
  any device, and the owner's own recovery code covers it). Each member's browser wraps the member's data key to the
  public half (`WrapAdmin`): at sign-up, at a login with the password, after a recovery, or, for a session that came
  back without the password, by asking for it once. **Help back in** (on a ready member) unwraps that in the owner's
  browser, makes a fresh recovery code and sends the server only the new wrapped copy; the member's old code stops
  working, and the member uses "Forgot password?" with the new one. It's logged (`admin-recovery`). The server never
  holds anything that opens a cellar. Browsers wrap only to the key whose fingerprint is pinned as `ADMIN_KID` in
  `config.js` (until it is pinned: the first one each browser saw), so a tampered server can't slip in its own key.
  The owner can, technically, open any member's cellar this way; the privacy page says so.

## Adding a wine: the lists

- **Classification** follows the country:
  - France: AOC, Premier cru (stored as "1. cru"), Grand cru, plus Cru classé and Cru bourgeois for Bordeaux;
  - Germany: Kabinett, Spätlese, Auslese, Beerenauslese, Trockenbeerenauslese, Eiswein, Grosses Gewächs, Erste Lage;
  - Austria: Smaragd, Federspiel, Steinfeder, the VDP-style levels and the Prädikat;
  - Italy: DOCG, DOC, Riserva, IGT; Spain: DOCa, DO, Crianza, Reserva, Gran Reserva; Portugal: DOC, Reserva, Vintage, LBV.
  **Other…** takes any text. A value a wine already has (Special club) stays selectable on that wine.
- A Riesling's estimated window follows its Prädikat: Kabinett 2–15 years, Spätlese 3–25, Auslese 5–30,
  BA/TBA/Eiswein 8–50, Grosses Gewächs 3–20.
- **Quick picks** under Country (the usual six and your own) and Location (the places you use most): one tap
  fills the field; typing still works.
- The **average bottle** counts only bottles with a price.
- **Several at once:** "Several at once? Type them in a table" in Add wine (or "Type them in a table" in Import)
  opens a small sheet: producer, wine, vintage, bottles, price, location. Tab and Enter move between cells (Enter
  adds a row at the end), and rows copied from Excel or Numbers paste straight in. "Check the wines" runs them
  through the import's own check (one spelling per thing, wines already in the cellar get their bottles added),
  "Back to the table" keeps what was typed.

## Big cellars

The wine list and Enjoyed show 100 wines at first. The next 100 come by themselves as the end of the list scrolls near,
and **Show all** shows the rest. Search, filters and sort always cover the whole cellar, and a wine's details are
built only when it's opened.

Tested in `tools/customise-ui-test.js` (and the layout in `tools/vault-test.js`).

### Test accounts: made-up cellars and a messy sheet

A member whose username starts with `test` (any case: `test1`, `TestKim`) gets a **🧪 Test data** button by the
others (in the phone's ⋯ menu too); `testkit.js` is loaded only for them. It does two things:

- **Fill the cellar** with the number of bottles you type (1–20,000): invented producers across the main regions,
  vintages 1990–2023, prices, places, seven in ten with a drink window. They go in through `addmany` in parts, like an
  import, so a big number takes a while.
- **Download a messy sheet** (.xlsx or .csv, the rows you choose) to try **Import** with: headings in three languages
  and odd words (`Vinproducent`, `Ant.`, `Jahrgang`, `Pris pr. fl.`, `Hvor?`), prices as text (`1.234,00 kr.`,
  `DKK 450`, `450,-`), `6 fl.` for bottles, regions misspelt and in capitals, the vintage inside the name, a heading
  repeated where two lists were glued, blank rows, `#N/A` and a totals line.

There's no "empty the cellar" button: make a new test account instead. `tools/make-test-cellar.py` writes the same kind
of cellar as an .xlsx, for an account that isn't a test one. Tested in `tools/testkit-ui-test.js` and
`tools/messy-test.js`.

## Sommelier (offline questions)

The 🍷 button at the bottom right of the cellar opens a small chat that answers wine questions **without a server
or tokens**: everything runs in the browser from data already on the site, and nothing you type is sent anywhere.
It understands typos and English, Danish, German and French, and answers in the interface language.
- **Grapes and appellations:** "What grape is Sancerre?", "Was ist Riesling?" (`wine-kb.js`, plus grape profiles
  in `sommelier-data.js`).
- **Vintages:** Burgundy from the atlas's vintage chart ("is 2005 good for red Côte de Nuits?"); Bordeaux,
  Sauternes, Champagne, Rhône, Barolo, Tuscany, Rioja, German Riesling, Napa and Port from rough 1–5 star
  consensus charts in `sommelier-data.js`. Those charts are a guide, not gospel.
- **The atlas:** climats (owners, monopoles, a link to the map), communes and producers.
- **Practicalities:** serving temperatures, decanting, storing and opened bottles, terms like "tertiary" or
  "élevage", and food pairing ("what goes with duck?"), suggesting matching bottles from your cellar.
- **Your cellar:** "where is my Rousseau", "what should I drink now", "how many Barolo do I have", "oldest wine".
- **What's due:** "which wines should I drink this year" (windows closing this year, or by the end of next year
  for "soon"), and "what is past its peak".
- **What you have most of and what's worth most:** "which producer do I have most of" (also by region, grape,
  country and vintage), and "my most valuable bottle" (by value, else what you paid).
- **A wine in a given year:** "is 2019 Barolo ready?" weighs the vintage against how long that wine keeps
  (too young / in its window / past it), with the year's rating.
- **A dish wins:** "what should I drink tonight with steak" pairs with the steak and picks from your ready bottles.
- **Producers beyond Burgundy:** about 60, from Bordeaux, the Rhône, Champagne, Piedmont, Tuscany, Spain,
  Germany, Alsace, Austria, the Loire, Portugal, California and Australia (`sommelier-world.js`), plus the profiles
  in `notes.js`. "Krug or Bollinger?" describes both side by side.
- **Your cellar as data** (`sommelier-query.js`): "what did I buy last month?", "how much is my Burgundy worth?", "my 3 oldest
  reds", "which shop do I buy most from?", "am I buying faster than I drink?". It reads a question as a query (count, list,
  sum, average, ranking, groups, share, against each other) with filters (colour, place, producer, grape, vintage, price,
  dates bought and drunk, rating, not opened), in four languages. The next message ("only the reds", "how much are they
  worth?", "which one should I open?") changes what it names and keeps the rest. Each answer ends with how the question was
  read, and a word it doesn't know is said, not skipped. Tests: `tools/sommelier-query-test.js`.
- **To talk to** (`sommelier-chat.js`): after a pick, "why that one?", "what do we eat with it?", "how long can I keep it?" are
  about that bottle, also with small talk in between. "What should I drink tonight?" gives one bottle and why. A joke, a
  fact, Beaujolais Nouveau's next date, and names people mix up (Fumé and Fuissé). Tests: `tools/sommelier-chat-test.js`.
- **The cellar as a whole** (`sommelier-report.js`): "rate my cellar" (a score, its parts and how they're made), "give me an
  overview", "what should I improve?" (it also checks whether you reach the bottles in time at your pace, the most urgent
  first), "what is my taste?" (averages weighted by how many scores they rest on), "do I like expensive wines more?" (rank
  correlation), "am I drinking fast enough?", "how has my cellar grown?", "my year in wine", "when will my wines be ready?". Tests: `tools/sommelier-report-test.js`.
- **Which bottle, for whom** (`sommelier-evening.js`): "white for Friday, 5 of us", "a gift for my boss, max 500", "bubbles
  for midnight, we're 10", "something for the sauce". In this order it weighs the risk that a bottle is dead (it then names
  a spare), the size of the table and the price, whether the wine is at its best, the food, how many are left, and your own
  ratings. It gives the reasons with the pick. The next message changes only what it names: "nicer", "not that one",
  "back to the first". The best years are rules of thumb, narrower than the drinking window on the wine.
- **More terms:** Chablis's seven grands crus, the Beaujolais crus, Alsace grands crus, the 1855 first growths,
  super seconds, crus bourgeois, Saint-Émilion's classification, Barolo's MGAs, Gran Selezione, Port styles,
  Wachau's Smaragd, Charmat, pét-nat, why Burgundy costs so much, opening an old bottle.
- **Value:** "a good-value Burgundy", "billig Bordeaux": where to look in the region, and the cheapest picks.
- **How it talks:** it thinks for about two seconds ("Thinking…" with three dots) before answering. Many answers
  open with a short line that fits the question ("Let me look in your cellar…", "Ah, vintages — my favourite
  subject."), and some end with a hint at what else to ask. A long answer is shown from the question down.
  `SOMMELIER.chat()` adds this; `SOMMELIER.answer()` is the plain knowledge.
- **Follow-ups:** "and 2013?" or "hvad med Barbaresco?" re-asks the last question with the year or the wine
  swapped.
- **How long it keeps:** "How long can I keep Barolo?" (8–30 years) or "…a 2010 Bonnes-Mares?" (2020–2040).
  - Typical spans for about 100 appellations, Burgundy by level (regional, village, premier cru, grand cru) and
    grapes as a fallback.
  - With "my", the drink windows of your own bottles.
- **Two years against each other:** "red Côte de Nuits, 15 or 13?" → "2015, by far: 98/100 against 90/100", what
  each year was like and when to drink it. For a hard year: if a producer made a fine one, hats off to them.
  Short years in pairs ("15 or 13", "'15 vs '13") are understood.
- **The best years:** "best vintages for red Côte de Nuits" (95+ from the atlas chart), "a good Champagne vintage"
  (★★★★★ from the charts).
- **Comparisons and places:**
  - "difference between premier cru and grand cru", "Barolo vs Barbaresco";
  - "where is Chablis" (when it isn't in your cellar);
  - "what soil is in Chablis". Style and soil notes for 45 key appellations also appear on their cards.
- **Recommendations:** "recommend a wine from Piemonte", "a white Burgundy under 60 €", "anbefal en champagne
  under 500 kr", "what Riesling should I buy". First your own bottles that fit and are ready, then wines worth
  buying, one per price band from everyday to special. Prices are in € (with kroner in Danish), and a budget
  in €, kr or $ is read.
  - The wines come from ~100 picks from well-known producers in `sommelier-data.js` (`PICKS`), with rough shop
    prices for a recent vintage.
  - With no place named, it starts from the region you drink most.
  - "If I gave you 1000 euros, which wine would you buy?" gives one great bottle, or six at about a sixth each.
- **Opinions:** "Do you prefer white Burgundy or Danish white?", "Barolo or Barbaresco?". It picks one and says
  why: how long each keeps, the price range, and how many bottles of each are in your cellar. Between two
  greats, it calls it a close call and lets your cellar decide. Country adjectives (dansk, Italian, französisch…)
  are understood.
- **70 terms:** brett, Kimmeridgian, the 1855 classification, left and right bank, dosage, bottle sizes, glasses,
  glasses per bottle, calories and units, reduction, VA, solera, puttonyos…
- **A bottle from your own cellar:** "en af mine gode flasker bourgogne", "something under 200 kr", "bobler til midnat":
  picked from what's left and ready, by place, colour, grape, budget and the dish asked about just before.
- **Files:** `sommelier-ui.js` (the chat), `sommelier.js` (the engine) and `sommelier-data.js` (its knowledge) load only
  when the panel is first opened. Tests: `node tools/sommelier-test.js` (355 checks on the engine) and `node tools/sommelier-ui-test.js`
  (16 checks in the browser, including that asking sends nothing to the server).

## Surveyed vineyard outlines (INAO)

The atlas can draw the real vineyard boundaries from INAO's *Délimitation
parcellaire des AOC viticoles* instead of its schematic grid:

1. Put the INAO files in `data/inao/`. They can be GeoJSON or a shapefile
   (`.shp` + `.dbf`); Lambert-93 coordinates are converted automatically. The
   whole national file works, but a Côte d'Or extract is faster.
2. Run `cd tools && npm install && cd .. && node tools/inao-import.js`.
3. It writes `burgundy-geo.js` and prints a report:
   - atlas vineyards without an outline (village lieux-dits and enclaves are
     expected here)
   - INAO names it couldn't match to a vineyard, which it never guesses
   - vineyards whose surveyed area differs from the atlas's figure by more
     than 20%

   The source is the national shapefile on data.gouv.fr
   ("Délimitation parcellaire des AOC viticoles de l'INAO"); the importer keeps
   departments 21 and 71 (for Maranges) by INSEE code. INAO repeats the
   appellation as the denomination for grands crus and village AOCs and spells
   premiers crus in full ("Vosne-Romanée premier cru Les Suchots"); spelling
   variants are mapped in `ALIAS`. Two areas are adjusted: Clos de Bèze is
   taken out of Chambertin (it may be sold as Chambertin), and the combined
   Charmes/Mazoyères area is split east–west by the atlas's area ratio, which
   the drawer flags as an estimate.
4. Then run `node tools/cadastre-climats.js`, which adds outlines for the atlas's
   village climats. INAO doesn't delimit them, so they come from the Etalab
   cadastre:
   - Most are a cadastral lieu-dit (La Colombière, Aux Réas, La Justice…),
     clipped to village-appellation land, minus anything drawn as a premier or
     grand cru. Part of La Combe Brûlée, for example, is the 1er cru Aux Brûlées.
   - A clos is its named parcels. Clos du Château is Vosne AL 105 + 106,
     83 a 04 ca, the domaine's exact figure. Clos Goillotte is AL 317, the
     walled square on rue de la Goillotte (55 a 63 ca; Prieuré-Roch gives 0.55 ha).

   The panel calls the result "Cadastre area". The script patches
   `burgundy-geo.js`, so rerun it after every `inao-import.js`, and then rerun
   `dem-import.js` and `geol-import.js`. It prints the climats still without an
   outline: the enclaves inside a cru (Clos des Ruchottes, Clos des Cortons,
   Enfant Jésus, Clos de la Chapelle).

Once `burgundy-geo.js` has outlines, the atlas opens on the surveyed map with a
scale bar, and a **Surveyed / Schematic** switch on the map changes between the
two; the choice is remembered per browser. The surveyed map turns in 15° steps
(⟲ ⟳ or the `[` `]` keys; 90° gives the classic "slope up" view) and the compass
puts north back up. A locator map shows where the view sits on the Côte, the pill
at the top names the commune under the centre, and a climat's details show the
published area next to INAO's delimited area. With the placeholder file (`BURG_GEO =
null`) nothing changes. Credit: INAO data from data.gouv.fr under the Licence
Ouverte; INAO notes the official boundaries are the plans held in the town
halls.

## Map furniture and terrain (IGN)

Two more importers fill in the surveyed map from IGN's Géoplateforme (Licence Ouverte). Both need curl and cache
their downloads in `tools/.topo-cache` / `tools/.dem-cache`, so reruns are quick:

- `node tools/topo-import.js` → `burgundy-topo.js`: roads and vineyard tracks, railways, streams, woods and planted
  vines, buildings, 5 m contour lines, place names (villages, hamlets, lieux-dits) and commune boundaries from BD TOPO,
  for the strip the INAO outlines cover. Coordinates are delta-encoded; the atlas loads the file after its first paint
  and shows buildings, tracks, minor contours and lieux-dits only when zoomed in.
- `node tools/dem-import.js` → `burgundy-dem.js` (sampling shared with the lieux-dits through `tools/dem-lib.js`): altitude band (5th–95th percentile), mean slope and the direction
  each climat faces, sampled from the RGE ALTI® terrain model on a grid inside its outline. A climat that wraps round
  a hill (Corton-Charlemagne) is marked "varied". These replace the estimated bands in the vineyard panel and drive
  the **By altitude** / **By slope** colour modes.
- `node tools/lieuxdits-import.js` → `burgundy-lieuxdits.js`: every cadastral lieu-dit on appellation land (Etalab
  cadastre, cadastre.data.gouv.fr, Licence Ouverte): 1,471 across the 52 communes, kept when it lies on an INAO outline
  (village, premier or grand cru). The cadastre writes in capitals without accents. Names get proper capitals and,
  where the atlas already knows the whole name, its spelling. Otherwise words are accented one at a time, but only a
  word the atlas always writes the same accented way ("Corvées", "Perrière"). Ambiguous words such as Prés/Près, or
  Échezeaux/Echézeaux, stay as written, and the import lists every change it makes. Each lieu-dit also gets measured
  terrain, sampled like the climats': altitude band, slope and the direction it faces. The atlas draws dotted outlines
  and names when zoomed in, replacing BD TOPO's own lieu-dit names. A tap on one (or a search, or a climat's list)
  opens its panel: area, terrain, and the climats it lies in. Downloads are cached in `tools/.cadastre-cache` and
  `tools/.dem-cache`.

`inao-import.js` also keeps INAO's premiers crus and Corton climats that the atlas has no notes for (about 300) as
extra climats on the surveyed map; those lying inside an atlas climat (Chassagne's Morgeot holds La Boudriotte, Les
Grands Clos…) are nested in it.

## Holdings check (the domaines' own websites)

`tools/holdings-sources.json` lists each domaine's official pages that name its wines or vineyards. 72 of the 121
domaines have one. For the rest it records why: no site, a dead or taken-over domain, or a site built in the browser.
`node tools/holdings-check.js` fetches the pages and finds the climats they name. It matches the way
`burgundy-match.js` does: commune names come out first, and a premier cru needs its commune nearby. It then reports
three kinds of difference against the atlas:

- climats on the site that the atlas doesn't give the domaine;
- climats the atlas gives it that the site never names;
- surfaces that differ.

Surfaces are read only where a page labels them ("Surface: 0,76 ha"). Such a page is read section by section, and a
figure the size of the whole climat is skipped. Nothing in the atlas is changed: sites lag, list négoce wines and
name neighbours in their stories.

- `ignore` (per domaine): differences someone has checked and found fine.
- `known`: everything the last `--baseline` run found. Those aren't repeated, so `--quiet` lists only what's new.
- `--selftest`: checks the matcher on the hard cases (Puligny-Montrachet isn't Montrachet; there are three Les Cras).

`.github/workflows/holdings-check.yml` runs the check on the 3rd of each month. It keeps the quiet report in one
issue labelled `holdings-check`, and comments only when the report changes.

The first full pass, in October 2026, read every domaine's site. A change went into the atlas only when that site
gave it and the checker found the climat on the same page; about 450 holdings and surfaces were added or corrected.
Pages the checker can't read (built in the browser or behind an age gate) were then read in headless Chromium, and
the 50 findings confirmed that way went in too. Sauzet's list (text in images) was read by eye, and Bouchard's from
its site's own data and technical sheets. The 7 still unconfirmed are in `tools/holdings-to-verify.md`.

## Languages

- **Interface:** `i18n.js` draws the flag picker (front page and atlas header) and translates; the choice is
  remembered per browser. The English text is the key, and each language's strings are a file of their own
  (`i18n-da.js`, `i18n-de.js`, `i18n-fr.js`): a page loads only the one it needs, in line while it is read, so
  nothing shows in English first, and fetches another when that flag is picked.
- **Atlas texts:** `burgundy-i18n-da.js`, `-de.js` and `-fr.js` hold translated climat, commune, domaine and soil
  texts, keyed like the English data. Anything missing falls back to English. A page names them in
  `<meta name="i18n-extra">`, and `i18n.js` loads the one for its language along with its own.
- **Vintage notes:** translated in `data/vintages/vintages-i18n.json`, built into `burgundy-vintages.js` by
  `tools/vintages-build.js`.
- **Cellar app:** fully translated:
  - the page, every dialog, the Enjoyed, wishlist, journal and feed pages, messages and tooltips;
  - dates follow the language too, and the producer reputation notes are translated in `notes-i18n.js`;
  - switching language redraws what's on screen;
  - the data itself stays in the sheet's words (Rød, Hvid, Bobler), whatever the language.
- **Test:** `node tools/i18n-ui-test.js` (21 checks) uses the app in Danish, German and French and fails on any
  English left where the interface talks.
- **Test:** `node tools/i18n-test.js` checks that every language has every string, with the same placeholders.

## Smoke test

`tools/smoke-test.js` drives the whole site in a headless browser against a fake
Apps Script backend, so no real data is touched. It covers the front page,
login, every cellar tab and dialog, the atlas (every colour mode, filter,
vineyard and producer panel, a correction) and logout, on desktop, phone and
dark mode. It reports page errors, failed requests and sideways scrolling.
Serve the repo with `npx http-server -p 8765 -c-1 .`, then run
`node tools/smoke-test.js` (needs Playwright).

## Changing the front-end

Merging to `main` publishes via GitHub Pages within a minute or two. But Pages
serves `app.js` / `notes.js` / `config.js` with `cache-control: max-age=600`, so
a browser that already has the old copy keeps using it for up to ten minutes —
the site then runs **new HTML against old JS**, which looks like the change
never shipped. Avoid it by bumping the `?v=` on the three `<script src=…>` tags
in `index.html` in the same commit as any JS change.

## Changing the code / deploying `Code.gs` updates

Edit the constants at the top of `Code.gs`, then **redeploy**: Deploy → Manage
deployments → pencil ✏️ on the active one → Version: **New version** → Deploy.
Editing the existing deployment keeps the same URL (no site change needed).
Then press **Log out** in the site and sign in again.

## Accounts (multi-user)

Others can keep their own cellar behind a username + password:

- **Invite people with personal codes (API 34):** in the Apps Script editor, pick `makeInvites` and press Run. It
  adds five codes like `AW-K7QM-3XPD` to an `Invites` tab and shows them in the log. Send one per friend.
  - Each code works once; its row then records who used it and when.
  - You can also type your own codes into the `Code` column.
  - A shared `SIGNUP_CODE` in `Settings.gs` still works, but a leaked shared code lets anyone in, so personal codes
    are safer. With neither, sign-up is off.
- A friend taps **Sign up**, picks a username/password + the invite code, and
  gets their own empty, encrypted cellar (see below). Everything (wines, enjoyed, journal, wishlist,
  ratings) is scoped to their own vault — they never see anyone else's, and neither do you.
- **Your own account** (once, at setup): put `OWNER_USER` and `OWNER_PASSWORD` in `Settings.gs`, then run
  `makeOwner` once from the editor and blank the password again. It points your account at *this* (the master)
  spreadsheet, so your existing wines carry over.
- **Accounts live in the `Users` tab of the sheet,** not in the script. Updating `Code.gs` never touches an
  existing account, yours included. There is no separate admin role: the owner is simply the account whose
  cellar is the master spreadsheet. To restrict atlas corrections to yourself, set `ATLAS_EDITORS` to your
  username.
- Remove someone: Admin → Remove on the site (it cleans up after them). Deleting their row from the `Users` tab
  by hand also locks them out, but leaves their folder in your Drive.
- **Signed in on several devices at once** is fine: the `Token` cell keeps the
  five most recent sessions, so logging in on a phone no longer signs out the
  laptop. To force every device of an account to sign in again, clear that
  row's `Token` cell. The site signs out after 60 idle minutes, and since API 34 the server forgets a session
  that hasn't been used for `SESSION_DAYS` (default 30). Each session is stored as `token@time`.

### Limits against abuse (API 34)

Apps Script never sees a visitor's IP address, so `Code.gs` counts per account (or, for sign-up, for everyone) in the
script cache, which forgets on its own:
- **Sign-up:**
  - at most `MAX_USERS` accounts (default 50);
  - at most 5 new accounts an hour;
  - 20 wrong invite codes in an hour pause sign-up for everyone for an hour.
- **Guessing passwords:** 5 wrong passwords (or recovery codes) lock that username for 15 minutes, counted from
  the last wrong try. The right password resets the count. Unknown usernames lock the same way, so the answer
  never tells whether an account exists.
- **What an account can store:**
  - a request is at most 12 MB, and a photo at most 5 MB;
  - an encrypted cellar holds at most 16 records and about 24 MB in all;
  - feed text is cut to size (2 000 characters per note, 500 per comment);
  - you can only follow real accounts.
- **How often:** per account per 6 hours, at most 30 posts, 100 comments, 60 photos, 100 atlas corrections and
  200 follows.

The site says each limit in words (in all four languages). Test: `node tools/abuse-test.js` (43 checks).

### Backups (daily since API 37)

Run `installDailyBackup` once from the Apps Script editor (Google asks you to allow scheduled runs). Every night
at about 04:00, `backupNow` then copies, into a dated folder under `Backups` next to the master sheet:
- the master spreadsheet: accounts, invites, feed, follows, atlas corrections and your own cellar;
- every account's own spreadsheet: its encrypted vault, or a plain cellar from before encryption.

Each backup has a `manifest.txt` of what went where. They are kept for `BACKUP_KEEP` weeks (8, so about 56
backups), and the newest 7 always stay. Without running anything new, a weekly schedule from before becomes daily
too: the daily check (`dailyReport`) makes a backup whenever the newest is more than a day old.
- **Recently deleted:** a wine deleted in the site isn't gone at once. Its row goes to a `Slettet` tab (in an
  encrypted cellar, one more encrypted tab of the vault) for 30 days, and **↩ Recently deleted** in the cellar puts
  it back exactly as it was. Tested in `tools/backup-test.js` and `tools/cellar-flow-test.js`.
- **Encrypted cellars stay encrypted in the copies.** Only their owners' passwords or recovery codes (or the
  owner's account help) open them, so a backup can't leak them.
- **Journal photos aren't copied.** They stay as files in Drive, and Drive keeps deleted files in its bin for 30 days.
- **Restore one account:**
  1. Put its username in `RESTORE_USER` and the backup folder's name (e.g. `2026-11-01T04:00`) in `RESTORE_FROM`
     in `Settings.gs`.
  2. Run `restoreFromBackup`, then blank both settings again.
  3. The account then uses a copy of the backed-up spreadsheet (the current one is kept, renamed "replaced"), and
     its devices are signed out so they reload.
- **Restore the master sheet:** open the backup copy and copy its tabs back into the master spreadsheet. The
  script is bound to the master, so the master itself must stay.
- **Test:** `node tools/backup-test.js` (17 checks) backs up two encrypted cellars, changes one, restores it, and
  opens it again with its owner's password.

### Tests on every pull request

`.github/workflows/tests.yml` runs `node tools/run-tests.js` on each pull request and on `main`: the Node suites,
then the browser suites in headless Chromium against the checkout. About 8 minutes. Run the same locally before a
PR: `node tools/run-tests.js` (or `--node` for the quick ones, or name suites: `node tools/run-tests.js abuse vault`).

### API gateway: a Cloudflare Worker in front of Apps Script (API 35)

Apps Script can't see who is calling, and runs only about 30 requests at a time per Google account, so a flood
aimed at its URL could make the site unusable (not unsafe: cellars stay encrypted and logins locked). `worker/index.js`
is a Cloudflare Worker (free plan) that sits in between:

- **Per IP address:** 120 requests a minute in all, and 10 a minute for logging in, signing up and recovery. It
  answers `too-many` (HTTP 429) beyond that. With the rate limiting bindings from `worker/wrangler.toml`, Cloudflare
  counts. Pasted into the dashboard without them, the Worker counts in its own memory, which is looser (each
  Cloudflare location and instance counts on its own).
- **Turnstile** ("are you human") on sign-up and recovery, when the Worker has `TURNSTILE_SECRET` and `config.js`
  has the widget's `TURNSTILE_SITE_KEY`. Logging in has no check, so it stays one quick request; the per-IP limit
  and the per-username lockout cover it.
- **Only the site:** browsers on another address get 403, bodies over 12 MB are refused, and Google's error pages
  come back as a short JSON error.
- **The secret:** the Worker adds `GATEWAY_SECRET` to every request. With the same value in `Settings.gs`, `Code.gs`
  refuses anything without it (`gateway`) before touching a spreadsheet. The Apps Script URL then lives only in the
  Worker's settings, and the old public one is archived.

Tests: `tools/worker-test.js` runs the Worker in Node in front of the real `Code.gs`. `wrangler dev` runs the same in
Cloudflare's runtime, `workerd`.

**Setting it up, in this order (the site keeps working throughout):**

1. **A secret.** Make a long random value, 40+ letters and digits, e.g. with a password manager. Keep it to paste
   twice.
2. **Apps Script.** Paste the new `Code.gs` (API 35). In `Settings.gs` set `GATEWAY_SECRET: '<the secret>'`. Then
   **Deploy → New deployment** → Web app (Execute as: Me, Who has access: Anyone) → Deploy. Copy its URL and keep it
   private. Leave the old deployment alone for now: the site still uses it, and it still runs the old version
   without the secret.
   - Check: the new URL with `?action=atlas` on the end says `{"ok":false,"error":"gateway","v":35}`.
3. **Turnstile** (optional but recommended): Cloudflare dashboard → **Turnstile → Add widget**. Name it AllWine,
   add the hostnames `allwine.dk` and `www.allwine.dk`, and choose Managed mode. Keep the **site key** and the
   **secret key**.
4. **The Worker.** Cloudflare dashboard → **Workers & Pages → Create → Worker**. Name it `allwine-api` → Deploy →
   **Edit code**, replace everything with `worker/index.js` → Deploy. Then **Settings → Variables and secrets**:
   - `API_URL` (Secret): the new deployment's URL from step 2;
   - `GATEWAY_SECRET` (Secret): the value from step 1;
   - `TURNSTILE_SECRET` (Secret): the Turnstile secret key from step 3, if you made one.

   Or, with Node installed: `cd worker && npx wrangler login && npx wrangler deploy`, then `npx wrangler secret put`
   for each of the three. This way also sets up the rate limiting bindings.
   - Check: the Worker's address (`https://allwine-api.<your-subdomain>.workers.dev`) in a browser says
     `AllWine API gateway`.
5. **Point the site at it.** In `config.js` set `API_URL` to the Worker's address and `TURNSTILE_SITE_KEY` to the
   site key. In the three pages' Content-Security-Policy, replace `https://*.workers.dev` with the Worker's exact
   address and drop the two Google hosts. (Or send the two values to whoever maintains the site.)
6. **Close the old door.** Once the site works through the Worker: Apps Script → **Deploy → Manage deployments**.
   Archive the old deployment, the one whose URL is in the git history. Its URL stops answering.

### Content-Security-Policy

`index.html`, `atlas.html` and `domaine.html` each carry a policy as a `<meta http-equiv>` tag (GitHub Pages can't
send headers), plus `referrer: strict-origin-when-cross-origin`.

- **Scripts:** only the site's own files; Turnstile's script on the cellar page.
- **No inline script:** an injected `<img onerror>`, `<script>` or `javascript:` link doesn't run. The pages have
  no inline scripts or handlers to begin with.
- **Requests:** only the API (Apps Script or the Worker), and IGN for the atlas's relief tiles and slope profile.
- **Images:** the site's own, `data:` and `blob:` (photos, exports), and IGN's tiles.
- **`'unsafe-eval'`** is allowed on the cellar and atlas pages only, because the encrypted cellar runs `Code.gs` in
  the browser through `new Function` (`vault-engine.js`). It doesn't let injected HTML run anything.
- **Inline styles** are allowed: the pages use `style=""` throughout, and styles can't run code.

`tools/csp-ui-test.js` checks that every real feature works under the policy with no violation, and that injected
script is blocked. Adding an outside service means adding its host to the policy, or the browser refuses it.

### The cellar page's layout

- **The list comes first.** The totals sit in one slim strip, and the wine list starts in the first screen: one line
  per wine, the name giving way (…) before anything wraps, and the whole wine shown when a row is opened.
- **The overview column.** Insights, regions, producers, style, vintages and the map (folded until asked for) sit in a
  column beside the list that stays in view while you scroll. Below 1180 px it becomes a fold above the list that
  remembers whether you left it open. Its charts are drawn for the width they get.
- **List / Timeline.** The drink-window timeline is a second view of the same filtered list, and the page remembers
  which view you used. "Collection over time" only shows once wines have an acquired date.
- **Phones.** Each wine is a two-line card, and the filters scroll away.
- **The other tabs.** Enjoyed uses the same layout. The Journal and the Wishlist are grids of cards, the Feed is one
  reading column, and the page tabs share the top row with Refresh, Account and Log out.

`tools/layout-ui-test.js` checks these with 120 wines, so a later change can't quietly bring back the long page.

### Privacy page and "Delete my account" (API 36)

`privacy.html` says, in all four languages, what is stored, where, for how long, and how to get it out or deleted.
It is linked from the login form and the Account dialog. Update it if what the site stores ever changes.

**Account → Delete my account…** asks for the password, then removes the account at once:
- **Files:** the account's folder in Drive (vault or cellar spreadsheet, journal and vault photos) goes to the owner's
  Drive trash, which empties itself after 30 days.
- **Shared tabs:** its feed posts, comments and follows (both ways) are removed, and its cheers taken back. Invites it
  used and atlas corrections it made stay, signed "(deleted account)".
- **The Users row:** removed, so every session ends.
- **The browser:** the device's copies are wiped.

Daily backups keep a copy until they rotate out (`BACKUP_KEEP` weeks). The owner's own account, whose cellar is the
master sheet, can't be deleted this way. Tested in `tools/account-test.js` and `tools/account-ui-test.js`.

### Watching it run (API 36)

Unusual events go to a **Log** tab in the master sheet (time, kind, username, detail):
- lockouts after 5 wrong passwords;
- rate-limit refusals, and requests without the gateway secret;
- server errors, sign-ups, and sign-up pauses.

At most 50 of a kind are written an hour, and only the newest 1000 rows are kept, so a flood can't become a flood of
writes.

`dailyReport()` emails you when the last 24 hours pass a threshold:
- 3 sign-ups, 3 lockouts, 5 errors, 20 rate-limit refusals or 10 gateway refusals;
- or the accounts reach 90 % of `MAX_USERS`;
- or there's no backup from the last 2 days (it first makes one if the newest is over a day old).

On a quiet day it sends nothing. **Run `installDailyReport` once** from the editor: it schedules the check for about
07:00 every day and sends a test email straight away. The first run asks to allow sending email. Alerts go to the
Google account that owns the script, or to `REPORT_EMAIL` in `Settings.gs`.

## Privacy: encrypted cellars (API 28)

Every account's private data is encrypted **in the browser**, so the server — and you, as the person who runs it —
only ever holds ciphertext. That covers the cellar, Enjoyed, the journal, the wishlist and journal photos. Feed
posts, follows and atlas corrections stay readable, because sharing them is the point.

- **Keys.** The password never leaves the browser. PBKDF2-SHA256 (600 000 rounds) turns it into a login key, which
  the server checks and stores only hashed, and a key that unwraps the account's random AES-256 data key
  (`vault-crypto.js`). The data key exists in the clear only inside the browser. During a session it's kept as a
  non-extractable key in IndexedDB, and it's dropped on logout and after the idle sign-out: 30 quiet days with
  **Stay signed in on this device** ticked (the default), 60 minutes without it.
- **Fast login.** Every request to Apps Script takes 2–3 seconds, so the device keeps a copy of the vault's
  encrypted records (IndexedDB `allwine-cache`, ciphertext only) and the account's key-derivation salt. A reload
  opens the cellar from that copy at once, and a login on a known device makes one request (the password check)
  before the cellar shows. The server's copy is fetched in the background and replaces the device's when it's
  newer; a save from an older copy is refused as stale and redone on the fresh one, as before. **Sign out** forgets
  the device's copy and the salt. A device that has never logged in makes three requests, as before.
- **Recovery code.** At sign-up, and at each existing user's first login on the new version, the site shows a
  recovery code once. It wraps the same data key, so a forgotten password can be reset from the login screen
  (**Forgot password?**). Without the password *and* the code, the cellar is gone — nobody can open it, you
  included. **Account** (top bar) changes the password or issues a new code. The account exists as soon as the
  code shows: if a phone reloads the page while it's on screen (a trip to the password manager), the login says
  the account was made, with the username filled in. Safari can leave IndexedDB hanging after the browser was in
  the background, so the device's copy and the kept key give up after 4 seconds and the cellar comes from the
  server instead. Tested in `tools/signup-resume-ui-test.js`.
- **Where it lives.** Each account has an *AllWine vault — name* spreadsheet with one `Vault` tab of encrypted
  chunks, plus a `Vault` folder of encrypted journal photos. `vault-engine.js` runs `Code.gs` itself in the browser
  over the decrypted copy, so the cellar logic is the same code as the server's. `vault.js` then writes back only
  the tabs that changed, with a version number so two devices can't overwrite each other.
- **Migration.** An account from before encryption logs in with its password one last time. The browser creates
  its keys, shows the recovery code, copies the plain tabs and photos into the vault encrypted, and reads
  everything back to compare. Only then does it tell the server to let the plain copy go:
  - **a friend's account:** the old spreadsheet and its journal photos go to the Drive trash;
  - **your account:** the Ark1, Journal and Ønskeliste tabs of the master sheet are cleared. The master sheet still
    holds the shared Users, Feed and atlas tabs.

  Trashed files stay restorable for 30 days, so **empty the Drive trash** once everyone has migrated, if you want
  the old copies gone for good. If a migration is interrupted, nothing is lost: the plain copy stays until the
  check passes, and the next login carries on.
- **What changes for you.** Your own cellar is encrypted too, so wines can't be edited in Google Sheets any more.
  Use the site instead; **⬇ Export** gives you an Excel or CSV copy at any time. The legacy `ACCESS_CODE` stops working once your
  cellar is encrypted.
- **What the owner can still see.** Usernames; how big each vault is and when it changed; feed posts; and the
  fact that someone logged in. Not wines, notes, prices, ratings or photos.
- **The trust you can't remove.** You deploy the code, so a changed version could capture keys. Users trust the
  published code in this repository; that's the limit of any web app.

Tests: `node tools/vault-test.js` (server and client modules, 34 checks), `node tools/vault-ui-test.js` (the
screens, 13), and `MODE=vault node tools/cellar-flow-test.js` (the whole cellar flow on an encrypted account,
including the migration, 36).

## Drive layout

Keep everything inside one folder so it doesn't sprawl as people join:

```
AllWine/                          ← your master folder (put the master sheet here)
├─ AllWine (spreadsheet)          ← your own cellar (the bound script lives on it)
├─ Journalfotos/                  ← your journal photos
├─ AllWine vault — adam           ← your encrypted cellar, after migrating
├─ Vault/                         ← your encrypted journal photos
├─ AllWine — anna/                ← auto-created for each signup
│  ├─ AllWine vault — anna        ← their encrypted cellar
│  ├─ Vault/                      ← their encrypted journal photos
│  └─ Journalfotos/               ← photos they share in the feed (plain, by design)
└─ AllWine — bob/
   └─ …
```

Just move the master spreadsheet into a folder — the script finds that folder
and creates every new user's subfolder (sheet + photos) inside it automatically.
Moving the sheet is safe: the script binds by file **id**, not location, so the
URL never changes.

Folders and sheets created before the rename are still called *Lindholm Vin —
…*; only new signups get *AllWine — …*. Renaming them in Drive is optional and
safe (everything binds by id), and so is leaving them alone.

## Domain (allwine.dk)

The site currently serves from `https://adamsinator.github.io/lindholm-vin/`.
Everything in the repo is already pointed at the new home — title, manifest,
canonical and Open Graph tags all say **AllWine / allwine.dk**. Only two things
are left, and they have to happen together:

1. **DNS** at the registrar for `allwine.dk`:

   | Type | Host | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `adamsinator.github.io.` |

2. **The `CNAME` file.** Once DNS resolves, add a file named `CNAME` at the
   repo root containing one line, `allwine.dk`, and push it (or set the custom
   domain in Settings → Pages, which writes the same file). Then tick
   **Enforce HTTPS** after GitHub finishes issuing the certificate.

Do *not* add `CNAME` before DNS is in place — Pages stops serving the
`github.io` URL as soon as a custom domain is set, so the site would be
unreachable until the records propagate. (This is why it was rolled back the
first time.)

Nothing else needs to change on cutover: `config.js` holds an absolute Apps
Script URL, and every other path in the app is relative.
