"""Render letter names from French sound-alikes, then run speeds.py."""
import json,subprocess as s,tempfile
with tempfile.TemporaryDirectory() as tmp:
 for letter,spoken,_ in json.load(open('alphabet.json')):
  source=tmp+'/letter.aiff'
  s.run(['say','-v','Amélie','-r','150','-o',source,spoken],check=True)
  s.run(['ffmpeg','-y','-loglevel','error','-i',source,'-af','silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.06,areverse',f'public/audio/letter-{letter}.wav'],check=True)
