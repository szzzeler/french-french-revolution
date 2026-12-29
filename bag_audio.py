"""Record the available pronoun/object combinations with the lesson voice."""
import json, subprocess, tempfile, wave
from pathlib import Path
data = json.loads(Path('bag.json').read_text())
with tempfile.TemporaryDirectory() as tmp:
    raw = Path(tmp) / 'bag.aiff'
    for i,(noun,_) in enumerate(data['items']):
        for shift in (0,3,6):
            j = (i + shift) % len(data['people'])
            subject,verb,_ = data['people'][j]
            line = subject + ('' if j == 0 else ' ') + verb + ' ' + noun + '.'
            dest = Path('public/audio') / f'bag-{i}-{j}.wav'
            subprocess.run(['say','-v','Amélie','-r','155','-o',raw,line],check=True)
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-ar','22050','-ac','1',dest],check=True)
            with wave.open(str(dest)) as clip:
                assert clip.getnframes()>5000, line
