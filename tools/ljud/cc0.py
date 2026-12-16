"""Glada och sura gäster (och nej-summern) från riktiga CC0-inspelningar (freesound.org, HQ-förhandslyssningarna), som Rödmark gör.
Carl 16 dec (via App Store-läget): «ai verkar inte fatta så bra» – riktiga människor i stället för Stable Audio.

  D:/GamesProjects/ai-ljud/venv/Scripts/python.exe -I tools/ljud/cc0.py [--torr]
      ut-ljud/cc0/*.mp3 -> trimmade (huvudljudet, högst ~1,6 s), mätta med AST -> audio/sfx/glad_N.m4a, sur_N.m4a

Källorna och licenserna står i audio/KALLOR.md. Två män och två kvinnor per känsla när det går.
"""
import os
import sys
import glob
import json
import subprocess

import numpy as np

ROT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, r"D:\GamesProjects\ai-ljud")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from burger_valj import behandla, matt  # noqa: E402
import valj  # noqa: E402

KALLA = os.path.join(ROT, "ut-ljud", "cc0")
PROC = os.path.join(ROT, "ut-ljud", "cc0-proc")
SFX = os.path.join(ROT, "audio", "sfx")
# fil -> (kön, längsta längd s, trimregler)
KON = {"kalibrk_433921": "k", "reitanna_242904": "k", "reitanna_242903": "k", "reitanna_241508": "k",
       "jotraing_720133": "m", "beautifulday_823548": "m", "bwav_203719": "m",
       "drkvixn91_318091": "m", "drkvixn91_318089": "k", "reitanna_242898": "k", "reitanna_242902": "k",
       "reitanna_215380": "m", "topschool_443496": "m"}


def las(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "44100", "-f", "f32le", "-"],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64), 44100


def main():
    import soundfile as sf
    os.makedirs(PROC, exist_ok=True)
    par, rad = {}, {}
    for p in sorted(glob.glob(os.path.join(KALLA, "*.mp3"))):
        b = os.path.basename(p)[:-4]
        g, kalla = b.split("_", 1)
        x, sr = las(p)
        maxs = {"glad": 1.6, "sur": 1.8, "fel": 0.7}[g]
        y = behandla(x, sr, maxs, False, {"tyst": 40, "live": 45})
        sf.write(os.path.join(PROC, b + ".wav"), y, sr, subtype="PCM_16")
        rad[b] = {"grupp": g, "kalla": kalla, "kon": KON.get(kalla, "?"), **matt(x, y, sr, False)}
        par[b] = (y.astype(np.float32), sr, g)
    ast = valj.ast_alla(par)
    for b, d in rad.items():
        d.update(ast[b])
        kort = 0.2 if d["grupp"] == "fel" else 0.4
        d["poang"] = round(3 * d["mal"] - 2 * d["fel_kansla"] - 3 * d["musik"] - 3 * max(0.0, kort - d["sek"]), 3)
        print(f"  {b}: {d['kon']} {d['sek']}s mål {d['mal']:.2f} fel-känsla {d['fel_kansla']:.2f} -> {d['poang']:+.2f} "
              f"{d['topp']}", flush=True)
    val = {}
    for g in ("glad", "sur"):
        tag = sorted((b for b in rad if rad[b]["grupp"] == g), key=lambda b: -rad[b]["poang"])
        tag = [b for b in tag if rad[b]["sek"] >= 0.4]
        man = [b for b in tag if rad[b]["kon"] == "m"][:2]
        kv = [b for b in tag if rad[b]["kon"] == "k"][:2]
        valda = man + kv
        valda += [b for b in tag if b not in valda][: 4 - len(valda)]
        for i, b in enumerate(valda, 1):
            val[f"{g}_{i}"] = b
    fel = sorted((b for b in rad if rad[b]["grupp"] == "fel"), key=lambda b: -rad[b]["poang"])
    if fel:   # nej-summern: en fil, den som AST hör mest som summer/pip
        val["fel"] = fel[0]
    print("VAL:", json.dumps(val, ensure_ascii=False), flush=True)
    json.dump({"val": val, "tagningar": rad}, open(os.path.join(ROT, "ut-ljud", "cc0-val.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1, default=float)
    if "--torr" in sys.argv:
        return
    for f in glob.glob(os.path.join(SFX, "glad*.m4a")) + glob.glob(os.path.join(SFX, "sur*.m4a")):   # fel skrivs över
        os.remove(f)
    for ut, b in val.items():
        dst = os.path.join(SFX, ut + ".m4a")
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", os.path.join(PROC, b + ".wav"),
                        "-ac", "1", "-c:a", "aac", "-b:a", "72k", "-movflags", "+faststart", dst], check=True)
        print(f"  {ut}.m4a <- {b} ({os.path.getsize(dst)} byte)", flush=True)


if __name__ == "__main__":
    main()
