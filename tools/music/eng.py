"""Island Resort music: turns written notes into finished stereo audio. All tunes here are original."""
import fluidsynth, numpy as np, re, itertools, zlib
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
import pyloudnorm as pyln
SR=44100; SF=__import__('os').environ.get('SF2','GeneralUser-GS.sf2')
_fs=None
def synth():
    global _fs
    if _fs is None:
        _fs=fluidsynth.Synth(samplerate=float(SR),gain=0.6)
        for k,v in (('synth.reverb.active',0),('synth.chorus.active',0)): _fs.setting(k,v)
        _fs.sf=_fs.sfload(SF)
    return _fs
PC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def pc(n): return (PC[n[0]]+n.count('#')-n[1:].count('b'))%12
def midi(s):
    m=re.match(r'([A-G][#b]*)(-?\d)$',s); return pc(m[1])+12*(int(m[2])+1) if not (m[1].startswith('C') and 'b' in m[1]) else PC['C']-1+12*(int(m[2])+1)
Q={'':(0,4,7),'m':(0,3,7),'6':(0,4,7,9),'69':(0,4,7,9,14),'maj7':(0,4,7,11),'maj9':(0,4,7,11,14),'7':(0,4,7,10),'9':(0,4,7,10,14),'13':(0,4,10,14,21),
 '7b9':(0,4,7,10,13),'7#5':(0,4,8,10),'9sus':(0,5,7,10,14),'7sus':(0,5,7,10),'sus':(0,5,7),'m7':(0,3,7,10),'m9':(0,3,7,10,14),'m6':(0,3,7,9),'m69':(0,3,7,9,14),'dim7':(0,3,6,9),'m7b5':(0,3,6,10),'add9':(0,4,7,14)}
class Ch:
    def __init__(s,name):
        s.name=name; b=None
        if '/' in name: name,b=name.split('/')
        m=re.match(r'([A-G][#b]?)(.*)$',name); s.root=pc(m[1]); s.iv=Q[m[2]]; s.pcs=[(s.root+i)%12 for i in s.iv]; s.bass=pc(b) if b else s.root
        s.q=m[2]; s.third=next((p for i,p in zip(s.iv,s.pcs) if i in(3,4,5)),None); s.sev=next((p for i,p in zip(s.iv,s.pcs) if i in(9,10,11)),None); s.fifth=next((p for i,p in zip(s.iv,s.pcs) if i in(6,7,8)),(s.root+7)%12)
def chords(txt,beats=4):
    """'C | Gm7 C7 | ...' -> [(start beat, length, chord)]"""
    out=[];t=0
    for bar in txt.strip().strip('|').split('|'):
        cs=bar.split(); d=beats/len(cs)
        for c in cs: out.append((t,d,Ch(c))); t+=d
    return out
def at(cs,t):
    for s,d,c in cs:
        if s-1e-6<=t<s+d-1e-6: return c
    return cs[-1][2]
def mel(txt,start=0,beats=4,gate=.93,vel=88,oct=0,check=True):
    """'G4:.5 C5:.5 r:1 | ...'. > louder, < softer, ' short, _ held to the full length, ^ a quick note from just below."""
    out=[];t=start
    for i,bar in enumerate(txt.strip().strip('|').split('|')):
        b0=t
        for tok in bar.split():
            n,d=tok.split(':'); d=float(d); mk=''.join(ch for ch in n if ch in "><'_^"); n=''.join(ch for ch in n if ch not in "><'_^")
            if n!='r':
                g=.45 if "'" in mk else 1.0 if '_' in mk else gate
                for k in n.split('+'): 
                    m=midi(k)+12*oct; v=vel+(12 if '>' in mk else 0)-(14 if '<' in mk else 0)+(4 if abs((t-start)%1)<.01 else -3)
                    if '^' in mk: out.append((t-.09,.1,m-1,v-16))
                    out.append((t,d*g,m,v))
            t+=d
        if check: assert abs(t-b0-beats)<1e-6, f'bar {i+1} is {t-b0} beats: {bar}'
    return out
