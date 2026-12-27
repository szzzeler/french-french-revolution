"""Rebuild the spoken checkout prices using the same Canadian French voice as Stage 1."""
import json, subprocess, tempfile
from pathlib import Path

names = {int(n): word for n, word, *_ in json.loads(Path('numbers.json').read_text())}
groups = [
    list(range(100, 1001, 100)), list(range(1100, 2001, 100)),
    list(range(3000, 10001, 1000)),
    [125, 250, 375, 410, 505, 620, 850, 990, 1025, 1550],
    [185, 340, 565, 720, 895, 1245, 1490, 1675, 1815, 2055, 3070, 5080]
]
def phrase(price):
    dollars, cents = divmod(price, 100)
    text = 'Ça fait ' + names[dollars] + (' dollar' if dollars == 1 else ' dollars')
    if cents:
        word = names.get(cents) or names[cents//10*10]+'-'+names[cents%10]
        if cents == 75: word = 'soixante-quinze'
        if cents in (85, 95):
            word = 'quatre-vingt-' + names[cents-80]
        text += ' et ' + word + ' sous'
    return text + '.'

rows = [[[p, phrase(p)] for p in group] for group in groups]
Path('checkout.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
with tempfile.TemporaryDirectory() as tmp:
    for prices in rows:
        for price, text in prices:
            src = tmp+'/cash.aiff'
            subprocess.run(['say','-v','Amélie','-r','150','-o',src,text],check=True)
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',src,'-ar','22050',f'public/audio/price-{price}.wav'],check=True)
