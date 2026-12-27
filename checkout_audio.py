"""Rebuild the spoken checkout prices using the same Canadian French voice as Stage 1."""
import json, subprocess, tempfile
from pathlib import Path

names = {int(n): word for n, word, *_ in json.loads(Path('numbers.json').read_text())}
groups = [
    list(range(100, 1001, 100)), list(range(1100, 2001, 100)),
    list(range(3000, 10001, 1000)),
    [100, 200, 300, 500, 600, 800, 900, 1000, 1300, 1500],
    [200, 400, 700, 1100, 1200, 1400, 1600, 1700, 1800, 2000, 3000, 5000]
]
rows = [[[p, names[p//100]] for p in group] for group in groups]
Path('checkout.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
with tempfile.TemporaryDirectory() as tmp:
    for price, text in sorted({p:t for group in rows for p,t in group}.items()):
        text += ' dollar' if price == 100 else ' dollars'
        src = tmp+'/cash.aiff'
        subprocess.run(['say','-v','Amélie','-r','150','-o',src,text],check=True)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',src,'-ar','22050',f'public/audio/price-{price}.wav'],check=True)
