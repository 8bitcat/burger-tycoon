# Pizzeriaspelet: spelidé (utkast 2026-12-13)

Carl 2026-12-13: «två spel, ett där man driver en pizzeria … ta med pixelcity-elementen där man får laga pizzan …
tydliga progressions från skräp-restaurang till nästa … ett läge där man designar pizzan … in game purchaseables …
anställa folk … öppna nya pizzerior när man inte längre jobbar själv … men man börjar alltid själv till man har råd
att anställa en person och att restaurangen får tillräckligt med gäster».

Spel 2 blir hamburgerspelet. Det byggs på samma motor (se sist).

---

## 1. Spelet i en mening

Du hyr ett sunkigt hål i väggen och bakar varje pizza själv. Den första anställda får du när kassan och gästerna
räcker. När pizzerian klarar sig utan dig öppnar du nästa, och till slut har du en kedja i hela stan.

**Varje dag (3–5 min):** baka och servera (Pixelcity-delen) → dagens kassa → kvällsmenyn: köp råvaror, ändra
menyn, designa pizzor, anställ, bygg om → nästa dag.

---

## 2. Vad vi tar från var

### Pixelcity: baksteget (`snabbfilen/js/jobs/jobb-pizzeria.js`)
Det här är spelets hjärta, och det finns redan och fungerar:
- **Bakningen steg för steg, synlig på degen:** deg ur jäslådan → tomatsås → ost → pålägg ur backarna → in i ugnen
  med spaden. Där finns ett **gyllene fönster** (4,5–9 s): för tidigt blir pizzan blek, för sent bränd.
- **Kunden visar sin pizza i en pratbubbla**, med tallrik (äter här) eller kartong (ta med). Fel pizza, fel
  förpackning, blek eller bränd ger avdrag. Kunder som väntar för länge går hem. Felbak går i soptunnan.
- **Procedurella pizzor** (`pizzaGrid`): vilken kombination av sås, ost och pålägg som helst ritas i sex storlekar
  och fem gräddningsgrader. **Pizzadesignerns förhandsvisning blir samma sprite**, så den egna pizzan ser exakt
  likadan ut i designern, på bänken, i bubblan och på bordet.
- **Baka ihop** (`makeShiftCoop`): den ena bakar, den andra tar ut och serverar. Det blir kompisläget senare.

Det som måste byggas ut: fler pålägg (idag 4: skinka, ananas, champinjoner, kebab), fler såser och degar, fler
ugnsplatser, och kundens beställning från **din meny** i stället för en fast lista.

### Pixelverkstan: restaurangmotorn (`pixelverkstan/js/shops/restaurang/`)
- **Lokalstegen** är redan ett tydligt «skräp → palats»: Gatuköket → Kvartersbaren → Hörnrestaurangen →
  Burgarpalatset → Megaburger, där varje steg ger fler bord och bättre utseende.
- **Inredning med effekt:** `trivsel` (kunderna stannar och tål mer väntan) och `drag` (fler kunder), plus
  skyltar och reklam (trottoarskylt → neon → annons → sociala medier).
- **Hjälpläge och proffsläge** i köket: markeringar och checklista, eller inget alls.
- **Nivåer på erfarenhet** (Korvkiosk → … → Burgarpalats).

### Pizza Tycoon (1994): genren
Läst in, i korthet: man väljer stad, hyr en lokal, köper möbler och golv, anställer kockar, servitörer och en
föreståndare med olika skicklighet och lön. Man designar egna pizzor eller använder klassiska recept.
Råvarornas kvalitet skiljer sig mellan grossisterna. Kundernas smak beror på stadsdelen (barn vill ha sött).
Trender i tidningen ändrar efterfrågan («ananas är ohälsosamt» → Hawaii säljer sämre). Man behöver reklam och
tävlar mot konkurrenter, bland annat i pizzatävlingar.

