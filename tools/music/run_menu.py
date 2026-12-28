import sys,time; from eng import *; import menu,soundfile as sf; from meas import meas
for k in (sys.argv[1:] or 'ABC'):
    t=time.time(); P,bpm,bars,sw=getattr(menu,'tune'+k)(); x,g=make(P,bpm,bars,swing=sw,lufs=-17); sf.write(f'out/menu_{k}.wav',x,SR,subtype='PCM_16'); print(k,round(len(x)/SR,2),'s',meas(x),round(time.time()-t,1),'s to make')
