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
def music_sun():
    """original: a warm, curious bed. Soft mallet notes over slow pads and a low pulse; it stops dead where script["stops"] says (line, word) and grows back"""
    x = np.zeros(N); nt = lambda m: 440 * 2 ** ((m - 69) / 12); beat = 60 / 92; WD = json.loads((P / 'data/words.json').read_text())
    def put(st, g):
        i = int(st * SR); e = min(len(g), N - i)
        if i >= 0 and e > 0: x[i:i + e] += g[:e]
    ch = [(50, 57, 62, 65), (46, 53, 58, 62), (41, 53, 57, 60), (48, 55, 60, 64)]; bar = 4 * beat
    for b in range(int(DUR / bar) + 1):
        c = ch[b % 4]; st = b * bar; d = bar + 0.8; t = tt(d); e = np.minimum(1, t / 0.7) * np.minimum(1, (d - t) / 0.8)
        put(st, 0.055 * e * sum(np.sin(2 * np.pi * nt(q) * t + i + 0.4 * np.sin(2 * np.pi * 0.23 * t + i)) + 0.35 * np.sin(2 * np.pi * nt(q) * 1.004 * 2 * t) for i, q in enumerate(c)))
        for k, q in enumerate((0, 2, 1, 3, 2, 3, 1, 2)):
            t = tt(1.1); f = nt(c[q] + 12); put(st + k * beat / 2, 0.13 * (1.0 if k % 4 == 0 else 0.62) * (np.sin(2 * np.pi * f * t) * np.exp(-t * 5.5) + 0.30 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 17)) * np.minimum(1, t / 0.003))
        for k in range(4): put(st + k * beat, (0.34 if k % 2 == 0 else 0.20) * sweep(84, 41, 0.34) * env(int(0.34 * SR), 0.004, 7))
    q = np.ones(N)
    for ln, w, d in script.get('stops', []):
        a = next(v['s'] for v in WD if v['line'] == ln and v['w'].lower().startswith(w)) + 0.12; i, j, r = int(a * SR), int((a + d) * SR), int(1.2 * SR); q[i:j] = 0; e = min(N, j + r); q[j:e] = np.minimum(q[j:e], np.linspace(0, 1, r)[:e - j])
    q = np.convolve(q, np.ones(600) / 600, 'same'); x = lp(x, 3800) * q; w = int(0.11 * SR); r = x.copy(); r[w:] += 0.28 * x[:-w]; r[2 * w:] += 0.14 * x[:-2 * w]; fo = int(0.6 * SR); r[-fo:] *= np.linspace(1, 0.1, fo); return r / (np.abs(r).max() + 1e-9)
def waves(d=3.0, **_): t = tt(d); x = noise(d)[:len(t)]; e = 0.45 + 0.55 * np.sin(2 * np.pi * t / 5.2 + 0.3) ** 2; return (lp(x, 700) * 1.6 + bp(x, 700, 3800) * 0.5 * e) * e * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.3)
def solar(d=2.0, **_): t = tt(d); x = lp(noise(d), 240, 3)[:len(t)]; x = x / np.abs(x).max(); y = bp(noise(d), 300, 1400)[:len(t)]; y /= np.abs(y).max(); return (x + 0.35 * y * (0.6 + 0.4 * np.sin(2 * np.pi * 7.3 * t + 2 * np.sin(2 * np.pi * 0.9 * t)))) * (0.55 + 0.45 * t / d) * np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.02)
def snuff(**_): d = 1.5; t = tt(d); f = 34 + 150 * np.exp(-t * 7); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6); z = lp(noise(d), 900)[:len(t)] * np.exp(-t * 16); return y + 0.7 * z

def music_deep():
    """original: ticking, driving low pulse that climbs, then weightless pads at the centre (script.json "music": "deep")"""
    x = np.zeros(N); beat = 60 / 128; nt = lambda m: 440 * 2 ** ((m - 69) / 12); LN = json.loads((P / 'data/lines.json').read_text())['lines']; WD = json.loads((P / 'data/words.json').read_text()); mk = script['marks']; f = lambda k: next(w['s'] for w in WD if w['line'] == mk[k][0] and w['w'].lower().startswith(mk[k][1])) - 0.08; c0, c1, q0, q1 = f('calm'), f('calm_end'), f('quiet'), f('quiet_end'); press = LN[1]['start'] - 0.1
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


