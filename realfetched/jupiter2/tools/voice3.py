import json,torch,soundfile as sf,time
from pathlib import Path
S=json.load(open('script.json'))['lines']; G={}
for l in S: G.setdefault(l['p'],[]).append(l['text'])
D=Path('data/takes'); D.mkdir(exist_ok=True); R='voices/ref_lively.wav'
from chatterbox.tts_turbo import ChatterboxTurboTTS
m=ChatterboxTurboTTS.from_pretrained('cpu')
for t in range(5):
    for g,x in G.items():
        if (D/f'{g:02d}_{t}.wav').exists(): continue
        torch.manual_seed(700+31*t+g); w=m.generate(' '.join(x),audio_prompt_path=R,temperature=[.7,.8,.75,.85,.8][t]); sf.write(D/f'{g:02d}_{t}.wav',w.squeeze().cpu().numpy(),m.sr)
    print('turbo',t,time.strftime('%X'),flush=True)
