import json,torch,soundfile as sf,time
from pathlib import Path
S=json.load(open('script.json'))['lines']; G={}
for l in S: G.setdefault(l['p'],[]).append(l['text'])
D=Path('data/takes'); D.mkdir(exist_ok=True); R='voices/ref_lively.wav'
from chatterbox.tts_turbo import ChatterboxTurboTTS
m=ChatterboxTurboTTS.from_pretrained('cpu')
for t in range(4):
    for g,x in G.items():
        torch.manual_seed(700+31*t+g); w=m.generate(' '.join(x),audio_prompt_path=R,temperature=[.7,.8,.75,.85][t]); sf.write(D/f'{g:02d}_{t}.wav',w.squeeze().cpu().numpy(),m.sr)
    print('turbo',t,time.strftime('%X'),flush=True)
del m
from chatterbox.tts import ChatterboxTTS
m=ChatterboxTTS.from_pretrained('cpu')
for t in range(3):
    for g,x in G.items():
        torch.manual_seed(900+17*t+g); w=m.generate(' '.join(x),audio_prompt_path=R,exaggeration=[.55,.7,.6][t],cfg_weight=[.45,.35,.3][t],temperature=.75); sf.write(D/f'{g:02d}_{t+4}.wav',w.squeeze().cpu().numpy(),m.sr); print('orig',t,g,round(w.shape[-1]/m.sr,1),time.strftime('%X'),flush=True)