def shift(ns,t=0,semi=0,vel=0): return [(a+t,d,m+semi,v+vel) for a,d,m,v in ns]
def under(ns,cs,scale,lo=3,hi=9,vel=-16):
    """a second voice below the tune, chord notes first"""
    out=[]
    for a,d,m,v in ns:
        if d<.2: continue
        c=at(cs,a+.01); o=[k for k in range(lo,hi+1) if (m-k)%12 in c.pcs] or [k for k in range(lo,hi+1) if (m-k)%12 in scale]
        out.append((a,d,m-o[0],v+vel))
    return out
_v={}
def voice(cs,center=62,n=4,top=None):
    """smooth keyboard voicings without the root when there is enough else to play"""
    out=[];prev=None
    for s,d,c in cs:
        p=list(dict.fromkeys(c.pcs)); 
        if len(p)>n: p=[x for x in p if x!=c.root]
        if len(p)>n: p=[x for x in p if x!=c.fifth]
        best=None
        for base in range(center-9,center+4):
            v=sorted(base+((x-base)%12) for x in p)
            for r in range(2):
                w=sorted(v) if r==0 else sorted(v[:-2]+[v[-2]-12]+v[-1:]) if len(v)>3 else v
                if any(b-a==1 for a,b in zip(w,w[1:])) and w[-1]-w[-2]==1: continue
                cost=abs(np.mean(w)-center)*.6+(sum(abs(a-b) for a,b in zip(w,prev)) if prev and len(prev)==len(w) else 0)*.5+sum(3 for a,b in zip(w,w[1:]) if b-a==1)+sum(6 for a,b in zip(w,w[1:]) if a<53 and b-a<3)
                if top and w[-1]>top: cost+=20
                if best is None or cost<best[0]: best=(cost,w)
        out.append((s,d,best[1])); prev=best[1]
    return out
def uke(cs):
    out=[]
    for s,d,c in cs:
        need=[x for x in (c.third,c.sev,c.root,c.fifth) if x is not None]; opts=[[f for f in range(0,6) if (o+f)%12 in c.pcs] or [None] for o in (67,60,64,69)]; best=None
        for fr in itertools.product(*opts):
            nt=[o+f for o,f in zip((67,60,64,69),fr) if f is not None]; got={x%12 for x in nt}; fx=[f for f in fr if f]; span=max(fx)-min(fx) if fx else 0
            cost=sum(w for w,x in zip((9,7,4,1),need) if x not in got)+max(0,span-3)*8+sum(fx)*.25+(4-len(got))*1.2
            if best is None or cost<best[0]: best=(cost,nt)
        out.append((s,d,best[1]))
    return out
def strum(cs,pat,step=.5,vel=70,oct=0,ring=1.0,spread=.018):
    """pat per bar: D down, U up, d/u soft, x muted chop, - let ring, . stop"""
    out=[]; hits=[]; V=cs; end=V[-1][0]+V[-1][1]; n=len(pat); L=n*step
    for b in range(int(round(end/L))):
        for i,p in enumerate(pat):
            if p in 'DUdux': hits.append((b*L+i*step,p))
            if p=='.': hits.append((b*L+i*step,'.'))
    hits.append((end,'.'))
    for (t,p),(t2,_) in zip(hits,hits[1:]):
        if p=='.': continue
        nt=[v for s,d,v in V if s-1e-6<=t<s+d-1e-6][0]; nt=list(nt) if p in 'Ddx' else list(nt)[::-1][:3]; v=vel+(0 if p in 'DU' else -16)+(6 if p=='D' else 0)
        dur=min(t2-t,ring*2) if p!='x' else .07
        for k,m in enumerate(nt): out.append((t+k*spread,max(.05,dur-k*spread),m+12*oct,v-k*3))
    return out
