"""Tennis, bowling, swordplay and golf. The main tune (tune A) comes back in several of them."""
from eng import *; from menu import shift2,A_CH,A2
CM={0,2,4,5,7,9,11}
def rep(cs,n): 
    L=cs[-1][0]+cs[-1][1]; return [x for i in range(n) for x in shift2(cs,i*L)]
CR=lambda ts,v=70:[(t,.6,GM['Z'],v) for t in ts]
# ================= TENNIS (120) =================
T_CH="C9 | F9 | C9 | Am7 D9 | Dm7 | G13 | Em7 A7 | Dm7 G9sus"
def tennis_bed(cs,bars,full=True,fill=()):
    v=voice(cs,61); P=[]
    P.append(Part('bass',33,bass(cs,'funk'),g=-2,rev=.03,lp=3000))
    P.append(Part('clav',7,comp(v,'..x.X..x..x.X.x.',step=.25,vel=62,gate=.5),g=-9,pan=-.35,rev=.12,hp=220,bright=2))
    P.append(Part('muted guitar',28,[(t,.12,m,v0) for b in range(bars) for q,v0 in ((0,58),(.5,44),(.75,52),(1.5,56),(2,44),(2.75,54),(3.5,50)) for t in (b*4+q,) for m in at(cs,t).pcs and [near(at(cs,t).root,64,58,72),near(at(cs,t).fifth,68,60,76)]],g=-7,pan=.4,rev=.12,hp=200,bright=4))
    k=drum({'K':'x..x....x.x.....','S':'....X.......X..o','h':'x.xxx.xxx.xxx.o.'},bars,vel=76)+drum({'C':'....x.......x...','T':'x.x.x.x.x.x.x.x.'},bars,vel=60)
    P.append(Part('kit',8,k+list(fill),drums=True,g=-1,rev=.12,bright=1.5))
    P.append(Part('congas',0,drum({'G':'..x...x....x..x.','g':'x...o...x...o...','L':'.......x........'},bars,vel=66),drums=True,g=-3,pan=-.3,rev=.18))
    return P,v
def tennis_intro():
    cs=chords(T_CH); P,v=tennis_bed(cs,8,fill=[(28+q,.2,GM[k],vv) for q,k,vv in ((2,'H',86),(2.5,'M',84),(3,'F',92),(3.25,'S',70),(3.5,'S',84),(3.75,'S',96))]+CR((0,16)))
    m=mel("r:1 G4':.5 A4':.5 C5>:.5 E5':1 r:.5 | r:.5 F5:.5 Eb5':.5 C5:1 A4':.5 r:1 | r:1 G4':.5 A4':.5 C5>:.5 E5:.5 G5':.5 r:.5 | A5>:.5 G5':.5 E5:.5 C5':.5 D5:1 r:1 |"
          "r:.5 F5:.5 D5':.5 F5:1 A5':.5 r:1 | r:.5 B4:.5 D5':.5 F5:1 E5':.5 r:1 | G5>:.5 E5':.5 D5:.5 B4':.5 C#5:.5 E5':.5 G5:1 | F5:.5 A5':.5 D6>:1 C6':.5 G5:.5 r:1")
    P.append(Part('piano',0,m+[(a,d,n-12,vv-14) for a,d,n,vv in m],g=-1.5,pan=.05,rev=.16,bright=5))
    P.append(Part('brass',61,[(t,.22,n,84) for t,ns in ((0,(60,64,70)),(1.5,(60,64,70)),(8,(60,64,70)),(9.5,(60,64,70)),(24,(62,67,71)),(25.5,(61,67,69)),(28,(65,69,72)),(29.5,(65,69,72)),(30,(65,67,74))) for n in ns],g=-8,pan=-.12,rev=.24))
    return P,120,8,.5
def tennis_change():
    cs=chords(T_CH+' | '+"Fmaj9 | Em7 | Dm9 | Cmaj9 | Fmaj9 | Em7 A7 | Dm9 | G13"); P,v=tennis_bed(cs,16,fill=[(60+q,.2,GM[k],vv) for q,k,vv in ((2,'H',80),(2.5,'M',80),(3,'F',88),(3.5,'S',80))]+CR((0,32),64))
    m=mel("r:.5 G5:.5 E5':.5 G5:.5 A5:1 G5':.5 r:.5 | r:.5 A5:.5 F5':.5 A5:.5 C6>:1 A5':.5 r:.5 | r:.5 G5:.5 E5':.5 G5:.5 A5:.5 G5:.5 E5':.5 D5':.5 | C5:.5 E5':.5 A5:1 F#5:1.5 r:.5 |"
          "r:.5 A5:.5 F5':.5 D5:.5 F5:1 A5':.5 r:.5 | r:.5 B5:.5 A5':.5 F5:.5 E5:1 D5':.5 r:.5 | E5:.5 G5':.5 B5>:1 A5:.5 G5':.5 E5:1 | F5:1 A5:1 G5:1.5 r:.5",vel=84)
    n=mel("A5:2.5 G5:.5 F5:1 | G5:2.5 E5:.5 D5:1 | F5:2.5 E5:.5 D5:1 | E5:3 r:1 | A5:2.5 G5:.5 A5:1 | B5:2 A5:1 G5:1 | F5:1 A5:1 C6>:1 A5:1 | A5:1 B5:1 r:2",32,vel=84)
    P.append(Part('vibes',11,m,g=-1.5,pan=.12,rev=.24,bright=2)); P.append(Part('flute',73,n,g=-5,rev=.32,vib=24,swell=True,hp=250,bright=2))
    P.append(Part('marimba',12,mel("r:4 | r:4 | r:4 | r:2.5 A5':.5 F#5':.5 D5':.5 | r:4 | r:4 | r:4 | r:2.5 G5':.5 F5':.5 D5':.5",0,vel=70)+[(32+b*4+q,.3,near(at(cs,32+b*4+q).pcs[i%len(at(cs,32+b*4+q).pcs)],67,60,79),62) for b in range(8) for i,q in enumerate((0,.5,1,1.5,2,2.5,3,3.5))],g=-4,pan=.4,rev=.2,bright=3))
    P.append(Part('strings',48,[(s,d*.98,m+12 if m<60 else m,48) for s,d,z in v if s>=32 for m in z],g=-11,rev=.4,hp=240,width=1.3)); clash('tennis change',m+n,cs); return P,120,16,.5