# ---------- people and street ----------


# ---------- suspense kit ----------
def _echo(x, ds=((.031, .3), (.067, .22), (.113, .15), (.19, .09)), f=2600, tail=.5):
    y = np.concatenate([x, np.zeros(int(tail * SR))]); o = y.copy()
    for d, k in ds: q = int(d * SR); o[q:] += k * lp(y, f)[:-q]
    return o
def buzz(d=.72, **_):
    t = tt(d); m = np.sign(np.sin(2 * np.pi * 158 * t)) * .5 + np.sin(2 * np.pi * 79 * t); r = bp(m + .25 * noise(d)[:len(t)], 70, 1500) * (.8 + .2 * np.sin(2 * np.pi * 24 * t)); bell = sum(np.sin(2 * np.pi * f * np.maximum(0, t - a)) * np.exp(-np.maximum(0, t - a) * 9) * (t >= a) * g for f, a, g in ((988, .0, .5), (1319, .14, .5), (988, .30, .4), (1568, .44, .4))); e = np.minimum(1, t / .01) * np.minimum(1, (d - t) / .03); return (r * .8 + lp(bell, 3000) * .55) * e
def knock(**_):
    t = tt(.35); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) * g for f, k, g in ((96, 26, 1.), (172, 34, .7), (310, 60, .35), (640, 95, .18))) + bp(noise(.35)[:len(t)], 300, 2200) * np.exp(-t * 120) * .9; return _echo(np.tanh(x * 1.6), tail=.6)
def scrape(d=.55, **_): t = tt(d); return bp(noise(d)[:len(t)], 2200, 6500) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 17 * t))) * np.sin(np.pi * t / d) + .25 * np.sin(2 * np.pi * (1900 + 500 * t) * t) * np.sin(np.pi * t / d)
def shatter(**_):
    n = int(1.5 * SR); t = np.arange(n) / SR; x = hp(rng.standard_normal(n), 2500) * np.exp(-t * 26) * 1.2 + lp(rng.standard_normal(n), 500) * np.exp(-t * 60) * 2
    for _i in range(46):
        a = .0 + rng.exponential(.16); f = rng.uniform(2200, 7800); i = int(a * SR)
        if i < n: q = t[:n - i]; x[i:] += np.sin(2 * np.pi * f * q + rng.random() * 6) * np.exp(-q * rng.uniform(22, 70)) * rng.uniform(.08, .34)
    return _echo(x, f=5000)
def creak(d=1.7, **_):
    t = tt(d); f = 92 + 60 * np.sin(np.pi * t / d) + 16 * np.sin(2 * np.pi * 1.3 * t); ph = 2 * np.pi * np.cumsum(f) / SR; s = np.where(np.mod(ph, 2 * np.pi) < .5, 1., 0.) * (1 + .5 * rng.standard_normal(len(t))); x = bp(s, 380, 2600) + .6 * bp(s, 700, 1100); return _echo(x * np.minimum(1, t / .12) * np.minimum(1, (d - t) / .2) * (.55 + .45 * np.sin(2 * np.pi * 2.1 * t + 1)))
def sting(d=1.8, **_):
    t = tt(d); x = np.zeros(len(t))
    for m in (62, 63, 68, 69, 75, 76): f = 440 * 2 ** ((m - 69) / 12) * (1 + .003 * rng.standard_normal()); x += signal.sawtooth(2 * np.pi * f * (t + .0006 * np.sin(2 * np.pi * 6.2 * t + m))) * .16
    b = np.sin(2 * np.pi * (52 - 10 * t) * t) * np.exp(-t * 3.2) * 1.2; return _echo((lp(x, 2600) * np.exp(-t * 2.3) + b) * np.minimum(1, t / .006))
