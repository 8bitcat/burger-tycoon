# Beslut – Burger Tycoon: Fast Food (rekommenderade val enligt rules/appstore.md, «Fråga aldrig Carl om inskick»)

- 2026-12-13 · Appen är den reserverade «Burger Tycoon: Fast Food» (Apple-id 6846572060, io.eightbitcat.burgertycoon); ingen ny app skapas.
- 2026-12-13 · Motorn är kopierad från Pixel Pizza (bygge 3): samma scener, köp, notiser, OTA, statistik och bygge hemma med xtool i WSL.
- 2026-12-13 · Köket är eget: stekhäll där båda sidorna ska bli gyllene, frityr med korgar och värmelåda; ordningen på lagren påverkar inte om burgaren är rätt.
- 2026-12-13 · 1.0 innehåller lokal 1–2 (Plåtvagnen, Hörndinern), som Pixel Pizza 1.0. Drive-in och Kedjan kommer i uppdateringar.
- 2026-12-13 · Köpen har samma prisnivåer som tycoon-spelen: Startpaket $1.99, Gourmetlagret $2.99, Fler menyplatser $1.99, kassapåsar $1.99/$3.99/$9.99.
- 2026-12-13 · Tornet: koncept-filen studio/fabrik/koncept/k-burgertycoon.json visar fasen; namnreservationens överskrivning togs bort så att fasen syns.
- 2026-12-13 · Grafiken är egenritad men i exakt samma stil som Pixel Pizza (upplösning, palett, rumsvy, figurstorlek, HUD, menyer) – Carl i chatten via sessionen «Hamburgarspel likt Pizzeria Tycon». Går före ljuslåda/neon/krom i KONCEPT.md.
- 2026-12-13 · Personal: kock + servitör i Hörndinern, ersätter kassören (Carl i chatten). Plåtvagnen är solo. Kocken steker, vänder och ställer färdiga biffar åt sidan och friterar; servitören bär ut och tar betalt; spelaren bygger burgarna.
- 2026-12-13 · Kockens andra egenskap är «Noggrannhet» (samma fält som servitörens vänlighet i sparfilen); en kock reagerar på 0,25–1,4 s, alltid inom stekfönstret.
- 2026-12-13 · Dagens gåva: sju kort (100/150/200/250 kr, mysterielåda 300–700 kr + 20 pommes, 350 kr, 600 kr), +10 % per dag i rad (högst +100 %); missad dag nollar bara bonusen. Knappen syns på startskärmen när en sparfil finns.
- 2026-12-13 · Ljudet görs av lokal AI i GPU-kön (jobb 000011, ca 6–8 h kö). Spelet har syntetiska reservljud för varje effekt, så bygget väntar inte på ljudet; AI-ljudet kommer med OTA om det blir klart efter bygget.
- 2026-12-13 · Burger Tycoon: ikonen är en egen pixelburgare (sesambröd, dubbel biff, cheddar) framför en röd neonring på turkos dinervägg, utan text; den ritas i Node utan spelets js/.
- 2026-12-13 · Burger Tycoon: servern burgertycoon.8bitcat.io väcks av ett Durable Object-larm varje timme i stället för cron, eftersom kontots fem gratis cron-utlösare var slut (betald plan vore en ny kostnad).
- 2026-12-13 · Burger Tycoon: lokala grenen döptes om från master till main (som Pixel Pizza); GitHub Pages från main, roten.
- 2026-12-13 · Burger Tycoon: undertitel «Diner cooking & restaurant sim» (en) och «Stek burgare, driv ditt diner» (sv); nyckelorden siktar på idle, grill, food truck, fries, hamburger.
- 2026-12-13 · Burger Tycoon: Gourmetlagrets korta text i App Store är «Wagyu, truffle mayo, onion jam, blue cheese» / «Wagyu, tryffelmajo, karamellök, blåmögelost» (Apples gräns på 45 tecken).
- 2026-12-13 · Burger Tycoon: Games → Simulation/Casual, 4+, gratis, 174 länder utan Kina, AFTER_APPROVAL; App Privacy som Pixel Pizza (DEVICE_ID analys + appfunktion, PRODUCT_INTERACTION analys, inte kopplat, ingen spårning).
- 2026-12-13 · Burger Tycoon: köpen ligger utan granskningsbild (MISSING_METADATA) tills spelet är ritat; bilden görs senare med tools/iap-bild.mjs.
