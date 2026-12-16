"""Burger Tycoon, ljudfix 16 dec (Carl: «betona vad som faktiskt händer och låt ljudet säga det»; glad/sur = en
glad/sur person, flera olika ljud). Stable Audio Open 1.0 lokalt, två tagningar (fröer) per prompt.

  D:/GamesProjects/ai-ljud/venv/Scripts/python.exe tools/ljud/gen_sfx.py      -> ut-ljud/raw/<grupp>_<v><s>.wav
  ... --steg 120   --om

Körs i samma GPU-jobb som miljöslingorna (tools/ljud/kedja.sh), som `jobb.mjs kor` tar heavy.lock för. valj.py väljer.
"""
import os
import sys
import json
import time
import gc

import numpy as np
import soundfile as sf
import torch
from diffusers import StableAudioPipeline

ROT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UT = os.path.join(ROT, "ut-ljud", "raw")
AI_LJUD = r"D:\GamesProjects\ai-ljud"

NEG_FOLEY = "low quality, music, melody, speech, voice, talking, singing, distorted, muffled, reverb tail"
NEG_UI = "low quality, music, melody, speech, voice, talking, singing, distorted, muffled, long, reverb tail"
NEG_ROST = ("low quality, music, melody, singing, instruments, words, sentence, long speech, talking, crowd, "
            "background noise, reverb, echo, distorted, clipping, muffled, robotic")

# grupp: {variant: (prompt, sekunder, negativ)}; varianterna blir egna filer (glad_1 … glad_4), två fröer var
LJUD = {
    # en biff eller korg bränns: fettet flammar upp, det knastrar och ryker
    "brand": {
        "a": ("Burger patty burning on a very hot griddle, sudden loud flare up of spitting crackling fat and harsh "
              "scorching sizzle, a short whoosh of smoke, close up kitchen foley", 3, NEG_FOLEY),
        "b": ("Food catching fire on a flat top grill, fierce angry sizzle with sharp crackles and pops of burning "
              "grease and a small flame whoosh, close up foley", 3, NEG_FOLEY),
    },
    # går inte: en kort nej-summer
    "fel": {
        "a": ("Short wrong answer buzzer, two quick low flat buzzes, error, denied, game show buzzer, isolated", 1,
              NEG_UI),
        "b": ("Short negative error sound, low descending two tone electronic denied blip, uh oh, isolated", 1,
              NEG_UI),
        # omgång 2: a/b blev ett «ding» (låter som rätt, inte fel)
        "c": ("Game show wrong answer buzzer, harsh low buzz, isolated", 1, NEG_UI),
        "d": ("Low electric error buzzer, short angry buzz, denied, isolated", 1, NEG_UI),
    },
    # slut i lådan: handen tar i en tom stållåda
    "tom": {
        "a": ("Hand reaching into an empty stainless steel food container, hollow metallic clank and scrape of "
              "fingers on the empty bottom, nothing left, close up kitchen foley", 2, NEG_FOLEY),
        "b": ("Empty metal kitchen bin tapped twice, hollow tinny knock and a short scrape, empty container, close "
              "up foley", 2, NEG_FOLEY),
    },
    # nöjd gäst: en glad människa, fyra olika
    "glad": {
        "a": ("Happy satisfied man saying mmm with delight after a bite of a tasty burger, short pleased hum, close "
              "up male voice, dry studio recording", 2, NEG_ROST),
        "b": ("Young woman short delighted giggle, happy pleased customer, close up female voice, dry studio "
              "recording", 2, NEG_ROST),
        "c": ("Man short cheerful hearty chuckle, happy and satisfied, brief laugh, close up male voice, dry studio "
              "recording", 2, NEG_ROST),
        "d": ("Woman saying ooh happily, pleasantly surprised delighted exclamation, short, close up female voice, "
              "dry studio recording", 2, NEG_ROST),
        # omgång 2: «mmm» blev ett grymtande
        "e": ("Man laughing happily, short cheerful laugh, close up", 2, NEG_ROST),
        "f": ("Woman laughing with joy, short happy laugh, close up", 2, NEG_ROST),
    },
    # sur gäst: en sur människa, fyra olika
    "sur": {
        "a": ("Annoyed man short grumpy grunt hmph, displeased customer, close up male voice, dry studio recording",
              2, NEG_ROST),
        "b": ("Frustrated woman short exasperated sigh, annoyed and unhappy, close up female voice, dry studio "
              "recording", 2, NEG_ROST),
        "c": ("Disappointed man groaning ugh, unhappy and annoyed, short, close up male voice, dry studio recording",
              2, NEG_ROST),
        "d": ("Impatient woman tutting and scoffing, annoyed short tsk sound, close up female voice, dry studio "
              "recording", 2, NEG_ROST),
        # omgång 2: flera tagningar blev en flämtning
        "e": ("Angry man grumbling, short annoyed mutter, close up", 2, NEG_ROST),
        "f": ("Annoyed woman groaning ugh, short, close up", 2, NEG_ROST),
    },
}


