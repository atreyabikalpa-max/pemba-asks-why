"""Chatterbox Turbo narration, one take per passage (script lines sharing "p"), so the voice flows. python tools/voice2.py --ref ref.wav --takes 3"""
import argparse, json, torch, soundfile as sf
from pathlib import Path
from chatterbox.tts_turbo import ChatterboxTurboTTS
a=argparse.ArgumentParser(); a.add_argument('--ref'); a.add_argument('--takes',type=int,default=3); a=a.parse_args()
P=Path(__file__).resolve().parent.parent; S=json.loads((P/'script.json').read_text())['lines']; m=ChatterboxTurboTTS.from_pretrained('cpu'); (P/'data/takes').mkdir(parents=True,exist_ok=True)
G={}
for l in S: G.setdefault(l['p'],[]).append(l.get('say') or l['text'])
for t in range(a.takes):
    for g,x in G.items():
        f=P/f'data/takes/{g:02d}_{t}.wav'
        if f.exists(): continue
        torch.manual_seed(100*t+g+3); w=m.generate(' '.join(x),audio_prompt_path=a.ref,temperature=.85); sf.write(f,w.squeeze().cpu().numpy(),m.sr); print(f.name,round(w.shape[-1]/m.sr,1),flush=True)