def click(**_): t = tt(.06); return (np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 160) + bp(noise(.06)[:len(t)], 1500, 5000) * np.exp(-t * 220))
def lock(**_):
    x = np.zeros(int(.42 * SR))
    for a, g in ((0, .7), (.13, 1.)): i = int(a * SR); t = tt(.2); y = (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((420, 50), (1180, 70), (2350, 95))) + bp(noise(.2)[:len(t)], 900, 4500) * np.exp(-t * 130) * 1.6) * g; x[i:i + len(y)] += y[:len(x) - i]
    return _echo(x)
def slamdoor(**_): t = tt(.7); x = np.sin(2 * np.pi * (70 - 30 * t) * t) * np.exp(-t * 9) * 1.5 + lp(noise(.7)[:len(t)], 900) * np.exp(-t * 24) * 3; return _echo(np.tanh(x * 1.5), tail=.8)
def tick(**_): t = tt(.07); return _echo(np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 190) + .6 * np.sin(2 * np.pi * 820 * t) * np.exp(-t * 120), tail=.3)
def steps(d=1.2, **_):
    x = np.zeros(int(d * SR) + SR // 2)
    for k in range(int(d / .23)): i = int(k * .23 * SR); t = tt(.2); y = (np.sin(2 * np.pi * (88 - 90 * t) * t) * np.exp(-t * 28) + lp(noise(.2)[:len(t)], 700) * np.exp(-t * 45) * 1.6) * (1 if k % 2 else .85); x[i:i + len(y)] += y
    return x
def breath(d=1.5, **_):
    x = np.zeros(int(d * SR)); k = int(d / .5)
    for i in range(k): n = int(.42 * SR); a = int(i * .5 * SR); y = bp(rng.standard_normal(n), 500 if i % 2 else 900, 2400 if i % 2 else 3600) * np.sin(np.pi * np.arange(n) / n) ** 1.6; x[a:a + n] += y[:max(0, len(x) - a)]
    return x
for _k, _f, _l in (('buzz', buzz, -17), ('knock', knock, -6), ('scrape', scrape, -20), ('shatter', shatter, -9), ('creak', creak, -13), ('sting', sting, -11), ('click', click, -20), ('lock', lock, -12), ('slamdoor', slamdoor, -7), ('tick', tick, -17), ('steps', steps, -12), ('breath', breath, -19)): FX[_k] = _f; LEVEL[_k] = _l
def ghost(**_):
    '''the voice from the call, coming through a wall'''
    import json as _j; q = P / 'data/ghost.wav'
    if not q.exists(): return np.zeros(SR // 10)
    y = load_audio(q).mean(1); return _echo(lp(y, 900, 3), tail=.7)
FX['ghost'] = ghost; LEVEL['ghost'] = -15
def scream(**_): return _echo(load_audio(P / 'sfx/scream.wav').mean(1), f=4200, tail=.9)
def thud(**_): t = tt(.5); return _echo(np.sin(2 * np.pi * (74 - 50 * t) * t) * np.exp(-t * 11) + .5 * lp(noise(.5)[:len(t)], 420) * np.exp(-t * 26), tail=.5)
FX.update(scream=scream, thud=thud); LEVEL.update(scream=-10, thud=-8)
def silences(x):
    for a, b in script.get('silence', []):
        i, j = int(a * SR), int(b * SR); f = int(.12 * SR); g = np.ones(len(x)); g[i:j] = 0; g[max(0, i - f):i] = np.linspace(1, 0, f)[-min(f, i):]; g[j:j + f] = np.linspace(0, 1, f)[:max(0, len(g) - j)]; x = x * g
    return x
def music_dread():
    """original: sub drone, slow clock pulse and strings that creep upwards until the last shot (script.json "music": "dread")"""
    t = np.arange(N) / SR; u = t / DUR; x = np.zeros(N); w = lambda f, a=.3: np.sin(2 * np.pi * f * t + a * np.sin(2 * np.pi * .13 * t + f))
    x += (.55 * w(36.7) + .35 * w(55) + .20 * w(58.27) * (.5 + .5 * np.sin(2 * np.pi * .11 * t))) * (.75 + .25 * np.sin(2 * np.pi * t / 9))
    gl = 1 + .06 * u ** 2; ph = lambda f: 2 * np.pi * np.cumsum(f * gl) / SR; tr = .72 + .28 * np.sin(2 * np.pi * 5.4 * t)
    x += lp(sum(signal.sawtooth(ph(f) + i) for i, f in enumerate((293.7, 311.1, 440., 466.2))) * tr, 1500) * (.012 + .075 * u ** 1.6)
    x += bp(rng.standard_normal(N), 160, 620) * .10 * (.5 + .5 * np.sin(2 * np.pi * t / 6.5)) * (.5 + u)
    st = 0.
    while st < DUR:                                                                                # heartbeat-like pulse that tightens
        for a, g in ((0, 1.), (.21, .6)):
            i = int((st + a) * SR); y = np.sin(2 * np.pi * 46 * tt(.26)) * env(int(.26 * SR), .004, 7) * .55 * g; e = min(len(y), N - i)
            if e > 0: x[i:i + e] += y[:e]
        st += 1.35 - .45 * min(1, st / DUR)
    fi = int(.25 * SR); x[:fi] *= np.linspace(0, 1, fi); return x / (np.abs(x).max() + 1e-9)
def rainbed():
    n = rng.standard_normal(N); x = bp(n, 700, 5200) * .5 + lp(n, 300) * .5; k = rng.random(N) > .9994; d = np.zeros(N); d[k] = rng.uniform(.4, 1, k.sum()); d = signal.lfilter([1], [1, -.985], d); return x / np.abs(x).max() + .5 * bp(d, 900, 3000) / (np.abs(d).max() + 1e-9)

def load_audio(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64); return a


def _smp(f, d):
    a = load_audio(P / 'sfx' / f).mean(1)[:int(d * SR)]; k = min(len(a), int(0.12 * SR)); a = a.copy(); a[-k:] *= np.linspace(1, 0, k); return a
def crowd(d=3.0, **_): return _smp('crowd.wav', d)
def party(d=1.5, **_):
    x = _smp('party.wav', d); t = tt(len(x) / SR)[:len(x)]; b = 60 / 124; y = np.zeros(len(x))
    for k in range(int(d / (b / 2)) + 1):
        i = int(k * b / 2 * SR); g = sweep(150, 48, 0.2) * env(int(0.2 * SR), 0.002, 7) if k % 2 == 0 else 0.35 * (lambda n: n - lp(n, 5000))(noise(0.06)) * env(int(0.06 * SR), 0.001, 40); e = min(len(g), len(x) - i)
        if e > 0: y[i:i + e] += g[:e]
        g = 0.22 * np.sign(np.sin(2 * np.pi * [220, 262, 330, 262, 196, 262, 294, 330][k % 8] * tt(0.16))) * np.exp(-tt(0.16) * 14); e = min(len(g), len(x) - i)
        if e > 0: y[i:i + e] += lp(g, 1800)[:e]
    return 0.55 * x / (np.abs(x).max() + 1e-9) + 0.8 * y / (np.abs(y).max() + 1e-9)
def honk(**_): d = 0.42; t = tt(d); y = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (392, 494)); y = bp(y, 300, 2600); e = np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.03) * (1 - np.clip((t - 0.13) / 0.01, 0, 1) * np.clip((0.19 - t) / 0.01, 0, 1)); return y * e
def traffic(d=1.0, **_): t = tt(d); return (lp(noise(d), 260)[:len(t)] * 2 + 0.3 * bp(noise(d), 500, 1500)[:len(t)]) * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.12)
def smack(**_): t = tt(0.16); return bp(noise(0.16)[:len(t)], 500, 3800) * np.exp(-t * 60) + 0.9 * np.sin(2 * np.pi * (190 - 500 * t) * t) * np.exp(-t * 30)
def bonk(**_): t = tt(0.32); return np.sin(2 * np.pi * (330 - 260 * t) * t) * np.exp(-t * 16) + 0.5 * np.sin(2 * np.pi * 690 * t) * np.exp(-t * 28) + 0.4 * lp(noise(0.32), 1200)[:len(t)] * np.exp(-t * 60)
def shutter(**_): t = tt(0.16); n = noise(0.16)[:len(t)]; return bp(n, 1800, 6000) * (np.exp(-t * 160) + 0.8 * np.exp(-np.maximum(0, t - 0.075) * 170) * (t > 0.075))
def screech(**_): d = 0.55; t = tt(d); return (np.sin(2 * np.pi * np.cumsum(1250 - 420 * t + 40 * np.sin(2 * np.pi * 31 * t)) / SR) * 0.5 + 0.4 * bp(noise(d), 1000, 2600)[:len(t)]) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.15)
FX.update(waves=waves, solar=solar, snuff=snuff, crowd=crowd, party=party, honk=honk, traffic=traffic, smack=smack, bonk=bonk, shutter=shutter, screech=screech); LEVEL.update(waves=-24, solar=-15, snuff=-9, crowd=-13, party=-16, honk=-17, traffic=-20, smack=-9, bonk=-8, shutter=-13, screech=-21, whoosh=-20)