def tennis_deuce():
    # held breath, then a lift
    cs=chords("Am7 | F9 | Dm7 | E7"); P=[]
    P.append(Part('bass',33,bass(cs,'pulse',vel=80),g=-3,rev=.04,lp=2600))
    P.append(Part('pizz',45,[(b*4+q,.25,m,66+4*b) for b in range(4) for q in (.5,1.5,2.5,3.5) for m in voice(cs,62)[b][2]],g=-3,pan=.2,rev=.26,bright=3))
    m=mel("E5':.5 E5':.5 r:.5 C5:.5 E5:1 r:1 | F5':.5 F5':.5 r:.5 C5:.5 Eb5:1 r:1 | F5':.5 F5':.5 r:.5 D5:.5 A5>:1 r:1 | G#5:.5 B5:.5 D6:.5 E6>:1.5 r:1")
    P.append(Part('xylo',13,m,g=-3,pan=-.1,rev=.24,bright=2)); P.append(Part('clarinet',71,shift(m,0,-12,-6),g=-6,rev=.26))
    P.append(Part('kit',8,drum({'k':'x...x...x...x...','R':'..x...x...x...x.','h':'xoxoxoxoxoxoxoxo'},3,vel=66)+drum({'S':'x.x.x.x.xxxxxxxx'},1,start=12,vel=70)+[(15.0,.5,GM['Z'],80)],drums=True,g=-1.5,rev=.14)); return P,120,4,.5
def tennis_point():
    # game point: climbs and stops, ready for the serve
    cs=chords("Dm9 | Em7 | Fmaj9 | G9sus"); P=[]
    P.append(Part('bass',33,bass(cs,'pulse',vel=88),g=-2,rev=.04,lp=2800))
    P.append(Part('strings',48,[(s,3.9 if s<12 else 3,m+12 if m<62 else m,58+int(s)) for s,d,z in voice(cs,66) for m in z],g=-7,rev=.34,hp=220,swell=True,width=1.3))
    m=mel("A4:.5 D5:.5 F5:.5 A5':.5 r:.5 F5:.5 A5:1 | B4:.5 E5:.5 G5:.5 B5':.5 r:.5 G5:.5 B5:1 | C5:.5 F5:.5 A5:.5 C6':.5 r:.5 A5:.5 C6:1 | D5:.5 G5:.5 C6:.5 D6>:1.5 r:1",vel=90)
    P.append(Part('piano',0,m+shift(m,0,12,-14),g=-1.5,rev=.18,bright=5)); P.append(Part('brass',61,[(12+q,l,n,92) for q,l in ((0,.25),(.5,.25),(1.5,1.3)) for n in (62,67,72)],g=-6,rev=.24))
    P.append(Part('kit',8,drum({'K':'x...x...x...x...','C':'....x.......x...','h':'x.x.x.x.x.x.x.x.'},3,vel=76)+drum({'S':'x.x.x.xxx.......','K':'x...x...x.......'},1,start=12,vel=82)+[(14,.6,GM['Z'],88)],drums=True,g=-.5,rev=.14)); return P,120,4,.5
W_CH="C6 | C6 | F9 | F#dim7 | C6/G | A7 | Dm7 G13 | C6"
def swing_bed(cs,bars,quiet=False):
    v=voice(cs,60); P=[Part('upright',32,bass(cs,'walk',vel=88),g=-1.5,rev=.04,lp=2600),Part('comp piano',0,comp(v,'..x...X.'+'x..x....',vel=60,gate=.45),g=-5,pan=.3,rev=.16,bright=4)]
    if quiet: P.append(Part('kit',40,drum({'r':'x...x.x.x...x.x.','p':'....x.......x...','n':'x...o...x...o...'},bars,vel=64),drums=True,g=1,rev=.16,bright=2))
    else: P.append(Part('kit',32,drum({'r':'x...x.x.x...x.x.','p':'....x.......x...','S':'......o.....x..o','k':'x...x...x...x...'},bars,vel=74)+CR((0,32,64),70),drums=True,g=0,rev=.14,bright=2))
    return P,v
