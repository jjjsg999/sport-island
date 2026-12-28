from eng import *
CMAJ={0,2,4,5,7,9,11}
# ---------- Tune A: breezy, C major ----------
A_CH="Cmaj9 | C69 | Fmaj9 | F69 | Em7 | A7 | Dm9 | G13 | Cmaj9 | Gm7 C7 | Fmaj9 | Bb9 | Em7 | A7 | Dm9 G13 | C69"
A_BR="Fmaj9 | G/F | Em7 | Am7 | Dm9 | E7 | Am7 D9 | G9sus G13"
A1=("G4:.5 C5:.5 E5:1 D5:.5 E5:1 C5':.5 | r:.5 A4:.5 C5:.5 D5':.5 r:.5 C5:.5 A4:1 |"
    "A4:.5 C5:.5 F5:1 E5:.5 F5:1 E5':.5 | r:.5 C5:.5 D5:.5 E5':.5 r:.5 D5:.5 C5:1 |"
    "E5:.5 G5:.5 B5>:1 A5:.5 G5:1 E5':.5 | r:.5 C#5:.5 E5:.5 G5':.5 r:.5 F5:.5 E5:1 |"
    "F5:1 E5:.5 D5':.5 r:.5 A4:.5 C5:1 | B4:.5 D5:.5 A5>:1.5 G5:.5 r:1")
A2=("G4:.5 C5:.5 E5:1 D5:.5 E5:1 C5':.5 | r:.5 D5:.5 F5:.5 D5':.5 E5:.5 C5:.5 Bb4:1 |"
    "A4:.5 C5:.5 F5:1 E5:.5 F5:1 G5':.5 | Ab5>:1 G5:.5 F5':.5 r:.5 D5:.5 F5:1 |"
    "E5:.5 G5:.5 B5>:1 A5:.5 G5:1 E5':.5 | C#5:.5 E5:.5 A5:1 G5:.5 F5:.5 E5:1 |"
    "F5:1 E5:.5 D5':.5 E5:1 D5:.5 B4:.5 | C5:2.5 r:1.5")
AB=("A5:3 G5:.5 F5:.5 | G5:2 r:.5 D5:.5 E5:.5 F5:.5 | G5:3 F5:.5 E5:.5 | E5:2 r:.5 C5:.5 D5:.5 E5:.5 |"
    "F5:1.5 E5:.5 D5:1 F5:1 | E5:1.5 D5:.5 B4:1 D5:1 | C5:1 E5:1 F#5:1 A5:1 | G5>:2 r:2")
