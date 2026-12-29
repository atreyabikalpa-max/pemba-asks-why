import torch
torch.jit.script = lambda f=None, *a, **k: f if f is not None else (lambda g: g)
from kokoro import KPipeline; import soundfile as sf, numpy as np
P=KPipeline(lang_code='a'); SR=24000
def say(t,v,s): return np.concatenate([x.audio.numpy() for x in P(t,voice=v,speed=s)])
def pit(x,k): i=np.arange(0,len(x)-1,k); return np.interp(i,np.arange(len(x)),x)
o=None
for v,k in (('af_bella',1.42),('af_nova',1.30),('af_heart',1.5)):
    a=pit(say('Aaaaaaaaaah!',v,.8),k); a=a/np.abs(a).max(); o=a if o is None else (lambda n: a[:n]*.6+o[:n])(min(len(a),len(o)))
i=np.where(np.abs(o)>.05)[0]; o=o[i[0]:i[-1]]; o=np.tanh(o*2.2); w=int(.055*SR); o=np.concatenate([o,np.zeros(SR//2)]); o[w:]+=.4*o[:-w]; o[2*w:]+=.2*o[:-2*w]; sf.write('sfx/scream.wav',o/np.abs(o).max(),SR); print(len(o)/SR)