def tennis_win():
    # swinging band with the main tune's opening shape
    cs=chords(W_CH+' | '+W_CH.replace('Dm7 G13 | C6','Dm7 G13 | C6')); cs=cs+shift2(chords("Fmaj7 | F#dim7 | C6/G | A7 | D9 | D9 | G13 | G13"),64); P,v=swing_bed(cs,24)
    m=mel("G4:.5 C5:.5 E5':1 r:.5 D5:.5 E5':1 | r:.5 C5:.5 A4:.5 C5:.5 G5>:1.5 r:.5 | A4:.5 C5:.5 F5':1 r:.5 Eb5:.5 F5':1 | r:.5 C5:.5 A4:.5 C5:.5 A5>:1.5 r:.5 |"
          "G5:1 E5:.5 C5':.5 r:.5 E5:.5 G5:1 | A5:.5 G5:.5 E5:.5 C#5':.5 r:.5 E5:.5 A5:1 | F5:.5 D5:.5 A4:.5 D5':.5 B4:.5 D5:.5 F5:1 | E5:.5 C5':.5 r:.5 G5>:1.5 r:1",vel=92)
    b=mel("A5:2 C6:1 A5:1 | A5:1.5 F#5:.5 D#5:1 F#5:1 | G5:2 E5:1 G5:1 | A5:1.5 G5:.5 E5:1 C#5:1 | D5':.5 F#5':.5 A5:1 C6':.5 A5':.5 F#5:1 | E5':.5 F#5':.5 A5:1 C6>:2 | B5>:1.5 A5:.5 F5:1 D5:1 | G5:.5 F5:.5 D5:.5 B4:.5 G4:2",64,vel=92)
    m2=shift(m,32); mm=m+m2+b
    P.append(Part('trumpet',56,m2+b,g=-6,pan=.08,rev=.26,swell=True)); P.append(Part('alto',65,under(m2+b,cs,CM,vel=-8),g=-8,pan=-.15,rev=.24)); P.append(Part('trombone',57,under(m2+b,cs,CM,lo=7,hi=14,vel=-12),g=-10,pan=.2,rev=.24))
    P.append(Part('lead piano',0,m+shift(m,0,12,-10),g=-1.5,pan=-.05,rev=.18,bright=5)); P.append(Part('claps',0,drum({'C':'....x.......x...'},24,vel=66),drums=True,g=-3,rev=.24)); clash('win',mm,cs); return P,160,24,.64
def tennis_lose():
    cs=chords("C6 | C6 | Fm6 | Fm6 | Em7 | Ebdim7 | Dm7 | G7#5"+" | "+"C6 | C7 | Fmaj7 | Fm6 | Em7 A7 | Dm7 G7 | C6 | G7#5"); P,v=swing_bed(cs,16,True)
    m=mel("G5:1 E5:.5 C5:1.5 r:1 | r:1 E5:.5 D5:.5 C5:.5 A4:1.5 | Ab5:1 F5:.5 D5:1.5 r:1 | r:1 F5:.5 D5:.5 C5:.5 Ab4:1.5 | B4:.5 D5:.5 G5:1.5 E5:1.5 | Gb5:1 Eb5:.5 C5:1.5 A4:1 | F5:1.5 E5:.5 D5:1 C5:1 | B4:1.5 Eb5:2 r:.5 |"
          "G5:1 E5:.5 C5:1.5 r:1 | r:1 E5:.5 G5:.5 Bb5:.5 G5:1.5 | A5:1.5 G5:.5 E5:1 C5:1 | Ab5:1.5 F5:.5 D5:1 C5:1 | B4:.5 D5:.5 G5:1 E5:.5 C#5:.5 A4:1 | F5:1 D5:.5 B4:1.5 r:1 | C5:.5 E5:.5 A4:.5 C5:1.5 r:1 | r:4",vel=80)
    P.append(Part('clarinet',71,m,g=-3,rev=.3,vib=14,swell=True,bright=2)); P.append(Part('muted trumpet',59,mel("r:3 G5':.5 G5':.5 | r:4 | r:3 Ab5':.5 Ab5':.5 | r:4 | r:4 | r:4 | r:4 | r:3 Eb5':.5 D5':.5 | r:3 G5':.5 G5':.5 | r:4 | r:4 | r:4 | r:4 | r:4 | r:2.5 G4':.5 A4':.5 C5':.5 | r:4",vel=74),g=-9,pan=.35,rev=.3)); clash('lose',m,cs); return P,138,16,.64