def stampfx(**_): t = tt(.35); return _echo(np.sin(2 * np.pi * (150 - 160 * t) * t) * np.exp(-t * 20) * 1.3 + bp(noise(.35)[:len(t)], 300, 2600) * np.exp(-t * 48) + .5 * bp(noise(.35)[:len(t)], 1500, 5000) * np.exp(-t * 130))
def stick(**_): t = tt(.16); return bp(noise(.16)[:len(t)], 700, 4200) * np.exp(-t * 60) + .7 * np.sin(2 * np.pi * (240 - 500 * t) * t) * np.exp(-t * 38)
def page(**_): t = tt(.28); return bp(noise(.28)[:len(t)], 1400, 7500) * np.sin(np.pi * np.minimum(1, t / .28)) ** 1.5 * (.55 + .45 * np.sin(2 * np.pi * 27 * t + 1))
def coins(**_):
    x = np.zeros(int(.7 * SR))
    for a, f in ((0, 3100), (.09, 3900), (.16, 3400), (.30, 4300)): t = tt(.35); i = int(a * SR); q = sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, g, d in ((1, 1, 26), (1.51, .6, 34), (2.33, .4, 48))); x[i:i + len(t)] += q[:len(x) - i]
    return x
def whistle(d=1.5, **_):
    t = tt(d); e = np.minimum(1, t / .10) * np.minimum(1, (d - t) / .35) * (.8 + .2 * np.sin(2 * np.pi * .9 * t)); b_ = 1 + .010 * np.sin(2 * np.pi * 5.5 * t) - .05 * np.exp(-t * 9); y = sum(g * np.sin(2 * np.pi * np.cumsum(f * b_) / SR) + .25 * g * np.sin(4 * np.pi * np.cumsum(f * b_) / SR) for f, g in ((392, 1), (466, .9), (587, .8), (698, .5))); return _echo((y + .5 * bp(noise(d)[:len(t)], 500, 3000)) * e, ds=((.16, .30), (.33, .22), (.52, .15), (.78, .08)), f=2600, tail=1.0)
