"""Create pitch-preserving practice and challenge voice clips from the originals."""
from pathlib import Path
import subprocess, concurrent.futures, wave
root=Path('public/audio')
def render(pair):
    source,rate=pair
    dest=root/str(rate)
    dest.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(source),'-af',f'atempo={rate}',str(dest/source.name)],check=True)
    with wave.open(str(dest/source.name)) as w:
        assert w.getnframes()>0
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(render,[(f,r) for f in root.glob('*.wav') for r in (.5,2)]))