def comp(vo,pat,step=.5,vel=66,gate=.8,skiplow=0):
    """pat over the whole bar: X accent, x soft, - hold, . rest"""
    out=[];end=vo[-1][0]+vo[-1][1]; L=len(pat)*step
    for b in range(int(round(end/L))):
        i=0
        while i<len(pat):
            if pat[i] in 'Xx':
                j=i+1
                while j<len(pat) and pat[j]=='-': j+=1
                t=b*L+i*step; nt=[v for s,d,v in vo if s-1e-6<=t<s+d-1e-6][0]
                for m in nt[skiplow:]: out.append((t,(j-i)*step*gate,m,vel+(10 if pat[i]=='X' else -4)))
                i=j
            else: i+=1
    return out
def near(p,ref,lo,hi): return min((m for m in range(lo,hi+1) if m%12==p%12),key=lambda m:abs(m-ref))
def bass(cs,style='pop',lo=28,hi=50,vel=88,beats=4):
    out=[];prev=36+cs[0][2].bass if cs[0][2].bass<8 else 24+cs[0][2].bass
    for i,(s,d,c) in enumerate(cs):
        nx=cs[(i+1)%len(cs)][2]; r=near(c.bass,(prev+37)/2,lo,hi); f=near(c.fifth,r+(5 if r<38 else -5),lo,hi); nr=near(nx.bass,r,lo,hi); ap=nr+(1 if r>nr else -1); o=r+12 if r+12<=hi+4 else r
        if style=='pop':   # bouncy, with a push into the next chord
            if d>=4: P=[(0,.9,r,0),(1.5,.42,r,-10),(2,.7,f,-4),(3,.4,o,-8),(3.5,.42,ap if i%2 else f,-6)]
            else: P=[(0,.8,r,0),(1.5,.42,ap,-8)]
        elif style=='bossa': P=[(0,1.4,r,0),(1.5,.45,f,-10),(2,1.4,f,-4),(3.5,.45,ap,-10)] if d>=4 else [(0,1.4,r,0),(1.5,.45,ap,-10)]
        elif style=='two':  P=[(0,1.85,r,0),(2,1.4,f,-4),(3.5,.4,ap,-14)] if d>=4 else [(0,1.7,r,0)]
        elif style=='walk':
            tones=[near(x,r+3,lo,hi) for x in (c.third,c.fifth,c.sev if c.sev is not None else c.root) if x is not None]
            if d>=4:
                a=min(tones,key=lambda m:abs(m-r-3 if nr>=r else m-r+4)); b2=[m for m in tones if m!=a]; b2=min(b2,key=lambda m:abs(m-(a+nr)/2)) if b2 else f
                P=[(0,.93,r,2),(1,.93,a,-4),(2,.93,b2,0),(3,.93,ap,-4)]
            else: P=[(0,.93,r,2),(1,.93,ap if abs(ap-r)>0 else f,-4)]
        elif style=='funk': P=[(0,.42,r,4),(.75,.2,r,-16),(1.5,.42,o,-6),(2,.6,r,-4),(2.75,.2,f,-14),(3,.42,f,-6),(3.5,.42,ap,-4)] if d>=4 else [(0,.42,r,4),(.75,.2,r,-16),(1.5,.42,ap,-6)]
        elif style=='hold': P=[(0,d*.96,r,0)]
        elif style=='pulse': P=[(k*.5,.36,r if k%4!=3 else o,0 if k%2==0 else -14) for k in range(int(d*2))]
        for t,l,m,v in P:
            if t<d: out.append((s+t,l,m,vel+v)); prev=m
    return out
GM=dict(K=36,S=38,R=37,C=39,h=42,o=46,p=44,Z=49,r=51,b=53,T=54,m=70,c=69,v=75,W=76,w=77,G=62,g=63,L=64,B=60,q=61,t=80,O=81,s=82,H=48,M=47,l=45,F=43,k=35,n=40,y=55,Y=52)
def drum(pats,bars,step=.25,start=0,vel=80,fills=()):
    """pats: {'K':'X...'} one bar each (or several bars, repeated). X loud, x medium, . none, o soft"""
    out=[]
    for k,p in pats.items():
        p=p.replace(' ','').replace('|','')
        for i in range(int(round(bars*4/step))):
            ch=p[i%len(p)]
            if ch!='.': out.append((start+i*step,.2,GM[k],vel+{'X':14,'x':0,'o':-22}[ch]))
    return out