# ================= BOWLING (88 swing) =================
BL_A="Fmaj9 | D7b9 | Gm9 | C13 | Am7 D7b9 | Gm9 C13 | Fmaj9 Dm7 | Gm7 C13"
BL_A2="Fmaj9 | D7b9 | Gm9 | C13 | Am7 D7b9 | Gm9 C13 | F69 Bb9 | F69"
BL_B="Cm9 | F13 | Bbmaj9 | Bbmaj9 | Bbm7 | Eb9 | Am7 D7b9 | Gm7 C13"
FM={5,7,9,10,0,2,4}
def bowl():
    cs=chords(BL_A)+shift2(chords(BL_A2),32)+shift2(chords(BL_B),64)+shift2(chords(BL_A2),96); v=voice(cs,59)
    a=mel("r:.5 C5:.5 F5:.5 A5>:1.5 G5:.5 E5:.5 | F#5:.5 Eb5:1.5 r:.5 A4:.5 C5:.5 Eb5:.5 | D5:1.5 F5:.5 A5:1 r:.5 F5:.5 | E5:.5 D5:.5 A4:2 r:1 |"
          "r:.5 G5:.5 E5':.5 C5:.5 F#5:1 Eb5:1 | D5:.5 F5:.5 Bb4':.5 D5:.5 E5:1 A4:1 | C5:.5 A4:.5 C5:.5 E5:1.5 r:1 | r:4",vel=78)
    a2=mel("r:.5 C5:.5 F5:.5 A5>:1.5 G5:.5 E5:.5 | F#5:.5 Eb5:1.5 r:.5 A4:.5 C5:.5 Eb5:.5 | D5:1.5 F5:.5 A5:1 Bb5:.5 A5:.5 | A5:.5 E5:.5 D5:2 r:1 |"
          "r:.5 C6>:.5 A5':.5 G5:.5 F#5:.5 A5:.5 Eb5:1 | D5:.5 F5:.5 A5:.5 G5:.5 E5:.5 D5:.5 A4:1 | C5:.5 D5:.5 F5:1 D5:.5 Ab4:.5 C5:1 | F5:2 r:2",32,vel=80)
    b=mel("G5:2.5 Eb5:.5 D5:1 | A5:1.5 G5:.5 D5:2 | F5:1.5 D5:.5 A5:2 | r:1 F5:.5 G5:.5 A5:.5 C6:1.5 | Db6:1.5 Bb5:.5 Ab5:1 F5:1 | G5:1.5 F5:.5 Db5:1 Bb4:1 | E5:1 G5:1 F#5:1 Eb5:1 | D5:1 F5:1 A5:1.5 r:.5",64,vel=78)
    a3=shift(a2,64,0,4); lead=a+a2+a3; P=[]
    P.append(Part('piano',0,lead+[(s+.02,d*.9,m-12,v0-24) for s,d,m,v0 in lead if d>=1]+shift(comp([x for x in v if x[0]<64],'...x..x.',vel=48,gate=.8),0),g=0,pan=-.1,rev=.24,bright=3))
    P.append(Part('vibes',11,b+mel("r:4 | r:4 | r:4 | r:2.5 C6:.5 A5:.5 E5:.5 | r:4 | r:4 | r:4 | r:1 F5:.5 G5:.5 A5:.5 C6:1.5",0,vel=60)+shift(comp([(s-96,d,n) for s,d,n in v if s>=96],'x-------',vel=48,gate=.9),96),g=-3.5,pan=.28,rev=.3,bright=2))
    P.append(Part('jazz guitar',26,shift(comp([(s-64,d,n) for s,d,n in v if s>=64],'x..x....',vel=58,gate=.7),64),g=-5,pan=-.4,rev=.2,bright=3))
    P.append(Part('upright',32,bass([x for x in cs if x[0]<64],'two',vel=84)+shift(bass([(s-64,d,c) for s,d,c in cs if s>=64],'walk',vel=84),64),g=-1.5,rev=.06,lp=2600))
    k=drum({'n':'x...x...x...x...','p':'....x.......x...'},32,vel=62)+drum({'r':'x...x.x.x...x.x.'},32,vel=56)+drum({'S':'......o.......o.'},32,vel=54)+[(t,1,GM['Z'],44) for t in (32,64,96)]
    P.append(Part('brushes',40,k,drums=True,g=3,rev=.2,bright=3)); clash('bowl',lead+b,cs); return P,88,32,.64
def bowl_results():
    cs=chords(A_CH.split(' | ')[0]+' | '+"Am7 | Dm9 | G13 | Em7 | A7 | Dm9 | G13 | Cmaj9 | Gm7 C7 | Fmaj9 | Bb9 | Em7 | A7 | Dm9 G13 | C69"); P,v=swing_bed(cs,16,True)
    m=mel("G4:.5 C5:.5 E5:1.5 D5:.5 E5':1 | r:.5 C5:.5 A4:.5 C5:.5 E5:2 | F5:1.5 E5:.5 D5:.5 A4':.5 C5:1 | B4:.5 D5:.5 E5:2 r:1 | E5:.5 G5:.5 B5>:1.5 A5:.5 G5':1 | r:.5 E5:.5 C#5:.5 E5:.5 G5:2 | F5:1 A5:1 G5:.5 F5:.5 D5:1 | E5:1 A5:2 r:1",vel=84)+mel(A2,32,vel=86)
    P.append(Part('vibes',11,m,g=-1.5,pan=.1,rev=.26,bright=2)); P.append(Part('lead piano',0,[(a,d,n-12,vv-18) for a,d,n,vv in m if a>=32],g=-4,pan=-.1,rev=.2,bright=3)); clash('bowl results',m,cs); return P,126,16,.62
