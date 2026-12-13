# Burger Tycoon: Fast Food – koncept (2026-12-13)

**App Store:** «Burger Tycoon: Fast Food», Apple ID **6846572060**, bundle `io.eightbitcat.burgertycoon` (reserverat
12 dec, DSA satt). Svenska namnet i spelet: **Burger Tycoon**. Stats-app: `burger-tycoon`. Server: `burgertycoon.8bitcat.io`.

## Pitch

Du startar med en rostig matvagn på en grusplan vid landsvägen och en enda varm stekhäll. Du steker varje biff själv,
vänder den i rätt ögonblick, fritera pommes och bygger burgarna lager för lager. När kassan och kön räcker flyttar du in
i ett eget diner med neonskylt och bås, anställer en kock och en servitör och designar burgarna som gör ditt diner känt.

**En mening:** ett pixeltycoon där du själv står vid stekhällen tills du har råd att låta någon annan göra det.

## Kärnloopen (en dag ≈ 3 min, sedan kvällen)

1. **Dagen (lunchrusningen 11–14):** gästerna beställer från din meny. Bubblan visar burgaren och om de vill ha pommes.
   - **Stekhällen:** tryck på kylen → biffen läggs på hällen och fräser. Tryck på biffen när första sidan är brynt
     (gyllene fönster) → den vänds. Sida två → tryck igen och den hamnar på brickan. För tidigt = rå, för sent = bränd.
     **Båda sidorna räknas** – det är det som skiljer stekningen från pizzaugnen.
   - **Frityren:** tryck på pommeskorgen → den sänks i oljan, bubblar, och ska upp när den är gyllene. En korg ger fyra
     portioner som står i värmelådan tills någon beställer pommes.
   - **Monteringen:** underbröd → sås → grönsaker → biff → ost → toppbröd. Toppbrödet stänger burgaren. Slå in i papper
     (ta med) eller lägg på bricka (äter här). Tryck på gästen.
   - Gästen betalar menypriset (+ pommes), ger dricks för snabb och perfekt mat. Fel burgare, rå eller bränd biff och
     gäster som väntar för länge drar ner dagens betyg.
2. **Kvällen (griffeltavlan bakom disken, som i Pixel Pizza):** dagens kvitto, köp råvaror hos grossisten, ändra menyn, designa burgare,
   anställ, flytta till nästa lokal, butiken.
3. **Nästa dag.**

## Progressionen (från grusplan till kedja)

| Steg | Lokal | Kök | Du gör | Låses upp av |
|---|---|---|---|---|
| 1 | **Plåtvagnen** – matvagn på grusplan, en lucka, två pallbord, en glödlampsslinga | Liten stekhäll med **2 platser** och en frityrkorg | **Allt själv, alltid** (solo) | Start |
| 2 | **Hörndinern** – svartvitt rutgolv, röda bås, neonskylt, jukebox | Stor stekhäll med **4 platser**, dubbelfritös | Allt själv tills mätarna är fulla, sedan anställer du en **kock** (steker, vänder, friterar) och en **servitör** (bär ut, tar betalt). Du bygger burgarna | 2 500 kr + 60 nöjda gäster |
| 3 | **Drive-in** (uppdatering) | Två hällar, drive-thru-lucka | Bilarna beställer i högtalaren | Hörndinern med kock och servitör |
| 4 | **Kedjan** (uppdatering) | Centralkök | Nästa diner i ny stadsdel, och där börjar du själv igen | Föreståndare + 4 stjärnor |

1.0 innehåller steg 1–2 (som Pixel Pizza 1.0), anställningen och designern. Steg 3–4 kommer i uppdateringar och står
med lås i progressionen så att spelaren ser vad som kommer.

**Anställ-lappen** (samma regel som i Pixel Pizza, «man börjar alltid själv»): i Plåtvagnen går det aldrig att
anställa. I Hörndinern tänds den när 💰 kassan räcker till två veckolöner och 🍔 snittet är ≥ 12 gäster/dag i tre dagar
(värdet sätts efter speltest).

## Burgardesignern

