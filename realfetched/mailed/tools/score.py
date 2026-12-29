"""Original warm score for The Girl Who Was Mailed, played with real instruments (VSCO 2 CE, CC0): strings, upright piano, harp, timpani, bass drum, gong. Follows the narration's clock."""
import json,re,subprocess,sys,functools
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
P=Path(sys.argv[1] if len(sys.argv)>1 else '.'); V=Path('/home/claude/vsco/v'); SR=48000; rng=np.random.default_rng(5)
LN=json.loads((P/'data/lines.json').read_text()); WD=json.loads((P/'data/words.json').read_text()); DUR=LN['duration']; N=int((DUR+3)*SR); L=[l['start'] for l in LN['lines']]; Le=[l['end'] for l in LN['lines']]
nrm=lambda w: re.sub(r"[^a-z0-9']",'',w.lower()); W=lambda w,l: next(x['s'] for x in WD if x['line']==l and nrm(x['w']).startswith(w))
NT={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s): m=re.match(r'([A-G])([#b]?)(-?\d)',s); return NT[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
SETS=dict(cello=('Strings/Cello Section/susvib',12),celtrem=('Strings/Cello Section/trem',12),spic=('Strings/Cello Section/spic',12),pizz=('Strings/Cello Section/pizzT',12),bass=('Strings/Solo Contrabass/SusVib',12),basstrem=('Strings/Solo Contrabass/Trem',12),viola=('Strings/Viola Section/susvib',12),violatrem=('Strings/Viola Section/trem',12),violin=('Strings/Violin Section/susVib',12),violintrem=('Strings/Violin Section/Trem',12),solo=('Strings/Solo Violin/Arco Vib',12),piano=('Keys/Upright Nr1',12),harp=('Strings/Harp',12))
@functools.lru_cache(None)
def load(f):
    x,r=sf.read(f); x=x if x.ndim==2 else np.stack([x,x],1); x=x[:,:2]
    if r!=SR: x=signal.resample_poly(x,SR,r,axis=0)
    e=np.abs(x).max(1); i=np.argmax(e>.02*e.max()); return x[max(0,i-240):]/(np.sqrt((x[i:i+SR]**2).mean())+1e-6)*.1
def bank(k):
    d,off=SETS[k]; o=[]
    for f in sorted((V/d).glob('*.wav')):
        m=re.search(r'_([A-G][#b]?\d)(?:_|\.)',f.name)
        if m: v=re.search(r'v(\d)',f.name); dy=int(v[1]) if v else {'pp':1,'mp':2,'mf':2,'f':3}.get((re.search(r'_(pp|mp|mf|f)_?',f.name) or [0,'mf'])[1],2); o.append((midi(m[1])+OFF.get(k,off),dy,f))
    return o
OFF={}
def detect():
    import librosa
    for k in SETS:
        d,_=SETS[k]; fs=[f for f in sorted((V/d).glob('*.wav')) if re.search(r'_([A-G][#b]?[1-4])(?:_|\.)',f.name)]; r=[]
        for f in fs[len(fs)//3::max(1,len(fs)//4)][:4]:
            x=load(f).mean(1)[:SR*2]; f0=librosa.yin(librosa.resample(x,orig_sr=SR,target_sr=16000),fmin=30,fmax=1200,sr=16000,frame_length=4096); n=12*np.log2(np.median(f0)/440)+69; r.append(n-midi(re.search(r'_([A-G][#b]?\d)(?:_|\.)',f.name)[1]))
        OFF[k]=int(12*round(np.median(r)/12)); print(k,len(fs),np.round(r,1),'->',OFF[k])
detect(); BK={k:bank(k) for k in SETS}; out=np.zeros((N,2)); wet=np.zeros((N,2))
def add(x,t,g,pan=0,rev=.35):
    i=int(t*SR)
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0: return
    y=x[:n]*g*np.array([1-max(0,pan),1+min(0,pan)]); out[i:i+n]+=y*(1-rev*.4); wet[i:i+n]+=y*rev
def samp(k,m,dyn=2,rr=0):
    b=BK[k]; best=min(abs(q[0]-m) for q in b); c=[q for q in b if abs(q[0]-m)==best]; c.sort(key=lambda q:(abs(q[1]-dyn),q[2].name)); c=[q for q in c if abs(q[1]-dyn)==abs(c[0][1]-dyn)]; q=c[rr%len(c)]; x=load(q[2]); d=m-q[0]
    if d: r=2**(d/12); i=np.arange(0,len(x)-1,r); x=np.stack([np.interp(i,np.arange(len(x)),x[:,j]) for j in (0,1)],1)
    return x
PAN=dict(cello=.25,celtrem=.25,spic=.2,pizz=.2,bass=.35,basstrem=.3,viola=.1,violatrem=.05,violin=-.3,violintrem=-.3,solo=-.15,piano=-.08,harp=-.25)
def hold(k,m,t,d,g=1,a=.5,r=.9,g1=None,dyn=2,rev=.45):
    """a sustained note of any length: the sample is bowed again under a crossfade"""
    n=int((d+r)*SR); y=np.zeros((n,2)); x=samp(k,m,dyn); body=max(int(.8*SR),min(len(x),int(4*SR))-int(.5*SR)); xf=int(.45*SR); p=0; first=True
    while p<n:
        s=x[:body+xf].copy() if first else x[int(.12*SR):body+xf].copy(); q=min(xf,len(s)//3)
        if not first: s[:q]*=np.sin(np.linspace(0,np.pi/2,q))[:,None]
        s[-q:]*=np.cos(np.linspace(0,np.pi/2,q))[:,None]; e=min(len(s),n-p); y[p:p+e]+=s[:e]; p+=len(s)-q; first=False
    tt=np.arange(n)/SR; e=np.minimum(1,tt/a)**1.3*np.clip((d+r-tt)/r,0,1)**1.5*np.interp(tt,[0,d],[g,g if g1 is None else g1]); add(y*e[:,None],t,1,PAN[k],rev)
def note(k,m,t,g=1,d=None,dyn=2,rr=0,rev=.35):
    x=samp(k,m,dyn,rr)
    if d: n=min(len(x),int((d+.25)*SR)); x=x[:n].copy(); q=min(n,int(.25*SR)); x[-q:]*=np.linspace(1,0,q)[:,None]
    add(x,t,g,PAN[k],rev)
def perc(f,t,g,rev=.5): add(load(V/f),t,g,0,rev)
BD='VSCO 1 Percussion/drums/bass/bdrum_%s.wav'; GONG='VSCO 1 Percussion/varMetal/Gong/gong_hit_f.wav'; TR='Percussion/Timpani/Rolls/Timpani%d_Roll_v5_rr1_Sum.wav'
def hit(t,g=1,cl=(50,51,56,57,62,63)):
    perc(BD%'fff_1',t,1.5*g); perc(GONG,t,.35*g); note('spic',38,t,1.4*g,dyn=3); note('piano',26,t,1.3*g,dyn=3,rev=.6)
    for i,m in enumerate(cl): hold(('celtrem','violatrem','violintrem')[i//2],m+12*(i//2),t,.7,.55*g,a=.02,r=1.4,g1=.2*g,dyn=3)
def swell(a,b,ms,g=.5,k='violintrem'):
    for m in ms: hold(k,m,a,b-a,.03,a=.6,r=.12,g1=g,dyn=2,rev=.5)
def ost(a,b,pat,step=.25,g0=.4,g1=.8,k='spic'):
    n=int((b-a)/step)
    for i in range(n): q=pat[i%len(pat)]; q is not None and note(k,q,a+i*step,(g0+(g1-g0)*i/max(1,n))*(1.0 if i%4==0 else .68)*(1+.06*rng.standard_normal()),d=.35,rr=i,dyn=2,rev=.28)
def motif(t,g=.8,k='piano',o=0,step=.62,ns=(74,69,65,64,62)):
    for i,m in enumerate(ns): note(k,m+o,t+i*step*(1+.02*rng.standard_normal()),g*(1-.07*i),dyn=1 if g<.7 else 2,rev=.7)

MJ=[(38,50,57,62,66),(35,47,54,62,66),(43,50,55,59,62),(45,49,57,61,64)]   # D  Bm  G  A
def bars(a,b,l): n=max(1,round((b-a)/l)); return n,(b-a)/n
def pad(c,t,d,g=.3,hi=True):
    hold('bass',c[0] if c[0]>=28 else c[0]+12,t,d,g*1.25,a=.25,r=.7)
    for j,m in enumerate(c[1:]): hold('cello' if j<1 else 'viola' if j<3 else 'violin',m,t,d,g*(1 if j<3 else .8),a=.35,r=.8)
def mel(k,ns,t,d,g=.6,**kw):
    """ns: [(note, beats)], stretched over d seconds"""
    s=d/sum(q for _,q in ns); p=t
    for m,q in ns:
        if m: (hold(k,m,p,q*s*.96,g,a=.09,r=.35,**kw) if k in('violin','solo','cello','viola') else note(k,m,p,g,dyn=2,rev=.5))
        p+=q*s
def pz(ms,t,g=.9):
    for m in ms: note('pizz',m,t,g,dyn=2,rev=.35)
def gliss(ns,t,d=.5,g=.55):
    for i,m in enumerate(ns): note('harp',m,t+d*(i/len(ns))**.85,g*(.7+.5*i/len(ns)),dyn=2,rev=.6)
Dm=[62,64,66,69,71,74,76,78,81,83,86]
# ── hook: tip-toe pizzicato, harp, a cheeky piano
b=W('mail',0); n,B=bars(0,b,.30)
for i in range(n): pz([(38,),(57,62),(45,),(57,66)][i%4],i*B,.85)
mel('piano',[(78,1),(76,.5),(78,.5),(81,1),(78,1),(83,1),(81,1)],.02,b-.1,.55); swell(max(0,b-.9),b,(69,73,76),.45); pz((38,50,62,66),b+.05,1.3); perc(BD%'mp_2',b+.06,.9); gliss([62,66,69,74,78,81,86],b+.10,.4,.6)
# ── why: the main theme, a warm waltz
a=L[1]; b=W('expensive',1)-.02; e=W('but',1); n,B=bars(a,e,1.55); TH=[[(74,2),(78,1),(81,3)],[(83,2),(81,1),(78,3)],[(79,2),(78,1),(76,1),(74,2)],[(76,3),(73,1),(69,2)]]
for i in range(n):
    t=a+i*B; pad(MJ[i%4],t,B,.27); mel('piano',TH[i%4],t,B,.62); mel('violin',TH[i%4],t,B,.30)
    for q in range(3): note('harp',MJ[i%4][1+q],t+q*B/3,.4,dyn=1,rev=.5)
n,B=bars(e,b,1.2)
for i in range(n): pad(MJ[(2,0,3,1)[i%4]],e+i*B,B,.34); mel('violin',[[(79,1),(83,1),(86,2)],[(86,2),(85,1),(81,1)],[(81,2),(78,2)]][i%3],e+i*B,B,.42)
ost(e,b,(50,57,62,57),.15,.45,.6); perc(BD%'mp_2',e,.8)
d=L[2]-b; pad((43,50,55,58,62),b,d*.95,.30); mel('piano',[(74,1),(70,1),(67,2)],b,d*.9,.6)
# ── the idea: sneaking, then a light goes on
a=L[2]; r=W('realized',2); u=W('up',2); n,B=bars(a,r,.29)
for i in range(n): pz([(45,),(57,61),(40,),(57,64)][i%4],a+i*B,.8)
mel('piano',[(73,1),(76,1),(79,1),(78,.5),(79,.5)],a,r-a,.45); hold('viola',64,a,r-a,.18); gliss([57,61,64,69,73,76,81,85],r-.05,.45,.65); pad(MJ[2],r,(u-r)/2,.28); pad(MJ[3],r+(u-r)/2,(u-r)/2,.30); mel('violin',[(74,1),(76,1),(78,1),(79,1),(81,2)],r,u-r,.34); swell(u-.6,u,(73,76,81),.4); pz((38,50,57,66),u,1.1); hold('violin',81,u+.05,L[3]-u-.45,.16,a=.3); note('piano',81,u+.55,.5); note('piano',86,u+.80,.5)
# ── stamps: bouncing along
a=L[3]; th=W('they',3); hd=W('handed',3); n,B=bars(a,th,.27)
for i in range(n): c=MJ[(0,2)[(i//4)%2]]; pz([(c[0]+12 if c[0]<40 else c[0],),(c[2],c[3])][i%2],a+i*B,.85)
mel('piano',[(81,1),(78,1),(74,1),(78,1),(79,1),(76,1),(74,2)],a,th-a,.5); n,B=bars(th,hd,.135); ost(th,hd,(62,57,66,57),B,.45,.85); hold('bass',33,th,hd-th,.45); swell(th+.4,hd,(73,76,79),.45)
nx=min(hd-th-.35,1.35)
for i in range(4): pz((50+(0,4,7,12)[i],62+(0,4,7,12)[i]),th+.22-.07+nx*i/4,1.1)
z=L[4]; pad(MJ[2],hd,(z-hd)/2,.36); pad(MJ[3],hd+(z-hd)/2,(z-hd)/2,.38); mel('solo',[(79,1.5),(78,.5),(76,1),(81,2)],hd,z-hd,.40)
# ── the journey: the whole orchestra on the rails
a=L[4]; b=W('while',4); e=L[5]-.1; perc(BD%'f_1',a,1.1); perc(TR%2,a-1.0,.55); gliss([50,57,62,66,69,74,78,81,86],a-.45,.45,.6); n,B=bars(a,b,1.30); BIG=[[(86,2),(85,1),(83,1),(81,2)],[(83,2),(81,1),(78,3)],[(79,1),(81,1),(83,1),(86,3)],[(85,2),(83,1),(81,3)]]
for i in range(n): t=a+i*B; pad(MJ[i%4],t,B,.42); mel('violin',BIG[i%4],t,B,.62); mel('cello',[(q-24,d) for q,d in BIG[i%4]],t,B,.35); perc(BD%'mp_1',t,.9); ost(t,t+B-.02,(MJ[i%4][1],MJ[i%4][2],MJ[i%4][3],MJ[i%4][2]),B/8,.6,.7)
n,B=bars(b,e,1.35)
for i in range(n): t=b+i*B; pad(MJ[(2,0,2,3)[i%4]],t,B,.28); mel('piano',TH[(2,0,2,3)[i%4]],t,B,.62); ost(t,t+B-.02,(MJ[(2,0,2,3)[i%4]][1],None,MJ[(2,0,2,3)[i%4]][3],None),B/8,.4,.4,'pizz')
# ── delivered: quiet snow, then the hug
a=L[5]; h=W('he',5); dl=W('delivered',5); k=W('like',5); pad(MJ[1],a,h-a,.30); mel('solo',[(78,2),(74,1),(71,2)],a,h-a,.34); n,B=bars(h,dl,1.2)
for i in range(n): t=h+i*B; pad(MJ[(2,3,2,3)[i%4]],t,B,.27+.05*i); mel('piano',[[(74,1),(79,1),(83,1)],[(81,1),(76,1),(73,1)]][i%2],t,B,.6); mel('solo',[[(83,2),(81,1)],[(81,1),(85,2)]][i%2],t,B,.34)
swell(dl-.7,dl,(73,76,81),.4); e=L[6]-.12; perc(BD%'mp_1',dl,.9); gliss(Dm,dl-.02,.55,.55); pad(MJ[0],dl,k-dl,.45); mel('violin',[(81,1),(86,2)],dl,k-dl,.58); pad(MJ[2],k,(e-k)*.5,.42); pad(MJ[0],k+(e-k)*.5,(e-k)*.5,.42); mel('violin',[(83,1),(81,1),(78,2)],k,e-k,.55); mel('cello',[(59,2),(62,2)],k,e-k,.45)
# ── the rule: caught out, then a wink
a=L[6]; f=W('found',6); y=W('they',6); br=max(y+.30,W('brand',6)+.02); th=W('that',6); pp=W('people',6); n,B=bars(a,f,.26)
for i in range(n): pz([(38,),(53,),(44,),(56,)][i%4],a+i*B,.9)
hold('celtrem',50,f,y-f,.45,g1=.6); hold('violatrem',56,f,y-f,.4,g1=.6); hold('violintrem',74,f,y-f,.35,g1=.6); perc(BD%'f_1',f,.9); pz((38,44,50),f,1.2); perc(BD%'fff_1',br,1.3); pz((38,45,50,57),br,1.3); n,B=bars(br+.3,th,.26)
for i in range(n): pz([(45,),(57,61)][i%2],br+.3+i*B,.9)
n,B=bars(th,pp,.27)
for i in range(n): pz([(43,),(55,59),(45,),(57,61)][i%4],th+i*B,.9)
mel('piano',[(83,1),(81,1),(79,1),(78,1),(76,1)],th,pp-th,.5); note('piano',74,pp+.02,.6); pz((38,50,57,66),pp+.02,1.3); pz((38,62,66,74),pp+.42,1.35); perc(BD%'mp_2',pp+.42,1.0); note('piano',86,pp+.42,.55)
n=int(1.9*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*3.4)[:,None]; b_,a_=signal.butter(2,6500/(SR/2)); ir=signal.lfilter(b_,a_,ir,axis=0); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0)); w=np.stack([signal.fftconvolve(wet[:,j],ir[:,j])[:N] for j in (0,1)],1); y=out+w*.85
k=int(DUR*SR); y=y[:k]; y[-int(.35*SR):]*=np.linspace(1,0,int(.35*SR))[:,None]; b_,a_=signal.butter(2,28/(SR/2),'high'); y=signal.lfilter(b_,a_,y,axis=0)
# gentle levelling so quiet parts stay audible on a phone
e=np.sqrt(signal.lfilter([1-.99995],[1,-.99995],(y**2).mean(1))+1e-9); r=np.percentile(e,75); y*=np.clip((r/(e+r*.12))**.45,.6,2.2)[:,None]; y=np.tanh(y/np.percentile(np.abs(y),99.8)*.9); sf.write(P/'data/score.wav',y*.9,SR); print('score',round(len(y)/SR,1),'s')
