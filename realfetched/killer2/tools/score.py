"""Original score for the Killer film, played with real instruments (VSCO 2 CE, CC0): strings, upright piano, harp, timpani, bass drum, gong. Follows the narration's clock."""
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
# ── hook: a held breath
hold('bass',26,0,L[3]-.5,.75,a=.15,g1=.9); hold('basstrem',26,.0,L[2]-.3,.35,g1=.5); swell(.1,L[1]-.03,(69,70),.34); hit(L[1]-.05,.7); hold('cello',50,L[1],L[2]-L[1],.5); hold('viola',57,L[1]+.3,L[2]-L[1],.35); swell(L[2],Le[2]+.25,(62,63,69),.45); swell(L[2],Le[2]+.25,(50,56),.4,'celtrem'); hit(Le[2]+.27,.75); motif(L[0]+.5,.45,step=.75,ns=(86,81,77))
# ── who he was: a lonely piano over slow cellos
ch=[(38,50,57,65),(34,50,58,65),(43,55,58,62),(45,52,57,61)]; a=L[3]+.1; b=L[6]-.15; bar=(b-a)/max(4,round((b-a)/3.1)); n=round((b-a)/bar)
for i in range(n):
    c=ch[i%4]; t=a+i*bar; hold('bass',c[0]-0 if c[0]>=28 else c[0]+12,t,bar,.42,a=.7,r=1.2); [hold('cello' if j<2 else 'viola',m,t,bar,.30,a=.8,r=1.3) for j,m in enumerate(c[1:])]
    motif(t+.15,.72,step=bar/5,ns=[(74,69,65,64,62),(74,70,65,62,58),(70,67,62,58,55),(69,64,61,57,64)][i%4])
hold('solo',81,L[5],b-L[5],.10,a=1.2,g1=.20)
# ── the locked house: quiet running strings
a=L[6]; b=L[8]; p=(50,50,51,50,53,50,51,49); hit(W('he',6)-.02,.55); ost(a+.05,b,p,.25,.42,.78); hold('bass',26,a,b-a,.6,g1=.8); swell(L[7]+1,b-.05,(62,65),.32,'violatrem')
for i in range(int((b-L[7])/2)): perc(BD%'mp_1',L[7]+i*2,.8)
hold('basstrem',26,L[8],W('but',8)-L[8],.6); hold('violin',86,L[8]+.2,W('so',8)-L[8],.10,a=1.0,g1=.18); motif(W('trapdoor',8),.55,step=.55,ns=(75,74,69)); ost(W('but',8),W('so',8),(38,None,45,None,44,None,45,None),.25,.7,.8,'pizz'); hold('cello',45,W('but',8),W('so',8)-W('but',8)+.6,.35); swell(W('so',8),L[9]-.1,(69,70),.35)
# ── the noises: almost nothing, then a hand
hold('bass',28,L[9],L[10]-L[9],.55); hold('cello',52,L[9],L[10]-L[9],.35); motif(L[9]+.2,.55,step=.7); swell(W('noises',9),L[10],(58,64),.35,'violatrem')
hold('basstrem',26,L[10],L[11]-L[10],.5); ost(L[10],L[11]-.2,(38,None,None,39,None,None,38,None),.25,.6,.75,'pizz'); hold('violin',82,L[10]+.3,L[11]-L[10],.10,a=1.,g1=.18); motif(W('food',10),.5,step=.5,ns=(77,76,70,69))
h=W('came',11); hold('bass',25,L[11],h-L[11],.4,g1=.9); swell(L[11]+.6,h-.02,(61,62),.6,'violatrem'); swell(W('slowly',11),h-.02,(68,69,74,75),.75); swell(W('slowly',11),h-.02,(49,50),.7,'celtrem'); perc(TR%2,h-1.4,.8); hit(h,1.15)
# ── everyone leaves
s=W('so',12); ost(L[12]-.3,s+.2,(50,50,51,53,50,50,56,57),.19,.9,.9); a=s+.3; b=L[15]-.1; bar=(b-a)/max(4,round((b-a)/2.9)); n=round((b-a)/bar); mel=[(62,65),(64,62),(58,57),(61,62),(65,69),(67,65)]
for i in range(n):
    c=ch[i%4]; t=a+i*bar; hold('bass',c[0] if c[0]>=28 else c[0]+12,t,bar,.42,a=.6,r=1.1); [hold('viola',m,t,bar,.26,a=.8,r=1.2) for m in c[2:]]; q=mel[i%6]; hold('cello',q[0],t,bar*.6,.55,a=.25,r=.5); hold('cello',q[1],t+bar*.6,bar*.42,.50,a=.2,r=.6)
    motif(t+.1,.42,step=bar/3,ns=(74,69,65))
