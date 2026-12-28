"""The sword music as a film score: brass, snare, timpani and driving strings. Every tune here is our own.
The contest, 'Low Tide', is one theme in D minor: D C D A, then a fall by semitones. 'Ready' announces it, 'Win' turns it to the major and 'Lose' slows it down."""
from eng import *; from eng import _bq
BPM=138; OK=dict(b=36,s=38,c=57,C=59)
def hit(ps,bars,step=.25,start=0,vel=80):
    out=[]
    for k,p in ps.items():
        p=p.replace(' ','').replace('|','')
        for i in range(int(round(bars*4/step))):
            ch=p[i%len(p)]
            if ch!='.': out.append((start+i*step,.3,OK[k],vel+{'X':16,'x':0,'o':-20,'-':-32}[ch]))
    return out
def roll(a,b,v0,v1,key=38,step=1/8): n=int(round((b-a)/step)); return [(a+i*step,.1,key,int(v0+(v1-v0)*(i/max(1,n-1))**1.5)+(4 if i%2==0 else -4)) for i in range(n)]
def trem(a,b,m,v0,v1,step=1/8): n=int(round((b-a)/step)); return [(a+i*step,.14,m,int(v0+(v1-v0)*i/max(1,n-1))) for i in range(n)]
# ================= the contest: 24 bars, about 42 seconds, in four layers =================
CH="Dm | Bb | Fm | A7b9 | Gm | Bbm | A7b9 | Dm | Bbmaj7 | C | Abmaj7 | Bb | Db | A7 | Gm7 | A7 | Dm | Dm | Fm | Fm | Abm | Abm | Bm | A7b9"
TUNE=("D4>:.75 C4:.25 D4:1 A4>:1.5 Ab4:.5 | G4:1 F4:.5 Eb4:.5 F4>:2 | F4>:.75 E4:.25 F4:1 C5>:1.5 B4:.5 | Bb4:1 A4:.5 G4:.5 A4>:2 |"
      "D5>:1.5 C5:.5 Bb4:1 D5:1 | Db5>:1.5 Bb4:.5 F4:1 Bb4:1 | A4:1 r:.5 A4:.5 Bb4:.5 C#5:.5 E5>:1 | D5>:3 r:1 |"
      "F5>:2 E5:1 D5:1 | C5:1.5 D5:.5 E5>:2 | Eb5>:2 D5:1 C5:1 | Bb4:1.5 C5:.5 D5>:2 |"
      "Db5>:1.5 Eb5:.5 F5:2 | E5>:1.5 D5:.5 C#5:2 | F5>:1.5 E5:.5 D5:1 F5:1 | E5>:1 r:.5 E5:.5 F5:.5 E5:.5 C#5:1 |"
      "D4>:.75 C4:.25 D4:.5 F4:.5 A4>:2 | r:.5 A4:.5 Ab4:.5 G4:.5 F4:1 D4:1 | F4>:.75 Eb4:.25 F4:.5 Ab4:.5 C5>:2 | r:.5 C5:.5 B4:.5 Bb4:.5 Ab4:1 F4:1 |"
      "Ab4>:.75 Gb4:.25 Ab4:.5 B4:.5 Eb5>:2 | r:.5 Eb5:.5 D5:.5 Db5:.5 B4:1 Ab4:1 | B4>:.75 A4:.25 B4:.5 D5:.5 F#5>:2 | G5:.5 F5:.5 E5:.5 C#5:.5 Bb4:.5 C#5:.5 E5:.5 G5>:.5")