def tuneA():
    c=chords(A_CH); br=shift2(chords(A_BR),64); c2=shift2(chords(' | '.join(A_CH.split(' | ')[8:])),96); cs=c+br+c2; bpm=124
    m1=mel(A1); m2=mel(A2,32); mb=mel(AB,64,vel=84); m3=mel(A2,96); u=uke(cs); v=voice(cs,60); P=[]
    s1=[x for x in cs if x[0]<32]; 
    P.append(Part('piano lead',0,m1+shift(m2,0,0,-6)+m3+shift(m3,0,12,-20),g=-1.5,pan=-.05,rev=.2,bright=1.5))
    P.append(Part('flute',73,shift(m2,0,12,-4)+shift(mb,0,0,4)+shift(m3,0,12,2),g=-5.5,pan=.12,rev=.34,vib=26,swell=True,hp=250))
    P.append(Part('glock',9,[n for n in shift(m1,0,12,-26) if n[0]%2<1.01],g=-13,pan=.35,rev=.4))
    P.append(Part('uke',24,strum(u,'D-DU-UDU',vel=70),bank=8,g=-6.5,pan=-.38,rev=.16,hp=180))
    P.append(Part('epiano',4,comp(v,'x--x--x-',vel=56,gate=.9),g=-9.5,pan=.3,rev=.2,hp=160))
    P.append(Part('bass',35,bass(cs,'pop'),g=-2.5,rev=.03,lp=2600))
    P.append(Part('strings',48,[(s,d*.98,m+12 if m<58 else m,50) for s,d,n in v if 64<=s<96 for m in n]+[(s,d*.98,m+12 if m<60 else m,46) for s,d,n in v if s>=112 for m in n],g=-13,pan=.05,rev=.4,hp=220,width=1.3))
    run=mel("r:4 | r:1 B4:.5 D5:.5 G5:.5 D5:.5 B4:1 | r:4 | r:1 C5:.5 E5:.5 A5:.5 E5:.5 C5:1 | r:4 | r:1 E5:.5 G#5:.5 B5:.5 G#5:.5 E5:1 | r:4 | r:2 G4:.5 B4:.5 D5:.5 F5:.5",64,vel=66)
    ans=mel("r:4 | r:3 E5:.5 G5:.5 | r:4 | r:3 A5:.5 G5:.5 | r:4 | r:4 | r:4 | r:2.5 G5:.5 E5:.5 D5:.5",0,vel=70)
    end=mel("r:1.5 G5:.5 A5:.5 G5:.5 E5:.5 G5':.5",60,vel=74)+mel("r:1.5 G5:.5 A5:.5 G5:.5 E5:.5 D5':.5",124,vel=74)
    P.append(Part('marimba',12,run+ans+end+[n for n in shift(m3,0,0,-16)],g=-6,pan=.4,rev=.22))
    P.append(Part('clarinet',71,under([n for n in m3],cs,CMAJ)+under(mb,cs,CMAJ,vel=-22),g=-11,pan=-.25,rev=.3,swell=True))
    kit =drum({'K':'x.....x.x.......','R':'....x.......x...','h':'x.o.x.o.x.o.x.oo'},8,vel=72)
    kit+=drum({'K':'x.....x.x.....o.','S':'....x.......x...','h':'x.o.x.o.x.o.x.oo'},8,start=32,vel=74)
    kit+=drum({'K':'x.......x.......','R':'....x.......x..o','r':'x...x...x...x.x.'},8,start=64,vel=68)
    kit+=drum({'K':'x.....x.x.....x.','S':'....x..o....x...','h':'x.o.x.o.x.o.x.x.','C':'....x.......x...'},8,start=96,vel=76)
    kit+=[(t+q,.2,GM[k],v) for t in (30,62,94) for q,k,v in ((0,'H',84),(.5,'M',80),(1,'M',88),(1.5,'F',90),(1.75,'S',70))]+[(t,.5,GM['Z'],72) for t in (0,32,64,96)]
    P.append(Part('kit',8,kit,drums=True,g=-5,rev=.14))
    pr=drum({'s':'xoxoXoxoxoxoXoxo'},32,vel=62)+drum({'T':'....x.......x...'},8,start=96,vel=66)+drum({'G':'......x.......x.','g':'...o......o.....','L':'x...............'},32,vel=64)
    P.append(Part('hand percussion',0,pr,drums=True,g=-9.5,pan=-.3,rev=.2))
    for n,z in (('A1',m1),('A2',m2),('AB',mb)): clash(n,z,cs)
    return P,bpm,32,.5
def shift2(cs,t): return [(s+t,d,c) for s,d,c in cs]
# ---------- Tune B: skipping whistle, G major ----------
B_CH="G6 | G#dim7 | Am7 | D9 | Bm7 | E7 | A9 | D9sus D9 | G6 | G7/B | Cmaj7 | C#dim7 | G/D | E7 | Am7 D9 | G6"
B_BR="Cmaj9 | D/C | Bm7 | E7 | Am7 | F9 | G/D Em7 | A9 D9"
B1=("B4':.5 D5':.5 r:.5 B4:.5 D5:.5 G5>:1 r:.5 | F5':.5 D5':.5 r:.5 B4:.5 D5:.5 F5:1 r:.5 |"
    "E5':.5 C5':.5 r:.5 A4:.5 C5:.5 E5>:1 r:.5 | D5:.5 E5:.5 F#5:.5 A5':.5 r:.5 F#5:.5 E5:1 |"
    "D5:.5 F#5:.5 A5>:1 F#5:.5 D5:1 r:.5 | B4:.5 D5:.5 G#5>:1 F#5:.5 E5:1 r:.5 |"
    "C#5:.5 E5:.5 B5>:1 A5:.5 G5:.5 E5:1 | A5:1 G5:.5 E5':.5 D5:1 r:1")
B2=("B4':.5 D5':.5 r:.5 B4:.5 D5:.5 G5>:1 r:.5 | F5':.5 D5':.5 r:.5 B4:.5 D5:.5 F5:.5 G5:1 |"
    "E5':.5 G5':.5 r:.5 E5:.5 G5:.5 B5>:1 r:.5 | Bb5:.5 G5':.5 r:.5 E5:.5 G5:1 E5:1 |"
    "D5:1 B5>:1 A5:.5 G5:.5 E5:1 | G#5:1 F#5:.5 E5:.5 D5:1 B4:1 |"
    "C5:.5 E5:.5 G5>:1 F#5:.5 E5:.5 A4:1 | B4':.5 D5':.5 G5:1 r:2")
