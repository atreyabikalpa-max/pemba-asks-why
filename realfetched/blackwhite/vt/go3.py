import json,torch,soundfile as sf,time,sys,librosa,numpy as np
from pathlib import Path
kind,ts,gs=sys.argv[1],[int(x) for x in sys.argv[2].split(',')],sys.argv[3]; S=json.load(open('script.json'))['lines']; G={}
for l in S: G.setdefault(l['p'],[]).append(l['text'])
if kind=='turbo': from chatterbox.tts_turbo import ChatterboxTurboTTS as C
else: from chatterbox.tts import ChatterboxTTS as C
m=C.from_pretrained('cpu'); D=Path('data/takes')
for t in ts:
    for g,x in G.items():
        if gs!='all' and str(g) not in gs.split(','): continue
        f=D/f'{g:02d}_{t}.wav'
        if f.exists(): continue
        torch.manual_seed(77+31*t+g); kw=dict(temperature=.7) if kind=='turbo' else dict(temperature=.7,exaggeration=.7,cfg_weight=.3)
        w=m.generate(' '.join(x),audio_prompt_path='vt/ref_story.wav',**kw).squeeze().cpu().numpy(); sf.write(f,w,m.sr); y,_=librosa.effects.trim(w,top_db=38); print('TAKE',f.name,round(len(y)/m.sr,1),'rate',round(sum(len(q.split()) for q in x)/(len(y)/m.sr),2),time.strftime('%X'),flush=True)
