# Överlämning – Burger Tycoon: Fast Food (2026-12-15)

Apple-id 6846572060, bundle io.eightbitcat.burgertycoon. Allt arbete är klart och pushat (main = origin/main).

## Läget nu
- **App Store:** 1.0 med bygge 2 (samspel) och sex köp står i App Review, inskick da1919fb, AFTER_APPROVAL.
  Bygge 2 står som IN_BETA_TESTING, och Carl har det installerat. Låt inskicket vara: ett nytt inskick ställer appen sist i kön.
- **Självuppdatering (OTA):** 1.0.3 ute 2026-12-15 (23fdb18), med samma sha256 på Pages som lokalt
  (d7b80782…5c59a3). Appen hämtar den vid nästa start.

## Klart i den här sessionen (Kontrolltornet «Dela + Fler spel»)
- Delningen går till appens riktiga App Store-länk https://apps.apple.com/app/id6846572060 via
  js/flerspel8.js (oförändrad kopia av appar-8bitcat/klient/flerspel8.js):
  - «Tipsa en vän» i Fler spel-rutan (js/scenes/start.js).
  - «Bjud in» med vänkoden i Spela ihop (js/scenes/flerspelare.js).
- Fler spel läser appar.8bitcat.io/flerspel med Apples ikoner, 12 spel per sida.
  - Den inbyggda listan med 9 spel är reserv utan nät.
- .vscode/ ligger inte längre i repot (står i .gitignore).
- Commits: c429435 (.vscode), c223df2 (feat dela), 23fdb18 (release 1.0.3). Besluten står i BESLUT.md.

## Väntar
- **Apple:** granskningen av 1.0 (da1919fb). Byggkön och grafikkortet väntar inte på något från det här spelet.
- **AI-ljudet** (GPU-kön job-000011): när audio/sfx och audio/music finns sätts `AUDIO_FILES = true` i js/config.js.
  Det släpps sedan med OTA. Spelet använder syntljud tills dess.

## Nästa steg
1. När 1.0 är godkänd: kontrollera att versionen är ute. Kör sedan `asc-testflight.mjs --bundle io.eightbitcat.burgertycoon` för nästa bygge.
2. Avvisar Apple 1.0: läs avvisningen, rätta, bygg hemma (xtool/WSL via _lock/BYGGKO.md) och skicka in igen.
3. Nästa innehåll: Drive-in och Kedjan (lokal 3–4) och AI-ljudet, enligt KONCEPT.md.

## Öppna frågor
- Inga.

## Bevis
- tools/dela-test.mjs (sv och `--en`): allt godkänt. Skärmbilderna finns i shots/dela-*.png.
- tools/offline-test.mjs: OFFLINETEST GODKÄNT.
- tools/smoke.mjs: RÖKTEST OK.
- https://8bitcat.github.io/burger-tycoon/version.json visar 1.0.3.
