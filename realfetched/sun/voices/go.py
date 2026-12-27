import json,torch,soundfile as sf,time,sys
from pathlib import Path
S=json.load(open('script.json'))['lines']; G={}
for l in S: G.setdefault(l['p'],[]).append(l['text'])
from chatterbox.tts_turbo import ChatterboxTurboTTS
m=ChatterboxTurboTTS.from_pretrained('cpu')
for t in range(4):
    for v in ('fenrir','heart'):
        R=f"vt/ref_{'am' if v=='fenrir' else 'af'}_{v}.wav"; D=Path('tk')/v
        for g,x in G.items():
            f=D/f'{g:02d}_{t}.wav'
            if f.exists(): continue
            torch.manual_seed(90+31*t+g); w=m.generate(' '.join(x),audio_prompt_path=R,temperature=[.85,.8,.9,.75][t]); sf.write(f,w.squeeze().cpu().numpy(),m.sr)
        print(v,t,time.strftime('%X'),flush=True)