swell(W('lights',14)-.5,b,(74,75),.45); hit(W('turning',14)+.18,.5)
# ── closing in
a=L[15]; b=W('click',16); ost(a,b,(50,50,51,50,50,50,53,51),.25,.35,.85); ost(a+4,b,(38,None,None,None,38,None,38,None),.25,.6,.9,'pizz'); hold('bass',26,a,b-a,.5,g1=.8); hold('cello',50,a,b-a,.25,g1=.4); swell(L[16]+1,b-.02,(62,63),.5,'violatrem'); hold('violin',86,L[16]+1.5,b-L[16]-1.5,.06,a=1.5,g1=.2)
for i in range(int((b-a)/2)): perc(BD%'mf_1' if 0 else BD%'mp_2',a+i*2,.9)
c=L[17]-.05; e=W('two',17); ost(c,e,(50,50,56,50,57,50,56,53),.165,1.0,1.35); ost(c,e,(38,38,38,38),.33,.9,1.1); hold('basstrem',26,c,e-c,.8); swell(c,e,(69,74,75),.8); perc(TR%1,c,.9)
for i in range(int((e-c)/.66)): perc(BD%'f_1',c+i*.66,1.0)
hit(e,1.3); f=W('down',18); ost(e+.35,f,(50,51,50,56),.165,.9,1.2); swell(e+.6,f,(68,69,75),.7); hold('basstrem',27,e,f-e,.8); hit(f+.05,1.1)
# ── the answers: the piano theme comes back, dark and full
a=L[19]; b=L[22]-.15; bar=(b-a)/max(5,round((b-a)/2.6)); n=round((b-a)/bar)
for i in range(n):
    c=ch[i%4]; t=a+i*bar; u=i/n; hold('bass',c[0] if c[0]>=28 else c[0]+12,t,bar,.55+.15*u,a=.3,r=.9); [hold('cello' if j<1 else 'viola',m,t,bar,.34+.2*u,a=.5,r=1.) for j,m in enumerate(c[1:])]; motif(t+.05,.75+.2*u,step=bar/5,ns=[(74,69,65,64,62),(74,70,65,62,58),(70,67,62,58,55),(69,64,61,57,64)][i%4]); perc(BD%'mp_1',t,.8+.4*u); i>=2 and ost(t,t+bar-.05,(c[0]+12 if c[0]<40 else c[0],)*2+(c[1],c[0]+12 if c[0]<40 else c[0]),bar/12,.35,.45+.3*u)
swell(W('five',20),W('murder',20)+.1,(74,75),.45); swell(W('caught',21)-.6,W('killed',21),(68,69,75),.7); hit(W('killed',21)-.05,1.1)
hold('bass',25,L[22],Le[22]-L[22]+.4,.8); hold('cello',49,L[22],Le[22]-L[22]+.3,.5); motif(L[22]+.1,.6,step=.55,ns=(73,69,68))
a=L[23]; b=L[24]-.3; bar=(b-a)/max(4,round((b-a)/2.6)); n=round((b-a)/bar)
for i in range(n): c=[(38,50,57,62),(37,49,57,64),(36,48,57,63),(34,46,58,62)][i%4]; t=a+i*bar; hold('bass',c[0] if c[0]>=28 else c[0]+12,t,bar,.65,a=.3); [hold('cello' if j<2 else 'violatrem',m,t,bar,.40 if j<2 else .28,a=.5) for j,m in enumerate(c[1:])]; motif(t+.05,.7,step=bar/5,ns=(74,69,65,64,62)); perc(BD%'p_1',t,.9)
# ── back to you: a thin high piano, then the hatch
a=L[24]; q=W('alone',24); motif(a+.1,.5,step=.8,o=12); hold('bass',26,a,q-a,.35,g1=.8); swell(W('moving',24),q-.02,(69,70),.4); swell(W('are',24),q-.02,(74,75,81),.75); swell(W('are',24),q-.02,(50,56),.6,'celtrem'); perc(TR%3,q-1.4,.8); hit(q+.04,1.35)
t=L[25]; hold('bass',26,t+.1,DUR-t-1.0,.6,a=.6,r=1.2); motif(t+.2,.6,step=.42); hold('cello',50,t+.3,DUR-t-1.2,.35,a=.8)
# room: a dark hall
n=int(2.9*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*2.3)[:,None]; b_,a_=signal.butter(2,4200/(SR/2)); ir=signal.lfilter(b_,a_,ir,axis=0); ir[:int(.018*SR)]=0; ir/=np.sqrt((ir**2).sum(0)); w=np.stack([signal.fftconvolve(wet[:,j],ir[:,j])[:N] for j in (0,1)],1); y=out+w*1.1
# hard stops: before the hook's answer and right after 'alone'
g=np.ones(N); 
for s0,s1 in ((L[22]-.45,L[22]-.03),(Le[24]+.75,L[25]-.02)): i,j=int(s0*SR),int(s1*SR); f_=int(.18*SR); g[i:j]=0; g[max(0,i-f_):i]=np.linspace(1,0,min(f_,i))
k=int(DUR*SR); y=(y*g[:,None])[:k]; y[-int(.8*SR):]*=np.linspace(1,0,int(.8*SR))[:,None]; b_,a_=signal.butter(2,28/(SR/2),'high'); y=signal.lfilter(b_,a_,y,axis=0)
# gentle levelling so quiet parts stay audible on a phone
e=np.sqrt(signal.lfilter([1-.99995],[1,-.99995],(y**2).mean(1))+1e-9); r=np.percentile(e,75); y*=np.clip((r/(e+r*.12))**.45,.6,2.2)[:,None]; y=np.tanh(y/np.percentile(np.abs(y),99.8)*.9); sf.write(P/'data/score.wav',y*.9,SR); print('score',round(len(y)/SR,1),'s')