BB=("E5:1.5 G5:1.5 B5:1 | A5:1.5 F#5:1.5 D5:1 | D5:1.5 F#5:1.5 A5:1 | G#5:2.5 r:.5 E5:.5 F#5:.5 |"
    "G5:1.5 E5:1.5 C5:1 | A5:1.5 G5:1.5 Eb5:1 | D5:.5 G5:.5 B5:1 B5:.5 G5:.5 E5:1 | C#5:.5 E5:.5 B5>:1 A5:1 r:1")
def tuneB():
    c=chords(B_CH); cs=c+shift2(chords(B_BR),64)+shift2(chords(' | '.join(B_CH.split(' | ')[8:])),96); bpm=124; G={7,9,11,0,2,4,6}
    m1=mel(B1); m2=mel(B2,32); mb=mel(BB,64,vel=82); m3=mel(B2,96); u=uke(cs); v=voice(cs,60); P=[]
    P.append(Part('whistle',78,m1+m2+m3,bank=11,g=-3.5,pan=.05,rev=.32,vib=18,swell=True,hp=300))
    P.append(Part('clarinet',71,mb+under(m2,cs,G,vel=-24)+under(m3,cs,G,vel=-18),g=-6,pan=-.18,rev=.3,swell=True))
    P.append(Part('piano',0,[n for n in shift(m3,0,0,-12)]+comp([x for x in v if x[0]<64],'..x...x.',vel=60,gate=.45)+shift(comp([(s-64,d,n) for s,d,n in v if s>=64],'..x...x.',vel=60,gate=.45),64),g=-6,pan=.25,rev=.18))
    P.append(Part('uke',24,strum(u,'D-xUD-xU',vel=74),bank=8,g=-4.5,pan=-.35,rev=.15,hp=180))
    P.append(Part('xylo',13,mel("r:3 B5':.5 D6':.5 | r:3 B5':.5 G#5':.5 | r:3 C6':.5 E6':.5 | r:4 | r:4 | r:4 | r:4 | r:3 F#5':.5 A5':.5",0,vel=66)+mel("r:3 B5':.5 D6':.5 | r:4 | r:3 E6':.5 D6':.5 | r:4 | r:4 | r:4 | r:4 | r:2.25 D6':.25 B5':.5 G5':.5 D5':.5",32,vel=66)+mel("r:3 B5':.5 D6':.5 | r:4 | r:3 E6':.5 D6':.5 | r:4 | r:4 | r:4 | r:4 | r:2.25 D6':.25 B5':.5 G5':.5 D5':.5",96,vel=70),g=-9,pan=.42,rev=.25))
    P.append(Part('pizz',45,[(s+q,.3,m,62) for s,d,n in v if 64<=s<96 for q in ((0,1.5,3) if d>=4 else (0,1.5)) for m in n],g=-9,pan=.15,rev=.3))
    P.append(Part('tuba-ish bass',32,bass(cs,'two',vel=92),g=-1.5,rev=.05,lp=2400))
    kit=drum({'K':'x.......x.......','R':'....x.......x...'},16,vel=70)+drum({'K':'x.......x.....x.','S':'....o..o....o...'},8,start=64,vel=66)+drum({'K':'x.....x.x.......','R':'....x.......x..x'},8,start=96,vel=74)+[(t,.5,GM['Z'],62) for t in (0,64,96)]
    P.append(Part('kit',8,kit,drums=True,g=-6,rev=.14))
    pr=drum({'C':'....x.......x...'},16,start=32,vel=72)+drum({'C':'....x.......x...'},8,start=96,vel=78)+drum({'s':'x.x.X.x.x.x.X.xo'},32,vel=62)+drum({'W':'......x...x.....','w':'............x...'},8,vel=62)+drum({'W':'......x...x.....','w':'............x...'},8,start=96,vel=62)+drum({'t':'x...x...','O':'......x.'},8,start=64,vel=54)
    P.append(Part('hand percussion',0,pr,drums=True,g=-7.5,pan=-.22,rev=.22))
    for n,z in (('B1',m1),('B2',m2),('BB',mb)): clash(n,z,cs)
    return P,bpm,32,.56
