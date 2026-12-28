"""Generate the French group chat clips using the local lesson voice."""
import json, subprocess, tempfile, wave
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp:
    raw = Path(tmp) / 'chat.aiff'
    for i, scene in enumerate(json.loads(Path('chat.json').read_text())):
        for j, row in enumerate(scene):
            for k, line in enumerate([row[1], row[3]]):
                dest = Path('public/audio') / f'chat-{i}-{j}-{k}.wav'
                text = line.replace('[','').replace(']','')
                subprocess.run(['say','-v','Amélie','-r','155','-o',raw,text],check=True)
                subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-ar','22050','-ac','1',dest],check=True)
                with wave.open(str(dest)) as clip:
                    assert clip.getnframes()>5000, text