- **Bröd:** vanligt, briochebröd, sesam, glutenfritt (salladsbröd).
- **Biff:** nötbiff, kycklingfilé, halloumi (vegetariskt), dubbel biff (två biffar på hällen).
- **Ost:** cheddar, gouda, ingen.
- **Sås:** ketchup, hamburgerdressing, BBQ, chipotle-majo, ingen.
- **Grönsaker/pålägg, högst 4:** sallad, tomat, rödlök, saltgurka, bacon, jalapeño, stekt lök, ananas.
- **Namn och pris** (förslag: kostnad × 2,5). Smakprofil (sött, salt, starkt, fett, fräscht) ger stjärnor per kundgrupp.
- **Kundgrupperna:** barn, studenter, **hantverkare** (stora, feta burgare), familjer. Provpanel med tre gäster.
- **Menyplatser:** 3 i Plåtvagnen, 5 i Hörndinern (+2 med köpet).
- **Pommes:** ett eget pris på menyn. Kunderna tar pommes oftare om de är billiga och väl friterade.

## Vad som skiljer det från Pixel Pizza

| | Pixel Pizza | Burger Tycoon |
|---|---|---|
| Värld | Italienskt hål i väggen → kvarterspizzeria | Matvagn vid landsvägen → amerikanskt diner |
| Köket | Ugn med ett gyllene fönster per pizza | **Stekhäll med två sidor per biff** (vänd i rätt ögonblick), **frityr** med korg, värmelåda |
| Rätten | Platt pizza, pålägg utan ordning | Burgare som **byggs uppåt lager för lager** och stängs med toppbrödet |
| Beställningen | En pizza | Burgare **+ pommes** (meny) |
| Gästerna | Barn, studenter, familjer, pensionärer | Barn, studenter, **hantverkare**, familjer |
| Formspråk | Griffeltavla, receptlappar, rutig duk, trä | **Samma formspråk (Carl: «ser ut som pizzeria tycoon exakt»)**, med dinerdetaljer i rummen: rutgolv, röda bås, neonskylt |
| Figurer | Bagare i kockmössa | **Stekaren i röd pappersmössa och förkläde**, kocken i vit rock och mössa, servitören i randig skjorta, maskoten **Benny Bun** (ett bröd med solglasögon) på neonskylten |
| Musik | Mandolin och dragspel | Surfgitarr, kontrabas och hammondorgel (diner) |

Delat (samma motor): pixelstilen 384×216 med heltalsskala, dagen/kvällen, kassa och lager, smakprofilen, anställningens
två mätare, köpen, notiserna, servern, statistiken, betygsfrågan, «Fler spel» och självuppdateringen.

## Betalplan (samma prisnivåer som tycoon-spelen)

| Köp | Typ | Pris | Innehåll |
|---|---|---|---|
| Startpaket | engångs | $1.99 | 1 500 kr i kassan + gyllene stekspade (utseende) |
| Gourmetlagret | engångs | $2.99 | Wagyubiff, tryffelmajo, karamelliserad lök, blåmögelost |
| Fler menyplatser | engångs | $1.99 | +2 burgare på menyn i varje lokal |
| Kassapåse S | förbrukning | $1.99 | 1 000 kr |
| Kassapåse M | förbrukning | $3.99 | 2 500 kr |
| Kassapåse L | förbrukning | $9.99 | 8 000 kr |

Inget köp ger personal, så Plåtvagnen är alltid solo. Allt går att spela sig till. Köpen skickas med 1.0 i samma
reviewSubmission.

## Grundreglerna (checklistan)

1. Menyerna i Pixel Pizzas formspråk (griffeltavla, receptlappar), egna ikoner och egen grafik för burgare och pommes.
2. Korta vägar: Spela, dagens belöning och butiken direkt på startskärmen.
3. Ljud och musik från den lokala AI:n (Stable Audio Open + ACE-Step via KO.md).
4. Lokala notiser (dagens belöning, «gästerna väntar», streak) – frågan efter första vinstdagen.
5. Servernotiser från burgertycoon.8bitcat.io (kom-tillbaka-push, Cloudflares gratisnivå).
6. Progressionen syns i HUD:en («Nästa: Hörndinern 2 500 kr + 60 nöjda») och på kartan med låsta steg.
7. Köpen ovan i 1.0.
8. Betygsfrågan vid första anställda och första 5-stjärniga dagen (inte för nya spelare).
9. «Fler spel från 8bitcat» från startskärmen.
10. stats8 (`burger-tycoon`): intro_klar, forsta_vinst, notis_ja/nej, kop, betyg_fragad + första_biff, första_pommes, forsta_anstallda.

Dessutom (RETENTION.md): dagens belöning med sju kort och förlåtande streak, och «medan du var borta» kommer med
Hörndinerns personal senare.
