"""Join the passage takes: best take = most accurate, then most expressive. Writes narration.wav, lines.json, words.json (every script word timed)."""
import json,re,numpy as np,librosa,soundfile as sf
from pathlib import Path
from difflib import SequenceMatcher
from faster_whisper import WhisperModel
P=Path.cwd(); C=json.loads((P/'script.json').read_text()); S=C['lines']; SR=24000; m=WhisperModel('small.en',device='cpu',compute_type='int8')
NUM={'1':'one','321':'three two one','120':'a hundred and twenty','500':'five hundred','48':'fortyeight','5yearold':'fiveyearold','80':'eighty','70':'seventy','15':'fifteen','100times':'hundred times','3':'three','07':'oh seven','06':'oh six','307':'three oh seven','306':'three oh six','1995':'nineteen ninety-five','58':'fifty-eight','100':'hundred','100degrees':'hundred degrees','50':'fifty','3000kilometres':'three thousand kilometres','3000':'three thousand','4':'four','12':'twelve','60':'sixty','3000':'three thousand','60°':'sixty degrees','700':'seven hundred','31':'thirtyone','10':'ten','800':'eight hundred','6000':'six thousand','14':'fourteen','1978':'nineteenseventyeight','200':'two hundred','2':'two','17':'seventeen','9':'nine','30s':'thirties','50s':'fifties','30':'thirty','5':'five','one-third':'a third'}
n=lambda w: re.sub(r"[^a-z0-9']",'',w.lower()); out=[np.zeros(int(C['lead']*SR))]; t=C['lead']; L=[]; W=[]; force=C.get('takes',{})
def safe(x,a,b,nx):
    # Whisper sometimes puts a word's start too late: slide the cut back so it never eats into the word
    h=int(.02*SR); q=x[int(a*SR):int(b*SR)]; th=np.abs(x).max()*.003; r=[np.sqrt(np.mean(q[k*h:k*h+h]**2)) for k in range(len(q)//h)]; j=len(r)
    if not r or r[0]>=th: return a,b,nx
    while j>0 and r[j-1]>th: j-=1
    d=(len(r)-j)*.02
    return (a-d,b-d,(b-d+.02,nx[1])) if d>.1 else (a,b,nx)
G=sorted({l['p'] for l in S})
for g in G:
    ls=[(i,l) for i,l in enumerate(S) if l['p']==g]; words=[(i,w) for i,l in ls for w in l['text'].split()]; best=None
    for f in sorted((P/'data/takes').glob(f'{g:02d}_*.wav')):
        x,_=librosa.load(f,sr=SR); x,ix=librosa.effects.trim(x,top_db=38,frame_length=1024,hop_length=256)
        y=librosa.resample(x,orig_sr=SR,target_sr=16000); seg,_=m.transcribe(y,word_timestamps=True); H=[]
        for s in seg:
            for w in s.words:
                q=NUM.get(n(w.word),n(w.word)).split(); d=(w.end-w.start)/max(1,len(q)); H+= [(v,w.start+k*d,w.start+(k+1)*d) for k,v in enumerate(q)]
        sm=SequenceMatcher(None,[NUM.get(n(w),n(w)) for _,w in words],[h[0] for h in H],autojunk=False); T=[None]*len(words)
        for a,b,k in sm.get_matching_blocks():
            for j in range(k): T[a+j]=(H[b+j][1],H[b+j][2])
        miss=[words[i][1] for i,q in enumerate(T) if q is None]
        for i in range(len(T)):
            if T[i] is None:
                a=T[i-1][1] if i else 0; k=i
                while k<len(T) and T[k] is None: k+=1
                b=T[k][0] if k<len(T) else len(x)/SR; T[i]=(a,a+(b-a)/(k-i+1))
        f0,_,_=librosa.pyin(y,fmin=65,fmax=350,sr=16000); f0=f0[~np.isnan(f0)]; f0=f0 if len(f0)>3 else np.array([120.,121,122,123]); st=12*np.log2(f0/np.median(f0)); sp=np.percentile(st,90)-np.percentile(st,10); rate=len(words)/(len(x)/SR)
        sc=sm.ratio()*10+min(sp,11)*.12-abs(rate-2.95)*.9+(99 if str(force.get(str(g)))==f.stem[-1] else 0)
        print(f.name,f'{sm.ratio():.3f} spread {sp:.1f} rate {rate:.2f} len {len(x)/SR:.1f} score {sc:.2f} missed',miss)
        if best is None or sc>best[0]: best=(sc,x,T,f.name)
    _,x,T,nm=best; print('  ->',nm)
    # tighten over-long pauses inside the passage
    keep=[]; pos=0; shift=[]; cut=0
    for i in range(len(T)-1):
        gap=T[i+1][0]-T[i][1]
        if gap>C.get('maxpause',.72): a=T[i][1]+C.get('maxpause',.72)*.55; b=T[i+1][0]-C.get('maxpause',.72)*.45; a,b,T[i+1]=safe(x,a,b,T[i+1]); keep.append((pos,a)); pos=b; cut+=b-a
        shift.append(cut)
    keep.append((pos,len(x)/SR)); shift=[0]+shift; T=[(a-s,b-s) for (a,b),s in zip(T,shift)]
    parts=[x[int(a*SR):int(b*SR)].copy() for a,b in keep]; F=int(.012*SR)
    for p in parts: p[:F]*=np.linspace(0,1,F); p[-F:]*=np.linspace(1,0,F)
    x=np.concatenate(parts); r=len(words)/(len(x)/SR); k=min(1.13,max(.93,C.get('rate',3)/r))
    if abs(k-1)>.015: # a touch faster, same pitch
        import subprocess; sf.write('/tmp/_a.wav',x,SR); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/_a.wav','-af',f'rubberband=tempo={k}:pitchq=quality:formant=preserved','-ar',str(SR),'/tmp/_b.wav'],check=True); x,_=sf.read('/tmp/_b.wav'); T=[(a/k,b/k) for a,b in T]
    print('     speed',round(r,2),'x',round(k,2)); act=x[np.abs(x)>.05*np.abs(x).max()]; x=x/np.sqrt((act**2).mean())*.14
    fx=ls[0][1].get('fx')
    if fx:
        from scipy import signal as sg
        if fx=='phone': b_,a_=sg.butter(3,[330/(SR/2),3300/(SR/2)],'band'); y_=sg.lfilter(b_,a_,x); y_=np.tanh(y_*9)/9*2.2+np.random.default_rng(3).standard_normal(len(y_))*.0016; x=y_*(np.sqrt((x**2).mean())/np.sqrt((y_**2).mean()))*.92
        else: b_,a_=sg.butter(2,1500/(SR/2)); y_=sg.lfilter(b_,a_,x); r_=np.zeros(len(y_)); 
        if fx=='door':
            for d_,k_ in ((.031,.34),(.057,.24),(.093,.15)): q_=int(d_*SR); r_[q_:]+=k_*y_[:-q_]
            y_=y_+r_; x=y_*(np.sqrt((x**2).mean())/np.sqrt((y_**2).mean()))*1.0
    for (i,w),(a,b) in zip(words,T): W.append(dict(w=w,line=i,s=round(t+a,3),e=round(t+b,3)))
    for i,l in ls: q=[w for w in W if w['line']==i]; L.append(dict(i=i,text=l['text'],start=q[0]['s'],end=q[-1]['e']))
    gap=C['gaps'][g] if g<len(C['gaps']) else 0; out+=[x,np.zeros(int(gap*SR))]; t+=len(x)/SR+int(gap*SR)/SR
out.append(np.zeros(int(C['outro']*SR))); y=np.tanh(np.concatenate(out)*1.1); y=y/np.abs(y).max()*.9; sf.write(P/'data/narration.wav',y,SR,subtype='PCM_16')
(P/'data/lines.json').write_text(json.dumps(dict(duration=round(len(y)/SR,3),voice='chatterbox-turbo',lines=L),indent=1)); (P/'data/words.json').write_text(json.dumps(W)); print('total',round(len(y)/SR,2))
