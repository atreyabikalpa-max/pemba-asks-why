"""Original score for Black and White, played with real instruments (VSCO 2 CE, CC0): strings, upright piano, harp, timpani, bass drum, gong. Follows the narration's clock."""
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


CH=dict(Dm=(38,50,57,62,65),Gm=(43,50,55,58,62),A7=(45,49,55,57,64),Bb=(46,53,58,62,65),F=(41,53,57,60,65),C=(36,48,55,60,64),D=(38,50,57,62,66),G=(43,50,55,59,62),Em=(40,52,55,59,64),A=(45,49,57,61,64))
def W2(w,l,n): return [x for x in WD if x['line']==l and re.sub(r'[^a-z]','',x['w'].lower())==w][n]['s']
def strut(a,e,ch,b,g=.85,top=True):
    """walking plucked bass with off-beat chords"""
    n,B=bars(a,e,b)
    for i in range(n):
        c=CH[ch[(i//4)%len(ch)]]; t_=a+i*B
        pz((c[0]+(0,7,12,7)[i%4],),t_,g)
        if top and i%2: pz((c[2],c[3],c[4]),t_+B*.02,g*.6)
    return n,B
a=.0; e=L[1]; n,B=strut(a,e,['Dm','Gm','A7'],.27); mel('piano',[(74,1),(77,.5),(76,.5),(74,1),(69,2),(70,1),(74,.5),(73,.5),(74,2)],.02,e-.1,.5); pz((38,50,57,62,65),.0,1.2)
a=L[1]; f=W('flipping',1); s=W('now',1); hold('celtrem',38,a,f-a,.3,g1=.55); swell(a,f,(69,72,76),.35); pz((38,44,50,56),f,1.3); gliss([86,83,80,77,74,71,68,65,62],f,.5,.6); perc(BD%'mp_2',f+.5,.9); hold('violatrem',56,f+.5,s-f-.5,.3,g1=.15)
# the stare: one slow breath of a chord that climbs by half steps, and a soft clock underneath
r=W('blue',4)-.55; n,B=bars(s,r,1.0)
for i in range(n):
    t_=s+i*B; u=i/max(1,n-1); pz((38,),t_,.45+.5*u); pz((50,),t_+B/2,.25+.4*u); 
    if i%2==0: note('harp',(69,74,77,81,80,77)[(i//2)%6],t_,.28+.2*u,dyn=1,rev=.7)
m=s+(r-s)*.45; m2=s+(r-s)*.75
for x,y,ns,g in ((s,m,(50,57,62,65),.13),(m,m2,(51,58,63,66),.17),(m2,r-.25,(52,58,61,67),.22)):
    for q in ns: hold('viola' if q<60 else 'violin',q,x,y-x+.2,g,a=.9,r=.6,g1=g*1.35)
hold('basstrem',38,m2,r-m2-.2,.25,g1=.7); swell(r-1.5,r-.06,(64,67,70,73,76),.6)
# the reveal: everything opens into D major
e=W('now',5); pz((26+12,50,62,66,69,74),r,1.3); perc(BD%'mp_2',r,1.1); gliss([50,57,62,66,69,74,78,81,86,90,93],r,.9,.75); pad(CH['D'],r,(e-r)*.5,.5); pad(CH['G'],r+(e-r)*.5,(e-r)*.5-.05,.45); mel('violin',[(78,1.5),(81,.5),(86,2),(83,1),(81,1),(78,2)],r+.1,e-r-.15,.55); mel('piano',[(74,1),(78,1),(81,1),(86,1),(83,2),(81,2)],r+.1,e-r-.15,.4)
a=e; b=W('it',5); c_=W('because',5); pz((45,49,55,61),b,1.2); gliss([81,78,74,69,66,62,57],b-.05,.5,.55); hold('celtrem',45,b,c_-b,.35,g1=.25); mel('viola',[(57,1),(58,1),(57,2)],c_,L[6]-c_-.1,.35); pz((38,),c_,.9); pz((45,),c_+.5,.7)
# inside the eye: a little march for the three cells
a=L[6]; y=W('your',6); hold('violintrem',74,a,y-a,.2,g1=.5); so=W2('staring',6,0); wo=W2('wore',6,0); strut(y,so,['G','C'],.25)
for w,ms in (('red',(55,59,62,67)),('green',(57,60,64,69)),('blue',(59,62,67,71))): pz(ms,W(w,6),1.25); note('piano',ms[-1]+12,W(w,6),.6)
n,B=bars(so,wo,.125); ost(so,wo,(50,53,56,59),B,.5,.95); hold('celtrem',38,so,wo-so,.5,g1=.9); hold('violintrem',75,so,wo-so,.25,g1=.5); perc(BD%'f_1',so,1.0)
mel('cello',[(56,1),(55,1),(54,1),(53,1),(50,2)],wo,L[7]-wo-.1,.65); pz((38,),wo,1.0); pz((44,50),W2('green',6,1),1.1)
a=L[7]; o=W('only',7); d=W('and',7); mel('piano',[(67,1),(66,1),(64,1),(62,2)],a,o-a,.35); hold('viola',55,a,o-a,.25); strut(o,d,['G','C'],.24); mel('violin',[(74,1),(79,1),(83,1),(86,2)],o,d-o,.5); pz((38,50,62,66),d+.25,1.2); gliss([62,66,69,74,78,81,86],d+.2,.45,.6); pad(CH['D'],d+.25,L[8]-d-.35,.42)
a=L[8]; g=W('gone',8); n,B=strut(a,g-.1,['Dm','Gm','A7','Dm'],.27); mel('piano',[(74,1),(77,.5),(76,.5),(74,1),(69,2),(70,1),(74,.5),(73,.5),(74,1),(77,1),(76,1),(73,2)],a,g-a-.1,.45); pz((38,50,57,62,65),g,1.3); perc(BD%'mp_2',g,1.0); hold('viola',62,g,DUR-g-.1,.3); note('harp',74,g+.35,.5); note('harp',81,g+.6,.45); pz((38,50),DUR-.35,1.1)
n=int(1.9*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*3.4)[:,None]; b_,a_=signal.butter(2,6500/(SR/2)); ir=signal.lfilter(b_,a_,ir,axis=0); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0)); w=np.stack([signal.fftconvolve(wet[:,j],ir[:,j])[:N] for j in (0,1)],1); y=out+w*.85
k=int(DUR*SR); y=y[:k]; y[-int(.35*SR):]*=np.linspace(1,0,int(.35*SR))[:,None]; b_,a_=signal.butter(2,28/(SR/2),'high'); y=signal.lfilter(b_,a_,y,axis=0)
# gentle levelling so quiet parts stay audible on a phone
e=np.sqrt(signal.lfilter([1-.99995],[1,-.99995],(y**2).mean(1))+1e-9); r=np.percentile(e,75); y*=np.clip((r/(e+r*.12))**.45,.6,2.2)[:,None]; y=np.tanh(y/np.percentile(np.abs(y),99.8)*.9); sf.write(P/'data/score.wav',y*.9,SR); print('score',round(len(y)/SR,1),'s')