def jingle(nts,bpm=132,extra=(),swing=.5): return list(nts)+list(extra),bpm,max(2,int(np.ceil(max(n[0]+n[1] for p in nts for n in p.notes)/4))),swing
def spare():
    m=mel("A4:.33 C5:.33 F5:.34 A5>:1 G5':.5 A5>:1.5",check=False,vel=90); return jingle([Part('vibes',11,m,g=0,rev=.3,bright=2),Part('piano',0,[(t,.4,n,78) for t,ns in ((1,(53,57,62,67)),(2.5,(53,57,60,64))) for n in ns]+[(2.5,1.4,41,80)],g=-1,rev=.2,bright=3),Part('kit',32,[(1,.2,GM['p'],70),(2.5,.6,GM['Z'],70),(2.5,.2,GM['K'],84)],drums=True,g=-1,rev=.2)],bpm=126)
def strike():
    m=mel("C5:.33 F5:.33 A5:.34 C6>:.67 A5:.33 C6:.67 D6:.33 F6>:2",check=False,vel=98)
    return jingle([Part('trumpet',56,shift(m,0,-12),g=-4,rev=.28),Part('alto',65,shift(under(m,chords('F69 | F69'),FM),0,-12),g=-7,rev=.26),Part('vibes',11,m,g=-3,rev=.3,bright=2),Part('piano',0,[(t,l,n,88) for t,l,ns in ((1,.4,(53,57,62,67)),(2,.4,(55,58,62,65)),(3,2,(53,57,62,67,72))) for n in ns]+[(3,2,29,92),(3,2,41,92)],g=-1,rev=.2,bright=4),Part('kit',32,[(.0,.2,GM['S'],60),(.33,.2,GM['S'],70),(.67,.2,GM['S'],84),(1,.2,GM['K'],92),(1,.4,GM['Z'],84),(2,.2,GM['S'],88),(2.67,.2,GM['S'],84),(3,.2,GM['K'],100),(3,1,GM['Z'],100)],drums=True,g=-.5,rev=.2)],bpm=132)
# ================= SWORDPLAY (120) : four layers =================
S_CH="Am | Am | F | G | Am | Am | F E7 | Am | Dm | Am | Bm7b5 | E7 | Am | F | Dm E7 | Am"
AM={9,11,0,2,4,5,7,8}
def sword():
    cs=chords(S_CH); v=voice(cs,64,n=3); P=[]
    # 1 ready: plucked bass, woodblocks, soft drum
    P.append(Part('pizz bass',45,[(b*4+q,.35,near((at(cs,b*4+q).root if i%2==0 else at(cs,b*4+q).fifth),45,40,55),84) for b in range(16) for i,q in enumerate((0,1.5,2,3.5))],g=2,rev=.18,layer='1'))
    P.append(Part('upright',32,[(b*4+q,.5,near((at(cs,b*4+q).root if i==0 else at(cs,b*4+q).fifth),36,29,43),84) for b in range(16) for i,q in enumerate((0,2))],g=-3,rev=.05,lp=2200,layer='1'))
    P.append(Part('woodblocks',0,drum({'W':'x..x..x...x.x...','w':'..o...o.x......x'},16,vel=70),drums=True,g=-1.5,pan=.25,rev=.24,layer='1'))
    P.append(Part('low drum',116,[(b*4+q,.5,43 if q else 40,v0) for b in range(16) for q,v0 in ((0,86),(2.5,70),(3,76))],g=-5,rev=.24,layer='1'))
    # 2 exchange: bouncing plucks and shakers
    ar=[(b*4+i*.5,.22,z[[0,1,2,1,0,2,1,2][i]%len(z)]+(12 if i in(2,5,7) else 0),72+(8 if i in(0,3,6) else 0)) for b in range(16) for i in range(8) for z in [[n for s,d,n in v if s-1e-6<=b*4+i*.5<s+d-1e-6][0]]]
    P.append(Part('marimba',12,ar,g=0,pan=-.3,rev=.2,bright=3,layer='2')); P.append(Part('pizz high',45,[(b*4+q,.2,m+12 if m<66 else m,64) for b in range(16) for q in (.5,1.5,2.5,3.5) for m in [n for s,d,n in v if s-1e-6<=b*4+q<s+d-1e-6][0]],g=-4,pan=.3,rev=.26,bright=3,layer='2'))
    P.append(Part('shaker',0,drum({'s':'xoxoXoxoxoxoXoxo','T':'....x.......x...'},16,vel=62),drums=True,g=-1.5,pan=.3,rev=.18,layer='2'))
    # 3 tune
    m=mel("E5':.5 A5':.5 r:.5 E5:.5 C6>:1 B5':.5 A5':.5 | r:.5 E5:.5 A5':.5 B5':.5 C6:.5 B5':.5 A5:1 | A5':.5 C6':.5 r:.5 A5:.5 F6>:1 E6':.5 C6':.5 | D6:.5 B5':.5 G5':.5 B5':.5 D6:1 r:1 |"
          "E5':.5 A5':.5 r:.5 E5:.5 C6>:1 B5':.5 A5':.5 | r:.5 C6:.5 B5':.5 A5':.5 E6:.5 C6':.5 A5:1 | F5:.5 A5':.5 C6:1 B5:.5 G#5':.5 E5:1 | A5:.5 E5':.5 A5>:1 r:2 |"
          "F6:1 E6':.5 D6':.5 A5:1 D6:1 | E6:1 C6':.5 A5':.5 E5:1 A5:1 | D6:1 B5':.5 F5':.5 B5:1 D6:1 | E6:.5 D6':.5 B5:.5 G#5':.5 B5:1 r:1 |"
          "E5':.5 A5':.5 r:.5 E5:.5 C6>:1 B5':.5 A5':.5 | r:.5 C6:.5 A5':.5 F5':.5 A5:.5 C6':.5 F6:1 | F6:.5 D6':.5 A5:1 G#5:.5 B5':.5 E6:1 | A5':.5 E6':.5 A6>:1 r:2",vel=88)
    P.append(Part('piccolo',72,m,g=-6,pan=.05,rev=.3,hp=350,layer='3')); P.append(Part('xylophone',13,shift(m,0,0,-4),g=-4,pan=-.05,rev=.24,bright=2,layer='3')); P.append(Part('clarinet',71,shift(m,0,-12,-8),g=-6,pan=.15,rev=.26,layer='3'))
    P.append(Part('kit',8,drum({'K':'x.....x.x.....x.','S':'....x..o....x..o','h':'x.x.x.x.x.x.x.x.'},15,vel=74)+drum({'K':'x.....x.x.......','S':'....x...x.xxXxXx'},1,start=60,vel=74)+CR((0,32),66),drums=True,g=-1,rev=.14,layer='3'))
    # 4 at the edge
    P.append(Part('tremolo strings',44,[(s,d*.98,m+12 if m<66 else m,70) for s,d,z in v for m in z],g=-7,rev=.32,hp=260,swell=True,width=1.4,layer='4'))
    P.append(Part('snare rush',48,drum({'S':'XooxooxoXooxxoxo'},16,vel=66),drums=True,g=-1.5,pan=-.12,rev=.22,layer='4'))
    P.append(Part('brass',61,[(s+q,l,m,88) for s,d,z in v for q,l in (((0,.25),(1.5,.25)) if d>=4 else ((0,.25),)) for m in z],g=-7,pan=.1,rev=.26,layer='4'))
    P.append(Part('timpani',47,[(b*4+q,.4,near(at(cs,b*4+q).root,43,38,50),v0) for b in range(16) for q,v0 in ((0,96),(.5,74),(2,86),(3.5,80))],g=-4,rev=.26,layer='4'))
    clash('sword',m,cs); return P,120,16,.5
