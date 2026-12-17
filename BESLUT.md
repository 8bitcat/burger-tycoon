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
- 2026-12-13 · Bygge 1.0 (1) gjort hemma (xtool/WSL, byggkön job-000015), VALID; inskickskoll 0 fel, 1 varning (iPad i UIDeviceFamily – iPad 13"-bilder finns).
- 2026-12-13 · Webbversion/OTA 1.0.0 släppt (tools/slapp.mjs) samtidigt med bygget, så att appen och Pages har samma kod.
- 2026-12-13 · Inskickat 1.0 med bygge 1 och de sex köpen i samma reviewSubmission (16a3e01e-c196-4116-8d40-4a2162ae5a07), AFTER_APPROVAL, Kina avstängd. Granskningsfilm uppladdad (dag 1 + kvällen + designern + butiken).
- 2026-12-13 · Ljudet i bygge 1 är syntljud ur koden (inget stock- eller molnljud); granskningsnot 7 säger det. AI-ljudet (GPU-kön job-000011) slås på med config.AUDIO_FILES = true och släpps med OTA.
- 2026-12-13 · Ny startskärm som i Pixel Pizza 0.2.1 (kvällsgata snett uppifrån) görs av sessionen «Hamburgarspel likt Pizzeria Tycon» på Carls begäran; den kommer med OTA 1.0.1 och skickas inte in på nytt.
- 2026-12-13 · Guiden första dagen (Carl: «fattar ingenting, hittar inte bröden») byggd som Pixel Pizza 0.2.1: receptkort först, tre guidegäster (en per burgare; gäst 2 tar med, gäst 3 vill ha pommes eftersom pommes är halva spelet), pilen börjar på brödbacken. Klockan står still under guiden.
- 2026-12-13 · Från Cafe Tycoons guide (Carl via cdbb0d) tog jag den korta texten på pilen. Tipsbanderollen de första sekunderna tog jag inte, eftersom guiderutan redan står där och banderollen skulle ligga ovanpå den. Pilarna gäller dag 1–3, sedan finns knappen Guide på/av.
- 2026-12-13 · OTA 1.0.1 (guiden + startskärmen fb028ad) släppt från en ren worktree. slapp kör git add -A, och peer-sessionens ocommittade menyplatser låg i arbetskatalogen och fick inte följa med.
- 2026-12-13 · Menyplatser upp till 12 (Carl i chatten: «de första två köper man för 2500 kr styck»). Lokalen ger 3/5, köpet +2, resten köps för kassan i kvällsmenyn: 2 500, 2 500, 4 000, 6 000, 8 000, 10 000, 12 500, 15 000, 20 000 kr. Köpta platser följer med till nästa lokal; köpet räknas in i taket 12.
- 2026-12-14 · Kontrolltornet («Pusha alla»): inget nästa steg återstår. 1.0 bygge 2 (spela ihop) är VALID, IN_BETA_TESTING med Carl INSTALLED, och inskicket da1919fb står WAITING_FOR_REVIEW med AFTER_APPROVAL och sex köp. Rekommenderat val: vänta på Apples granskning och inte röra inskicket, eftersom ett nytt inskick skulle ställa appen sist i kön igen.
- 2026-12-15 · Kontrolltornet «Dela + Fler spel»: «Tipsa en vän» (i Fler spel-rutan, eftersom startskärmen inte har någon inställningsmeny) och «Bjud in» med vänkoden (Spela ihop) delar https://apps.apple.com/app/id6846572060 via js/flerspel8.js (oförändrad kopia). Fler spel läser appar.8bitcat.io/flerspel, tolv spel per sida med bläddring; den inbyggda listan är reserv utan nät och har bara spel kvar (Momiji, Strength Stretching, Pixelskolan och Elprisprognos borttagna, som servern). Ingen CSP finns i index.html, så inget att lägga till där.
- 2026-12-15 · Släpps som självuppdatering 1.0.3 (tools/slapp.mjs), inget nytt bygge: ändringen är bara spelkod, och delningen faller tillbaka på navigator.share/kopiera utan @capacitor/share. Inskicket da1919fb (bygge 2) får ligga kvar i granskningen orört.
- 2026-12-15 · .vscode/ togs ur repot (git rm --cached) och står i .gitignore, enligt grundregeln; kontrolltornet skriver fönstertiteln där.
- 2026-12-15 · Kontrolltornet «Bygg om och skicka in» (grundregler + bonus). 1.0 är ute (READY_FOR_SALE 14 dec), så spelkoden går som självuppdatering och det som kräver bygge (Game Center, alternativa ikoner) i version 1.1.
- 2026-12-15 · Tornets «Ingen källkod hittad» var en gammal läsning från när mappen var stängd. Ny läsning hittar guide, lokala notiser, push, stats8, betyg, Fler spel och ritad grafik (421 ritanrop). Kvar på riktigt: språken, AI-ljudet och bonusen.
- 2026-12-15 · 15 språk (som Frostline Angler): en sv de fr es it pt nl nb da fi pl tr id cs, latinska alfabet så att pixeltypsnittet räcker. Typsnittet fick hake och ring (Č Ř Š Ž Ě Ň Ť Ď Ů). Översatt av fem agenter från engelskan, kollat med `node tools/i18n-sprak.mjs` (0 fel). Språket väljs på startskärmen (knappen med jordgloben öppnar en tavla med alla 15), annars enhetens språk, annars engelska. Valutan heter kr på alla språk utom svenskan (45:-).
- 2026-12-15 · Serverns push-texter är fortfarande svenska eller engelska; övriga språk får engelska (rekommenderat val, som Frostline). De lokala notiserna går genom t() och är på alla 15.
- 2026-12-15 · Långa översättningar: «Ta med»-skylten visar en påse när ordet inte ryms (MITNEHMEN), knappen «Hoppa över guiden» växer med texten och receptkortets underrad bryts i två rader (den gick utanför tavlan redan på engelska). Skärmbilder: tools/sprak-skarm.mjs.
- 2026-12-15 · Guiden (grundregel 1c): under första dagens guide tonas köket ned utom det pilen pekar på (en gul ram pulserar), och tryck utanför tas inte emot. Tredje trycket i rad utanför släpps igenom, så att guiden aldrig fastnar. Steg som bara väntar («Vänta tills …») har samma ram men inget att trycka på.
- 2026-12-15 · AI-ljudet (GPU-jobb 000011, klart 14 dec) är inlagt: 27 effekter + dagens och kvällens musik (ai-ljud/burger_valj.py). Mätförslagen användes, utom neonsurret (variant 2, variant 1 var nästan tyst på −51 dB). Musik: dag 1 (jämn) och kväll 2 (kväll 1 hade 12 tysta halvsekunder). Ljudtest godkänt; syntljuden är kvar som reserv.

## 2026-12-15 – Vinterrushen (händelse + In-App Event, bonus 11)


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

## 2026-12-15 – Game Center-knappen och produktsidetestet

- Trofén låg över TYCOON-skylten (142,6) och flyttades till under ljudknappen (68,24). Bild: shots/gc-knapp-*.png.
- PPO (bonus 13): «Egen burgare forst» (designer först) och «Kvallen forst» (kväll/anställa först) mot originalet, 66 % trafik. Testet går på versionen som är ute: skapat på 1.0 (en-US + sv), skickas in när 1.1 är READY_FOR_SALE (asc-ppo.mjs skapa → bilder --om → skicka 1.1 → starta 1.1). Apple kopierar originalets bilder till en ny variant med samma filnamn, därför --om.

## 2026-12-15 19:12 – 1.1 inskickad

- Inskick 8369a255-0887-4b12-a073-221c1666ad8b (AFTER_APPROVAL): 1.1 bygge 3, sex köp (texter på 15 språk, priserna oförändrade), 2 topplistor och 12 prestationer.
- burger.egen_burgare följer inte med, eftersom två bilder (sv, es-ES) föll bort på nätfel. Den skickas med nästa version. Rekommenderat val: att vänta på bilderna hade kostat ännu en timme ASC-kvot.
- Byggkön: bygge 3 laddades upp; 429 under bearbetningen gav STOPP efter commit COMPLETE. Bygget blev ändå VALID (asc-xtool bygge --vanta).

## 2026-12-16 – Ljudet på iPhone (superprio, LJUDFIX-16-DEC.md)

- Capacitors filserver svarar ljudfiler med status 0, och `if (!r.ok) throw` i js/sound.js kastade bort alla 29 filer (tyst eller bara syntljud på iPhone). Rättat i ebbfc42: status 0 godtas. js/sound.js är den enda ljudhämtningen. De andra `.ok`-raderna gäller servern och nätet, inte appens egna filer.
- Nytt prov `node tools/ljud-test.mjs --status0` låtsas vara filservern: den gamla koden får 0 av 29 filer, den rättade får 29 av 29. Alla prov godkända (ljud, ljud --status0, spel, rök, offline, guide, händelse, köp).
- Släppt med självuppdatering som 1.1.2 «Ljudet spelas nu på iPhone». Pages och sha256 (9b67b861…) stämmer. Rekommenderat val: OTA och inget nytt bygge, eftersom 1.1 (bygge 3) ligger i granskning och inte dras tillbaka. 1.0 och 1.1 får rättningen vid nästa start. Nästa bygge (1.2) har den med sig från repot.

## 2026-12-16 – Ny, lugn bakgrundsmusik (Carl: «för stressiga låtar … låtar i bakgrunden»)

- 1.1.3 (OTA, 4c68d8f): tre nya ACE-Step-låtar utan trummor ersätter surfgitarren/hammonden: meny (startskärmen), dag (köket), kväll (kvällen/designern). Två tagningar per låt (ai-ljud/gen_burger_lugn_musik.py, GPU-jobb 000179). Valet gjordes med burger_lugn_valj.py och föll på meny_2, dag_2 och kvall_2, som hade bäst slingskarv (0,98–1,01), jämnast nivå och minst slagverk. Alla tre kodades till −20 LUFS. Rekommenderat val, Carl tillfrågades inte.
- Musiken låg ~11 dB över effekterna (−11,7 LUFS × 0,3). Nu är volymen 0,13: musiken ≈ −38 LUFS ut, effekterna ≈ −33. Den nya notknappen under ljudknappen stänger bara av musiken och sparas. Pokalen flyttades till 46,24, så att burgarskylten står fri. Ljudeffekterna är orörda.
- Minnesvakten på 6 GB dödade ACE-Step vid laddningen (6,3–6,6 GB) i fyra försök. Taket är nu 8 GB i burger_lugn_kedja.sh, som i kc_kedja.sh.

## 2026-12-16 – Carls ljudval: restaurangkök i stället för musik, ljud som säger vad som händer (1.1.4)

- **Miljöljud i stället för musik (rekommenderat val, Carl tillfrågades inte):** riktiga CC0-inspelningar (freesound),
  inte AI. Den första omgången AI-slingor (Stable Audio, job-000186) lades aldrig in, efter Carls «ai verkar inte fatta
  så bra». Köket (kok-1/kok-2) går hela dagen, startskärmen och kvällen har köket lägre. Matsalens sorl (restaurang-1–5)
  kommer bara från Hörndinern och växer med antalet gäster inne (Carl: «senare banor när det är många gäster»).
  3–5 är spanska/franska och fulla salar utan ord som går att urskilja. Slingorna delas i miljoljud/inspelat (fe2b832).
- **Nivån, uppmätt:** stekbord, kassa och gäster ≈ −29 LUFS ut (högsta momentana, median). Köket 0,17 ≈ −39,4 LUFS,
  köket + fullt sorl (0,09) ≈ −38,4, alltså ~10,5 dB under (Carl: 10–14 dB, «får inte ta över»). Gain 0,3 hade gett ~5 dB.
- **Glada och sura gäster:** fyra riktiga människor var (två män, två kvinnor), CC0. AI-rösterna lät som grymtningar och
  flämtningar enligt AST. Slumpas utan att samma kommer två gånger i rad.
- **fel:** en riktig «fel svar»-summer (CC0), eftersom AI-tagningen blev ett «ding». **tom** (ny): handen i en tom stållåda vid
  «Slut på …». **brand:** fettet flammar upp och knastrar (Stable Audio, 2 prompter × 2 tagningar, valt på mått).
- Källor: audio/KALLOR.md. Alla prov godkända. Släppt som självuppdatering 1.1.4 «Nya ljud»: Pages och sha256 (7fa00038…)
  stämmer. Paketet växte från 3,5 till 26 MB (sju slingor).

## 2026-12-16 kväll – Carls ja till miljöslingorna + regndagar (1.1.5 «Miljöljud»)

- **Slingorna (Carls «Ja, lägg in» 23:18):** restaurang-1/2, kok-1 och kok-2 låg redan i audio/miljo/ (byte-lika med miljoljud/inspelat).
  restaurang-3–5 hade inget ja och togs ur spelet (finns kvar i miljoljud/inspelat). Paketet 26 → 15 MB. Inget erkännande krävs (CC0).
- **Nivån, uppmätt om (tools/ljud/matt_miljo.py, en minut med typiska effekter):** effekterna ligger på −32,9 LUFS ut (−33,8 högsta momentana,
  median), inte −29 som förra mätningen sa. Med köket på 0,17 låg miljön bara ~6 dB under. Rekommenderat val: följa dB-målet i beställningen,
  inte gain-värdet. Köket dag 0,10 = −44,2/−43,7 LUFS (11,3/10,8 dB under), kväll 0,07 = −46,8 (13,9 dB under), fullt sorl 0,05 = −49,6 (16,7 dB under),
  köket + fullt sorl −43,1 (10,2 dB under). Startskärmen 0,07. Sorlet tonas på ~1,5 s.
- **Regndagar (Carls kommentar: «låt dem vara blöta och visa att det regnar i fönstren … skaka av sig och säga kallt brrrrr»), js/regn.js:**
  ungefär var tredje dag (dag 3 alltid, dag 1–2 aldrig). Den blöta bakgrunden har grå himmel, mörkt grus och pölar med ringar. Det regnar ute i
  Plåtvagnen, där gästerna sitter, och på glaset i vagnens fönster och dörr. Hörndinern fick ett högt fönster ovanför passet, och lappskenan
  sitter nu under det röda bandet. Gästerna är blöta: kläderna är mörkare och det droppar från dem. I dinern blir det blöta fläckar efter dem,
  och en «halt golv»-skylt står vid TA MED-kön. Gästerna skakar av sig innanför dörren och säger «Brrr! Kallt!» med flera repliker. De pratar
  om regnet medan de äter eller väntar i nedre raden, och när de går. Replikerna finns på 15 språk.
  Rekommenderade val: inget regnljud (ingen slinga godkänd för det), inget regn hos en vän (gästerna kommer från värden).
- Prov: REGNTEST GODKÄNT (`node tools/regn-test.mjs`, shots/regn-*.png), och dessutom ljud, spel, rök, guide, händelse, offline, köp, språk, menyplats, dela och samspel, alla med status 0.
- Släppt som självuppdatering 1.1.5 «Miljöljud». Pages och sha256 (efca9a24…) stämmer.

## 2026-12-17 · Apprapport (fem flikar), ingen kod ändrad
- Rapporten ligger i tornet (`kontrolltorn/app/rapporter/burger-tycoon/`, https://kingensdator.taildec823.ts.net/rapport/burger-tycoon/) och som artefakt https://claude.ai/artifact/JLQY8QNyGcHgksPCLww8mY.
  Den har 47 förslag med «Börja med detta». Verktygen `ux-burger.mjs` och `film-burger.mjs` ligger i `rapporter/_verktyg/tycoon/` och kan återanvändas för de andra tycoon-spelen.
- De största fynden:
  - Den tre minuter långa dagen saknar paus och meny.
  - Kassan i HUD:en står still under dagen, eftersom `s.cash` bara ändras i endDay.
  - 47 av 51 knappar är lägre än 44 pt.
  - 0 av 18 installationer har klarat dag 1, och App Store-sökningen har gett 0 hämtningar.

## 2026-12-17 · Carls val i rapporten, del 1–3 ute som självuppdatering 1.1.6
Carl valde alla 47 förslagen (tornet 08:38) och de byggs i hans ordning.
- **Del 1, dagen: paus och kassa som räknar upp.**
  - ⏸ uppe till vänster, 26×24 spelpixlar ≈ 43 punkter.
  - Pausen innehåller Fortsätt, Receptkortet, Ljud, Musik, Guide på/av och Till startskärmen. Till startskärmen kräver två tryck, eftersom dagen inte sparas.
  - Spelet pausar när appen går i bakgrunden.
  - Mynten flyger från gästen till kassan, som räknar upp, och «I dag +…» står under kassan.
  - «Guide på» ligger inte längre vid hemlinjen.
  - Rekommenderat val: pausen stoppar också när vänner steker med, så att alla väntar på värden.
- **Del 2, större tryckytor i köket.**
  - Lådorna står så glest som bänken räcker, högst 18 px (30 punkter, förut 11–12).
  - Namnet visas en stund när man trycker på en låda.
  - Kocken står 10 px bredvid biffen och korgen, och mätarna ritas ovanpå honom.
  - Hällen (≥ 20×57 px) och fritösen var redan över 30 punkter.
- **Del 3, guiden.**
  - Hela steget står stort vid pilen.
  - Receptkortet visar lagren som bilder och, under guiden, bara de burgare gästerna har bett om (täcker också del 10).
  - «Hoppa över guiden» ligger uppe bredvid ⏸ (18 px hög).
- Prov:
  - DAGTEST GODKÄNT (`node tools/dag-test.mjs`, shots/dag-*.png).
  - GUIDE-TEST OK, SPELTEST GODKÄNT, SAMSPELSTEST GODKÄNT, RÖKTEST OK och SPRÅKEN GODKÄNDA.
  - Pages och sha256 (c365fb14…) är kontrollerade.
- Nya texter på alla 15 språk läggs in med `node tools/i18n-lagg.mjs nya.json`.

## 2026-12-17 · Del 4–9 (och 10, 20, 44) ute som självuppdatering 1.1.7
- **Del 4, startskärmen.**
  - Butik, ⚙ och Dagens gåva är 26 spelpixlar höga (44 punkter). Fler spel, Spela ihop och Vinterrushen är 18–24.
  - ⚙ Inställningar samlar Ljud, Musik, Språk, Game Center och Börja om (två tryck).
  - Butik får ett rött märke när startpaketets erbjudande gäller (kop.offerUntil).
  - «Språk» saknade översättning och har fått en.
  - Rekommenderat val: Fler spel ligger kvar på startskärmen, under Butik.
- **Del 5 och 20, grossisten.**
  - Menyns råvaror står först och «Fyll på menyns råvaror» överst.
  - Råvaror utanför menyn är gråade, utan «I lager 0» i rött.
- **Del 6, butiken.**
  - Startpaketet står stort överst med «Bästa köpet» och, när erbjudandet gäller, hur många timmar det är kvar.
  - Kassapåse är märkt «Populärast».
  - ✕ är 22×20 och köpknapparna 20–26 höga.
  - När startpaketet är köpt står Kassapåse överst.
- **Del 7, menyn.**
  - ✕ på menykortet (17 punkter) är borttaget. «Ta bort från menyn» ligger i designern och kräver två tryck.
  - Pommes − och + är 20×17.
- **Del 8 och 44, lokalen.**
  - Nästa lokal visas som bild.
  - När bara kassan saknas står «Saknas 1 260:-» och en knapp till Kassapåse som öppnar butiken.
- **Del 9, skärmen.**
  - En spelpixel får klippas upptill och nedtill, så skalan blir 6× på 430-telefonerna (förut 5×). 390-telefonerna har kvar 5×.
- Prov:
  - STARTTEST GODKÄNT (`node tools/start-test.mjs`), DAGTEST, KÖPTEST, MENYPLATSTEST, HÄNDELSETEST, SPELTEST och RÖKTEST.
  - SPRÅKEN GODKÄNDA.
  - Pages och sha256 (0fe5278e…) är kontrollerade.
- `tools/gc-bilder.mjs` letar efter den gamla Game Center-knappen på startskärmen. Knappen ligger nu i ⚙, och verktyget behövs först till nästa Game Center-bild.

## Del 11–18, 24 och 27 ute i 1.1.8 (17 dec, självuppdatering)

- **Del 11 och 24, hällen.**
  - Stapeln är dubbelt så stor och står ovanför biffen. Fräset och ångan ökar mot gyllene.
  - En bränd biff mörknar i tre steg och brinner. Pilen och texten säger «Släng».
- **Del 12, bubblan.** Stor bricka eller påse står bredvid burgaren. Pommes ligger uppe till vänster.
- **Del 14, receptkortet.** Pommes har en egen rad med korgens steg och pris. Korgens stapel är lika stor som hällens.
- **Del 15, första dagen.** Den är 2 minuter i stället för 3, med lugnare gäster (gästtakten × 1,3).
- **Del 16.** Byggd ihop med del 11 och 24.
- **Del 17, fel burgare.**
  - En ruta bredvid bubblan visar i 3 s vad som var fel.
  - Det som inte skulle vara med är överstruket i rött. Det som fattades har ett grönt +.
- **Del 18 och 27, gästen som går.**
  - Gästen stampar i 0,7 s och får ett åskmoln med blixt och en ledsen min.
  - Stolen blinkar rött och «Gick!» står stort i 1,8 s.
- Prov:
  - DAGTEST (fel burgare och gästen som går) GODKÄNT, liksom SPELTEST, GUIDE-TEST, RÖKTEST, STARTTEST, KÖPTEST och SAMSPELSTEST.
  - SPRÅKEN GODKÄNDA.
  - Pages och sha256 (3b773cc4…) är kontrollerade.

## Del 19, 21, 22, 26, 28, 29 och 30 ute i 1.1.9 (17 dec, självuppdatering)

- **Del 19 och 29, kvällen.**
  - Kvällen tonar in från dagen. Siffrorna räknar upp rad för rad och stjärnorna fylls en i taget med ljud.
  - Pengarna från dagen flyger till kassan, som räknar upp. Det är intäkt + dricks − hyra − löner, eftersom råvarorna redan var betalda.
  - Ett tryck hoppar till slutet. Kvällen från designern räknar inte upp.
  - Målstapeln i remsan följer kassan.
- **Del 21 och 26, provsmakningen.**
  - Gästerna smakar en i taget: lyfter burgaren, tar ett bett med smulor och reagerar sedan.
  - Reaktionerna är hjärtan (4–5 stjärnor), frågetecken (3) och rök (1–2).
  - Bubblan och stjärnorna kommer efter bettet.
- **Del 22 och 28, ny lokal.**
  - När man trycker Bygg om glider kameran från den gamla lokalen till den nya, som är mörk.
  - Neonen hackar och tänds, och tre gäster går in till borden. Sedan kommer kortet med det nya.
  - Ett tryck hoppar fram. Nya texten «Ny lokal: {0}» finns på 15 språk.
- **Del 30, gåvorna.**
  - Mynten flyger från dagens gåva och vintergåvan till en liten kassa uppe till vänster, som räknar upp.
- Prov:
  - KVÄLLSTEST och SMAKTEST (nya), STARTTEST (gåvan), DAGTEST, SPELTEST, GUIDE-TEST, RÖKTEST, KÖPTEST, MENYPLATSTEST, HÄNDELSETEST och SAMSPELSTEST.
  - SPRÅKEN GODKÄNDA.
  - Pages och sha256 (04216eb1…) är kontrollerade.

## Del 31, 32 och 33 ute i 1.1.10 (17 dec, självuppdatering)

- **Del 31, Drive-in (lokal 3).**
  - Kräver 220 nöjda gäster, 9 000 kr och både kock och servitör. Hyran är 450 kr.
  - Körfältet ligger längst ner till höger, med högtalare, lucka med pil och en tegelpelare.
  - Take-away-gästerna kommer med bil. En bil i taget beställer vid högtalaren och kör fram när luckan är ledig. Påsen ges vid luckan, och bilen kör sedan ut bakom pelaren.
  - Lokalen-fliken och kvällens mål visar Anställda 0/2. Remsan visar anställningen före lokalen.
  - Nästa steg heter nu Kedjan (låst, «kommer i en uppdatering»).
- **Del 32, Köket.** En ny kvällsflik med fyra uppgraderingar för kassan:
  - Snabbare häll: 15/30 %, 1 500/4 000 kr.
  - Större fritös: 6 portioner per korg, sedan 25 % fortare. 1 200/3 500 kr.
  - Värmelampa: 12 portioner, 900 kr.
  - Kassaapparat: dricks +25/50 %, 2 000/5 000 kr.
  - Vänsterspalten är tätare så att fem flikar ryms.
- **Del 33, dagens uppdrag.**
  - Tre mål per speldag från dag 2: pommes, påsar, nöjda gäster, dricks och ett «inga …»-mål (bränd biff, fel burgare eller gäst som går).
  - Ett uppdrag ger 100 kr + 60 kr per lokalsteg.
  - Remsan visas de första 6 s och i pausen. En puff kommer när ett mål blir klart.
  - Kassan får pengarna när dagen är slut. På kvällen syns ✓/✗ och summan.
- Prov:
  - DRIVETEST och UPPDRAGSTEST (nya), KVÄLLSTEST (Köket), DAGTEST, SPELTEST, GUIDE-TEST, STARTTEST, SMAKTEST, KÖPTEST, MENYPLATSTEST, HÄNDELSETEST, SAMSPELSTEST och RÖKTEST.
  - SPRÅKEN GODKÄNDA. Översättningarna är mätta mot radbredden.
  - Pages och sha256 (1d23d193…) är kontrollerade.

## Del 34, 35, 36, 37 och 39 ute i 1.1.11 (17 dec, självuppdatering)
- **Del 34, milkshakemaskinen.**
  - Finns från Hörndinern.
  - Gäster vill ibland ha en milkshake till (barn 50 %, andra 28 %). Den kostar 25 kr extra och tar 3,5 s att mixa.
- **Del 35, specialgäster.** Från dag 3 kommer högst en per dag, mitt på dagen:
  - **Matkritikern (30 %):** rätt burgare ger dubbel betalning och +1 stjärna. Fel burgare, eller om kritikern går, ger −1 stjärna.
  - **Buss med hantverkare (20 %):** sex gäster som har lite mer tålamod.
  - **Barnkalas (20 %):** fyra barn som alla vill ha pommes.
- **Del 36, inredningen.**
  - Köket-fliken har nu två sidor: Köket och Inredning.
  - Tre saker köps för kassan: krukväxter (600 kr, +2 s tålamod), en neonram runt menyn (1 500 kr, +3 s) och blommor på borden (2 500 kr, +4 s).
  - Rekommenderat val: jukebox och röda bås fanns redan i Hörndinern, så inredningen blev saker som syns som nya.
  - Inredningspaketet heter Guldinredning, kostar $1.99 och är ett engångsköp. Det ger alla tre sakerna, guldkant på borden och en guldburgare. Guldet är bara utseende, så butikens löfte «allt går att spela sig till» håller.
  - Butiken har fått sidan «Fler köp». Ett nytt köp visas som «Kommer snart» tills App Store har skickat sitt pris.
  - Köpet skapas i App Store Connect och skickas in tillsammans med del 45–47.
- **Del 37, Kedjan, lokal 4.**
  - Kräver 500 nöjda gäster, 20 000 kr och både kock och servitör. Hyran är 600 kr.
  - Lokalen fungerar som Drive-in med rött rutgolv och vimplar. Den har sex menyplatser och +8 s tålamod.
  - Varje kväll ger de lämnade lokalerna 600 kr: Plåtvagnen 100 kr, Hörndinern 200 kr och Drive-in 300 kr. Pengarna kommer bara efter en spelad dag, aldrig när appen är stängd.
  - Remsan visar «Hela kedjan är din!».
- **Del 39, julmenyn.**
  - Under Vinterrushen (18 dec–6 jan) finns pepparkaksbröd och glögg-BBQ i designern och hos grossisten.
  - Efteråt finns de kvar bara om en burgare på menyn använder dem.
  - Vintertavlan pekar på julmenyn.
- **Del 38 (veckotävling) byggs efter detta.** Den kräver servern och en Game Center-topplista i nästa bygge.
- Delarna 35, 36, 37 och 39 rör samma filer och committades därför tillsammans (df1a7e2).
- Prov:
  - Nya prov: SPECIALTEST, INREDNINGSTEST, KEDJANTEST och JULTEST.
  - Hela sviten är godkänd: 15 prov plus de fyra nya.
  - SPELTEST föll två gånger av tre. Boten är tidskänslig: den gick igenom på samma kod direkt efteråt, och på förra committen med samma körning.
  - SPRÅKEN GODKÄNDA. Översättningarna är mätta mot radbredden. Finskan och «−» byttes mot tecken som typsnittet har.
  - Pages och sha256 (91983d85…) är kontrollerade.

## Del 38 ute i 1.1.12 (17 dec, självuppdatering + server)
- **Veckotävling med vännerna.** Spela ihop har en ny knapp, «Veckotävling». Den visar mig och mina vänner efter nöjda gäster den här ISO-veckan, med medaljer för de tre första och mig markerad.
  - Veckan räknas i endDay och skickas efter varje dag om spelaren har en vänkod.
  - En ny vecka börjar varje måndag.
- **Servern** har den nya adressen `/van/vecka`.
  - Servern sparar det högsta värdet för veckan och svarar bara med mig och mina vänner, aldrig med främlingar.
  - Den tar emot veckan ±1 från sin egen och poäng mellan 0 och 1 000 000.
  - Driftsatt på burgertycoon.8bitcat.io 17 dec, version 959bdbfc. VÄNTEST är utökat.
- **Game Center.** Topplistan `burger.vecka` är återkommande: 7 dagar från måndag 21 dec.
  - Den är skapad i App Store Connect och står som PREPARE_FOR_SUBMISSION.
  - Den granskas tillsammans med nästa appversion, alltså samma bygge som köpen i del 36 och 45–47. Till dess svarar Game Center inte på resultaten, och spelet märker inget.
  - Rekommenderat val: poängen är nöjda gäster, eftersom de belönar bra service och inte bara kassa.
- Prov: VECKATEST är nytt och körs mot den riktiga servern med två testspelare, som tas bort efteråt. SAMSPELSTEST, RÖKTEST, KVÄLLSTEST, HÄNDELSETEST, UPPDRAGSTEST och DAGTEST är godkända, och SPRÅKEN GODKÄNDA.
- Pages och sha256 (be92f486…) är kontrollerade.

## Del 42 och 43 ute i 1.1.13 (17 dec, självuppdatering)
- **Del 42, startpaketet som erbjudande.**
  - Visas en gång, kvällen efter en dag med vinst, tidigast tredje sessionen.
    - En session räknas när appen startar och minst 30 minuter har gått sedan förra starten.
  - Rutan har knapparna «Visa i butiken ($1.99)» och «Inte nu».
  - Erbjudandet gäller 72 timmar. Under den tiden har Butik ett rött märke på startskärmen och i kvällen, och butiken visar «Erbjudandet gäller i X h».
  - Rekommenderade val:
    - Priset ändras inte, eftersom köpet redan är ute. Erbjudandet lyfter fram paketet i stället för att sänka priset.
    - Rutan visas bara där köp går att göra, så att det enda erbjudandet inte går åt på webben.
- **Del 43, köpmätningen.**
  - Varje köp sparas lokalt i `kop.log`: produkt, pris i spelarens valuta, speldag och om erbjudandet gällde.
  - Köpet skickas som händelserna `kop_<produkt>` och `kop_dag_<1_3|4_7|8_14|15_30|31>`. stats8 tar bara händelsenamn, därför står speldagen som ett spann i namnet.
  - Erbjudandet mäts med `erbjudande_visat`, `erbjudande_butik` och `erbjudande_kop`.
- Prov: ERBJUDANDETEST är nytt. KÖPTEST, KVÄLLSTEST, STARTTEST, RÖKTEST, INREDNINGSTEST och MENYPLATSTEST är godkända, och SPRÅKEN GODKÄNDA.
- Pages och sha256 (0bbfbc77…) är kontrollerade.

## Del 45, 46 och 47 ute i 1.1.14 (17 dec, självuppdatering; köpen väntar på Apples granskning)
- **Butikens sida 2** («Fler köp») har nu fem köp: Guldinredning (del 36), Guldköket, Vinterpasset, Dagskassan och Kassavalvet.
  - Ett nytt köp visar «Kommer snart» tills App Store ger ett pris, så självuppdateringen kan gå ut innan Apple har godkänt köpen.
- **Del 45, Dagskassan och Kassavalvet.**
  - Dagskassan kostar $0.99 och ger 400 kr. Kassavalvet kostar $19.99, ger 20 000 kr och har bandet «Bäst värde».
  - Rekommenderat val: de gamla kassapåsarna behåller sina priser, eftersom de redan är ute.
- **Del 46, Guldköket ($2.99).**
  - Hällen steker 20 % snabbare och fritösen får en korg till: två i vagnen och tre i dinern och kedjan. Korgarna har väggar emellan.
  - Köket har en knapp «Guldköket» som öppnar butikens sida 2.
- **Del 47, Vinterpasset ($2.99).**
  - En julgran står i lokalen och ger gästerna 2 s mer tålamod.
  - Vintergåvan och priset för dagens utmaning blir dubbla. Pepparkaksbrödet och glögg-BBQ finns kvar efter Vinterrushen.
  - På vintertavlan står «Vinterpass x2», eller en knapp «Vinterpass» som öppnar butiken.
  - Rekommenderat val: passet är ett engångsköp och inte en prenumeration, så det fungerar utan konto och med «Återställ köp».
- **Språken:**
  - Pixeltypsnittet saknar «×», därför står det «x2».
  - Kassavalvet har fått ett eget namn i cs/da/de/nb, där det förut hette som Kassaskåpet.
  - Beskrivningarna är kortade, så att de ryms på tre rader på kortet på alla 15 språken.
- **App Store Connect:** de fem köpen finns i `app/tools/asc-iap.mjs` med 15 språk, pris, alla länder utom Kina, Review Notes och granskningsbilden `app/store/iap/granskning2.jpg` (`tools/iap-bild.mjs --sida2`).
  - 1.1 väntar fortfarande på granskning. Köpen skickas därför in i samma veva som nästa version, tillsammans med veckotopplistan.
- Prov: KÖPTEST 2 är nytt (sida 2, korgarna, hällen, gåvan, priset, granen; skärmbilder på sv/de/pl). Alla 23 webbprov är godkända, och SPRÅKEN GODKÄNDA.
  - LJUDTEST hade fallerat sedan UX-delarna, eftersom det tryckte där notknappen låg förut. Nu trycker det på Musik under kugghjulet och är godkänt.
- App Store Connect: alla fem köpen står som READY_TO_SUBMIT med 15 språk, pris, 174 länder och granskningsbild.
- Pages och sha256 (f6ab7f97…) är kontrollerade. Commits 3445ef3 och 81ce3b1.
