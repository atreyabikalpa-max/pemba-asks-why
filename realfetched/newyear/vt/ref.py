import torch
torch.jit.script = lambda f=None, *a, **k: f if f is not None else (lambda g: g)
from kokoro import KPipeline; import soundfile as sf, numpy as np
P=KPipeline(lang_code='a')
T="Listen. Something is moving up there. Did you hear that? No... don't turn on the light. It's right behind the door! And then, very slowly, it started to open. Nobody ever found out what it was."
a=np.concatenate([x.audio.numpy() for x in P(T,voice='am_fenrir',speed=.96)]); sf.write('vt/ref_am_fenrir_dark.wav',a,24000); print(len(a)/24000)
