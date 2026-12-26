"""Render number names, then run speeds.py."""
import json,subprocess as s,tempfile
with tempfile.TemporaryDirectory() as tmp:
 for number,french,_,english in json.load(open('numbers.json')):
  for voice,spoken,prefix in [('Amélie',french,''),('Samantha',english,'en-')]:
   source=tmp+'/number.aiff'
   s.run(['say','-v',voice,'-r','150','-o',source,spoken],check=True)
   s.run(['ffmpeg','-y','-loglevel','error','-i',source,'-af','silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.06,areverse',f'public/audio/number-{prefix}{number}.wav'],check=True)