def contest():
    cs=chords(CH); B=24; v=voice(cs,62,n=3); P=[]; m=mel(TUNE,vel=96); at_v=lambda t:[n for s,d,n in v if s-1e-6<=t<s+d-1e-6][0]
    # 1, the round begins: a galloping pulse low down, a quiet snare, a drum like a heartbeat, and the head of the theme far off
    def gallop(lo,hi,ref,vel): 
        out=[]
        for b in range(B):
            c=at(cs,b*4); r=near(c.root,ref,lo,hi); f=r+7 if r+7<=hi+7 else r-5; f=f if (f%12) in c.pcs else r+[i for i in c.iv if i in(6,7,8)][0]
            for q,n,a in ((0,r,14),(.5,r,-4),(.75,r,-10),(1,f,4),(1.5,r,-6),(2,r,10),(2.5,r,-6),(2.75,r,-10),(3,f+1,6),(3.5,f,-2)): out.append((b*4+q,.24 if q in(.5,.75,2.5,2.75) else .4,n,vel+a))
        return out
    P.append(Part('low strings',48,gallop(38,50,43,92),g=7,pan=.2,rev=.26,bright=5,width=1.2,layer='1')); P.append(Part('basses',43,gallop(26,38,31,96),g=5.5,pan=.28,rev=.16,bright=4,layer='1')); P.append(Part('cello bite',45,gallop(38,50,43,80),g=2.5,pan=.15,rev=.2,bright=4,layer='1'))
    P.append(Part('snare soft',48,hit({'s':'x..ox.oox..ox.x.x..ox.oox.oxoooo'},B,vel=64),drums=True,g=5,pan=-.12,rev=.34,layer='1'))
    P.append(Part('timpani soft',47,[(b*4+q,.6,near(at(cs,b*4).root,43,38,50),x) for b in range(B) for q,x in (((0,84),(3.5,62)) if b%2==0 else ((0,78),(1.5,58),(3,66),(3.5,72)))],g=1.5,rev=.34,layer='1'))
    far=[]; 
    for b in (0,2,16,18,20,22): far+=[n for n in m if b*4<=n[0]<b*4+4]
    P.append(Part('far horn',60,shift(far,0,0,-30),g=-3.5,pan=-.4,rev=.8,lp=2600,swell=True,layer='1'))
    # 2, after a hit: running violas and violins, and one horn with the whole theme
    run=[]
    for b in range(B):
        for i in range(16):
            t=b*4+i*.25; z=sorted(at_v(t)); pat=(0,1,2,1,0,2,1,2,0,1,2,1,2,1,0,1); n=z[pat[i]%len(z)]; run.append((t,.24,n,80+(16 if i in(0,6,12) else 0)+(5 if i%4==0 else 0)))
    P.append(Part('violas',48,run,g=6,pan=-.3,rev=.24,bright=5,width=1.2,layer='2')); P.append(Part('violins',48,shift([n for n in run if round(n[0]*4)%2==0],0,12,-6),g=6,pan=-.42,rev=.26,bright=4,layer='2'))
    P.append(Part('horn',60,shift(m,0,0,-4),g=3.5,pan=-.22,rev=.42,swell=True,bright=4,layer='2')); P.append(Part('bassoon',70,shift(m,0,-12,-10),g=-3,pan=.18,rev=.26,layer='2'))
    P.append(Part('low stabs',57,[(b*4+q,.3,near(at(cs,b*4+q).root,46,41,53),x) for b in range(B) for q,x in ((0,88),(1.5,70),(3,78))],g=3,pan=.25,rev=.32,layer='2')); P.append(Part('snare march',48,hit({'s':'X..xx.xxX.x.xxxxX..xx.xxX.xxXxXx'},B,vel=62),drums=True,g=3,pan=-.12,rev=.34,layer='2'))
    # 3, the fight is on: trumpets and trombones take the theme, chords in the brass, drums and cymbals
    P.append(Part('trombones',57,shift(m,0,-12,6),g=2,pan=.22,rev=.34,bright=4,layer='3')); P.append(Part('trumpets',56,shift(m,0,0,6),g=3,pan=.08,rev=.34,bright=2,layer='3')); P.append(Part('brass section',61,shift(m,0,0,2),g=-1,pan=-.05,rev=.36,layer='3'))
    ans=[]  # the brass answers in the gaps of the theme, where it holds a note
    for b in range(B):
        long=[n for n in m if b*4<=n[0]<b*4+4 and n[1]>1.6 and n[0]-b*4>=1.9]
        for n in long: 
            for q,l in ((2.5,.22),(2.75,.22),(3,.4),(3.5,.4)): ans+=[(b*4+q,l,k,92) for k in at_v(b*4+q)]
    P.append(Part('answers',61,ans,g=-3.5,pan=.35,rev=.34,layer='3')); P.append(Part('tuba',58,[(b*4+q,l,near(at(cs,b*4+q).root,34,29,41),x) for b in range(B) for q,l,x in ((0,1.3,98),(1.5,.4,84),(2,1.3,92),(3.5,.4,84))],g=2.5,pan=.1,rev=.2,layer='3'))
    P.append(Part('big drum',48,hit({'b':'X.....x.X...x...X.....x.X..x..x.'},B,vel=92),drums=True,g=2,rev=.3,layer='3')); P.append(Part('cymbals',48,[(t,1.8,59 if t%32 else 57,x) for t,x in ((0,100),(16,84),(32,100),(48,88),(64,96),(72,86),(80,92),(88,98))],drums=True,g=3,pan=-.2,rev=.3,layer='3'))
    P.append(Part('strings wide',49,[(s,d*.98,n+12,70) for s,d,z in v for n in z],g=-3,rev=.42,hp=260,width=1.4,layer='3'))
    # 4, at the edge: the theme an octave higher, racing strings and woodwind, a choir, rolling timpani and snare
    fast=[]
    for b in range(B):
        c=at(cs,b*4); sc=sorted({(c.root+i)%12 for i in ((0,2,3,5,7,8,11) if 'm' in c.name and 'maj' not in c.name else (0,1,4,5,7,8,10) if '7' in c.name and 'maj' not in c.name else (0,2,4,6,7,9,11))}); lad=[n for n in range(69,94) if n%12 in sc]; i0=0 if b%2==0 else 5
        for i in range(16): k=(i if b%4 in(0,3) else [0,1,2,3,4,3,2,1,2,3,4,5,6,5,4,3][i]+i0); fast.append((b*4+i*.25,.24,lad[k%len(lad)],72+(14 if i%4==0 else 0)))
    P.append(Part('racing violins',48,fast,g=5,pan=-.35,rev=.3,bright=5,layer='4')); P.append(Part('racing flutes',72,[n for n in fast if (n[0]//4)%2==1],g=-3.5,pan=.3,rev=.34,hp=500,layer='4'))
    P.append(Part('high trumpets',56,[(a,d,n+12 if n+12<=84 else n,x) for a,d,n,x in m],g=2.5,pan=.12,rev=.38,bright=2,layer='4')); P.append(Part('choir',52,[(s,d*.99,n+12 if n<62 else n,96) for s,d,z in v for n in z],g=-1.5,rev=.6,hp=220,width=1.4,layer='4'))
    P.append(Part('timpani hard',47,[n for b in range(B) for r in (near(at(cs,b*4).root,43,38,50),) for n in ([(b*4+q,.4,r,x) for q,x in ((0,112),(.5,90),(.75,84),(1,96),(2,106),(2.5,88),(3,96),(3.25,86),(3.5,98),(3.75,90))] if b%4!=3 else trem(b*4,b*4+4,r,78,114,.125))],g=0,rev=.34,layer='4'))
    P.append(Part('snare drive',48,[n for b in range(B) for n in (hit({'s':'XxxxXxxxXxxxXxxx' if b%2 else 'X.xxX.xxXxxxX.xx'},1,start=b*4,vel=70) if b%8!=7 else roll(b*4,b*4+4,56,112))],drums=True,g=1.5,pan=-.12,rev=.3,layer='4')); P.append(Part('cymbal edge',48,[(b*4,1.6,57,92) for b in range(0,B,2)],drums=True,g=1,pan=.25,rev=.3,layer='4'))
    clash('contest',m,cs); return P,BPM,B,.5
# ================= ready: about 4 seconds. The blow at beat 6 is the moment 'Fight!' starts, and the contest goes on from it in time =================
def ready():
    m=[(a,d,n,x+int(a*7)-26) for a,d,n,x in mel("r:1 D4:.75 C4:.25 D4:1 A4:1.5 Ab4:.5 G4:.5 A4:.5",check=False,vel=92)]; e=6; L=1.35
    P=[Part('low strings',44,[(0,3,38,62),(0,3,45,56),(3,2.9,38,92),(3,2.9,45,88),(3,2.9,51,84)],g=-4,rev=.4,swell=True),Part('basses',43,[(q,.24,26,58+int(q*9)) for q in np.arange(0,6,.5)]+[(e,L,26,118)],g=2,rev=.2,bright=3),
       Part('horns',60,m+[(e,L,62,116),(e,L,65,112),(e,L,69,112)],g=2,pan=-.2,rev=.45,bright=5),Part('trombones',57,shift([n for n in m if n[0]>=3],0,-12,4)+[(e,L,50,118),(e,L,57,114)],g=1,pan=.2,rev=.36,bright=4),
       Part('trumpets',56,[(4.5,.45,68,78),(5,.45,67,88),(5.5,.42,69,100),(e,L,69,118),(e,L,74,120),(e,L,77,112)],g=1,pan=.08,rev=.4),Part('brass',61,[(e,L,n,114) for n in (50,57,62,65,69,74)],g=-1,rev=.4),Part('tuba',58,[(e,L,38,118),(0,1.2,38,70)],g=1,rev=.24),
       Part('timpani',47,[(0,.8,38,84)]+trem(3.5,6,38,46,112)+[(e,.8,38,124)],g=1.5,rev=.36),Part('drums',48,[(0,1,36,78)]+roll(1.5,6,24,108)+[(e,1.4,36,122),(e,2,57,118),(e,2,59,110)],drums=True,g=2.5,rev=.34),Part('string rush',48,[(5+i*.125,.13,n,84+i*4) for i,n in enumerate((62,64,65,67,69,70,73,74))]+[(e,L,n,110) for n in (74,77,81,86)],g=0,pan=-.35,rev=.36,bright=5)]
    return P,BPM,2,.5
# ================= win: the theme in the major, a march. Loops =================
WCH="D | E/D | F | G | Bb | C | A7 | D | Bm | G | A7 | D/F# | Eb | F | G A7 | D"
WT=("D5>:.75 C#5:.25 D5:1 A5>:1.5 G#5:.5 | F#5:1 E5:.5 D5:.5 E5>:2 | F5>:.75 E5:.25 F5:1 C6>:1.5 B5:.5 | A5:1 G5:.5 F5:.5 G5>:2 | Bb5>:1.5 A5:.5 F5:1 D5:1 | E5:1.5 F5:.5 G5>:2 | A5:1 G5:.5 F#5:.5 E5:1 C#5:1 | D5>:2.5 r:1.5 |"
    "F#5:1.5 E5:.5 D5:1 B4:1 | B4:1 D5:1 G5>:2 | E5:1.5 F#5:.5 G5:1 E5:1 | F#5:3 D5:1 | G5:1.5 F5:.5 Eb5:1 D5:1 | F5:1 G5:.5 A5:.5 C6>:2 | B5:1 A5:.5 G5:.5 E5:.5 F#5:.5 G5:.5 A5:.5 | D6>:2.5 r:1.5")
def win():
    cs=chords(WCH); v=voice(cs,60,n=3); m=mel(WT,vel=98); lyr=[n for n in m if 32<=n[0]<48]; bold=[n for n in m if not 32<=n[0]<48]; P=[]; B=16; at_v=lambda t:[n for s,d,n in v if s-1e-6<=t<s+d-1e-6][0]; D=(-3) # down from D to B major would sit badly: B flat is four down
    P.append(Part('trumpets',56,bold,g=1,pan=.08,rev=.36,bright=2)); P.append(Part('brass section',61,bold,g=-3,pan=-.05,rev=.36)); P.append(Part('horns',60,shift(bold,0,-12,0)+shift(lyr,0,0,2),g=1,pan=-.25,rev=.44,bright=4,swell=True)); P.append(Part('trumpets low',56,under(bold,cs,{0,2,4,6,7,9,11},lo=3,hi=9,vel=-12),g=-4,pan=.2,rev=.34))
    P.append(Part('violins',49,shift(lyr,0,12,-4)+shift([n for n in bold if n[0]>=48 or n[0]>=16 and n[0]<32],0,0,-14),g=-1,pan=-.35,rev=.42,bright=3,vib=14)); P.append(Part('strings',48,[(b*4+q,.3,n+12,72+(10 if q in(0,2) else 0)) for b in range(B) for q in (0,.5,.75,1,1.5,2,2.5,2.75,3,3.5) for n in at_v(b*4+q)],g=1,pan=-.2,rev=.26,bright=4,width=1.3))
    P.append(Part('trombones',57,[(s+q,l,n,88) for s,d,z in v for q,l in (((0,1.3),(1.5,.35),(2,1.2),(3.5,.35)) if d>=4 else ((0,1.3),(1.5,.35))) for n in z],g=-2.5,pan=.22,rev=.32)); P.append(Part('tuba',58,[(s+q,l,near(c.bass if q in(0,) else c.fifth if q==2 else c.root,36,29,43),x) for s,d,c in cs for q,l,x in (((0,.9,100),(1,.4,80),(2,.9,92),(3,.4,82)) if d>=4 else ((0,.9,100),(1,.4,84)))],g=4.5,pan=.1,rev=.18)); P.append(Part('basses',43,[(s+q,.8,near(c.bass if q==0 else c.fifth,33,28,40),90) for s,d,c in cs for q in ((0,2) if d>=4 else (0,))],g=4.5,rev=.14))
    P.append(Part('timpani',47,[(b*4+q,.5,near(at(cs,b*4+q).root if q in(0,3.5) else at(cs,b*4+q).fifth,43,38,50),x) for b in range(B) for q,x in (((0,104),(2,84)) if b%4!=3 else ((0,104),(2,92),(2.5,84),(3,94),(3.5,100)))],g=-1,rev=.34)); P.append(Part('snare',48,hit({'s':'X.xxx.x.X.xxxxxxX.xxx.x.XxxxX.x.'},7,vel=70)+roll(28,32,48,108)+hit({'s':'x.oox.o.x.ooooxo'},4,start=32,vel=60)+hit({'s':'X.xxx.x.X.xxxxxx'},3,start=48,vel=70)+roll(60,64,48,110),drums=True,g=1,pan=-.12,rev=.32)); P.append(Part('cymbals and drum',48,hit({'b':'X.......x.......'},B,vel=88)+[(t,1.8,57 if t%16==0 else 59,x) for t,x in ((0,108),(8,92),(16,100),(24,92),(32,84),(48,96),(56,92),(60,100))],drums=True,g=2,rev=.32))
    P.append(Part('bells',9,shift([n for n in bold if n[1]>.4],0,12,-22),g=2,pan=.3,rev=.5)); clash('win',m,cs)
    for p in P:
        if not p.drums: p.notes=[(a,d,n-4,x) for a,d,n,x in p.notes]
    return P,120,B,.5
# ================= lose: the same theme slowly, one horn over strings, and a hopeful end. Loops =================
LCH="Dm | Bbmaj7 | Gm | A7 | F | Bbm | F/C C7 | F | Dm | Bbmaj7 | Gm7 | Eb | F/C | Bbm6 | C7sus C7 | F"
LT=("D4:1.5 C4:.5 D4:1 F4:1 | A4:2.5 G4:.5 F4:1 | Bb4:1.5 A4:.5 G4:1 D4:1 | E4:3 C#4:1 | C5:1.5 Bb4:.5 A4:1 F4:1 | Db5:1.5 C5:.5 Bb4:1 F4:1 | A4:1.5 G4:.5 E4:1 G4:1 | F4:3 r:1 |"
    "D5:1.5 C5:.5 D5:1 F5:1 | A5:2.5 G5:.5 F5:1 | Bb5:1.5 A5:.5 G5:1 D5:1 | G5:1.5 F5:.5 Eb5:1 Bb4:1 | C5:1 F5:1 A5:2 | Db6:1.5 C6:.5 Bb5:1 F5:1 | G5:1.5 F5:.5 E5:1 G5:1 | F5:3 r:1")
def lose():
    cs=chords(LCH); v=voice(cs,57,n=3); m=mel(LT,vel=88,gate=.99); a=[n for n in m if n[0]<32]; b=[n for n in m if n[0]>=32]; P=[]
    P.append(Part('horn',60,a+shift(b,0,-12,-8),g=2,pan=-.15,rev=.55,swell=True,bright=4)); P.append(Part('violins',49,b,g=1,pan=-.3,rev=.5,swell=True,bright=4,vib=20)); P.append(Part('oboe',68,shift([n for n in b if n[0]>=48],0,0,-12)+[(29,.95,72,60),(30,.95,74,64),(31,.95,76,68)],g=-7,pan=.2,rev=.5,vib=16))
    P.append(Part('strings',49,[(s,d*1.02,n,72) for s,d,z in v for n in z],g=-2,rev=.5,width=1.4,swell=True,bright=3)); P.append(Part('cellos',42,[(s,d*.99,near(c.bass,40,36,50),82) for s,d,c in cs],g=-1,pan=.25,rev=.4,vib=14)); P.append(Part('basses',43,[(s,d*.97,near(c.bass,32,28,40),80) for s,d,c in cs],g=-1,pan=.3,rev=.3))
    P.append(Part('harp',46,[(s+i*.5,1.4,z[k%3]+12*(k//3),62+(8 if i==0 else 0)) for s,d,z in v for i,k in enumerate((0,1,2,3,4,3,2,1)) if i*.5<d],g=-1,pan=.35,rev=.44)); P.append(Part('timpani',47,[(t,1,near(at(cs,t).root,43,38,50),x) for t,x in ((0,56),(12,60),(28,64),(32,70),(44,62),(56,66),(60,72),(62,56),(63,60))],g=-3,rev=.44)); clash('lose',m,cs); return P,80,16,.5
# ================= short pieces =================
def J(s,v=100): return mel(s,check=False,vel=v)
def round_won():
    m=J("F5:.33 F5:.33 Bb5:.34 G5:.33 G5:.33 C6:.34 A5:.5 D6>:2.6"); ch=[(0,.95,(46,53,58,62)),(1,.95,(48,55,60,64)),(2.5,2.5,(50,57,62,66))]
    return [Part('trumpets',56,m,g=1,pan=.08,rev=.4,bright=2),Part('brass',61,m,g=-3,rev=.4),Part('horns',60,shift(m,0,-12),g=1,pan=-.25,rev=.45,bright=4),Part('low brass',57,[(a,d,n,104) for a,d,z in ch for n in z],g=-3,pan=.2,rev=.36),Part('tuba',58,[(a,d,z[0]-12,106) for a,d,z in ch],g=-3,rev=.2),Part('timpani',47,[(0,.4,46,104),(1,.4,48,106)]+trem(2,2.5,50,80,104)+[(2.5,.8,50,122)],g=0,rev=.36),Part('drums',48,roll(0,2.5,44,108)+[(2.5,1,36,118),(2.5,2,57,116),(0,.6,36,90)],drums=True,g=1.5,rev=.34),Part('strings',48,[(2+i*.0625,.1,n,80+i*4) for i,n in enumerate((69,71,73,74,76,78,79,81))]+[(2.5,2.4,n,104) for n in (74,78,81,86)],g=-2,pan=-.3,rev=.4,bright=4)],BPM,2,.5
def round_lost():
    m=J("A4:.5 Ab4:.5 G4:.5 F4:.5 D4>:2.4",92)
    return [Part('horns',60,m,g=2,pan=-.2,rev=.5,bright=3),Part('trombones',57,shift(m,0,-12),g=-1,pan=.2,rev=.4),Part('strings',44,[(0,2,n,84) for n in (50,53,57)]+[(2,2.3,n,96) for n in (50,53,57)],g=-2,rev=.5),Part('basses',43,[(0,1.9,31,90),(2,2.3,26,104)],g=0,rev=.3),Part('timpani',47,[(0,.6,43,84)]+trem(1.25,2,38,56,84)+[(2,1,38,108)],g=0,rev=.4),Part('drum',48,[(2,1.2,36,108)],drums=True,g=1,rev=.4)],108,2,.5
# joining: a warm little figure, one step higher for every player, over the menu tune in C
def join(k):
    a,b,c=((67,72,76),(72,76,79),(76,79,84),(79,84,88))[k]; n=[(0,.4,a,92),(.33,.4,b,98),(.66,1.8,c,108)]
    return [Part('vibes',11,n,g=0,rev=.34,bright=3),Part('marimba',12,shift(n,0,-12,0),g=2,pan=-.15,rev=.2),Part('flute',73,[(.66,1.1,c,84)],g=-8,rev=.4,vib=20),Part('uke',24,[(.66+i*.03,1.6,x,84) for i,x in enumerate((60,64,67,72))],bank=8,g=-2,pan=.25,rev=.24,bright=4),Part('shaker',0,[(0,.1,GM['s'],70),(.33,.1,GM['s'],78),(.66,.3,GM['L'],70)],drums=True,g=-3,pan=.3,rev=.2)],132,1,.5
# strikes in a row, in the style of the lounge: 1 = two in a row, 2 = three or more
def streak(k):
    e=2 if k==1 else 4; S='C5:.67 D#5:.33 E5:.67 G5:.33 ' if k==1 else 'C5:.67 D#5:.33 E5:.67 G5:.33 A5:.67 G5:.33 Bb5:.67 B5:.33 '; m=J(S+'C6>:2.6',100); C=(58,64,69,74) ; st=[(0,.3,(58,64,69,74)),(1.67,.25,(59,65,70,75))]+([(2,.3,(57,64,67,72)),(3.67,.25,(59,65,70,75))] if k==2 else [])+[(e,2.4,C)]
    P=[Part('trumpets',56,m,g=1,pan=.1,rev=.26),Part('sax',66,shift(m,0,-12,-4),g=-3,pan=-.2,rev=.24),Part('brass',61,[(a,d,n,104) for a,d,z in st for n in z],g=-3,pan=.15,rev=.26),Part('trombone',57,[(a,d,z[0]-12,100) for a,d,z in st],g=-4,pan=.25,rev=.24),Part('piano',0,[(a,d,n+12,92) for a,d,z in st for n in z],g=-5,pan=-.3,rev=.2,bright=3),Part('bass',32,[(q,.9,n,104) for q,n in zip(range(e),(36,40,43,45))]+[(e,2.2,36,112)],g=1,rev=.06),
       Part('kit',0,[(q+.0,.3,GM['r'],84) for q in range(e)]+[(q+.67,.2,GM['r'],70) for q in range(e)]+[(q+1,.2,GM['S'],96) for q in range(0,e,2)]+[(e-1+i/6,.1,(GM['H'],GM['M'],GM['l'],GM['F'],GM['S'],GM['S'])[i],88+i*5) for i in range(6)]+[(e,2.4,GM['Z'],116),(e,2,GM['Y'],98),(e,.3,GM['K'],116),(e+1.67,.2,GM['K'],96),(e+1.67,.2,GM['S'],104)],drums=True,g=0,rev=.2),Part('gliss',11,[(e+i*.08,.6,n,78) for i,n in enumerate((72,76,79,82,86,88))],g=-5,pan=.3,rev=.34,bright=3)]
    return P,148,3 if k==2 else 2,.5