def fro(g, v, s):
    return 61000 + sum(map(ord, g)) * 13 + (ord(v) - ord("a")) * 101 + s * 7


def framsteg(klart, totalt, steg):
    nr = os.environ.get("JOBB_KO_NR")
    if not nr:
        return
    try:
        sys.path.insert(0, r"D:\GamesProjects\_lock")
        from framsteg import framsteg as fs
        fs("gpu", int(nr), klart=klart, totalt=totalt, enhet="ljud", steg=steg)
    except Exception:
        pass


def main():
    steg = int(sys.argv[sys.argv.index("--steg") + 1]) if "--steg" in sys.argv else 120
    om = "--om" in sys.argv
    os.makedirs(UT, exist_ok=True)
    fil = lambda g, v, s: os.path.join(UT, f"{g}_{v}{s}.wav")
    grupper = [a for a in sys.argv[1:] if a in LJUD] or list(LJUD)   # t.ex. bara "fel"
    alla = [(g, v, s) for g in grupper for v in LJUD[g] for s in (1, 2)]
    kvar = [t for t in alla if om or not os.path.exists(fil(*t))]
    print("att göra:", " ".join(os.path.basename(fil(*t))[:-4] for t in kvar), flush=True)
    if not kvar:
        return
    pipe = StableAudioPipeline.from_pretrained("stabilityai/stable-audio-open-1.0", torch_dtype=torch.float16)
    sys.path.insert(0, AI_LJUD)
    import ljudkort
    ljudkort.placera(pipe)
    pipe.set_progress_bar_config(disable=True)
    sr = pipe.vae.sampling_rate
    lp = os.path.join(UT, "ljud.json")
    logg = json.load(open(lp, encoding="utf-8")) if os.path.exists(lp) else {}
    for g, v, s in kvar:
        prompt, sek, neg = LJUD[g][v]
        t0 = time.time()
        gen = torch.Generator("cpu").manual_seed(fro(g, v, s))
        with torch.inference_mode():
            ut = pipe(prompt, negative_prompt=neg, num_inference_steps=steg, audio_end_in_s=float(sek),
                      num_waveforms_per_prompt=1, generator=gen).audios
        x = ut[0].float().cpu().numpy()[:, : int(sek * sr)].T
        sf.write(fil(g, v, s), x, sr, subtype="FLOAT")
        del ut
        gc.collect()
        torch.cuda.empty_cache()
        logg[f"{g}_{v}{s}"] = {"modell": "stabilityai/stable-audio-open-1.0", "prompt": prompt, "negativ": neg,
                               "fro": fro(g, v, s), "sek": sek, "steg": steg}
        with open(lp, "w", encoding="utf-8") as f:
            json.dump(logg, f, ensure_ascii=False, indent=1)
        klara = sum(os.path.exists(fil(*t)) for t in alla)
        print(f"ok {g}_{v}{s} ({time.time() - t0:.0f} s)", flush=True)
        framsteg(klara, len(alla), f"Stable Audio: Burger {g}_{v}{s}")


if __name__ == "__main__":
    main()