def sword_ready():
    m=mel("E5':.5 E5':.5 A5':.5 B5':.5 C6>:.5 r:.5 E6>:1.5",check=False,vel=94)
    return jingle([Part('xylophone',13,m,g=-1.5,rev=.24,bright=2),Part('piccolo',72,m,g=-6,rev=.3),Part('pizz',45,shift(m,0,-24,-4)+[(3,.4,57,96),(3,.4,64,96)],g=1,rev=.24),Part('drums',48,[(q,.2,GM['S'],v) for q,v in ((0,70),(.5,70),(1,78),(1.5,84),(1.75,70),(2,92),(3,104))]+[(3,.8,GM['Z'],84),(2,.2,GM['K'],96),(3,.2,GM['K'],104)],drums=True,g=-1,rev=.22)],bpm=120)
def sword_win():
    cs=chords("A6 | F#m7 | Bm7 | E9 | C#m7 | F#7 | Bm7 E9 | A6 | Dmaj7 | D#dim7 | A6/E | F#7 | B9 | E9 | A6 | E9sus"); v=voice(cs,62); AMj={9,11,1,2,4,6,8}; P=[]
    m=mel("E5':.5 A5':.5 C#6>:1 B5':.5 C#6:1 A5':.5 | r:.5 F#5:.5 A5':.5 B5':.5 r:.5 A5:.5 F#5:1 | D5:.5 F#5':.5 B5:1 A5':.5 B5:1 F#5':.5 | G#5:.5 B5':.5 F#6:1 E6:.5 D6':.5 B5:1 | C#6:1 B5':.5 G#5':.5 E5:1 G#5:1 | A#5:.5 C#6':.5 E6:1 D6':.5 C#6':.5 A#5:1 | B5:.5 D6':.5 F#5:1 G#5:.5 B5':.5 D6:1 | C#6:.5 E6':.5 A5>:1.5 r:1.5 |"
          "F#6:1.5 E6:.5 D6:1 A5:1 | F#6:1.5 D#6:.5 C6:1 A5:1 | E6:1.5 C#6:.5 A5:1 C#6:1 | A#5:.5 C#6':.5 E6:1 C#6':.5 A#5':.5 F#5:1 | D#6:1 C#6':.5 A5':.5 F#5:1 A5:1 | B5:.5 D6':.5 F#6:1 E6':.5 D6':.5 B5:1 | A5':.5 C#6':.5 E6':.5 A6>:1.5 r:1 | r:4",vel=88)
    P.append(Part('piccolo',72,m,g=-6,rev=.3,hp=350)); P.append(Part('piano',0,shift(m,0,-12,0),g=-2,pan=-.05,rev=.18,bright=4)); P.append(Part('marimba',12,comp(v,'x.x.x.x.',vel=62,gate=.4),g=-3,pan=.35,rev=.2,bright=3)); P.append(Part('uke',24,strum(uke(cs),'D-DU-UDU',vel=72),bank=8,g=-4,pan=-.38,rev=.16,hp=200,bright=6))
    P.append(Part('bass',33,bass(cs,'pop'),g=-2,rev=.04,lp=2600)); P.append(Part('kit',8,drum({'K':'x.....x.x.....x.','S':'....x.......x..o','h':'x.x.x.x.x.x.x.xx','C':'....x.......x...'},16,vel=74)+CR((0,32),70),drums=True,g=-1,rev=.14)); P.append(Part('brass',61,[(s,.3,mm,78) for s,d,z in v for mm in z],g=-10,rev=.26)); clash('sword win',m,cs); return P,120,16,.5
