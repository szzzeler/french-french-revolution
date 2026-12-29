import {metrics} from './analytics'
import numbers from './numbers.json'
import {counting,speech} from './audio'
import letters from './alphabet.json'
import {alphabet,chooseLesson} from './audio'
import {lang,tr,translate} from './languages'
import {persianVoice} from './audio'
import {refreshNotes} from './rhythm'
import {Player,beat,end} from './audio'
import {avoir,pairs} from './audio'
import {bpm} from './lesson.json'
const el=(selector:string)=>document.querySelector<HTMLElement>(selector)!
const start=el('#start'),play=el('#play'),hint=el('#hint'),title=el('h1'),translation=el('h2')
const vol=el('#volume') as HTMLInputElement
const bar=el('#timeline') as HTMLInputElement
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
bar.max=String(end)
el('.row span:last-child').textContent=bpm+' BPM'
const canvas=document.querySelector('canvas')!,ctx=canvas.getContext('2d')!
function draw(t:number){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h)
 const phase=motionPreference.matches?0:t*.55
 // One continuous ribbon. Every strand crosses the full canvas.
 for(let i=0;i<54;i++){
 ctx.beginPath()
 const q=i/53
 for(let j=0;j<=240;j++){
 const x=j/240
 const y=.51+.16*Math.sin(10*x-1.3+phase+q*.8)
          +.055*Math.sin(17*x+q*1.7-phase*.6)
          +(.08+.12*Math.cos(8*x+phase))*(q-.5)
 ctx.lineTo(x*w,h*y)
 }
 ctx.strokeStyle='rgba(210,255,0,'+(.1+.46*q)+')';ctx.stroke()
 }
}
let player:Player|undefined,running=false,busy=false,frame=0,last='',previous=-1
function updateVolume(){
 vol.style.setProperty('--level',vol.value+'%')
 vol.setAttribute('aria-valuetext',vol.value+'%')
 if(player)player.master.gain.value=+vol.value/100
}
vol.oninput=updateVolume
updateVolume()
const clock=(v:number)=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
function show(fr:string,en:string,note:string,word=-1){
 const key=[fr,en,note,word].join('/')
 if(last===key)return
 last=key;hint.textContent=note
 for(const [line,str,offset] of [[title,fr,0],[translation,en,2]] as const){
 line.replaceChildren();
 (word<0?[str]:str.split(' ')).forEach((s,i)=>{
 const span=document.createElement('span')
 span.textContent=(i&&!(lang==='zh-HK'&&offset===2)?' ':'')+s
 span.className=word<0?'':word===i+offset?'active':'dim'
 line.append(span)
 })
 }
 title.style.setProperty('--size',Math.min(23,135/fr.length)+'vw');title.style.fontSize='min('+Math.min(23,135/fr.length)+'vw,30vh)'
}
function controls(){
 play.textContent=running?'Ⅱ':'▶'
 play.setAttribute('aria-label',tr(running?'Pause':'Play'))
 start.hidden=running
}
import {Rhythm,notes} from './rhythm'
let game=new Rhythm()
const arrows=['←','↓','↑','→']
const keys=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight','KeyA','KeyS','KeyW','KeyD']
const strip=el('#rhythm')
let rendered=-1
let flash=-1,flashEnd=0
function paint(t:number){
 game.advance(t)
 for(let i=0;i<4;i++){
 const n=notes[game.cursor+i],marker=el('#n'+i)
 marker.hidden=!n||n.time-t>3*beat
 if(!marker.hidden){
 marker.textContent=arrows[n.lane]
 marker.style.left=(14+(motionPreference.matches?i*22:((n.time-t)/beat)*28))+'%'
 marker.style.color=i===0&&Math.abs(n.time-t)<=.19?'#daff00':'white'
 }
 el('#p'+i).className=flash===i&&t<flashEnd?'lit':''
 }
 const active=t<game.until
 strip.className=active?game.kind+(motionPreference.matches?' still':''):''
 const fx=el('#effects')
 if(rendered!==game.event||motionPreference.matches){
 rendered=game.event
 fx.replaceChildren()
 if(active&&!motionPreference.matches){
 const wave=document.createElement('div')
 wave.className='wave'
 fx.append(wave)
 if(game.kind==='perfect'){
 for(let j=0;j<14;j++){
 const spark=document.createElement('div')
 spark.className='spark'
 spark.style.setProperty('--angle',j*360/14+'deg')
 spark.style.setProperty('--reach',(34+(j%3)*10)+'px')
 fx.append(spark)
 }
 }
 }
 }
 el('#award').textContent=t<game.rewardUntil?game.reward:''
 el('#result').textContent=active?game.message:''
 el('#status').textContent=game.attempted?game.combo+'× '+tr('COMBO'):tr(motionPreference.matches?'Tap on yellow':'Match the arrow')
}
function previewNumber(t:number){
 const i=game.cursor
 if(i===0&&t<notes[0].time-3*beat){show('0–100','Les nombres','Listen & repeat · '+Math.ceil(notes[0].time-t));return}
 if(i>=speech.length){show('0–100','Les nombres','One last beat…');return}
 const index=Math.floor(i/2)
 const [digit,name,ipa,english]=numbers[index]
 show(digit,i%2?english:name,(i%2?'English':'French · /'+ipa+'/')+'  ·  '+(index+1)+' / '+numbers.length)
}
function previewLetter(t:number){
 const cue=game.cursor
 if(cue===notes.length){
 show('A–Z','L’alphabet','One last beat…')
 return
 }
 if(cue===0&&t<notes[0].time-3*beat){
 show('A–Z','L’alphabet','Listen & repeat  •  '+Math.ceil((notes[0].time-t)/(2*beat)))
 return
 }
 const i=cue%letters.length
 const [ch,_,ipa]=letters[i]
 show(ch,'/'+ipa+'/',(cue>=letters.length?'Quick review':'Listen & repeat')+' · '+(i+1)+' / '+letters.length)
}
function press(lane:number){
 if(!running||!player||busy||scrubbing)return
 const t=player.elapsed()
 const previousHits=game.hits
 flash=lane;flashEnd=t+.13;if(game.tap(t,lane))player.perfect()
 if(!practice)metrics.answer(game.hits>previousHits)
 paint(t)
 if(counting)previewNumber(t)
 else if(alphabet)previewLetter(t)
}
arrows.forEach((_,i)=>{
 const pad=el('#p'+i)
 const letter=keys[i+4].slice(-1)
 pad.textContent=arrows[i]+' / '+letter
 pad.setAttribute('aria-keyshortcuts',keys[i]+' '+letter)
 pad.onpointerdown=e=>{e.preventDefault();press(i)}
 pad.onclick=e=>{if(e.detail===0)press(i)}
})
import {speedPicker,type Speed} from './speed'
let speed:Speed=1
const speeds=speedPicker(rate=>{
 player?.changeSpeed(rate)
 speed=rate
 el('.row span:last-child').textContent=rate+'× · '+bpm*rate+' BPM'
 el('time').textContent=clock(Number(bar.value)/rate)+' / '+clock(end/rate)
})
let stageId='etre-listen'
const grid=el('#letters')
let preview:AudioContext|undefined
function stopPreview(){preview?.close();preview=undefined}
const tips:Record<string,string>={
 E:'Relax your lips for a soft “uh” sound.',
 G:'Think of the sound in “measure”, followed by “ay”.',
 H:'Start with “ah” and finish with “sh”.',
 I:'Sounds like the English letter E.',
 J:'Think of the sound in “measure”, followed by “ee”.',
 Q:'Say K followed by the French U.',
 U:'Say “ee” and round your lips without moving your tongue.',
 W:'Double vé · Two Vs',
 Y:'I grec · Greek I',
 Z:'Finish with a clear D sound.'
}
function renderPad(){
 grid.replaceChildren()
 grid.className=counting?'number-pad':''
 grid.setAttribute('aria-label',counting?'Listen to a number':'Listen to a letter')
 const items=counting?numbers:letters
 items.forEach(([ch,name,ipa,english])=>{
 const button=document.createElement('button')
 button.textContent=ch
 button.setAttribute('aria-label','Hear '+ch)
 button.onclick=async()=>{
 metrics.replay()
 if(grid.hidden)return
 stopPreview()
 const context=preview=new AudioContext()
 if(counting)show(ch,name,'/'+ipa+'/ · '+english)
 else show(ch,'/'+ipa+'/',tips[ch]||'Listen, then say the letter aloud.')
 try{
 const path='./audio/'+(speed===1?'':speed+'/')+(counting?'number-':'letter-')+ch+'.wav'
 await context.resume()
 const paths=counting?[path,path.replace('number-','number-en-')]:[path]
 const clips=await Promise.all(paths.map(async url=>context.decodeAudioData(await (await fetch(url)).arrayBuffer())))
 if(context!==preview)return
 let when=context.currentTime
 for(const clip of clips){
 const src=context.createBufferSource(),gain=context.createGain()
 gain.gain.value=+vol.value/100;src.buffer=clip
 src.connect(gain).connect(context.destination);src.start(when);when+=clip.duration+.1/speed
 }
 }catch{if(context===preview)hint.textContent='Could not play audio. Try again.'}
 }
 grid.append(button)
})
}
const verdict=el('#verdict')
function scoreMessage(score:number){
 if(score===100)return counting?'Full combo! You hit every number.':alphabet?'Full combo! You hit every letter.':'Full combo! You hit every word.'
 if(score>=90)return 'Excellent rhythm! You’re just a few taps from a full combo.'
 if(score>=80)return 'Great work! Try for 90% on your next run.'
 if(score>=70)return 'Nice rhythm! Aim for 80% next time.'
 if(score>=50)return counting?'Keep going! Tap once per language.':alphabet?'Keep going! Tap once per letter.':'Keep going! Try tapping once for each word you hear.'
 return 'Start small. Watch the box and tap as each arrow reaches it.'
}
let scrubbing=false,practice=false,queued=0
function position(t:number){
 bar.value=t.toFixed(2)
 const time=clock(t/speed)+' / '+clock(end/speed)
 el('time').textContent=time
 bar.setAttribute('aria-valuetext',time)
 bar.style.setProperty('--played',100*t/end+'%')
}
function setPractice(value:boolean){
 practice=value
 el('#seekHint').textContent=value?'Practice · Restart for a scored run':'Drag to practise · Restart for a scored run'
}
function resetCues(t:number){
 game=new Rhythm();rendered=-1;flash=-1
 while(game.cursor<notes.length&&notes[game.cursor].time<t-.19)game.cursor++
}
function tick(){
 if(!player||!running||scrubbing)return
 const t=Math.min(end,Math.max(0,player.elapsed()+0.000001))
 player.speak(t);paint(t);position(t)
 if(Math.floor(t/beat)!==previous){
 previous=Math.floor(t/beat)
 el('#beats').textContent=[0,1,2,3].map(i=>i===previous%4?'■':'▫').join(' ')
 }
 if(t>=end){
 speeds.hide();strip.hidden=true;running=false;controls();finished=true;translation.className='score-label';start.textContent=finishAction().label;start.focus()
 verdict.textContent=practice?'Restart to play for a score.':scoreMessage(game.percentage)
 verdict.hidden=false
 if(practice)metrics.complete(stageId)
 if(practice)show('Done','Practice complete','Your saved scores are unchanged.')
 else{
 saveScore(stageId,game.percentage)
 show(game.percentage+'%',tr('Rhythm score'),game.hits+' / '+notes.length+' '+(counting?'taps':alphabet?'letters hit':tr('words hit'))+' · '+tr('Best combo')+' '+game.best)
 }
 player.silence();player.ctx.close();player=undefined;return
 }
 displayCue(t)
 frame=requestAnimationFrame(tick)
}
function displayCue(t:number){
 const b=t/beat
 if(counting)previewNumber(t)
 else if(alphabet)previewLetter(t)
 else if(b<8)show(avoir?'Avoir':'Être',avoir?'To have':tr('To be'),tr('Listen & repeat')+'  •  '+Math.ceil(4-b/2))
 else if(b<8+12*pairs.length){
 const fast=b>=8+8*pairs.length,step=fast?4:8
 const local=b-8-(fast?8*pairs.length:0),i=Math.floor(local/step),p=local%step
 const [fr,en]=pairs[i]
 let word=0
 for(const cue of notes){
 if(cue.time>t)break
 word=cue.word
 }
 show(fr,translate(i,en),tr(fast?'Quick review':'Listen & repeat')+'  ·  '+(i+1)+' / '+pairs.length,word)
 }else show(avoir?'Avoir':'Être',avoir?'To have':tr('To be'),tr('One last beat…'))
}
let finished=false
bar.oninput=()=>{
 if(busy)return
 const t=Number(bar.value)
 if(!scrubbing){
 cancelAnimationFrame(frame);stopPreview();player?.stopTrack()
 scrubbing=true;finished=false;verdict.hidden=true;grid.hidden=true
 el('#speeds').hidden=false
 }
 setPractice(true);queued=t;position(t);resetCues(t);paint(t);displayCue(t)
 if(!player){start.textContent='▶  Play from here';controls()}
}
function commitSeek(){
 if(!scrubbing)return
 scrubbing=false
 if(player){
 player.run(queued)
 queued=0
 if(running)tick()
 }
}
bar.onchange=commitSeek
bar.onpointerup=()=>{commitSeek();bar.blur()}
bar.onpointercancel=commitSeek
bar.onblur=commitSeek
bar.onkeydown=e=>{
 const delta:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}
 if(!(e.code in delta)&&e.code!=='Home'&&e.code!=='End')return
 e.preventDefault();e.stopPropagation()
 bar.value=String(e.code==='Home'?0:e.code==='End'?end:Math.max(0,Math.min(end,Number(bar.value)+delta[e.code]*speed*(e.shiftKey?5:1))))
 bar.dispatchEvent(new Event('input'));commitSeek()
}

