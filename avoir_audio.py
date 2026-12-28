"""Render connected speech to preserve French liaison and elision."""
import json, subprocess, tempfile, wave
from pathlib import Path
root=Path('public/audio')
def convert(src,out,filters):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(src),'-af',filters,'-ar','24000','-ac','1',str(out)],check=True)
with tempfile.TemporaryDirectory() as tmp:
    raw=Path(tmp)/'phrase.aiff'
    trimmed=Path(tmp)/'trim.wav'
    for i,pair in enumerate(json.load(open('avoir.json'))['pairs']):
        for j,text in enumerate(pair):
            subprocess.run(['say','-v',['Amélie','Samantha'][j],'-r','145','-o',str(raw),text],check=True)
            trim='silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.015'
            convert(raw,trimmed,trim+',areverse,'+trim+',areverse')
            with wave.open(str(trimmed)) as clip:
                duration=clip.getnframes()/24000
                print(text,duration)
                assert duration>.1
            name=f'avoir-{i}-{j}.wav'
            convert(trimmed,root/name,'atempo='+str(max(.5,duration/(.53 if text=='J’ai' else .78))))
            for rate in [.5,2]:
                convert(root/name,root/str(rate)/name,f'atempo={rate}')
