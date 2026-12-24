"""Pick the best take of each sentence (words heard by Whisper vs script), join them, write narration.wav + lines.json.
python tools/assemble.py    Force a take in script.json: "takes": { "04": 1 } = line 4, take 1."""
import json, re, sys
from pathlib import Path
from difflib import SequenceMatcher
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
SR = 24000
def trim(x, thr=0.008):
    """cut leading/trailing silence so line start/end times are exact"""
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    a = max(0, idx[0] - int(0.01 * SR)); b = min(len(x), idx[-1] + int(0.03 * SR)); return x[a:b]
P = Path(__file__).resolve().parent.parent; V = json.loads((P/'voices/voices.json').read_text()); C = json.loads((P/'script.json').read_text()); S = C['lines']; 
m = WhisperModel('small.en', device='cpu', compute_type='int8'); n = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('-', ' ')).split()
G, cur = [], []
for i, l in enumerate(S):
    cur.append(i)
    if re.search(r'[.?!]$', l['text']) or i == len(S) - 1: G.append(cur); cur = []
out = [np.zeros(int(C['lead']*SR))]; t = C['lead']; L = [None]*len(S)
force = {k: str(x) for k, x in C.get('takes', {}).items()}
for g in G:
    text = ' '.join(S[i]['text'] for i in g); best = None
    for f in sorted((P/'data/takes').glob(f'{g[0]:02d}_*.wav')):
        sr, x = wavfile.read(f); x = x.astype(np.float64)
        if np.abs(x).max() > 2: x /= 32768
        if x.ndim > 1: x = x[:, 0]
        r = resample_poly(x, 2, 3).astype(np.float32); segs, _ = m.transcribe(r, word_timestamps=True); W = [w for s in segs for w in s.words]
        heard = ' '.join(w.word for w in W); sc = SequenceMatcher(None, n(text), n(heard)).ratio(); end = W[-1].end if W else 9
        print(f.name, f'{sc:.2f} dur {len(x)/SR:.2f} lastword {end:.2f}', heard)
        x = trim(x, 0.02 * np.abs(x).max()); key = (sc - 0.03*max(0, len(x)/SR - end - 0.4)) + (9 if force.get(f'{g[0]:02d}') == f.stem[-1] else 0)
        if best is None or key > best[0] + 1e-6: best = (key, x, f.name, [w.start for w in W], [w.end for w in W])
    x = best[1]; act = x[np.abs(x) > 0.05*np.abs(x).max()]; x = x / np.sqrt((act**2).mean()) * 0.14 * V[S[g[0]]['who']]['level']; print('  ->', best[2])
    N = len(x)/SR; cuts = [(0, 0)]
    if len(g) > 1:
        k = 0
        for i in g[:-1]: k += len(S[i]['text'].split()); cuts.append((best[4][k-1], best[3][k] - 0.03))
    for j, i in enumerate(g): L[i] = dict(i=i, text=S[i]['text'], start=round(t + cuts[j][1], 3), end=round(t + (N if j == len(g)-1 else cuts[j+1][0]), 3))
    gap = S[g[-1]].get('gap', C['gap']); out += [x, np.zeros(int(gap*SR))]; t += N + int(gap*SR)/SR
out.append(np.zeros(int(C['outro']*SR))); y = np.concatenate(out); y = np.tanh(y*1.1)
y = y/np.abs(y).max()*0.9; wavfile.write(P/'data/narration.wav', SR, (y*32767).astype(np.int16))
(P/'data/lines.json').write_text(json.dumps(dict(duration=round(len(y)/SR, 3), voice='chatterbox', lines=L), indent=1)); print('total', len(y)/SR)
