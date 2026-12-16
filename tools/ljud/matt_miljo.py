# Mäter miljöljudet mot effekterna som spelet blandar dem (js/sound.js): en minut med typiska effekter var ~1,2 s
# (stekbordet, kassan, gästerna, fräset från hällen) mot köket ensamt, köket + fullt sorl och kvällsköket.
#   python tools/ljud/matt_miljo.py  →  LUFS (integrerat) per spår och skillnaden i dB
import subprocess, sys, random, re, os, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SR, SEK = 44100, 60
MASTER, SFXBUS = 0.9, 0.36
# nivåerna i js/sound.js (MUSIC.dag, MUSIC.kvall, CROWD_V)
src = open(os.path.join(ROOT, 'js', 'sound.js'), encoding='utf-8').read()
DAG = float(re.search(r"dag: \{ f: \[[^\]]*\], v: ([\d.]+)", src).group(1)); KVALL = float(re.search(r"kvall: \{ f: \[[^\]]*\], v: ([\d.]+)", src).group(1)); SORL = float(re.search(r'CROWD_V = ([\d.]+)', src).group(1))
def las(f):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, 'audio', f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).reshape(-1, 2)
def slinga(f, n):
    x = las(f); r = np.tile(x, (n // len(x) + 1, 1)); return r[:n]
def lufs(x):
    p = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', p.stderr.decode('utf-8', 'ignore')); return float(m[-1])
n = SR * SEK
random.seed(7)
EFF = [('biff_pa', .55), ('vand', .55), ('biff_av', .55), ('brod', .6), ('ost', .6), ('sas', .55), ('gront', .55), ('papper', .6), ('bricka', .55),
       ('kassa', .5), ('mynt', .5), ('glad_1', .5), ('glad_3', .5), ('dorr', .45), ('frit_ner', .5), ('frit_upp', .5), ('klar', .5)]
eff = np.zeros((n, 2), np.float32)
t = 0.5
while t < SEK - 2:
    f, v = random.choice(EFF); x = las(f'sfx/{f}.m4a') * v * SFXBUS * MASTER
    i = int(t * SR); j = min(n, i + len(x)); eff[i:j] += x[:j - i]; t += 0.8 + random.random() * 0.8
fras = slinga('sfx/fras.m4a', n) * 0.3 * SFXBUS * MASTER
eff_med = eff + fras * (np.arange(n)[:, None] % (SR * 10) < SR * 6)     # hällen fräser 6 s av 10
kok = slinga('miljo/kok-1.m4a', n) * DAG * MASTER
kok2 = slinga('miljo/kok-2.m4a', n) * DAG * MASTER
sorl = slinga('miljo/restaurang-1.m4a', n) * SORL * MASTER
kvall = slinga('miljo/kok-2.m4a', n) * KVALL * MASTER
E = lufs(eff_med)
rader = [('effekterna (en minut, typiskt)', eff_med), (f'köket dag kok-1 ({DAG})', kok), (f'köket dag kok-2 ({DAG})', kok2),
         (f'köket + fullt sorl restaurang-1 ({SORL})', kok + sorl), (f'sorlet ensamt ({SORL})', sorl), (f'kvällen kok-2 ({KVALL})', kvall)]
for namn, x in rader:
    L = lufs(x); print(f'{namn:42s} {L:7.1f} LUFS   {"" if x is eff_med else f"{E - L:5.1f} dB under effekterna"}')
# effekterna som man hör dem: högsta momentana nivån (400 ms) per effekt, medianen (samma mått som 16 dec, BESLUT.md)
def mmax(x):
    x = np.concatenate([np.zeros((SR // 2, 2), np.float32), x, np.zeros((SR, 2), np.float32)])
    p = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.tobytes(), capture_output=True)
    v = [float(m) for m in re.findall(r'M:\s*(-?[\d.]+)', p.stderr.decode('utf-8', 'ignore')) if float(m) > -120]
    return max(v) if v else -120
mm = sorted(mmax(las(f'sfx/{f}.m4a') * v * SFXBUS * MASTER) for f, v in EFF)
med = mm[len(mm) // 2]
print(f'\neffekterna, högsta momentana nivå per effekt: median {med:.1f} LUFS (spann {mm[0]:.1f} … {mm[-1]:.1f})')
for namn, x in rader[1:]:
    L = lufs(x); print(f'{namn:42s} {L:7.1f} LUFS   {med - L:5.1f} dB under effekterna (momentant)')
