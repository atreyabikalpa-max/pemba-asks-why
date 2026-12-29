import json,torch,soundfile as sf,time,sys
from pathlib import Path
kind=sys.argv[1]; S=json.load(open('script.json'))['lines']; G={}
for l in S: G.setdefault(l['p'],[]).append(l['text'])
if kind=='turbo':
    from chatterbox.tts_turbo import ChatterboxTurboTTS as C; ts=[0,1,2]
else:
    from chatterbox.tts import ChatterboxTTS as C; ts=[5,6]
m=C.from_pretrained('cpu'); D=Path('data/takes')
for t in ts:
    for g,x in G.items():
        f=D/f'{g:02d}_{t}.wav'
        if f.exists(): continue
        torch.manual_seed(77+31*t+g); kw=dict(temperature=.7) if kind=='turbo' else dict(temperature=.7,exaggeration=[.5,.6][t-5],cfg_weight=[.3,.35][t-5])
        w=m.generate(' '.join(x),audio_prompt_path='vt/ref_story.wav',**kw); sf.write(f,w.squeeze().cpu().numpy(),m.sr); print(f.name,round(w.shape[-1]/m.sr,1),time.strftime('%X'),flush=True)
