"""Chatterbox narration -> data/takes/<line>_<take>.wav.   python tools/voice.py [--takes 2]
Each line's "who" in script.json picks a voice from voices/voices.json. Existing takes are kept: delete one to redo it.
"reference": null = Chatterbox's built-in voice. Set it to a wav path to clone a voice you have permission to use."""
import argparse, json, re, subprocess
from pathlib import Path
import soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
ap = argparse.ArgumentParser(); ap.add_argument('--takes', type=int, default=2); a = ap.parse_args()
P = Path(__file__).resolve().parent.parent; S = json.loads((P/'script.json').read_text())['lines']; V = json.loads((P/'voices/voices.json').read_text())
out = P/'data/takes'; out.mkdir(parents=True, exist_ok=True); groups, cur = [], []
for i, l in enumerate(S):
    cur.append(i)
    if re.search(r'[.?!]$', l['text']) or i == len(S) - 1: groups.append(cur); cur = []
m = None
for g in groups:
    v = V[S[g[0]]['who']]; text = ' '.join(S[i]['text'] for i in g)
    for take in range(a.takes):
        f = out/f'{g[0]:02d}_{take}.wav'
        if f.exists(): continue
        m = m or ChatterboxTTS.from_pretrained('cuda' if torch.cuda.is_available() else 'cpu')
        torch.manual_seed(100*take + g[0] + 7); kw = {'audio_prompt_path': str(P/v['reference'])} if v.get('reference') else {}
        w = m.generate(text, exaggeration=v['exaggeration'], cfg_weight=v['cfg_weight'], temperature=v['temperature'], **kw)
        t = f.with_suffix('.tmp.wav'); sf.write(t, w.squeeze().cpu().numpy(), m.sr)
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(t),'-af',f"rubberband=pitch={v['pitch']}:tempo={v['tempo']}:formant={v.get('formant','preserved')}:pitchq=quality",'-ar',str(m.sr),'-c:a','pcm_s16le',str(f)], check=True); t.unlink()
        print(f.name, text, flush=True)