async function toggle(reset=false){
 if(busy)return
 busy=true;bar.disabled=true
 if(reset||finished){queued=0;scrubbing=false;setPractice(false)}
 try{
 if(reset&&player){running=false;cancelAnimationFrame(frame);player.silence();player.ctx.close();player=undefined}
 if(!player){
 stopPreview();grid.hidden=true;speeds.hide();verdict.hidden=true;finished=false;start.textContent=tr('Loading…')
 translation.className=counting?'number-name':alphabet?'phonetic':''
 game=new Rhythm();rendered=-1;flash=-1;player=new Player(speed)
 player.music.gain.value=musicMuted?0:1
 player.master.gain.value=+vol.value/100
 await Promise.all([player.ctx.resume(),player.load()]);refreshNotes();resetCues(queued);player.run(practice?queued:undefined)
 if(reset)metrics.restart()
 metrics.start()
 queued=0;el('#speeds').hidden=false
 }else if(running){
 player.silence();await player.ctx.suspend();running=false;cancelAnimationFrame(frame)
 start.textContent='▶  '+tr('Resume');controls();return
 }else await player.ctx.resume()
 strip.hidden=false;running=true;controls();tick()
 }catch(e){console.error(e);player?.silence();player?.ctx.close();player=undefined;speeds.open(stageId);grid.hidden=!alphabet&&!counting;running=false;controls();hint.textContent=tr('Audio unavailable. Check the audio files and try again.');start.textContent=tr('Retry')}
 finally{busy=false;bar.disabled=false}
}
start.onclick=()=>finished?finishAction().run():toggle()
play.onclick=()=>toggle()
el('#reset').onclick=()=>toggle(true)
import {saveScore} from './scores'
import {createMenu} from './menu'
function lessonMode(id:string){return {
 enter(){
 stageId=id;chooseLesson(id);renderPad();refreshNotes();bar.max=String(end)
 el('#lessonTitle').textContent=alphabet?'01 / L’ALPHABET':counting?'02 / LES NOMBRES':avoir?'04 / AVOIR':'03 / ÊTRE'
 el('#stage').textContent=alphabet||counting||avoir?'01 / Listen & Repeat':'01 / Listen & Remember'
 grid.hidden=!alphabet&&!counting
 translation.className=counting?'number-name':alphabet?'phonetic':''
 translation.dir=hint.dir=lang==='fa'?'rtl':'ltr'
 last='';previous=-1;scrubbing=false;queued=0;setPractice(false);position(0)
 speeds.open(stageId)
 el('#beats').textContent='▪ ▪ ▪ ▪'
 if(counting)show('0–100','Les nombres','Count from 0 to 20, then by tens to 100. Tap once in French and once in English.')
 else if(alphabet)show('A–Z','L’alphabet','Choose a letter to hear it. Start the track to tap and repeat all 26 letters.')
 else show(avoir?'Avoir':'Être',avoir?'To have':tr('To be'),tr('Listen and repeat. Tap the matching arrow once per spoken word.')+(lang==='fa'&&!persianVoice()?' صدای فارسی موجود نیست؛ تلفظ فرانسوی تکرار می‌شود.':''))
 verdict.hidden=true;finished=false;start.textContent='▶  '+tr('Start track');controls();start.focus()
 },
 leave(){
 if(busy)return false
 stopPreview();grid.hidden=true
 running=false;cancelAnimationFrame(frame);player?.silence();player?.ctx.close();player=undefined
 strip.hidden=true;controls();return true
 }
 }
}
// Keep the background clock independent of track playback and navigation.
let waveFrame:number|undefined
let waveTime=0
let lastWave:number|undefined
function animateWave(now:number){
 if(motionPreference.matches)return
 if(lastWave!==undefined)waveTime+=Math.min(64,now-lastWave)/1000
 lastWave=now
 draw(waveTime)
 waveFrame=requestAnimationFrame(animateWave)
}
function refreshBackground(){
 if(motionPreference.matches){
 if(waveFrame!==undefined)cancelAnimationFrame(waveFrame)
 waveFrame=undefined
 lastWave=undefined
 }else if(waveFrame===undefined)waveFrame=requestAnimationFrame(animateWave)
 draw(waveTime)
}
import {passportControl} from './passport'
import {textMe} from './textMe'
import {swipeIt} from './swipe'
import {blasterGame} from './blaster'
const blaster=blasterGame(()=>finishAction(),()=>Number(vol.value)/100)
import {memoryGame} from './memory'
const memory=memoryGame(()=>finishAction(),()=>Number(vol.value)/100)
import {bagGame} from './bag'
const bag=bagGame(()=>finishAction(),()=>Number(vol.value)/100)
import {trustIssues} from './trust'
const trust=trustIssues(()=>finishAction(),()=>Number(vol.value)/100)
const swipe=swipeIt(()=>finishAction(),()=>Number(vol.value)/100)
const chat=textMe(()=>finishAction(),()=>Number(vol.value)/100)
const passport=passportControl(()=>finishAction(),()=>Number(vol.value)/100)
import {invaders} from './invaders'
const arcade=invaders(()=>finishAction(),()=>Number(vol.value)/100)
import {secretCode} from './secretCode'
const secret=secretCode(()=>finishAction(),()=>Number(vol.value)/100)
import {soundMatch} from './soundMatch'
const sound=soundMatch(()=>finishAction(),()=>Number(vol.value)/100)
import {numberConnect} from './connect'
const connect=numberConnect(()=>finishAction(),()=>Number(vol.value)/100)
import {createCheckout} from './checkout'
const checkout=createCheckout(()=>finishAction(),()=>Number(vol.value)/100)
import {createBingo} from './bingo'
const bingo=createBingo(()=>finishAction(),()=>Number(vol.value)/100)
const musicButton=el('#beatSwitch')
let musicMuted=false
try{musicMuted=localStorage.getItem('ffr.musicMuted')==='true'}catch{}
function applyMusic(){
 const label=musicMuted?'Unmute background music':'Mute background music'
 musicButton.title=label
 musicButton.setAttribute('aria-label',label)
 musicButton.className=musicMuted?'muted':''
 if(player)player.music.gain.value=musicMuted?0:1
 connect.setMusic(!musicMuted)
 checkout.setMusic(!musicMuted)
 blaster.setMusic(!musicMuted)
 memory.setMusic(!musicMuted)
 bag.setMusic(!musicMuted)
 trust.setMusic(!musicMuted)
 swipe.setMusic(!musicMuted)
 chat.setMusic(!musicMuted)
 passport.setMusic(!musicMuted)
 arcade.setMusic(!musicMuted)
 secret.setMusic(!musicMuted)
 sound.setMusic(!musicMuted)
 bingo.setMusic(!musicMuted)
}
musicButton.onclick=()=>{
 musicMuted=!musicMuted
 applyMusic()
 try{localStorage.setItem('ffr.musicMuted',String(musicMuted))}catch{}
}
applyMusic()
const {menuKey,finishAction}=createMenu({
 'alphabet-sound-match':sound,
 'alphabet-spell-it':sound.spell,
 'alphabet-passport-control':passport,
 'alphabet-invaders':arcade,
 'alphabet-secret-code':secret,
 'numbers-connect':connect,
 'numbers-checkout':checkout,
 'numbers-bingo':bingo,
 'numbers-listen':lessonMode('numbers-listen'),
 'alphabet-listen':lessonMode('alphabet-listen'),
 'avoir-blaster':blaster,
 'avoir-memory':memory,
 'avoir-bag':bag,
 'avoir-listen':lessonMode('avoir-listen'),
 'etre-trust-issues':trust,
 'etre-swipe-it':swipe,
 'etre-text-me':chat,
 'etre-listen':lessonMode('etre-listen')
},refreshBackground)
window.onkeydown=e=>{
 if(menuKey(e))return
 const index=keys.indexOf(e.code)
 if(running&&index>=0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&(index>=4||e.target!==vol)){
 e.preventDefault()
 if(!e.repeat)press(index%4)
 return
 }
 if(e.code==='Space'&&!e.repeat&&!(e.target instanceof HTMLButtonElement||e.target instanceof HTMLInputElement)){e.preventDefault();toggle()}}
window.onresize=refreshBackground
motionPreference.addEventListener?.('change',refreshBackground)

// Reveal only after createMenu has resolved the initial exercise link.
el('#boot').hidden=true