def chug(d=2.5, **_):
    x = np.zeros(int((d + .4) * SR)); p = 0; k = 0
    while p < d:
        t = tt(.24); g = (1, .55, .75, .55)[k % 4]; q = (bp(noise(.24)[:len(t)], 160, 1500) * np.exp(-t * 17) + .8 * lp(noise(.24)[:len(t)], 170) * np.exp(-t * 14)) * np.minimum(1, t / .012) * g; i = int(p * SR); x[i:i + len(t)] += q; p += .145; k += 1
    t = np.arange(len(x)) / SR; x += .10 * lp(rng.standard_normal(len(x)), 300) ; return x * np.minimum(1, t / .15) * np.clip((d + .4 - t) / .5, 0, 1)
def steamhiss(d=1.4, **_): t = tt(d); return bp(noise(d)[:len(t)], 1800, 8000) * np.minimum(1, t / .05) * np.exp(-t * 2.2)
def doorfx(**_): t = tt(.55); x = bp(noise(.55)[:len(t)], 200, 1500) * np.exp(-t * 14) * .7; j = int(.03 * SR); x[j:j + int(.1 * SR)] += .9 * np.sin(2 * np.pi * 900 * tt(.1)) * np.exp(-tt(.1) * 60); return _echo(x)
FX.update(stamp=stampfx, stick=stick, page=page, coins=coins, whistle=whistle, chug=chug, steamhiss=steamhiss, door=doorfx); LEVEL.update(stamp=-7, stick=-13, page=-22, coins=-20, whistle=-19, chug=-19, steamhiss=-24, door=-14, ding=-20, bonk=-13, tick=-19, steps=-19)
def swipe(**_):
    d=.62; t=tt(d); f=np.linspace(500,3200,len(t)); x=noise(d)[:len(t)]; return bp(x,600,3600)*np.sin(np.pi*t/d)**1.5+.35*np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**2
