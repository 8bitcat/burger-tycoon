# Överlämning – Burger Tycoon: Fast Food (2026-12-16, kväll)

Apple-id 6846572060, bundle io.eightbitcat.burgertycoon. Allt är committat och pushat (main = origin/main).

## Läget nu
- **App Store:** 1.0 är ute (READY_FOR_SALE sedan 14 dec). **1.1 med bygge 3** har skickats in med AFTER_APPROVAL.
  **Inskickad 15 dec 19:12, inskick 8369a255-0887-4b12-a073-221c1666ad8b, WAITING_FOR_REVIEW.** Med i inskicket:
  bygge 3, de sex köpen (nu på 15 språk), 2 topplistor och 12 prestationer. Prestationen egen_burgare väntar
  till nästa version, eftersom bilderna för sv och es-ES föll bort på nätfel: kör `asc-gamecenter.mjs allt` och sedan `inskick` med 1.2.
- **TestFlight:** bygge 3 är VALID och står som IN_BETA_TESTING. Carl har det INSTALLED.
- **OTA:** 1.1.5 ute 2026-12-16 kväll: «Miljöljud». Carls godkända slingor (restaurang-1/2, kok-1, kok-2; restaurang-3–5 borttagna) på nya, uppmätta nivåer: köket 0,10, kväll 0,07, sorl 0,05, alltså 10–14 dB under effekterna (`python tools/ljud/matt_miljo.py`). Nytt: **regndagar** (js/regn.js), med blöta gäster som skakar av sig och säger «Brrr!», repliker om regnet på 15 språk och regn ute och i fönstren (nytt fönster i Hörndinern). Prov: `node tools/regn-test.mjs`, ?regn=1/0 tvingar vädret. Pages och sha256 (efca9a24…) kontrollerade. Möjligt nästa steg: en regnslinga (kräver Carls ja på «Slingor att godkänna»).
- **OTA:** 1.1.4 ute 2026-12-16: «Nya ljud» (Carls ljudval: restaurangkök i stället för musik, CC0-inspelningar i audio/miljo/; matsalens sorl från Hörndinern efter antal gäster; glada och sura gäster är riktiga människor ×4; ny fel-summer, tom, brand). Pages och sha256 (7fa00038…) kontrollerade. Carl godkänner slingorna på ljudsidan: restaurang-1/2 OK, kok-1 (byggd om), kok-2 och restaurang-3–5 väntar. Underkänns en slinga: bygg om den i miljoljud/inspelat (tools/inspelat_slinga.py, KALLOR-burger.md), kopiera till audio/miljo/ och släpp. Prov: `node tools/ljud-test.mjs`.
- **OTA:** 1.1.3 ute 2026-12-16: «Ny, lugnare bakgrundsmusik» (meny/dag/kväll utan trummor, −20 LUFS, musiken klart under effekterna, egen notknapp för musik av/på). Pages och sha256 (d715b142…) kontrollerade. Före den: 1.1.2 2026-12-16: «Ljudet spelas nu på iPhone» (Capacitor svarar ljudfiler med status 0; js/sound.js godtar det nu, ebbfc42). Pages och sha256 kontrollerade. Före den kom 1.1.1 2026-12-15 (a784f7d) med Vinterrushen, Game Center-koden, 15 språk, AI-ljud och guiden.
- **Ljudet:** behöver lyssnas på i appen efter två starter (hämta 1.1.2, sedan byte). Bygge 3 i granskning har den gamla ljudkoden men får 1.1.2 via OTA. Nästa bygge (1.2) har rättningen. Prov: `node tools/ljud-test.mjs --status0`.
- **In-App Event «Vinterrushen»** (id 6847628911, 18 dec–6 jan): WAITING_FOR_REVIEW, eget inskick 426ef0ce.
- **Produktsidetest (PPO)** ae686c54: varianterna «Egen burgare forst» och «Kvallen forst» har bilder på en-US och sv.
  Testet är inte inskickat än, se Nästa steg.

## Klart (Kontrolltornet «Bygg om och skicka in», 15 dec)
- 15 språk (js/i18n/*.js, butikstexter, köp, Game Center). Pixeltypsnittet kan č ř š ž ě ň ť ď ů.
- Guiden följer regel 1c: allt utom knappen du ska trycka på tonas ned, och fel tryck gör ingenting.
- AI-ljud: 27 effekter och musik för dag och kväll (audio/).
- Game Center: 2 topplistor och 13 prestationer. Pluginen ligger i app/plugins/burger-gamecenter. Trofén sitter under ljudknappen.
- Vinterrushen (js/handelse.js): snö, dagens gåva +150 kr och en utmaning som ger +300 kr och 10 pommes.
- PPO-verktyget app/tools/asc-ppo.mjs och bilderna `PPO=design|kvall node tools/storebilder.mjs`.
- Följande fanns redan och kontrollerades: notiser (js/notify.js), servernotiser (sv/en), statistik (stats8), Fler spel och dela.

## Nästa steg
1. När 1.1 är READY_FOR_SALE:
   `node app/tools/asc-ppo.mjs skapa` (lägger till de 13 nya språken) → `bilder` → `skicka 1.1`.
   När Apple har godkänt: `starta 1.1`. Släpp ingen ny version medan testet går, för då avbryts det. Utvärdera tidigast efter 14 dagar.
   **Samtidigt, före PPO-testet: köpen från rapporten 17 dec.** Fem köp väntar som READY_TO_SUBMIT: inredning, guldkok,
   vinterpass, dagskassa och kassavalv (`node app/tools/asc-iap.mjs lista`). Skicka in dem i ett eget reviewSubmission med
   bara inAppPurchaseVersion-poster. Det behövs ingen ny appversion, eftersom de första köpen redan är godkända.
   Spelet visar «Kommer snart» tills de är godkända.
2. Veckotopplistan `burger.vecka` (PREPARE_FOR_SUBMISSION) följer med nästa appversion: `asc-gamecenter.mjs version`/`inskick`.
   Den versionen avbryter PPO-testet, så den väntar tills testet är utvärderat. Till dess skickar spelet resultat som Game Center inte svarar på, men vännernas veckotävling på servern fungerar ändå.
3. Avvisar Apple 1.1: läs avvisningen, rätta och skicka in igen. Ett nytt bygge går via _lock/BYGGKO.md.
4. Efter 6 jan: Vinterrushen stänger sig själv (datumen står i js/handelse.js).

## Bevis
- RÖKTEST OK, GUIDE-TEST OK, HÄNDELSETEST GODKÄNT, SPRÅKEN GODKÄNDA, OFFLINETEST GODKÄNT, LJUDTEST GODKÄNT, KÖPTEST GODKÄNT.
- inskickskoll: 0 fel, 1 varning (iPad-bilder; de finns i ASC).
- asc-testflight: «bygge 3 internt: IN_BETA_TESTING ✓», «Carl: INSTALLED».
- Bilder: shots/gc-knapp-*.png, shots/handelse-*.png, app/store/ppo-*/.
