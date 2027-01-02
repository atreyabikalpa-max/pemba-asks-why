import torch
torch.jit.script = lambda f=None, *a, **k: f if f is not None else (lambda g: g)
from kokoro import KPipeline; import soundfile as sf, numpy as np
P=KPipeline(lang_code='a')
T="So this guy found a tiny door at the back of the library, and when he opened it, there was a whole room behind it that nobody had seen in fifty years. And since nobody believed him, he took a photo, and that's when he noticed something really strange in the corner."
for v,s in (('am_fenrir',.74),):
    a=np.concatenate([x.audio.numpy() for x in P(T,voice=v,speed=s)]); sf.write(f'vt/r_{v}.wav',a,24000); print('REF',v,round(len(a)/24000,1),round(len(T.split())/(len(a)/24000),2))
