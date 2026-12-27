# insert silence into the finished narration: gap.py after_word_index_time seconds
import json,sys,numpy as np,soundfile as sf
at,g=float(sys.argv[1]),float(sys.argv[2]); x,sr=sf.read('data/narration.wav'); i=int(at*sr); w=int(.02*sr); x=x.copy(); a=x[:i].copy(); a[-w:]*=np.linspace(1,0,w); b=x[i:].copy(); b[:w]*=np.linspace(0,1,w); sf.write('data/narration.wav',np.concatenate([a,np.zeros(int(g*sr)),b]),sr)
W=json.load(open('data/words.json')); L=json.load(open('data/lines.json')); f=lambda t: round(t+g,3) if t>=at-1e-6 else t
for q in W: q['s']=f(q['s']); q['e']=f(q['e']) if q['s']>=at else min(q['e'],at)
for q in L['lines']: q['start']=f(q['start']); q['end']=f(q['end'])
L['duration']=round(L['duration']+g,3); json.dump(W,open('data/words.json','w')); json.dump(L,open('data/lines.json','w'))