**Det tar vi:** pizzadesignern, kundsmak per stadsdel, trender i tidningen, personal med skicklighet och lön,
grossister med olika kvalitet, konkurrenter och pizzatävlingar.
**Det tar vi inte:** maffian och brottsligheten (sabotage, vapen och knark). Det ger fel åldersgräns i App Store
och fel ton. Vi tar heller inga namn, figurer eller bilder därifrån. Det är vårt eget spel i samma genre.

---

## 3. Progressionen: från skräp till kedja

Varje steg ska synas direkt: ny skylt, nytt golv, ny ugn, fler bord och en ny titel på skärmen.

| Steg | Lokal | Ugn | Du gör | Låses upp av |
|---|---|---|---|---|
| 1 | **Hålet i väggen**: fläckigt golv, lysrör som blinkar, 2 bord, ta med-lucka | Gammal elugn, 1 plats, ojämn värme (fönstret flyttar sig, 3–5 s gyllene) | **Allt själv, alltid.** Här går det inte att anställa (anställ-lappen visar «Låses upp i Kvarterspizzerian») | Start |
| 2 | **Kvarterspizzerian**: skurat, rutiga dukar, levande ljus, 4 bord | Stenugn, 2 platser, jämn värme (4,5–12 s gyllene: hinner servera en medan nästa gräddas) | Allt själv tills mätarna är fulla. Gästerna tål 6 s mer väntan (trivsel) | Kassa 2 000 kr + 50 nöjda gäster |
| 3 | **Första anställda** (i Kvarterspizzerian) | | Du bakar. Servitören serverar och tar betalt | **Båda mätarna** nedan, först i steg 2 |
| 4 | **Trattorian**: 8 bord, uteservering, utkörning med moped | Vedugn, 3 platser | Du bakar eller hoppar in där det brinner | Lokal 3 + 2 anställda |
| 5 | **Föreståndaren** | | Pizzerian går utan dig | Föreståndare anställd + 4 stjärnor |
| 6 | **Nästa pizzeria** i en ny stadsdel | Börjar på steg 1 igen | Du börjar själv igen: första lokalen är alltid solo | Steg 5 |
| 7 | **Kedjan**: centralkök, egen grossist, flaggskepp vid torget | Dubbla vedugnar | Du styr | 3 pizzerior |

**Regeln «man börjar alltid själv»** (Carl 2026-12-13: «man kanske får jobba själv i hålet, så med ny restaurang så
kommer friheten»): **första lokalen i varje pizzeria är solo** (`solo: true` i `STAGES`, `hireLocked()` i state.js).
Där finns ingen anställ-knapp alls, bara lappen som säger var den låses upp. I nästa lokal tänds anställ-lappen med
två mätare:
- 💰 **Råd:** kassan ≥ 2 veckolöner för personen.
- 🍕 **Gäster:** i snitt ≥ **12** gäster per dag de senaste 3 dagarna.

När båda är fulla tänds knappen. Det gör att man kör baksteget länge i början, och att det är en stor stund när
man inte längre behöver göra allt själv.

**Speltestet bakom siffran 12 (2026-12-13, `node tools/play-test.mjs --skicklig|--kvarter --fart 1 --dagar N`):**
en ensam bagare som spelar som en van spelare (bygger nästa pizza medan den förra gräddas, tar ut den gyllene direkt,
serverar den som väntat längst), riktiga klick i realtid:

| Läge | Gäster per dag | Snitt |
|---|---|---|
| Hålet i väggen | 8, 9, 9 | **8,7** – taket, därför ingen anställning här |
| Kvarterspizzerian med 0.1:s värden (stenugn 4,5–9 s) | 9 | 9 – fem pizzor brändes medan den förra serverades |
| Kvarterspizzerian, stenugn 4,5–12 s | 8, 13, 9, 11 | 10,3 |
| **Kvarterspizzerian 0.2** (+ 6 s tålamod, sista beställning 20 s före stängning) | 12, 13, 13 | **12,7** |