def sword_lose():
    cs=chords("Am | F | Dm | E7 | Am C7 | F | Dm E7 | Am"); v=voice(cs,60,n=3); P=[]
    m=mel("E5:.5 A5:1 E5:.5 C5:1 r:1 | F5:.5 A5:1 F5:.5 C5:1 r:1 | D5:.5 F5:1 A5:.5 F5:1 D5:1 | E5:1 G#4:.5 B4:.5 E5:1 r:1 | C5:.5 E5:.5 A5:1 G5:.5 E5:.5 Bb4:1 | A4:.5 C5:.5 F5:1.5 E5:.5 C5:1 | D5:.5 F5:.5 A5:1 G#5:.5 E5:.5 B4:1 | C5:.5 B4:.5 A4:1.5 r:1.5",vel=80)
    P.append(Part('clarinet',71,m,g=-3,rev=.3,vib=12,swell=True)); P.append(Part('bassoon',70,[(b*4+q,.4,near(at(cs,b*4+q).root if q in(0,2) else at(cs,b*4+q).fifth,45,38,52),78) for b in range(8) for q in (0,1,2,3)],g=-3,rev=.22)); P.append(Part('pizz',45,comp(v,'..x...x.',vel=64,gate=.4),g=0,pan=.3,rev=.26,bright=3)); P.append(Part('woodblocks',0,drum({'W':'x.....x.x.......','w':'....x.......x...','s':'x.x.x.x.x.x.x.x.'},8,vel=58),drums=True,g=-1,pan=-.2,rev=.22)); clash('sword lose',m,cs); return P,100,8,.56
# ================= GOLF (128) =================
G_CH="Dmaj9 | A/C# | Bm9 | F#m7 | Gmaj9 | D/F# | Em9 | A9sus A13 | Dmaj9 | Am7 D9 | Gmaj9 | C9 | F#m7 | B7 | Em9 A13 | D69"
DM={2,4,6,7,9,11,1}
def golf_bed(cs,bars,light):
    v=voice(cs,60); P=[Part('nylon',24,[(b*4+i*.5,1.2,z[k%len(z)]+(12 if k>=len(z) else 0),64+(8 if i in(0,3,6) else 0)) for b in range(bars) for i,k in enumerate((0,2,1,3,2,1,3,2)) for z in [[n for s,d,n in v if s-1e-6<=b*4+i*.5<s+d-1e-6][0]]],g=-3,pan=-.35,rev=.2,bright=5,hp=140)]
    P.append(Part('strings',49,[(s,d*.99,m+12 if m<60 else m,54) for s,d,z in v for m in z],g=-10,rev=.42,hp=240,width=1.4)); P.append(Part('epiano',4,comp(v,'x-------',vel=56,gate=.96),g=-5,pan=.3,rev=.24,bright=5,hp=150))
    P.append(Part('bass',35,bass(cs,'bossa',vel=84),g=-2.5,rev=.05,lp=2400)); P.append(Part('kit',32,drum({'K':'x.....x.x.....x.','R':'....x.......x...' if not light else '....o.......o...','h':'x.o.x.o.x.o.x.o.'},bars,vel=66)+CR([t for t in (0,32,64) if t<bars*4],52),drums=True,g=0,rev=.16,bright=2)); P.append(Part('hand percussion',0,drum({'s':'xoxxxoxxxoxxxoxx'},bars,vel=56)+drum({'O':'x...............|................'},bars,vel=48)+drum({'G':'......x.......x.','L':'...........x....'},bars,vel=54),drums=True,g=-2,pan=.25,rev=.22)); return P,v
def golf_intro():
    cs=chords(G_CH); P,v=golf_bed(cs,16,True)
    m=mel("F#5:2.5 E5:.5 D5:1 | E5:2 r:.5 A4:.5 C#5:.5 E5:.5 | D5:2.5 C#5:.5 D5:1 | A4:3 r:1 | B4:1.5 D5:.5 F#5:1 A5:1 | A5:1.5 F#5:.5 D5:2 | G5:1.5 F#5:.5 E5:1 B4:1 | D5:1 E5:1 F#5:1 r:1 |"
          "F#5:2.5 E5:.5 D5:1 | E5:1.5 C5:.5 E5:1 F#5:1 | B5>:2.5 A5:.5 F#5:1 | G5:1.5 E5:.5 D5:2 | A5:2 E5:1 C#5:1 | D#5:1 F#5:1 A5:1 F#5:1 | G5:1.5 E5:.5 F#5:1 C#5:1 | D5:2.5 r:1.5",vel=82)
    P.append(Part('flute',73,m,g=-4,rev=.36,vib=24,swell=True,hp=250,bright=2)); P.append(Part('vibes',11,[n for n in shift(m,0,0,-18)]+mel("r:4 | r:4 | r:4 | r:1 C#5:.5 E5:.5 A5:.5 C#6:1.5 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:1.5 A5:.5 B5:.5 D6:1.5",vel=62),g=-5,pan=.2,rev=.32)); P.append(Part('horn',60,under([n for n in m if n[0]>=32],cs,DM,lo=5,hi=12,vel=-20),g=-11,pan=-.15,rev=.36)); clash('golf intro',m,cs); return P,128,16,.5
