import json,subprocess as s
for i,(fr,en) in enumerate(json.load(open('lesson.json'))['pairs']):
 for j,word in enumerate([*fr.split(),fr,en]):
  file=f'public/audio/{i}-{j}.wav'
  s.run(['say','-v','Amélie' if j<3 else 'Samantha','-r','165','-o','voice.aiff',word],check=True)
  s.run(['ffmpeg','-loglevel','error','-y','-i','voice.aiff','-af','silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.025,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.04,areverse',file],check=True)