Det som ändrades för att 12 ska gå att nå ensam: stenugnens gyllene fönster 4,5–12 s (jämn värme: man hinner servera en
pizza medan nästa gräddas, elugnen i Hålet har kvar sina 3–5 s), gästerna i Kvarterspizzerian tål 6 s mer väntan
(trivsel), och dörren släpper inte in nya gäster de sista 20 sekunderna. 12 kräver att båda ugnsplatserna används och
att kön hålls kort, så det är en milstolpe – men den går att nå utan hjälp.

**När du inte längre jobbar där** fortsätter pizzerian på egen hand. Intäkten beror på personalens skicklighet,
menyn och lokalen, och den räknas också när appen är stängd (med ett tak, t.ex. 8 timmar). Man kan alltid gå in
och ta ett pass själv. Det ger mer pengar och fler stjärnor än personalen klarar.

---

## 4. Pizzadesignern

Ett eget läge i kvällsmenyn: **«🍕 Ny pizza»**.

1. **Deg:** tunn (snabb i ugnen), napolitansk (bäst betyg, svårt fönster), pan (mättar, barnen gillar), fullkorn.
2. **Sås:** tomat, vit (crème fraîche), BBQ, pesto, ingen.
3. **Ost:** mozzarella, cheddar, buffel-mozzarella (dyr), vegansk.
4. **Pålägg, högst 5:** från ~30 som låses upp med lokalstegen och grossisterna (skinka, salami, ananas,
   champinjoner, kebab, räkor, oliver, jalapeño, gorgonzola, rucola efter ugnen, honung, tryffel …).
5. **Mängd:** lite, lagom eller mycket per pålägg (påverkar kostnad och smak).
6. **Namn och pris:** du döper pizzan och sätter priset. Förslag: kostnad × 2,5.

**Smakprofil:** varje råvara har värden för sött, salt, starkt, fett och fräscht. Pizzan får ett betyg per
kundgrupp: barn, studenter, familjer, pensionärer, kontorsfolk och finsmakare. Stadsdelen avgör vilka grupper
som kommer (universitetet = studenter, villakvarteret = familjer, torget = finsmakare).

**Provkök:** innan pizzan kommer på menyn bjuder du en provpanel på tre gäster. De säger vad de tycker med 1–5
stjärnor och en rad («för salt», «perfekt till barnen», «ananas OCH kebab?!»).

**Menyn har platser:** 3 i Hålet i väggen, 5, 8 och 12. Gästerna beställer bara från din meny, och de pizzor du
designat är de du sedan bakar. Bubblan visar ditt recept.

**Trender och tävlingar:** tidningen vid dörren visar veckans trend («Stark mat är inne», «Svamp är dyrt efter
den torra sommaren»). En gång i veckan är det pizzatävling i stadsdelen: din bästa pizza mot konkurrenternas.
Priset är pengar, rykte och ett unikt pålägg.

---

## 5. Personalen

| Roll | Gör | Låses upp |
|---|---|---|
| Servitör/kassör | Tar betalt, serverar, dukar av | Steg 3 |
| Bagare | Bakar efter menyn (kan bränna) | Steg 4 |
| Diskare | Fler rena tallrikar, högre trivsel | Steg 4 |
| Bud | Utkörning (ny intäkt, egna kunder) | Trattorian |
| Föreståndare | Driver pizzerian utan dig | Steg 5 |

- **Varje sökande är ett kort:** namn, pixelporträtt, snabbhet, noggrannhet, vänlighet och lön. Bättre kostar
  mer, som i genren.
- **Erfarenhet:** personalen blir bättre av att jobba. En kurs kostar pengar och tar personen ur tjänst en dag.
- **Humör:** för långa pass gör personalen trött, så den bränner mer. En ledig dag eller en bättre lön hjälper.
- När du själv står i köket syns personalen som figurer (`drawPerson`/`makeLook` från Pixelcity) som går runt
  och gör sitt.

---

## 6. Köp i appen (finns från 1.0, följer grundreglerna)

Allt går att spela sig till. Köpen gör det snabbare eller finare och låser aldrig progressionen.

