import sys,time; from eng import *; import sports,soundfile as sf; from an import an; from meas import meas
only=sys.argv[1:]
for k,f in {**sports.LOOPS,**sports.CUES}.items():
    if only and not any(k.startswith(o) for o in only): continue
    P,bpm,bars,sw=f(); lp=k in sports.LOOPS; x,g=make(P,bpm,bars,swing=sw,loop=lp,lufs=-17 if lp else -16,tail=1.8)
    if not lp:
        e=np.abs(x).max(1); last=np.nonzero(e>.0025)[0][-1]; x=x[:min(len(x),last+int(.1*SR))].copy(); n=int(.25*SR); x[-n:]*=np.linspace(1,0,n)[:,None]
    sf.write(f'out/{k}.wav',x,SR,subtype='PCM_16'); print(f'{k:20s} {len(x)/SR:6.2f}s want {bpm:3d} |',an(x) if len(x)>SR*6 else '', 'peak',meas(x)['peak'],flush=True)
if not only or 'sword' in only:
    P,bpm,bars,sw=sports.sword(); L,g=make(P,bpm,bars,swing=sw,layers=True,lufs=-15.5,gain=None); pk=np.abs(sum(L.values())).max(); s=min(1,.86/pk); acc=0
    for k in sorted(L): L[k]=L[k]*s; sf.write(f'out/sword_layer{k}.wav',L[k],SR,subtype='PCM_16'); acc=acc+L[k]; sf.write(f'out/_sword_upto{k}.wav',acc,SR,subtype='PCM_16'); print('sword layer',k,round(len(L[k])/SR,3),'alone',round(pyln.Meter(SR).integrated_loudness(L[k]),1),'together',round(pyln.Meter(SR).integrated_loudness(acc),1),'|',an(acc),'peak',meas(acc)['peak'])
