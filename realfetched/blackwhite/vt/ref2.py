import torch
torch.jit.script = lambda f=None, *a, **k: f if f is not None else (lambda g: g)
from kokoro import KPipeline; import soundfile as sf, numpy as np
P=KPipeline(lang_code='a')
T="Let me tell you a story. It happened a long time ago, in a quiet little house at the end of the street. Nobody knew what was hidden up there, and nobody thought to look. But every night, when the lights went out, something would slowly start to move."
a=np.concatenate([x.audio.numpy() for x in P(T,voice='am_fenrir',speed=.70)]); sf.write('vt/ref_story.wav',a,24000); print(len(a)/24000)