| Köp | Typ | Förslag |
|---|---|---|
| **Startpaketet**: en extra servitör från dag 1, kassa och en guldspade | Engång | 29 kr, visas bara de första dagarna |
| **Dubbel intäkt när appen är stängd** | Permanent | 49 kr |
| **Gourmetpålägg**: tryffel, burrata, nduja, pistage, fikon med mera | Permanent | 39 kr |
| **Inredningsteman**: Neapel, 50-talsdiner, Tokyo, julpizzerian | Permanent per tema | 29 kr |
| **Fler menyplatser** (+4 i alla pizzerior) | Permanent | 29 kr |
| **Påsar med guldmynt** (premiumvaluta: hoppa över väntan på ombyggnad, rekrytera stjärnbagare) | Förbrukning | 19 / 49 / 99 kr |

Guldmynt tjänas också i spelet: pizzatävlingar, 5-stjärniga dagar och kompisbesök.

### Så blev köpen i 1.0 (val B, 2026-12-13). Rekommenderade val, en rad per val

Koden: `js/kop.js` (produkterna och vad som är köpt), `js/shop.js` (StoreKit via @capgo/native-purchases, `?testkop=1` låtsas köpa), `js/butik.js` (griffeltavlan med sex receptlappar), `app/tools/asc-iap.mjs` (köpen i App Store Connect), test `tools/kop-test.mjs`.

- **Priserna:** USA är basland, och varje pris är den Apple-nivå som ligger närmast kronpriset ovan ($1.99 ≈ 25 kr, $2.99 ≈ 35 kr, $3.99 ≈ 45 kr, $9.99 ≈ 119 kr). Butiken visar StoreKits pris i spelarens valuta.
- **Startpaketet, $1.99 (29 kr):** 1 500 kr i kassan och en guldspade (bara utseende). Den extra servitören är struken, eftersom Hålet i väggen är solo.
- **Dubbel intäkt när appen är stängd:** säljs inte. Spelet har ingen intäkt när appen är stängd.
- **Gourmetpålägg, $2.99 (39 kr):** tryffel, nduja, ruccola och fikon. De finns på designerns Gourmet-sida och hos grossisten. Bänken har fortfarande åtta påläggsbackar, och menyn får ha högst åtta sorters pålägg. Ett gourmetpålägg tar då en vanlig backe som menyn inte använder.
- **Inredningsteman:** väntar till en uppdatering, eftersom inga teman är ritade än.
- **Fler menyplatser, $1.99 (29 kr):** +2 i varje lokal (Hålet 3 → 5, Kvarteret 5 → 7), inte +4. Sju lappar ryms på kvällsmenyn och menytavlan, men elva gör det inte.
- **Guldmynt → kassapåsar:** spelet har ingen premiumvaluta. Påsarna ger i stället kronor i kassan: $1.99 = 1 000 kr, $3.99 = 2 500 kr och $9.99 = 8 000 kr (19, 49 och 99 kr).
- **Köpen och «Börja om»:** köpen sparas för sig (`pixelpizza.kop`) och finns kvar när man börjar om. Kassan från påsarna går till den pågående sparfilen, och finns ingen sparfil går den till nästa nya spel. Kassan ges en gång per transaktion.
- **Var butiken finns:** knappen Butik på startskärmen, fliken Butiken i kvällsmenyn, «Fler menyplatser i butiken» när menyn är full och de låsta gourmetpåläggen i designern.
- **Inskick:** köpen skickas som inAppPurchaseVersion i samma reviewSubmission som 1.0.

---

## 7. Det runtomkring (grundreglerna för iOS-appar)

- **Egna menyer i spelets formspråk:** kvällsmenyn är en griffeltavla på väggen, personalkorten är
  receptlappar och designern är bakbänken.
- **Notiser:** «Trattorian har tjänat 1 240 kr medan du var borta», «Pizzatävling i kväll!», «Kalle har ätit
  din Diavola».
- **Kompisar:** besök en kompis pizzeria och beställ hens signaturpizza (servern `<app>.8bitcat.io`). Baka ihop
  med `makeShiftCoop` kommer senare.
