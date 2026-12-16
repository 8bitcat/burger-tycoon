"""Burger Tycoon ljudfix 16 dec: väljer bland tagningarna från gen_sfx.py, trimmar och kodar till audio/sfx/.
Ingen GPU. Ingen kan lyssna, så valet görs på mått (som miljoljud/tools/kafe_valj.py):
  * AST (MIT/ast-finetuned-audioset, CPU): sannolikheten att ljudet är det det ska vara (bränd mat = fräs/knaster/eld,
    nej-summer = summer/pip, tom låda = klang/skrap/knack, glad = skratt/fniss/mm, sur = suck/stön/grymt), minus musik
    och minus fel sorts känsla (skratt i ett surt ljud osv.)
  * längd efter trimning (för kort = bara ett knäpp), tyst andel
Trimning och normalisering: behandla() ur ai-ljud/burger_valj.py (samma som spelets övriga 25 effekter).

  D:/GamesProjects/ai-ljud/venv/Scripts/python.exe tools/ljud/valj.py          -> audio/sfx/*.m4a + ut-ljud/val.json
  ... --torr    bara mått och val, ingen kodning
"""
import os
import sys
import json
import glob
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

ROT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROT, "ut-ljud", "raw")
PROC = os.path.join(ROT, "ut-ljud", "proc")
SFX = os.path.join(ROT, "audio", "sfx")
sys.path.insert(0, r"D:\GamesProjects\ai-ljud")
from burger_valj import behandla, matt  # noqa: E402

# grupp: (längsta längd s, trimregler, fil per variant?)
GRUPP = {
    "brand": (1.8, {"tyst": 48, "live": 50, "komp": 0.3}, False),
    "fel": (0.6, {"tyst": 40}, False),
    "tom": (0.8, {"tyst": 45}, False),
    "glad": (1.4, {"tyst": 45, "live": 48}, True),
    "sur": (1.5, {"tyst": 45, "live": 48}, True),
}
MAL = {
    "brand": ["Sizzle", "Frying (food)", "Fire", "Crackle", "Hiss", "Steam"],
    "fel": ["Buzzer", "Beep, bleep", "Alarm", "Bleep"],
    "tom": ["Clang", "Clunk", "Scrape", "Knock", "Tap", "Thump, thud", "Clatter", "Dishes, pots, and pans", "Clink"],
    "glad": ["Laughter", "Giggle", "Chuckle, chortle", "Snicker", "Belly laugh", "Humming", "Speech",
             "Male speech, man speaking", "Female speech, woman speaking", "Human voice"],
    "sur": ["Sigh", "Groan", "Grunt", "Whimper", "Speech", "Male speech, man speaking",
            "Female speech, woman speaking", "Human voice", "Snort"],
}
FEL_KANSLA = {
    "glad": ["Crying, sobbing", "Screaming", "Groan", "Whimper", "Sigh"],
    "sur": ["Laughter", "Giggle", "Chuckle, chortle", "Belly laugh", "Screaming"],
}
MUSIK = ["Music", "Musical instrument", "Singing", "Song", "Piano", "Guitar", "Drum", "Synthesizer"]


def ast_alla(par):
    import torch
    from transformers import ASTFeatureExtractor, ASTForAudioClassification
    namn = "MIT/ast-finetuned-audioset-10-10-0.4593"
    fe = ASTFeatureExtractor.from_pretrained(namn)
    m = ASTForAudioClassification.from_pretrained(namn).eval()
    lab = m.config.id2label
    idx = lambda ns: [i for i, l in lab.items() if l in ns]
    ut = {}
    for b, (y, sr, g) in par.items():
        x = resample_poly(y, 16000, sr) if sr != 16000 else y
        inp = fe(x, sampling_rate=16000, return_tensors="pt")
        with torch.inference_mode():
            pr = torch.sigmoid(m(**inp).logits)[0].numpy()
        mal = pr[idx(MAL[g])].max()
        fk = pr[idx(FEL_KANSLA[g])].max() if g in FEL_KANSLA else 0.0
        mus = pr[idx(MUSIK)].max()
        topp = [f"{lab[j]} {pr[j]:.2f}" for j in np.argsort(-pr)[:4]]
        ut[b] = {"mal": float(mal), "fel_kansla": float(fk), "musik": float(mus), "topp": topp}
    return ut


