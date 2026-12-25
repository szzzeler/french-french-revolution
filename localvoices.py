import subprocess as s,json,wave,tempfile,pathlib
with tempfile.TemporaryDirectory() as tmp:
 for lang,voice in [('zh-HK','Sinji'),('pt-BR','Luciana')]:
  for i,phrase in enumerate(json.load(open('translations.json'))[lang]):
   parts=[]
   for word in phrase.split():
    a=tmp+'/raw.aiff';b=tmp+'/trim.wav'
    s.run(['say','-v',voice,'-r','175','-o',a,word],check=True)
    def convert(src,dst,filters):
     s.run(['ffmpeg','-loglevel','error','-y','-i',src,'-ar','24000','-ac','1','-af',filters,dst],check=True)
    convert(a,b,'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.015,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.02,areverse')
    with wave.open(b) as w: speed=w.getnframes()/24000/[.39,.48][len(parts)]
    c=tmp+'/paced.wav'
    convert(b,c,'atempo='+str(max(1,speed))+',apad,atrim=duration='+str([.43,.53][len(parts)])+',afade=t=out:st='+str([.41,.51][len(parts)])+':d=0.02')
    with wave.open(c) as w: parts.append(w.readframes(w.getnframes()))
   with wave.open(f'public/audio/{lang}-{i}.wav','wb') as out:
    out.setparams((1,2,24000,0,'NONE','NONE'));out.writeframes(b''.join(parts))
