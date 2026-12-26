"""Inside Out soundtrack: narration + soft procedural sound effects + a quiet music bed, all made here with numpy.
No samples, no AI audio, no downloads.

  python3 tools/mix.py [project=.]          → data/mix.wav (48 kHz stereo)

Reads data/cues.json (node tools/capture.mjs cues), data/narration.wav if it exists (voice.py or words.py --audio),
and script.json "music": "bed" (the procedural score, default) · "none" · "audio/your-track.mp3" (your own royalty-free
track, any format ffmpeg reads). The music ducks under the voice.

Sound rules (STYLE.md): every effect is soft and rounded, nothing above ~5 kHz, no ticks / hats / glitches / beeps.
Cue types: whoosh slide pop plop gulp boing bubbles sizzle sparkle thud slam tock zip alarm  (+ gain, dur)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SR = 48000
rng = np.random.default_rng(11)
cj = json.loads((P / 'data/cues.json').read_text())
script = json.loads((P / 'script.json').read_text())
DUR = float(cj['duration'])
N = int(DUR * SR) + SR // 10


def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    """attack a seconds then exponential release over the rest"""
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    rest = n - na; e[na:] = np.exp(-np.linspace(0, r or 5, rest)) if rest > 0 else 1; return e
def sweep(f0, f1, d, shape='exp'):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))


# ---------- the effects ----------
def whoosh(d=0.38, **_):
    n = noise(d); lo, hi = lp(n, 500), lp(n, 2200)
    k = np.sin(np.pi * np.linspace(0, 1, len(n))); x = (lo * (1 - k) + hi * k) * k ** 1.5
    return x / (np.abs(x).max() + 1e-9) * 0.5
def slide(d=1.0, **_):
    n = lp(noise(d), 700); e = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    return n / (np.abs(n).max() + 1e-9) * e * 0.35 + sweep(260, 120, d) * e * 0.08
def pop(**_): x = sweep(560, 240, 0.11) * env(int(0.11 * SR), 0.002, 6); return lp(x, 3000) * 0.7
def plop(**_): x = sweep(700, 180, 0.14) * env(int(0.14 * SR), 0.002, 5); return lp(x, 2500) * 0.6
def gulp(**_):
    a = sweep(320, 140, 0.16) * env(int(0.16 * SR), 0.01, 4); b = sweep(240, 90, 0.2) * env(int(0.2 * SR), 0.01, 4)
    x = np.concatenate([a, np.zeros(int(0.04 * SR)), b]); return lp(x, 1800) * 0.8
def boing(**_):
    d = 0.42; t = tt(d); f = 200 * (1 + 0.6 * t / d) * (1 + 0.08 * np.sin(2 * np.pi * 18 * t))
    return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.004, 4), 2000) * 0.55
def bubbles(d=2.0, **_):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 7)):
        st = rng.integers(0, max(1, len(x) - int(0.08 * SR))); f = rng.uniform(380, 900); b = sweep(f, f * 1.6, 0.06) * env(int(0.06 * SR), 0.003, 5)
        x[st:st + len(b)] += b * rng.uniform(0.2, 0.5)
    return lp(x, 2500) * 0.5
def sizzle(d=1.0, **_):
    n = bp(noise(d), 1800, 4500); crack = (rng.random(len(n)) < 0.002).astype(float); crack = lp(crack, 300) * 40
    e = np.minimum(1, np.linspace(0, 6, len(n))) * np.linspace(1, 0.2, len(n)); return n * (0.4 + crack) * e * 0.12
def sparkle(d=1.2, **_):
    notes = [784, 880, 1047, 1175, 1319, 1568]; x = np.zeros(int(d * SR) + SR // 2)
    for k, f in enumerate(notes):
        st = int(k * d / len(notes) * SR); n = int(0.4 * SR); t = tt(0.4)
        x[st:st + n] += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.004, 6) * 0.22
    return lp(x, 4500)
def thud(**_):
    d = 0.35; t = tt(d); x = np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 7)
    return x * 0.9 + lp(noise(d), 220) * env(len(t), 0.001, 12) * 0.3
def slam(**_):
    d = 0.5; t = tt(d); x = np.sin(2 * np.pi * (60 + 60 * np.exp(-t * 25)) * t) * env(len(t), 0.002, 6)
    return np.tanh(1.6 * (x + lp(noise(d), 1200) * env(len(t), 0.001, 10) * 0.6)) * 0.9
def tock(**_): d = 0.09; t = tt(d); return (np.sin(2 * np.pi * 420 * t) + 0.3 * np.sin(2 * np.pi * 840 * t)) * env(len(t), 0.001, 9) * 0.35
def zip_(**_):
    d = 0.32; n = bp(noise(d), 400, 3000); k = np.linspace(0, 1, len(n))
    return (n / (np.abs(n).max() + 1e-9) * 0.35 + sweep(300, 1100, d) * 0.12) * np.sin(np.pi * k) ** 1.2
def alarm(d=2.0, **_):
    x = np.zeros(int(d * SR)); one = np.sin(2 * np.pi * 150 * tt(0.22)) * env(int(0.22 * SR), 0.02, 5)
    for st in np.arange(0, d - 0.25, 0.5): i = int(st * SR); x[i:i + len(one)] += one
    return lp(x, 900) * 0.55

def inhale(d=1.0, **_):
    n = bp(noise(d), 300, 2600); k = np.linspace(0, 1, len(n)); e = np.sin(np.pi * np.minimum(1, k * 1.15)) ** 1.5 * (0.6 + 0.4 * k)
    return n / (np.abs(n).max() + 1e-9) * e * 0.5
def thunder(d=2.4, **_):
    n = int(d * SR); x = noise(d)[:n]; t = tt(d); crack = hp(x, 900) * np.exp(-t * 22) * 0.9; roll = lp(x, 170) * (np.exp(-t * 1.7) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.1 * t + 1) ** 2)) * 5.0; y = crack + roll; y *= np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.4); return y
def heartbeat(**_):
    one = lambda d, f: np.sin(2 * np.pi * f * tt(d)) * env(int(d * SR), 0.004, 7)
    x = np.concatenate([one(0.16, 58), np.zeros(int(0.09 * SR)), one(0.2, 52) * 0.75]); return lp(x, 300) * 1.0

def wind(d=2.0, **_):
    n = noise(d); t = tt(d)[:len(n)]; g = 0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t + 1) * np.sin(2 * np.pi * 0.61 * t); x = bp(n, 180, 700) * (0.5 + g) + bp(n, 700, 1600) * g * 0.45
    e = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / (0.25 * SR)); return x * e
def gasp(d=0.55, **_): return inhale(d)

FX = dict(wind=wind, gasp=gasp, inhale=inhale, heartbeat=heartbeat, whoosh=whoosh, slide=slide, pop=pop, plop=plop, gulp=gulp, boing=boing, bubbles=bubbles, sizzle=sizzle,
          sparkle=sparkle, thud=thud, slam=slam, tock=tock, zip=zip_, alarm=alarm)
LEVEL = dict(thunder=-13, ding=-17, splash=-11, rumble=-16, bells=-20, wind=-20, gasp=-17, inhale=-15, heartbeat=-8, whoosh=-17, slide=-19, pop=-14, plop=-15, gulp=-11, boing=-15, bubbles=-21, sizzle=-18, sparkle=-17,
             thud=-11, slam=-9, tock=-18, zip=-14, alarm=-17)


# ---------- the music bed: soft pad + plucked arpeggio, 100 BPM, I–vi–IV–V ----------
def music_bed():
    bpm = 100; beat = 60 / bpm; bar = beat * 4
    chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
    x = np.zeros(N)
    nb = int(np.ceil(DUR / bar)) + 1
    for b in range(nb):
        ch = chords[b % 4]; st = int(b * bar * SR); n = int(bar * SR)
        if st >= N: break
        t = tt(bar); e = np.minimum(1, t / 0.4) * np.minimum(1, (bar - t) / 0.4)
        pad = sum(np.sin(2 * np.pi * f / 2 * t) + 0.25 * np.sin(2 * np.pi * f * t) for f in ch) * e * 0.10
        x[st:st + n] += pad[:max(0, min(n, N - st))]
        for k in range(8):                                                       # eighth-note pluck arpeggio
            f = ch[[0, 1, 2, 1, 2, 0, 1, 2][k]] * (2 if k % 4 == 2 else 1); ps = st + int(k * beat / 2 * SR); pn = int(0.5 * SR)
            if ps + pn >= N: continue
            pt = tt(0.5); pl = (np.sin(2 * np.pi * f * pt) + 0.35 * np.sin(4 * np.pi * f * pt)) * env(pn, 0.003, 7) * 0.12
            x[ps:ps + pn] += pl
    x = lp(x, 3200)
    fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_tension():
    """low drone + slow minor pulse, for mysterious / tense explainers (script.json "music": "tension")"""
    t = np.arange(N) / SR; x = np.zeros(N)
    for f, g in [(55, 0.5), (82.4, 0.3), (110, 0.2), (130.8, 0.12)]: x += np.sin(2 * np.pi * f * t + np.sin(t * 0.3) * 0.5) * g
    x *= 0.55 + 0.45 * np.sin(2 * np.pi * t / 8) ** 2
    beat = 60 / 84; ping = lambda f: (np.sin(2 * np.pi * f * tt(1.2)) + 0.3 * np.sin(4 * np.pi * f * tt(1.2))) * env(int(1.2 * SR), 0.01, 5)
    seq = [220.0, 261.6, 196.0, 174.6]
    for k in range(int(DUR / (beat * 2))):
        i = int(k * beat * 2 * SR); pg = ping(seq[(k // 2) % 4]) * 0.35
        if i + len(pg) < N: x[i:i + len(pg)] += pg
    x = lp(x, 2200); fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.8 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_space():
    """church-organ arpeggio over a deep pulse, growing towards the end (script.json "music": "space")"""
    x = np.zeros(N); beat = 60 / 100; bar = beat * 4; chords = [[220.0, 261.6, 329.6, 440.0], [174.6, 220.0, 261.6, 349.2], [130.8, 196.0, 261.6, 329.6], [196.0, 246.9, 293.7, 392.0]]; roots = [55.0, 43.65, 65.4, 49.0]
    org = lambda f, d: sum(a * np.sin(2 * np.pi * f * h * tt(d) + h) for h, a in ((1, 1), (2, 0.55), (3, 0.28), (4, 0.22), (6, 0.08)))
    for b in range(int(np.ceil(DUR / bar)) + 1):
        ch = chords[b % 4]; st = b * bar; grow = 0.45 + 0.55 * min(1, st / DUR * 1.25)
        for k in range(16):
            f = ch[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] * (2 if k % 8 == 3 else 1); d = 0.42; i = int((st + k * beat / 4) * SR); g = org(f, d) * np.minimum(1, tt(d) / 0.02) * np.exp(-tt(d) * 6) * 0.16 * grow; e = min(len(g), N - i)
            if e > 0: x[i:i + e] += g[:e]
        d = bar + 0.5; t = tt(d); g = (sum(org(f, d) for f in ch[:3]) * 0.05 * grow + np.sin(2 * np.pi * roots[b % 4] * t) * 0.42) * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5); i = int(st * SR); e = min(len(g), N - i)
        if e > 0: x[i:i + e] += g[:e]
        for k in range(4):
            i = int((st + k * beat) * SR); g = sweep(95, 42, 0.3) * env(int(0.3 * SR), 0.003, 7) * 0.5 * grow; e = min(len(g), N - i)
            if e > 0: x[i:i + e] += g[:e]
    x = lp(x, 2600); w = int(0.09 * SR); r = x.copy(); r[w:] += 0.35 * x[:-w]; r[3 * w:] += 0.2 * x[:-3 * w]; fo = int(0.5 * SR); r[-fo:] *= np.linspace(1, 0.2, fo); return r / (np.abs(r).max() + 1e-9)

def bells(d=1.1, **_):
    x = np.zeros(int(d * SR)); t = tt(d)
    for k in range(int(d / 0.11)):
        i = int(k * 0.11 * SR); q = t[:len(x) - i]; x[i:] += sum(np.sin(2 * np.pi * f * (1 + 0.004 * rng.standard_normal()) * q + rng.random() * 6) for f in (4100, 5230, 6170, 7440)) * np.exp(-q * 34) * (0.10 if k % 2 else 0.17)
    return x
FX['bells'] = bells
def music_xmas():
    """original music-box waltz-like tune with sleigh bells, soft strings and bass (script.json "music": "xmas")"""
    x = np.zeros(N); beat = 60 / 132; bar = beat * 4; nt = lambda m: 440 * 2 ** ((m - 69) / 12)
    ch = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; mel = [[79, None, 76, 79, 84, None, 83, 79], [81, None, 76, 72, 76, None, 81, 79], [77, None, 81, 84, 86, None, 84, 81], [83, None, 79, 74, 79, 83, 86, None]]
    def put(st, g):
        i = int(st * SR); e = min(len(g), N - i)
        if e > 0: x[i:i + e] += g[:e]
    def box(f, d=0.9, a=0.17): t = tt(d); return a * np.minimum(1, t / 0.002) * (np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.4 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 11) + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 20))
    b1 = bells(0.11)
    for b in range(int(np.ceil(DUR / bar)) + 1):
        st = b * bar; c = ch[b % 4]; grow = 0.6 + 0.4 * min(1, st / DUR * 1.4)
        for k, n in enumerate(mel[b % 4]):
            if n: put(st + k * beat / 2, box(nt(n)))
            put(st + k * beat / 2, box(nt(c[[0, 2, 1, 2][k % 4]]), 0.5, 0.09))
        for k in range(8): put(st + k * beat / 2, b1 * (0.32 if k % 2 == 0 else 0.18))
        d = bar + 0.4; t = tt(d); put(st, sum(np.sin(2 * np.pi * nt(n) * (1 + 0.0015 * np.sin(2 * np.pi * 5 * t)) * t) + 0.35 * np.sin(4 * np.pi * nt(n) * t) for n in c) * 0.055 * grow * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4))
        for k in (0, 2): t = tt(beat * 1.6); put(st + k * beat, 0.32 * grow * np.sin(2 * np.pi * nt(c[0] - 24 + (7 if k else 0)) * t) * np.exp(-t * 3.2) * np.minimum(1, t / 0.006))
        for k in (0, 1, 2, 3): put(st + k * beat, sweep(110, 50, 0.16) * env(int(0.16 * SR), 0.002, 9) * 0.30 * grow)
    w = int(0.07 * SR); r = x.copy(); r[w:] += 0.25 * x[:-w]; r[2 * w:] += 0.14 * x[:-2 * w]; fo = int(0.35 * SR); r[-fo:] *= np.linspace(1, 0.3, fo); return r / (np.abs(r).max() + 1e-9)

def ding(d=1.4, **_): t = tt(d); return 0.5 * sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((1318, 1, 4), (2637, .4, 6), (3951, .2, 9))) * np.minimum(1, t / 0.002)
FX['ding'] = ding; FX['thunder'] = thunder
def splash_m(d=1.6, **_): x = noise(d) * env(int(d * SR), 0.01, 3.2); t = tt(d); return 0.8 * lp(x, 1800)[:len(t)] + 0.7 * np.sin(2 * np.pi * (70 - 25 * t) * t) * np.exp(-t * 3)
FX['splash'] = splash_m
def rumble(d=2.0, **_): x = lp(noise(d), 130, 3); x = x / np.abs(x).max(); t = tt(d); return x * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)
FX['rumble'] = rumble
def music_deep():
    """original: ticking, driving low pulse that climbs, then weightless pads at the centre (script.json "music": "deep")"""
    x = np.zeros(N); beat = 60 / 128; nt = lambda m: 440 * 2 ** ((m - 69) / 12); LN = json.loads((P / 'data/lines.json').read_text())['lines']; c0 = LN[8]['start'] - 0.1; WD = json.loads((P / 'data/words.json').read_text()); c1 = next(w['s'] for w in WD if w['line'] == 8 and w['w'].startswith('Then')) - 0.05; q0 = LN[14]['start'] - 0.1; q1 = next(w['s'] for w in WD if w['line'] == 14 and w['w'] == 'become') - 0.2; press = LN[1]['start'] - 0.1
    def put(st, g):
        i = int(st * SR); e = min(len(g), N - i)
        if i >= 0 and e > 0: x[i:i + e] += g[:e]
    def saw(f, d, cut): t = tt(d); y = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9)); return lp(y, cut) * np.minimum(1, t / 0.004) * np.exp(-t * 5)
    roots = [38, 38, 41, 36]; n = int(DUR / (beat / 2)) + 1
    for k in range(n):
        st = k * beat / 2; r = roots[(k // 16) % 4]
        if c0 <= st < c1 or q0 <= st < q1: continue
        hot = 0 if st < press else 1; g = 0.20 + 0.16 * min(1, st / c0)
        if hot: put(st, g * saw(nt(r + (12 if k % 8 in (3, 6) else 0)), 0.3, 420 + 900 * min(1, st / c0)))
        if k % 2 == 0: put(st, (0.9 if hot else 0.5) * 0.34 * sweep(120, 44, 0.18) * env(int(0.18 * SR), 0.002, 9))
        h = noise(0.04); h = h - lp(h, 6000); put(st, 0.07 * (1.4 if k % 2 else 0.7) * h * env(len(h), 0.001, 70))
        if hot and k % 4 == 2: h = bp(noise(0.14), 900, 5200); put(st, 0.13 * h * env(len(h), 0.001, 20))
        if hot and k % 16 in (0, 6, 10): put(st, 0.10 * saw(nt(r + 24 + [0, 3, 7][(k // 6) % 3]), 0.5, 2400))
    for a, b, ch, g in ((0, press, (50, 57, 62), 0.05), (press, c0, (50, 53, 57), 0.045), (c0, c1, (50, 57, 62, 66, 69, 74), 0.075), (c1, DUR, (50, 57, 60), 0.05)):
        d = b - a + 0.3; t = tt(d); put(a, g * sum(np.sin(2 * np.pi * nt(q) * (1 + 0.002 * np.sin(2 * np.pi * (0.2 + 0.07 * i) * t)) * t + i) for i, q in enumerate(ch)) * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.3))
    k = 0; st = c0 + 0.2
    while st < c1 - 0.2:
        t = tt(1.6); f = nt([74, 81, 78, 86, 81, 90][k % 6]); put(st, 0.10 * np.sin(2 * np.pi * f * t) * np.exp(-t * 2.6) * np.minimum(1, t / 0.004)); st += beat; k += 1
    fo = int(0.3 * SR); x[-fo:] *= np.linspace(1, 0.4, fo); return x / (np.abs(x).max() + 1e-9)

def load_audio(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64); return a


mix = np.zeros((N, 2))
# voice
vf = P / 'data/narration.wav'
voice = None
if vf.exists():
    v = load_audio(vf)[:N]; voice = np.zeros((N, 2)); voice[:len(v)] = v
    rms = np.sqrt(np.mean(voice ** 2) + 1e-12); voice *= db(-19) / rms
    mix += voice
# music
mus = script.get('music', 'bed')
if mus and mus != 'none':
    m = music_bed() if mus == 'bed' else music_tension() if mus == 'tension' else music_space() if mus == 'space' else music_deep() if mus == 'deep' else music_xmas() if mus == 'xmas' else None
    if m is None:
        a = load_audio(P / mus)[:N]; m = np.zeros(N); m[:len(a)] = a.mean(1); m /= np.abs(m).max() + 1e-9
    m = np.stack([m, m], 1) * db(-24 if voice is not None else -20)
    if voice is not None:                                                        # duck under the voice
        lev = np.abs(voice.mean(1)); lev = signal.lfilter([1 - 0.9995], [1, -0.9995], lev); lev /= lev.max() + 1e-9
        m *= (1 - 0.55 * np.clip(lev * 3, 0, 1))[:, None]
    for a, b in script.get('hush', []): i, j, r = int(a * SR), int(b * SR), int(0.15 * SR); q = np.ones(N); q[i:j] = 0.05; q = np.convolve(q[::50], np.ones(r // 50) / (r // 50), 'same'); m *= np.interp(np.arange(N), np.arange(len(q)) * 50, q)[:, None]
    mix += m
# effects
for c in cj['cues']:
    fn = FX.get(c['type'])
    if not fn: print('unknown cue type, skipped:', c['type']); continue
    x = fn(**({'d': c['dur']} if c.get('dur') else {}))
    x = lp(x, 5000) * db(LEVEL[c['type']]) * c.get('gain', 1.0) / (np.abs(x).max() + 1e-9) * 0.9
    i = int(c['t'] * SR); n = min(len(x), N - i)
    if n > 0 and i >= 0: pan = c.get('pan', 0.0); mix[i:i + n, 0] += x[:n] * (1 - max(0, pan)); mix[i:i + n, 1] += x[:n] * (1 + min(0, pan))
# master: gentle soft-clip, peak -1 dBFS
mix = np.tanh(mix * 1.2) / 1.2
mix *= db(-1) / (np.abs(mix).max() + 1e-9)
wavfile.write(P / 'data/mix.wav', SR, (mix * 32767).astype(np.int16))
print(f"data/mix.wav: {DUR:.2f} s · voice: {'yes' if voice is not None else 'NO (captions-only)'} · music: {mus} · {len(cj['cues'])} cues")