# ---------- Tune C: smooth, F major ----------
C_CH="Bbmaj9 | Am7 | Gm9 | C13 | Fmaj9 | Dm9 | G13 | C9sus | Bbmaj9 | Am7 D7b9 | Gm9 | C13 | Am7 | D9 | Gm7 C13 | F69"
C_BR="Dbmaj7 | Eb/Db | Cm7 | F13 | Bbmaj7 | Bbm6 | Am7 D7 | Gm7 C9sus"
C1=("r:.5 D5:.5 F5:.5 A5>:1.5 G5:.5 F5:.5 | G5:.5 E5:1.5 r:.5 C5:.5 D5:.5 E5:.5 | r:.5 Bb4:.5 D5:.5 F5>:1.5 E5:.5 D5:.5 | E5:.5 A4:1.5 r:.5 C5:.5 D5:.5 E5:.5 |"
    "r:.5 A4:.5 C5:.5 G5>:1.5 F5:.5 E5:.5 | F5:.5 E5:1.5 r:.5 A4:.5 C5:.5 D5:.5 | E5:1.5 D5:.5 B4:1 D5:1 | D5:1 F5:.5 G5:1.5 r:1")
C2=("r:.5 D5:.5 F5:.5 A5>:1.5 G5:.5 F5:.5 | G5:.5 E5:1.5 Eb5:1 D5:.5 C5:.5 | r:.5 Bb4:.5 D5:.5 F5>:1.5 A5:.5 G5:.5 | A5:.5 E5:1.5 r:.5 D5:.5 E5:.5 G5:.5 |"
    "C6>:1.5 G5:.5 E5:1 G5:1 | A5:1.5 F#5:.5 E5:1 C5:1 | Bb4:.5 D5:.5 F5:1 E5:.5 D5:.5 A4:1 | C5:.5 D5:.5 F5:1.5 r:1.5")
CB=("F5:2 Ab5:1 C6:1 | Bb5:2.5 G5:.5 Eb5:1 | Eb5:1.5 G5:.5 Bb5:1 G5:1 | A5:2.5 r:.5 D5:.5 Eb5:.5 |"
    "F5:2 D5:1 F5:1 | G5:2 Db5:1 F5:1 | E5:1 G5:1 F#5:1 C5:1 | D5:1 F5:1 G5>:1 r:1")
def tuneC():
    c=chords(C_CH); cs=c+shift2(chords(C_BR),64)+shift2(chords(' | '.join(C_CH.split(' | ')[8:])),96); bpm=120; Fm={5,7,9,10,0,2,4}
    m1=mel(C1,vel=84); m2=mel(C2,32,vel=86); mb=mel(CB,64,vel=82); m3=mel(C2,96,vel=90); v=voice(cs,60); P=[]
    P.append(Part('vibes',11,m1+shift(m2,0,0,-12)+shift(m3,0,0,-6),g=-2.5,pan=.12,rev=.26))
    P.append(Part('flute',73,shift(m2,0,0,0)+shift(m3,0,12,-6),g=-5,pan=-.1,rev=.34,vib=24,swell=True,hp=250))
    P.append(Part('soprano',64,mb,g=-7.5,pan=.05,rev=.36,vib=20,swell=True,lp=6000))
    P.append(Part('nylon',24,comp(v,'X..x..X.'+'..x..x..',vel=68,gate=1.6),g=-5.5,pan=-.35,rev=.18,hp=120))
    P.append(Part('epiano',4,comp(v,'x-------',vel=58,gate=.96),g=-7.5,pan=.32,rev=.2,hp=140))
    P.append(Part('strings',49,[(s,d*.99,m+12 if m<60 else m,46) for s,d,n in v if s>=64 for m in n],g=-12.5,rev=.4,hp=240,width=1.3))
    P.append(Part('bass',35,bass(cs,'bossa'),g=-2,rev=.04,lp=2200))
    kit=drum({'K':'x.....x.x.....x.','R':'x..x..x...x..x..|..x...x..x..x...','h':'x.o.x.o.x.o.x.o.'},16,vel=66)+drum({'K':'x.....x.x.....x.','R':'x..x..x...x..x..|..x...x..x..x...','r':'x...x.x.x...x.x.'},16,start=64,vel=66)+[(t,.5,GM['Z'],58) for t in (32,64,96)]
    P.append(Part('kit',32,kit,drums=True,g=-6.5,rev=.14))
    P.append(Part('hand percussion',0,drum({'s':'xooxxooxxooxxoox'},32,vel=58)+drum({'G':'......x.......xx','L':'...x......x.....'},32,vel=58)+drum({'O':'x...............|................'},16,start=64,vel=52),drums=True,g=-9,pan=-.3,rev=.22))
    for n,z in (('C1',m1),('C2',m2),('CB',mb)): clash(n,z,cs)
    return P,bpm,32,.5