FX.update(swipe=swipe); LEVEL.update(swipe=-15)
def firework(**_):
    d=1.9; t=tt(d); b=np.sin(2*np.pi*(62*np.exp(-t*3)+34)*t)*np.exp(-t*7)+.9*lp(noise(d),420)[:len(t)]*np.exp(-t*8); c=np.zeros(len(t))
    for _ in range(70):
        k=int(rng.uniform(.25,1.5)*SR); m=min(int(.018*SR),len(c)-k); c[k:k+m]+=(noise(.02)[:m]*np.exp(-np.arange(m)/(.004*SR)))*rng.uniform(.2,1)*np.exp(-(k/SR-.25)*1.6)
    return b+.22*bp(c,900,4200)
def cork(**_): t=tt(.35); return np.sin(2*np.pi*(210+520*np.exp(-t*45))*t)*np.exp(-t*30)+.7*bp(noise(.35),500,2600)[:len(t)]*np.exp(-t*55)
def fizz(**_): t=tt(1.3); return bp(noise(1.3),2200,4800)[:len(t)]*np.exp(-t*2.6)*(1-np.exp(-t*60))
FX.update(firework=firework,cork=cork,fizz=fizz); LEVEL.update(firework=-13,cork=-8,fizz=-26)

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
    orch = mus == 'orchestra'
    if orch:                                                                     # the real-instrument score (tools/score.py), kept in stereo
        a = load_audio(P / 'data/score.wav')[:N]; q = np.zeros((N, 2)); q[:len(a)] = a; q *= db(-27.5) / (np.sqrt((q ** 2).mean()) + 1e-9)
        lev = np.abs(voice.mean(1)); lev = signal.lfilter([1 - 0.9998], [1, -0.9998], lev); lev /= np.percentile(lev, 95) + 1e-9; q *= (1.45 - 0.80 * np.clip(lev * 1.6, 0, 1))[:, None]; mix += q; mus = None
    m = np.zeros(N) if orch else music_bed() if mus == 'bed' else music_tension() if mus == 'tension' else music_space() if mus == 'space' else music_dread() if mus == 'dread' else music_deep() if mus == 'deep' else music_sun() if mus == 'sun' else music_xmas() if mus == 'xmas' else None
    if m is None:
        a = load_audio(P / mus)[:N]; m = np.zeros(N); m[:len(a)] = a.mean(1); m /= np.abs(m).max() + 1e-9
    m = silences(m); m = np.stack([m, m], 1) * db(-24 if voice is not None else -20)
    if voice is not None:                                                        # duck under the voice
        lev = np.abs(voice.mean(1)); lev = signal.lfilter([1 - 0.9995], [1, -0.9995], lev); lev /= lev.max() + 1e-9
        m *= (1 - 0.55 * np.clip(lev * 3, 0, 1))[:, None]
    if mus == 'dread': m = m * db(3) + np.stack([rainbed()] * 2, 1) * db(-37)
    for a, b in script.get('hush', []) + [(c['t'], c['t'] + c['dur']) for c in cj['cues'] if c['type'] == 'hush']: i, j, r = int(a * SR), int(b * SR), int(0.15 * SR); q = np.ones(N); q[i:j] = 0.05; q = np.convolve(q[::50], np.ones(r // 50) / (r // 50), 'same'); m *= np.interp(np.arange(N), np.arange(len(q)) * 50, q)[:, None]
    mix += m
# effects
for c in cj['cues']:
    if c['type'] == 'hush': continue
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
