# Vinterrushen – rekommenderade val (bonus 11, 2026-12-15)

Händelsen i spelet (js/handelse.js) och In-App Eventet i App Store (app/tools/asc-event.mjs). Carl tillfrågades
inte; varje öppen fråga fick det rekommenderade valet nedan.

- **Datum:** 18 dec 2026 – 6 jan 2027 i lokal tid. Datumen står i koden och kan ändras med en OTA.
  `?datum=YYYY-MM-DD` tvingar fram ett datum för test. App Store-händelsen gäller samma dagar i svensk tid
  (2026-12-17T23:00Z – 2027-01-06T22:59Z) och publiceras så tidigt Apple tillåter, alltså direkt.
- **Belöningar:**
  - Vintergåvan ger +150 kr en gång per kalenderdag.
  - Dagens utmaning ger +300 kr och 10 pommes en gång per kalenderdag. Den kräver 12 nöjda gäster i Plåtvagnen och
    20 i Hörndinern (och senare lokaler), vilket är en normal till bra dag.
  - Lagom stort för att märkas, men inte så stort att ekonomin eller köpen i butiken rubbas.
- **Var knappen sitter:** längst ned till höger på startskärmen, ovanför språkknappen. Den krockar inte med Spela,
  Butik eller Fler spel. En blinkande prick visar när gåvan väntar.
- **Namnen på språken:** spelets och butikens texter är desamma. Indonesiska «Pesta Salju» och portugisiska
  «Rush de Inverno» är förkortade så att de ryms på knappen (64 px). Alla tecken finns i pixeltypsnittet.
- **App Store:**
  - Märket är `SPECIAL_EVENT` (en tidsbegränsad säsongshändelse, ingen tävling mot andra).
  - Syftet är `APPROPRIATE_FOR_ALL_USERS`, som når både nya och återkommande spelare.
  - Prioriteten är `HIGH`, och händelsen är gratis (`NO_COST_ASSOCIATED`).
  - Den gäller i alla länder där appen finns, och Kina är fortfarande undantaget.
- **Bilderna:** kort.jpg (1920×1080) och sida.jpg (1080×1920) ritas ur spelets egen vintergata med
  tools/event-bilder.mjs.
  - De förstoras 5× och 9× med heltal och utan utjämning.
  - De har ingen text, så samma bild gäller alla 15 språk.
- **Djuplänk:** `burgertycoon://vinterrush` (Apple kräver en). Appen har redan URL-schemat `burgertycoon`, och länken öppnar
  startskärmen där Vinterrushen-knappen finns.
- **Inskick:** händelsen skickas till App Review i ett eget inskick, skilt från appversionen. Därför kan den
  godkännas även om 1.1 ännu inte är klar. Funktionerna i spelet når spelarna med OTA och 1.1.