- **Betygsfrågan** kommer i glada ögonblick: första anställda och första 5-stjärniga dagen.
- **«Fler spel»** och **statistik** till stats.8bitcat.io från första bygget.
- **Ljud från den lokala AI:n:** ugnsluckan, degen som slås mot bänken, kassaapparaten, gäster som pratar.

---

## 8. Version för version

| Version | Innehåll |
|---|---|
| 0.1 | Pizzerian i stegen 1–2: baka själv (Pixelcitys kod utbyggd), dagar, kassa, kvällsmeny, enkel designer (sås, ost, 8 pålägg) |
| 0.2 | Solo i Hålet, anställning i Kvarterspizzerian (snitt 12 gäster), dagens betyg, Fler spel, statistik, betygsfrågan, självuppdatering, första TestFlight-bygget |
| 0.3 | Steg 3–4, personalkort, smakprofiler, stadsdelar |
| 0.4 | Föreståndare, pizzeria nr 2, intäkt när appen är stängd, trender i tidningen |
| 0.5 | Köpen, notiser, pizzatävlingar, kompisar |
| 1.0 | Kedjan, 30 pålägg, tre stadsdelar → inskick (Carls ja) |

---

## 9. Spel 2: hamburgerspelet på samma motor

Allt i avsnitt 3–7 delas: lokalsteg, personal, kedja, designer, köp, notiser och kompisar. Bara köket byts:
- **Köket** kommer från Pixelverkstans hamburgerbar: rosta bröd, stek biffen på båda sidor, krydda, fritera och
  bygg lagren i rätt ordning.
- **Designern** bygger burgare lager för lager i stället för pizzor.
- **Lokalstegen** finns redan i Pixelverkstan (Gatuköket → Megaburger).

Namnet finns redan: **«Fast Food Tycoon: Pixel Burger»** (6846571683) eller «Burger Tycoon: Fast Food»
(6846572060). **Pizzaspelet har inget namn än**, eftersom «Pizzeria Tycoon» är taget. Förslag att försöka ta:
«Pizzeria Tycoon: Pixel Pizza».

---

## 10. Carls svar 2026-12-13

1. Ny pizzeria: **ja**, man börjar alltid själv där också.
2. Namnet: **taget**: «Pizzeria Tycoon: Pixel Pizza», Apple ID **6846673422**, bundle `io.eightbitcat.pixelpizza`, DSA satt.
3. **App direkt** (inte webben först).
4. **Samma pixelstil och upplösning som Pixelcity** (384×216).
5. **Solo i första lokalen** (2026-12-13): «man kanske får jobba själv i hålet, så med ny restaurang så kommer
   friheten». I Hålet i väggen kan man aldrig anställa. Anställningen (de två mätarna) gäller först i
   Kvarterspizzerian, och samma regel gäller varje ny pizzeria: första lokalen är alltid solo. Gästsnittet blev 12
   efter speltest (se avsnitt 3).
6. **Bygg till App Store** (2026-12-13): TestFlight-bygge direkt, med Capacitor-skal, självuppdatering, statistik,
   betygsfrågan och «Fler spel» redan i första bygget. Köp, push och vänner kommer i senare versioner.

## Frågorna (besvarade ovan)

1. **Ny pizzeria:** börjar du alltid själv där också (mitt förslag), eller får man ta med en anställd?
2. **Namnet:** ska jag försöka ta «Pizzeria Tycoon: Pixel Pizza»?
3. **Webb först** (8bitcat.github.io, som Pixelcity) och app sedan, eller app direkt?
4. **Pixelstil:** samma upplösning och stil som Pixelcity (384×216, `docs/PIXELGRAFIK.md`)? Det är billigast,
   eftersom koden kan lyftas rakt över.

Källor: [Wikipedia: Pizza Tycoon](https://en.wikipedia.org/wiki/Pizza_Tycoon) ·
[gamepressure: Pizza Connection](https://www.gamepressure.com/games/pizza-connection/z54d8e) ·
[Giant Bomb](https://www.giantbomb.com/games/3030-7652/) · [Steam: Pizza Connection](https://store.steampowered.com/app/598990/Pizza_Connection/)
