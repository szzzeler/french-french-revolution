"""Render whole names in the same Canadian French voice as the alphabet."""
import json, subprocess, tempfile, wave
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    raw = Path(tmp) / 'name.aiff'
    trim = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.025'
    for group in json.loads(Path('names.json').read_text()):
        for name in group:
            dest = Path('public/audio') / f'name-{name}.wav'
            spoken = 'Éva' if name == 'EVA' else name.capitalize()
            subprocess.run(['say','-v','Amélie','-r','145','-o',raw,spoken],check=True)
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-af',
                            trim+',areverse,'+trim+',areverse','-ar','24000','-ac','1',dest],check=True)
            with wave.open(str(dest)) as clip:
                assert clip.getnframes()>2400, name
