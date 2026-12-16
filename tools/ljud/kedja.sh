#!/bin/bash
# Burger Tycoon ljudfix 16 dec, GPU-delen: tre köksslingor (miljoljud/tools/gen_slinga.py, 3 × 8 tagningar à 45 s)
# och de nya effekterna (tools/ljud/gen_sfx.py: brand, fel, tom, glad × 4, sur × 4; två fröer per prompt).
# Körs av `jobb.mjs kor` (tar heavy.lock för hela jobbet). santa_kor.py ger minnesvakt och stoppvakt.
# Färdiga tagningar hoppas över, så ett nytt försök fortsätter där det slutade.
set -u
export SANTA_LAS_I_SKRIPTET=1 PYTHONIOENCODING=utf-8
PY=/d/GamesProjects/ai-ljud/venv/Scripts/python.exe
KOR=/d/GamesProjects/ai-ljud/santa_kor.py
UT=/c/GamesProjects/burger-tycoon/ut-ljud
mkdir -p $UT
# 16 dec 11:15: Carl vill ha miljöljud från riktiga inspelningar (CC0, miljoljud/inspelat), inte AI. Slingorna hoppas
# över; sätt SLINGOR=1 för att ändå köra dem.
if [ "${SLINGOR:-0}" = "1" ]; then
cd /d/GamesProjects/miljoljud
OK=""
for FORSOK in 1 2 3; do
  echo "$(date +%H:%M:%S) gen_slinga.py försök $FORSOK"
  $PY $KOR $PY tools/gen_slinga.py kok-rush kok-kvall kok-sorl >> $UT/gen-slinga.log 2>&1 && { OK=1; break; }
  sleep 10
done
[ -n "$OK" ] && echo "$(date +%H:%M:%S) slingor klara" || echo "$(date +%H:%M:%S) slingor MISSLYCKADES"
fi
cd /c/GamesProjects/burger-tycoon
# 16 dec 11:30: glada och sura gäster är nu riktiga CC0-inspelningar (tools/ljud/cc0.py); bara nej-summern görs om
OK=""
for FORSOK in 1 2 3; do
  echo "$(date +%H:%M:%S) gen_sfx.py försök $FORSOK"
  $PY $KOR $PY tools/ljud/gen_sfx.py ${SFX_GRUPPER:-fel} >> $UT/gen-sfx.log 2>&1 && { OK=1; break; }
  sleep 10
done
[ -n "$OK" ] && echo "$(date +%H:%M:%S) effekter klara" || echo "$(date +%H:%M:%S) effekter MISSLYCKADES"
exit 0