class Part:
    def __init__(s,name,prog,notes,g=0.,pan=0.,rev=.18,bank=0,drums=False,hp=None,lp=None,bright=0.,vib=0,swell=False,late=0.,hum=.006,width=1.,layer=None):
        s.__dict__.update(locals()); s.notes=sorted(notes)
def _bq(x,kind,f,db,q=.7):
    A=10**(db/40);w=2*np.pi*f/SR;al=np.sin(w)/(2*q);c=np.cos(w)
    if kind=='hs': b=[A*((A+1)+(A-1)*c+2*A**.5*al),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-2*A**.5*al)];a=[(A+1)-(A-1)*c+2*A**.5*al,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-2*A**.5*al]
    elif kind=='ls': b=[A*((A+1)-(A-1)*c+2*A**.5*al),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-2*A**.5*al)];a=[(A+1)+(A-1)*c+2*A**.5*al,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-2*A**.5*al]
    else: b=[1+al*A,-2*c,1-al*A];a=[1+al/A,-2*c,1-al/A]
    return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
def swung(t,s):
    if s==.5: return t
    b=np.floor(t+1e-9); f=t-b; return b+(f*s/.5 if f<=.5 else s+(f-.5)*(1-s)/.5)
def render_part(p,bpm,beats,swing,passes,tail,seed):
    fs=synth(); fs.system_reset(); ch=9 if p.drums else 0
    fs.program_select(ch,fs.sf,128 if p.drums else p.bank,p.prog); fs.cc(ch,7,110); fs.cc(ch,10,64); fs.cc(ch,91,0); fs.cc(ch,93,0); fs.cc(ch,11,120)
    rng=np.random.default_rng(zlib.crc32((p.name+str(seed)).encode())); spb=60/bpm; ev=[]
    J=[(rng.normal(0,p.hum),rng.normal(0,3.2)) for _ in p.notes]
    for k in range(passes):
        for (t,d,m,v),(jt,jv) in zip(p.notes,J):
            a=(k*beats+swung(t,swing))*spb+np.clip(jt,-.014,.014)+p.late; e=(k*beats+swung(t+d,swing))*spb+p.late; a=max(0,a); e=max(a+.03,e); vel=int(np.clip(v+jv,12,124))
            ev.append((a,2,m,vel)); ev.append((e,1,m,0))
            if (p.vib or p.swell) and (e-a)>.45:
                if p.vib: ev+= [(a,0,1,0)]+[(a+.22+i*.05,0,1,int(p.vib*min(1,(i+1)/5))) for i in range(6)]
                if p.swell: n=int(min(14,(e-a)/.04)); ev+=[(a+i*(e-a)/n,0,11,int(98+24*np.sin(np.pi*min(1,.15+i/n)))) for i in range(n)]
            elif p.vib or p.swell: ev+=[(a,0,1,0),(a,0,11,114)]
    ev.sort(key=lambda x:(x[0],x[1])); N=int(round(passes*beats*spb*SR))+int(tail*SR); out=[];pos=0
    for t,k,m,v in ev:
        n=min(int(t*SR),N)
        if n>pos: out.append(fs.get_samples(n-pos)); pos=n
        if k==2: fs.noteon(ch,int(m),v)
        elif k==1: fs.noteoff(ch,int(m))
        else: fs.cc(ch,m,v)
    if N>pos: out.append(fs.get_samples(N-pos))
    x=np.concatenate(out).astype(np.float64).reshape(-1,2)/32768
    if p.hp: x=sosfilt(butter(2,p.hp,'hp',fs=SR,output='sos'),x,axis=0)
    if p.lp: x=sosfilt(butter(2,p.lp,'lp',fs=SR,output='sos'),x,axis=0)
    if p.bright: x=_bq(x,'hs',4200,p.bright)
    mid=x.mean(1);sd=(x[:,0]-x[:,1])/2*p.width; a=(p.pan+1)*np.pi/4; g=10**(p.g/20)*2**.5
    return np.stack([(mid+sd)*np.cos(a),(mid-sd)*np.sin(a)],1)*g
