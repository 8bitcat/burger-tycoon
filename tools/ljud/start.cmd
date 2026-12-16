@echo off
rem Burger Tycoon ljudfix 16 dec: startar GPU-kedjan fristående (överlever att Claude-sessionen slutar).
rem   tools\ljud\start.cmd job-000xxx
cd /d C:\GamesProjects\burger-tycoon
if not exist ut-ljud mkdir ut-ljud
set PYTHONIOENCODING=utf-8
echo %date% %time% start.cmd %1 >> ut-ljud\kedja.log
"C:\Program Files\nodejs\node.exe" D:\GamesProjects\kontrolltorn\app\jobb\jobb.mjs kor %1 --vakta C:\GamesProjects\burger-tycoon\ut-ljud --vakta D:\GamesProjects\miljoljud\ut --agare "burger-tycoon ljudfix" -- "C:\Program Files\Git\bin\bash.exe" /c/GamesProjects/burger-tycoon/tools/ljud/kedja.sh >> ut-ljud\kedja.log 2>&1
echo %date% %time% kor slut, kod %errorlevel% >> ut-ljud\kedja.log
