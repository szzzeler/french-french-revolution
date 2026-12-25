"""Run once after voices.py to slow connected phrases without lowering pitch."""
import wave, subprocess, pathlib, json
for i,_ in enumerate(json.load(open("lesson.json"))["pairs"]):
 for j in (2,3):
  f=pathlib.Path(f'public/audio/{i}-{j}.wav')
  with wave.open(str(f)) as w:
   rate=w.getnframes()/w.getframerate()/.86
  tmp=f.with_suffix('.tmp.wav')
  subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(f),'-af',f'atempo={rate**.5},atempo={rate**.5}',str(tmp)],check=True)
  tmp.replace(f)