def main():
    torr = "--torr" in sys.argv
    os.makedirs(PROC, exist_ok=True)
    par, rad = {}, {}
    for p in sorted(glob.glob(os.path.join(RAW, "*.wav"))):
        b = os.path.basename(p)[:-4]
        g, vs = b.rsplit("_", 1)
        if g not in GRUPP:
            continue
        maxs, opt, _ = GRUPP[g]
        raw, sr = sf.read(p)
        y = behandla(raw, sr, maxs, False, opt)
        sf.write(os.path.join(PROC, b + ".wav"), y, sr, subtype="PCM_16")
        d = matt(raw, y, sr, False)
        rad[b] = {"grupp": g, "variant": vs[0], "fro_nr": vs[1:], **d}
        par[b] = (y.astype(np.float32), sr, g)
    ast = ast_alla(par)
    for b, d in rad.items():
        d.update(ast[b])
        maxs = GRUPP[d["grupp"]][0]
        d["poang"] = round(3 * d["mal"] - 2 * d["fel_kansla"] - 3 * d["musik"] - 2 * d["tyst_andel"]
                           - 3 * max(0.0, 0.3 * maxs - d["sek"]) + 0.3 * min(1.0, d["sek"] / maxs), 3)
        print(f"  {b}: {d['sek']}s mål {d['mal']:.2f} fel-känsla {d['fel_kansla']:.2f} musik {d['musik']:.2f} "
              f"-> {d['poang']:+.2f}  {d['topp']}", flush=True)
    val = {}
    for g, (_, _, per_variant) in GRUPP.items():
        tag = {b: d for b, d in rad.items() if d["grupp"] == g}
        if not tag:
            continue
        if not per_variant:
            best = max(tag, key=lambda b: tag[b]["poang"])
            val[g] = best
            continue
        # glad/sur: bästa tagningen per prompt; en prompt vars bästa tagning inte låter som en människa tas bort,
        # men minst tre olika ljud blir kvar
        bast = {}
        for b, d in tag.items():
            if d["variant"] not in bast or d["poang"] > tag[bast[d["variant"]]]["poang"]:
                bast[d["variant"]] = b
        ord_ = sorted(bast.values(), key=lambda b: -tag[b]["poang"])
        behall = [b for b in ord_ if tag[b]["mal"] >= 0.15 and tag[b]["musik"] < 0.3]
        if len(behall) < 3:
            behall = ord_[:3]
        behall = behall[:4]   # högst fyra olika per känsla
        for i, b in enumerate(sorted(behall), 1):
            val[f"{g}_{i}"] = b
    print("VAL:", json.dumps(val, ensure_ascii=False), flush=True)
    json.dump({"val": val, "tagningar": rad}, open(os.path.join(ROT, "ut-ljud", "val.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1, default=float)
    if torr:
        return
    # gamla glad.m4a/sur.m4a ersätts av glad_1 … och sur_1 …
    for gammal in ("glad", "sur"):
        f = os.path.join(SFX, gammal + ".m4a")
        if os.path.exists(f):
            os.remove(f)
    for f in glob.glob(os.path.join(SFX, "glad_*.m4a")) + glob.glob(os.path.join(SFX, "sur_*.m4a")):
        os.remove(f)
    for ut, b in val.items():
        dst = os.path.join(SFX, ut + ".m4a")
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", os.path.join(PROC, b + ".wav"),
                        "-ac", "1", "-c:a", "aac", "-b:a", "72k", "-movflags", "+faststart", dst], check=True)
        print(f"  {ut}.m4a <- {b} ({os.path.getsize(dst)} byte)", flush=True)


if __name__ == "__main__":
    main()
