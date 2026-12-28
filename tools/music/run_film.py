import sys,soundfile as sf,os; from eng import *; import film; from meas import meas; from an import an
os.makedirs('out',exist_ok=True); ROOM=2.1
want=sys.argv[1:]
def go(k): return not want or any(k.startswith(w) for w in want)
if go('contest'):
    P,bpm,B,sw=film.contest(); L,g=make(P,bpm,B,swing=sw,layers=True,room=ROOM,lufs=-14.5); pk=np.abs(sum(L.values())).max(); s=min(1,.98/pk); print('scale',round(s,2)); acc=0
    for k in sorted(L): L[k]=L[k]*s; sf.write(f'out/sword_layer{k}.wav',L[k],SR,subtype='PCM_16'); acc=acc+L[k]; sf.write(f'out/_sword_upto{k}.wav',acc,SR,subtype='PCM_16'); print('layer',k,round(len(L[k])/SR,3),'s alone',round(pyln.Meter(SR).integrated_loudness(L[k]),1),'together',round(pyln.Meter(SR).integrated_loudness(acc),1),an(acc),meas(acc))
for k,f in dict(sword_win=film.win,sword_lose=film.lose).items():
    if go(k): P,bpm,B,sw=f(); x,g=make(P,bpm,B,swing=sw,room=ROOM,lufs=-17); sf.write(f'out/{k}.wav',x,SR,subtype='PCM_16'); print(k,round(len(x)/SR,2),an(x),meas(x))
for k,f,lu,rm,tail in [('sword_ready',film.ready,-15,1.7,.6),('sword_round_won',film.round_won,-14.5,1.7,1),('sword_round_lost',film.round_lost,-17,1.9,1)]+[(f'join_{i+1}',lambda i=i:film.join(i),-18,1.2,.8) for i in range(4)]+[('bowl_double',lambda:film.streak(1),-15,1.2,1),('bowl_turkey',lambda:film.streak(2),-14.5,1.2,1)]:
    if not go(k): continue
    P,bpm,B,sw=f(); x,g=make(P,bpm,B,swing=sw,loop=False,room=rm,lufs=lu,tail=tail); e=np.abs(x).max(1); last=np.nonzero(e>.004)[0][-1]; n0=int(.004*SR); x=x[:min(len(x),last+int(.05*SR))].copy()
    if k=='sword_ready':
        x=x[:int(4.15*SR)]; t=np.arange(len(x))/SR; h0=6*60/bpm; x=x*(10**(-8.5*np.clip(1-t/(h0-.12),0,1)**1.1/20))[:,None]
    n=int(.35*SR); x[-n:]*=np.linspace(1,0,n)[:,None]**1.3; sf.write(f'out/{k}.wav',x,SR,subtype='PCM_16'); r=np.sqrt((x**2).mean(1)); h=SR//4; print(k,round(len(x)/SR,2),'s',meas(x),'loudness each quarter second',[round(20*np.log10(np.sqrt((x[i:i+h]**2).mean())+1e-6)) for i in range(0,len(x)-h,h)])