_ir={}
def ir(sec):
    if sec not in _ir:
        r=np.random.default_rng(7); n=int(sec*1.5*SR); t=np.arange(n)/SR; x=r.normal(size=(n,2))*np.exp(-6.9*t/sec)[:,None]; x=sosfilt(butter(2,[260,6200],'bp',fs=SR,output='sos'),x,axis=0); dk=sosfilt(butter(1,2600,'lp',fs=SR,output='sos'),x,axis=0); w=np.clip(t/sec*1.6,0,1)[:,None]; x=x*(1-w)+dk*w
        pre=int(.014*SR); y=np.zeros((n+pre,2)); y[pre:]=x
        for d,g in ((.009,.5),(.017,.42),(.023,.35),(.031,.28)): y[int(d*SR),0]+=g*3; y[int((d+.004)*SR),1]+=g*3
        _ir[sec]=y/np.sqrt((y**2).sum(0)).mean()
    return _ir[sec]
def glue(x,th=-15.,ratio=2.0,att=.012,rel=.16):
    e=np.abs(x).max(1); hop=64; e=e[:len(e)//hop*hop].reshape(-1,hop).max(1); a=np.exp(-hop/SR/att); r=np.exp(-hop/SR/rel); s=0.;o=np.empty(len(e))
    for i,v in enumerate(e): s=(a if v>s else r)*s+(1-(a if v>s else r))*v; o[i]=s
    db=20*np.log10(o+1e-9); g=10**(-np.maximum(0,db-th)*(1-1/ratio)/20); g=np.interp(np.arange(len(x)),np.arange(len(g))*hop+hop/2,g); return x*g[:,None]
def limit(x,ceil=.84):
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    p=np.abs(x).max(1); g=np.minimum(1,ceil/np.maximum(p,1e-9)); n=int(.004*SR); g=uniform_filter1d(minimum_filter1d(g,2*n+1),n); return x*g[:,None]
def make(parts,bpm,bars,beats=4,swing=.5,loop=True,tail=2.2,room=1.2,lufs=-17.,seed=1,layers=False,gain=None):
    """returns audio (or {layer: audio}) and the gain used"""
    B=bars*beats; L=int(round(B*60/bpm*SR)); F=int(.03*SR); passes=2 if loop else 1; bus={}
    for p in parts:
        x=render_part(p,bpm,B,swing,passes,.2 if loop else tail,seed); wet=fftconvolve(x,ir(room),axes=0)[:len(x)]*p.rev; y=x+wet; k=p.layer if layers else 'all'; bus[k]=bus.get(k,0)+y
    def cut(x):
        if not loop: 
            n=len(x); f=int(.6*SR); x=x.copy(); x[-f:]*=np.linspace(1,0,f)[:,None]**1.5; return x
        y=x[L:2*L].copy(); w=np.linspace(0,1,F)[:,None]; y[-F:]=y[-F:]*(1-w)+x[L-F:L]*w; return y
    if not layers: bus['all']=glue(bus['all'])
    bus={k:cut(v) for k,v in bus.items()}; tot=sum(bus.values())
    if gain is None: gain=10**((lufs-pyln.Meter(SR).integrated_loudness(np.vstack([tot]*(1 if len(tot)>SR else 3))))/20)
    out={k:v*gain for k,v in bus.items()}
    if not layers: out['all']=limit(out['all']); return out['all'],gain
    return out,gain
def clash(name,ns,cs):
    """long tune notes a semitone above a chord note"""
    for a,d,m,v in ns:
        if d<.8: continue
        c=at(cs,a+.01)
        if m%12 not in c.pcs and (m-1)%12 in c.pcs: print(f'  check {name}: bar {int(a//4)+1} beat {a%4+1:.1f} note {m} over {c.name}')