def golf_results():
    # the main tune, relaxed, in D
    R=" | ".join(['Dmaj9','D69','Gmaj9','G69','F#m7','B7','Em9','A13','Dmaj9','Am7 D7','Gmaj9','C9','F#m7','B7','Em9 A13','D69']); cs=chords(R)+shift2(chords("Gmaj9 | A/G | F#m7 | Bm7 | Em9 | F#7 | Bm7 E9 | A9sus A13"),64); P,v=golf_bed(cs,24,False)
    from menu import A1,AB
    m=mel(A1,vel=84)+mel(A2,32,vel=88); m=[(a,d,n+2-12 if False else n+2,vv) for a,d,n,vv in m]; b=[(a,d,n+2,vv) for a,d,n,vv in mel(AB,64,vel=84)]
    P.append(Part('piano',0,[n for n in m if n[0]<32]+[(a,d,n-12,vv-12) for a,d,n,vv in m if a>=32],g=-1.5,pan=-.05,rev=.24,bright=4)); P.append(Part('flute',73,[n for n in m if n[0]>=32]+b,g=-5,rev=.34,vib=24,swell=True,hp=250,bright=2)); P.append(Part('vibes',11,under([n for n in m if n[0]>=32]+b,cs,DM,vel=-20),g=-6,pan=.25,rev=.3)); clash('golf results',m+b,cs); return P,130,24,.5
def gj(notes,ch,bpm=132,big=0,low=None,sad=False):
    end=max(a for a,d,m,v in notes); P=[Part('vibes',11,notes,g=-1,rev=.32,bright=2)]
    P.append(Part('flute' if not sad else 'bassoon',73 if not sad else 70,shift(notes,0,0 if not sad else -24,-6),g=-7 if not sad else -3,rev=.34))
    if ch: P.append(Part('nylon',24,[(end+i*.03,2,n,82) for i,n in enumerate(ch)],g=-1,pan=-.2,rev=.26,bright=4)); P.append(Part('strings',48,[(end,1.8,n+12,60+big*8) for n in ch[1:]],g=-9,rev=.4,hp=220))
    if big: P.append(Part('bells',9,shift(notes,0,12,-18),g=-6,pan=.25,rev=.4)); P.append(Part('cymbal',48,[(end,1.6,GM['Z'],58+12*big),(end,.2,GM['K'],70+10*big)],drums=True,g=-3,rev=.3))
    if big>1: P.append(Part('brass',61,[(a,d,n-12,v) for a,d,n,v in notes]+[(end,1.8,n+12,86) for n in ch[1:]],g=-8,rev=.3)); P.append(Part('roll',48,[(k*.125,.1,GM['S'],int(44+44*k*.125/end)) for k in range(int(end/.125))],drums=True,g=-4,rev=.26))
    return jingle(P,bpm=bpm)
J=lambda s,v=92: mel(s,check=False,vel=v)
JIN={'golf_par':lambda:gj(J("F#5:.5 A5:.5 D6>:1.5"),(50,57,62,66,69)),'golf_birdie':lambda:gj(J("A5:.33 B5:.33 D6:.34 F#6>:1.8"),(50,57,64,66,69),big=1),'golf_eagle':lambda:gj(J("D5:.33 F#5:.33 A5:.34 B5:.33 D6:.33 F#6:.34 A6>:2",96),(50,57,64,66,69),big=2),
 'golf_albatross':lambda:gj(J("G5:.5 B5:.5 D6:.5 A5:.5 C#6:.5 E6:.5 F#6>:.5 D6:.5 A6>:2.2",98),(50,57,64,66,69),bpm=144,big=2),'golf_hole_in_one':lambda:gj(J("D6:.5 D6:.25 D6:.25 F#6:.5 E6:.5 G6:.5 F#6:.5 E6:.25 F#6:.25 G6:.5 A6>:.5 F#6:.5 A6:.5 D7>:2.5",102),(50,57,64,66,69),bpm=138,big=3),
 'golf_bogey':lambda:gj(J("A5:.5 F#5:.5 F5:.5 E5:1.5",84),(45,52,55,61,66),sad=True),'golf_double_bogey':lambda:gj(J("E5:.5 Eb5:.5 D5:.5 Db5:.5 C5:1.8",82),(41,48,56,60),bpm=120,sad=True),'bowl_spare':spare,'bowl_strike':strike,'sword_ready':sword_ready}
LOOPS=dict(tennis_intro=tennis_intro,tennis_changeover=tennis_change,tennis_win=tennis_win,tennis_lose=tennis_lose,bowl_loop=bowl,bowl_results=bowl_results,sword_win=sword_win,sword_lose=sword_lose,golf_intro=golf_intro,golf_results=golf_results)
CUES=dict(tennis_deuce=tennis_deuce,tennis_game_point=tennis_point,**JIN)
