import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
let audio,frame,clips=0,clicks=0
const nodes={}
function node(){return {words:[],children:[],playbackRate:{},value:75,click(){return this.onclick()},focus(){},querySelectorAll(){return this.children||[]},style:{setProperty(){}},setAttribute(key,value){this[key]=value},replaceChildren(){this.words=[];this.children=[]},append(s){this.words.push(s.textContent);this.children.push(s)},getContext(){return {clearRect(){},beginPath(){},lineTo(){},stroke(){}}},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},connect(){return this},start(){if(this.loop)loops++;if(!this.buffer)clicks++;if(this.buffer?.voice)clips++},stop(){if(this.loop)loops--}}}
class AudioContext{
 constructor(){audio=this;this.currentTime=0;this.sampleRate=44100}
 createBuffer(){return {getChannelData:()=>new Float32Array(5000)}}
 createGain=node;createBufferSource(){return node()}createOscillator=node;createBiquadFilter=node
 decodeAudioData(a){assert.equal(Buffer.from(a).toString('ascii',0,4),'RIFF');return {voice:true,duration:.5}}
 async resume(){} suspend(){} close(){}
}
let loops=0
class OfflineAudioContext extends AudioContext{
 async startRendering(){return {duration:2}}
}
const motion={matches:true,addEventListener(_,fn){this.notify=fn}}
const keyboard={location:{hash:'',pathname:'/',search:''},history:{pushState(_,__,url){keyboard.location.hash=url.includes('#')?'#'+url.split('#')[1]:''}}}
const storage=new Map([['ffr.locale','fa']])
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
vm.runInNewContext(fs.readFileSync('FFR.html','utf8').split('<script>')[1].split('</script>')[0],{localStorage,AudioContext,OfflineAudioContext,atob,console,window:keyboard,matchMedia:()=>motion,document:{querySelector:k=>nodes[k]??=node(),createElement:node,createElementNS:node},requestAnimationFrame:f=>frame=f,cancelAnimationFrame(){}})
const escapeMenu=()=>keyboard.onkeydown({code:'Escape',preventDefault(){}})
assert.ok(!fs.readFileSync('FFR.html','utf8').includes('id="back"'))
const choices=()=>nodes['#options'].children
assert.equal(nodes['#track'].hidden,true)
nodes['#launch'].onclick()
assert.equal(choices()[1].disabled,true)
choices()[0].onclick()
choices()[2].onclick()
assert.equal(choices().length,4)
assert.ok(!choices()[3].disabled&&!choices()[1].disabled&&!choices()[2].disabled)
choices()[0].onclick()
assert.equal(nodes['#track'].hidden,false)
await nodes['#start'].onclick()
assert.equal(clips,54)
await nodes['#play'].onclick()
assert.match(nodes['#start'].textContent,/Resume/)
await nodes['#start'].onclick()
const {pairs,secondWordMs}=JSON.parse(fs.readFileSync('lesson.json'))
for(let i=0;i<600;i++){
 const t=i/10;audio.currentTime=t+.1;frame()
 if(t>=4&&t<58)assert.equal(nodes.h1.words.join(''),pairs[Math.floor(t<40?(t-4)/4:(t-40)/2)][0])
}
audio.currentTime=60.1;frame();assert.match(nodes['#start'].textContent,/^Next Stage$/)
assert.equal(nodes.h1.words.join(''),'0%')
nodes['#start'].click()
assert.equal(keyboard.location.hash,'#etre-swipe-it')
assert.equal(nodes['#swipe'].hidden,false)
keyboard.location.hash='#etre';keyboard.onhashchange()
assert.equal(nodes['#track'].hidden,true)
assert.ok(choices()[0].words.includes('Best 0%  ·  Last 0%'))
choices()[0].onclick()
await nodes['#start'].onclick();await nodes['#reset'].onclick();assert.equal(clips,162)
console.log('Timeline, pause, resume, end, replay and restart passed with simulated audio clock.')
function hit(t,code){
 audio.currentTime=t+.1;frame()
 keyboard.onkeydown({code,preventDefault(){}})
}
const baseline=clicks
hit(4,'ArrowLeft');assert.match(nodes['#result'].textContent,/PERFECT/)
assert.equal(nodes['#rhythm'].className,'perfect still')
hit(4.87,'ArrowDown');assert.match(nodes['#result'].textContent,/GOOD/)
hit(5.5,'ArrowRight');assert.match(nodes['#result'].textContent,/MISS/)
assert.equal(clicks-baseline,1)
assert.equal(nodes['#effects'].words.length,0)
hit(6.4,'ArrowUp');assert.match(nodes['#result'].textContent,/TOO EARLY/)
hit(6.98,'ArrowUp');assert.match(nodes['#result'].textContent,/TOO LATE/)
motion.matches=false
await nodes['#reset'].onclick()
const wasd=['KeyA','KeyS','KeyW','KeyD']
const keys=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight']
const times=[]
for(const review of [false,true])pairs.forEach((_,i)=>{
 const t=review?40+2*i:4+4*i
 if(!review)times.push(t,t+.75)
 const fr=t+(review?0:1.5),en=t+(review?1:2.75)
 times.push(fr,fr+secondWordMs[i][0]/1000,en,en+secondWordMs[i][1]/1000)
})
assert.equal(times.length,90)
const rewards={10:'GREAT',20:'AWESOME',30:'AMAZING',50:'INCREDIBLE',90:'FULL COMBO'}
for(const count of [90,45]){
 let combo=0
 for(const t of times.slice(0,count)){
 audio.currentTime=t+.1;frame()
 hit(t,keys['←↓↑→'.indexOf(nodes['#n0'].textContent)])
 combo++
 assert.equal(nodes["#status"].textContent,combo+"× COMBO")
 assert.equal(nodes['#effects'].words.length,15)
 if(rewards[combo])assert.equal(nodes['#award'].textContent,combo+'× '+rewards[combo]+'!')
 }
 audio.currentTime=60.2;frame()
 assert.equal(nodes['#hint'].textContent,count+' / 90 words hit · Best combo '+count)
 assert.equal(nodes.h1.words.join(''),count===90?'100%':'50%')
 await nodes['#reset'].onclick()
}
console.log('90 word cues, replay and 0%, 50%, 100% passed')

keyboard.onkeydown({code:'Escape',preventDefault(){}})
assert.equal(nodes['#transport'].hidden,true)
assert.equal(choices().length,4)
choices()[0].onclick()
assert.equal(Number(nodes["#timeline"].value),0)
await nodes['#start'].onclick()
for(let i=0;i<4;i++)escapeMenu()
assert.equal(nodes['#cover'].hidden,false)
console.log('Title, levels, lessons, stages, exit and re-entry passed')

nodes['#launch'].onclick()
for(let depth=0;depth<2;depth++){
 assert.ok(choices()[depth*2].words.includes("Avg. best 100%  ·  1/"+(depth?4:16)+" stages played"))
 choices()[depth*2].onclick()
}
assert.ok(choices()[0].words.includes('Best 100%  ·  Last 50%'))
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.etre-listen')),{best:100,last:50})
localStorage.setItem=()=>{throw Error('blocked')}
choices()[0].onclick()
await nodes['#start'].onclick()
audio.currentTime=60.2;frame()
escapeMenu()
assert.ok(choices()[0].words.includes('Best 100%  ·  Last 0%'))
assert.match(nodes['#saveNote'].textContent,/session/)
console.log('Best, last, menu averages, incomplete run and session fallback passed')
localStorage.setItem=(k,v)=>storage.set(k,v)
assert.equal(nodes['#language'].hidden,true)
assert.equal(nodes.html.lang,'en')
choices()[0].onclick()
await nodes['#start'].onclick()
audio.currentTime=6.9;frame()
assert.equal(nodes.h2.words.join(''),'I am')
console.log('English override and hidden selector passed')
for(const [count,label] of [[0,'Start small'],[45,'Keep going'],[62,'Keep going'],[63,'Nice rhythm'],[71,'Nice rhythm'],[72,'Great work'],[80,'Great work'],[81,'Excellent rhythm'],[89,'Excellent rhythm'],[90,'Full combo']]){
 await nodes['#reset'].onclick()
 assert.equal(nodes['#verdict'].hidden,true)
 for(const t of times.slice(0,count)){
 audio.currentTime=t+.1;frame()
 hit(t,keys['←↓↑→'.indexOf(nodes['#n0'].textContent)])
 }
 audio.currentTime=60.2;frame()
 assert.equal(nodes['#verdict'].hidden,false)
 assert.ok(nodes['#verdict'].textContent.startsWith(label))
}
console.log('Result feedback tiers and reset passed')
for(const [index,rate,duration] of [[0,.5,'2:00'],[2,2,'0:30'],[1,1,'1:00']]){
 escapeMenu()
 choices()[0].onclick()
 nodes['#speed'+index].click()
 assert.equal(nodes.time.textContent,'0:00 / '+duration)
 escapeMenu()
 choices()[0].onclick()
 assert.equal(nodes.time.textContent,'0:00 / '+duration)
 await nodes['#start'].onclick()
 assert.equal(nodes['#speeds'].hidden,false)
 for(const t of times){
 audio.currentTime=t/rate+.1;frame()
 hit(t/rate,(rate===1?keys:wasd)['←↓↑→'.indexOf(nodes['#n0'].textContent)])
 }
 audio.currentTime=60/rate+.1;frame()
 assert.equal(nodes.time.textContent,duration+' / '+duration)
 assert.equal(nodes.h1.words.join(''),'100%')
}
console.log('Speed memory, duration and 90/90 passed at 0.5x, 2x and 1x')
for(const pause of [true,false]){
 await nodes['#reset'].onclick()
 hit(4,'ArrowLeft')
 if(pause)await nodes['#play'].onclick()
 const saved=storage.get('ffr.score.v1.etre-listen')
 await nodes['#reset'].onclick()
 assert.equal(Number(nodes["#timeline"].value),0)
 assert.equal(nodes['#start'].hidden,true)
 assert.equal(storage.get('ffr.score.v1.etre-listen'),saved)
 hit(4,'ArrowLeft')
 assert.equal(nodes['#status'].textContent,'1× COMBO')
}
console.log('Active and paused restart passed')
escapeMenu()
escapeMenu()
assert.ok(choices()[0].words.includes('L’alphabet'))
choices()[0].click()
const verbScore=storage.get('ffr.score.v1.etre-listen')
for(const [index,rate] of [[1,1],[0,.5],[2,2]]){
 choices()[0].click()
 nodes['#speed'+index].click()
 const grid=nodes['#letters'].children
 assert.equal(grid.length,26)
 for(const letter of grid){
 await letter.onclick()
 assert.equal(nodes.h1.words.join(''),letter.textContent)
 }
 await nodes['#start'].click()
 audio.currentTime=.1+3/rate;frame()
 assert.equal(nodes.h1.words.join(''),'A')
 audio.currentTime=.1+4.12/rate;frame()
 assert.equal(nodes.h1.words.join(''),'A')
 audio.currentTime=.1+4.21/rate;frame()
 assert.equal(nodes.h1.words.join(''),'B')
 await nodes['#reset'].click()
 for(let i=0;i<52;i++){
 const t=(i<26?4+2*i:56+i-26)/rate
 audio.currentTime=t+.1;frame()
 assert.equal(nodes.h1.words.join(''),String.fromCharCode(65+i%26))
 hit(t,(rate===1?keys:wasd)['←↓↑→'.indexOf(nodes['#n0'].textContent)])
 assert.equal(nodes.h1.words.join(''),i===51?'A–Z':String.fromCharCode(65+(i+1)%26))
 }
 audio.currentTime=84/rate+.2;frame()
 assert.equal(nodes.h1.words.join(''),'100%')
 assert.match(nodes['#hint'].textContent,/52 \/ 52 letters hit/)
 assert.deepEqual(nodes.h2.words,['Rhythm score'])
 assert.equal(nodes['#start'].textContent,'Next Stage')
 nodes['#start'].click()
 assert.equal(keyboard.location.hash,'#alphabet-sound-match')
 keyboard.location.hash='#alphabet';keyboard.onhashchange()
}
assert.equal(storage.get('ffr.score.v1.etre-listen'),verbScore)
assert.equal(JSON.parse(storage.get('ffr.score.v1.alphabet-listen')).best,100)
escapeMenu()
choices()[2].click();choices()[0].click()
assert.equal(nodes.h1.words.join(''),'Être')
console.log('Alphabet previews, 52 cues at all speeds, isolated scores and return to Être passed')
async function liveSpeed(secondCue){
 nodes['#speed1'].click()
 await nodes['#start'].click()
 hit(4,'ArrowLeft')
 nodes['#speed0'].click()
 frame()
 assert.equal(Number(nodes["#timeline"].value).toFixed(2),'4.00')
 await nodes['#play'].click()
 nodes['#speed2'].click()
 await nodes['#play'].click()
 assert.equal(Number(nodes["#timeline"].value).toFixed(2),'4.00')
 hit(4+(secondCue-4)/2,'ArrowDown')
 assert.equal(nodes['#status'].textContent,'2× COMBO')
 await nodes['#reset'].click()
 assert.match(nodes.time.textContent,/0:00 \/ 0:/)
 escapeMenu()
 escapeMenu()
}
await liveSpeed(4.75)
choices()[0].click()
choices()[0].click()
await liveSpeed(6)
console.log('Live and paused speed changes preserve progress and combo for both lessons')
assert.equal(nodes['#heading'].textContent,'Choose a lesson')
choices()[2].click()
assert.equal(nodes['#heading'].textContent,'Choose a stage')
choices()[0].click()
assert.deepEqual(nodes['#trail'].words,['Home','Menu','01 / Beginner','03 / Être','01 / Listen & Remember'])
await nodes['#start'].click()
nodes['#trail'].children[2].click()
assert.equal(nodes['#track'].hidden,true)
assert.equal(nodes['#heading'].textContent,'Choose a lesson')
choices()[0].click()
choices()[0].click()
assert.deepEqual(nodes['#trail'].words,['Home','Menu','01 / Beginner','01 / L’alphabet','01 / Listen & Repeat'])
nodes['#trail'].children[3].click()
assert.equal(nodes['#heading'].textContent,'Choose a stage')
nodes['#trail'].children[1].click()
assert.equal(nodes['#heading'].textContent,'Choose a level')
assert.deepEqual(nodes['#trail'].words,['Home','Menu'])
nodes['#trail'].children[0].click()
assert.equal(nodes['#cover'].hidden,false)
assert.equal(keyboard.location.hash,'')
nodes['#launch'].click()
console.log('Breadcrumb navigation passed')
choices()[0].click()
const slider=nodes['#timeline']
function seek(t){
 slider.value=String(t);slider.oninput();slider.onchange()
}
for(const [lesson,total] of [[0,84],[2,60]]){
 choices()[lesson].click();choices()[0].click()
 nodes['#speed1'].click()
 const saved=JSON.stringify([...storage])
 seek(12)
 await nodes['#start'].click()
 assert.equal(+slider.value,12)
 seek(24)
 assert.equal(+slider.value,24)
 assert.equal(nodes.h1.words.join(''),lesson?'Nous sommes':'K')
 await nodes['#play'].click()
 seek(4)
 assert.equal(nodes['#start'].hidden,false)
 assert.equal(nodes.h1.words.join(''),lesson?'Je suis':'A')
 await nodes['#play'].click()
 assert.equal(+slider.value,4)
 seek(total)
 assert.equal(nodes.h2.words.join(''),'Practice complete')
 assert.equal(JSON.stringify([...storage]),saved)
 await nodes['#reset'].click()
 assert.equal(+slider.value,0)
 assert.match(nodes['#seekHint'].textContent,/Drag/)
 escapeMenu();escapeMenu()
}
console.log('Both timelines: preview, forward, paused rewind, resume, practice scores and restart passed')
if(fs.existsSync('index.html')){
 const page=fs.readFileSync('index.html','utf8').split('<script>')[0]
 assert.ok(page.indexOf('id="boot"')>0 && page.indexOf('id="boot"')<page.indexOf('<main>'))
 assert.ok(page.includes('#boot:not([hidden])~*{visibility:hidden}'))
 assert.ok(page.indexOf('<footer id="credits">')>page.indexOf('id="transport"'))
 assert.ok(page.indexOf('</main>')<page.indexOf('id="homeHeader"'))
 assert.ok(page.indexOf('id="homeHeader"')<page.indexOf('id="credits"'))
 assert.ok(!page.includes('↗'))
 assert.ok(page.indexOf('id="transport"')<page.indexOf('id="trail"'))
 assert.ok(page.indexOf('id="share"')<page.indexOf('id="credits"'))
 for(const [hash,expected] of [['#alphabet-listen','A–Z'],['#numbers-listen','0–100'],['#etre-listen','Être']]){
 const ui={}
 vm.runInNewContext(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0],{localStorage,AudioContext,atob,console,window:{location:{hash}},matchMedia:()=>({matches:true}),document:{querySelector:k=>ui[k]??=node(),createElement:node,createElementNS:node},requestAnimationFrame:f=>frame=f,cancelAnimationFrame(){}})
 assert.equal(ui['#boot'].hidden,true)
 assert.equal(ui['#track'].hidden,false)
 assert.equal(ui['#share'].textContent,'Copy exercise link')
 assert.equal(ui.h1.words.join(''),expected)
 }
 console.log('Both website lesson links passed')
}
assert.ok(!fs.readFileSync('index.html','utf8').includes('id="reduce"'))
assert.equal(nodes['#share'].textContent,'Copy exercise link')
while(nodes['#cover'].hidden)escapeMenu()
assert.equal(nodes['#share'].textContent,'Copy exercise link')
console.log('Motion preference and title credits passed')
let requests=0
const titleNodes={}
let titleTick
let strokes=0
titleNodes.canvas=node()
titleNodes.canvas.clientWidth=898
titleNodes.canvas.clientHeight=739
const brush=node().getContext()
brush.lineTo=(x,y)=>{strokes+=y}
titleNodes.canvas.getContext=()=>brush
vm.runInNewContext(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0],{localStorage,AudioContext,atob,console,window:{},matchMedia:()=>motion,document:{querySelector:k=>titleNodes[k]??=node(),createElement:node,createElementNS:node},requestAnimationFrame:f=>{titleTick=f;return ++requests},cancelAnimationFrame(){}})
assert.equal(requests,1)
strokes=0;titleTick(100);const firstWave=strokes
strokes=0;titleTick(150);assert.notEqual(strokes,firstWave)
motion.matches=true;motion.notify()
titleTick(200);assert.equal(requests,3)
motion.matches=false;motion.notify()
assert.equal(requests,4)
titleNodes['#launch'].click()
assert.equal(requests,4)
titleTick(260);assert.equal(requests,5)
titleNodes['#options'].children[0].click()
titleTick(310);assert.equal(requests,6)
titleNodes['#options'].children[0].click()
titleTick(360);assert.equal(requests,7)
titleNodes['#options'].children[0].click()
titleTick(410);assert.equal(requests,8)
titleNodes['#trail'].children.at(-2).click();assert.equal(requests,8)
console.log('Continuous wave across menus and stages, single loop and reduced motion passed')
nodes['#launch'].click()
choices()[0].click()
assert.ok(choices()[1].words.includes('Les nombres'))
choices()[1].click()
const numbers=JSON.parse(fs.readFileSync('numbers.json','utf8'))
assert.deepEqual(numbers.map(row=>+row[0]),[...Array(21).keys(),30,40,50,60,70,80,90,100])
for(const [index,rate] of [[0,.5],[1,1],[2,2]]){
 choices()[0].click()
 nodes['#speed'+index].click()
 const pad=nodes['#letters'].children
 assert.equal(pad.length,29)
 for(const [i,button] of pad.entries()){
 await button.onclick()
 assert.equal(nodes.h2.words.join(''),numbers[i][1])
 }
 await nodes['#start'].click()
 assert.equal(nodes.time.textContent.split(' / ')[1],rate===1?'1:00':rate===2?'0:30':'2:00')
 const sequence=numbers.flatMap(([n,fr,ipa,en])=>[[n,fr],[n,en]])
 for(const [i,[n,name]] of sequence.entries()){
 const t=(2+i)/rate
 audio.currentTime=t+.1-.5/rate;frame()
 assert.equal(nodes.h1.words.join(''),n)
 audio.currentTime=t+.1;frame()
 assert.equal(nodes.h1.words.join(''),n)
 assert.equal(nodes.h2.words.join(''),name)
 hit(t,keys['←↓↑→'.indexOf(nodes['#n0'].textContent)])
 if(i+1<sequence.length)assert.equal(nodes.h1.words.join(''),sequence[i+1][0])
 }
 audio.currentTime=60/rate+.11;frame()
 assert.equal(nodes.h1.words.join(''),'100%')
 assert.match(nodes['#hint'].textContent,/58 \/ 58 taps/)
 assert.deepEqual(nodes.h2.words,['Rhythm score'])
 assert.equal(nodes['#start'].textContent,'Next Stage')
 nodes['#start'].click()
 assert.equal(keyboard.location.hash,'#numbers-connect')
 keyboard.location.hash='#numbers';keyboard.onhashchange()
}
assert.equal(JSON.parse(storage.get('ffr.score.v1.numbers-listen')).best,100)
console.log('Numbers passed: 29 buttons, ascending and descending, 58 taps at each speed')
assert.equal(keyboard.location.hash,'#numbers')
choices()[0].click()
assert.equal(keyboard.location.hash,'#numbers-listen')
assert.equal(nodes['#share'].textContent,'Copy exercise link')
for(const hash of ['#levels','#beginner','#alphabet','#numbers','#etre','#etre-listen','#alphabet-listen','#numbers-listen','']){
 keyboard.location.hash=hash;keyboard.onhashchange()
 assert.equal(keyboard.location.hash,hash)
 if(hash==='#numbers-listen')assert.deepEqual(nodes['#trail'].words,['Home','Menu','01 / Beginner','02 / Les nombres','01 / Listen & Repeat'])
 assert.equal(nodes['#homeHeader'].hidden,!!hash)
 if(hash)assert.equal(nodes['#trail'].children[0].children[0],nodes['#brandIcon'])
 assert.equal(nodes['#beatSwitch'].hidden,!hash.endsWith('-listen'))
 assert.equal(nodes['#track'].hidden,!hash.endsWith('-listen'))
 assert.equal(nodes['#cover'].hidden,!!hash)
}
console.log('Menu, lesson and exercise routes passed')
keyboard.location.hash='#numbers-connect';keyboard.onhashchange()
assert.equal(nodes['#transport'].hidden,true)
assert.equal(nodes['#connect'].hidden,false)
assert.equal(nodes['#trail'].words.at(-1),'02 / Connect')
await new Promise(resolve=>setImmediate(resolve))
assert.equal(loops,1,'Connect must play before the first card')
assert.equal(nodes['#beatSwitch'].hidden,false)
nodes['#beatSwitch'].click()
escapeMenu()
assert.equal(nodes['#beatSwitch'].hidden,true)
assert.equal(loops,0)
choices()[1].click()
await new Promise(resolve=>setImmediate(resolve))
assert.equal(loops,0,'Muted entry stays silent')
nodes['#beatSwitch'].click()
nodes['#digits'].children[0].click()
await new Promise(resolve=>setImmediate(resolve))
assert.equal(loops,1)
nodes['#beatSwitch'].click()
assert.equal(loops,0)
assert.equal(nodes['#beatSwitch'].title,'Unmute background music')
assert.equal(storage.get('ffr.musicMuted'),'true')
nodes['#beatSwitch'].click()
assert.equal(nodes['#beatSwitch'].title,'Mute background music')
await new Promise(resolve=>setImmediate(resolve))
assert.equal(loops,1)
nodes['#retryPairs'].click()
assert.equal(loops,1)
async function checkReview(id,count,misses,detail){
 const root=nodes['#'+id+'Review']
 assert.equal(root.hidden,false)
 const [header,,list]=root.children
 assert.equal(list.children.length,misses||count)
 const first=list.children[0]
 assert.match(first.words[3],detail)
 assert.equal(header.children.length,misses&&misses<count?2:1)
 if(misses&&misses<count){
  header.children[1].click()
  assert.equal(list.children.length,count)
  assert.equal(list.children.filter(t=>t.className==='missed').length,misses)
  header.children[1].click()
  assert.equal(list.children.length,misses)
 }
 await new Promise(resolve=>setImmediate(resolve))
 const before=clips
 list.children[0].click()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(clips,before+1)
 assert.equal(loops,0)
}
const opening=()=>nodes['#digits'].children.map(b=>b.textContent).sort().join(',')
let lastOpening=opening()
const values=new Map(numbers.map(([n,name])=>[name,n]))
for(const expected of [100,97]){
 nodes['#retryPairs'].click()
 assert.notEqual(opening(),lastOpening)
 lastOpening=opening()
 const seen=new Set()
 for(const [i,size] of [4,5,6,7,7].entries()){
  const words=nodes['#words'].children,digits=nodes['#digits'].children
  assert.equal(words.length,size)
  for(const [j,word] of words.entries()){
   seen.add(word.textContent)
   const digit=digits.find(d=>d.textContent===values.get(word.textContent))
   if(expected===97&&!i&&!j){
    word.click();digits.find(d=>d!==digit).click()
    assert.equal(word.className,'wrong')
   }
   digit.click();word.click()
   assert.ok(word.disabled&&digit.disabled)
   assert.equal(nodes['#wires'].children.length,j+1)
  }
  if(i<4)nodes['#advancePairs'].click()
 }
 assert.equal(seen.size,29)
 assert.equal(nodes['#pairScore'].textContent,expected+'%')
 await checkReview('pair',29,expected===100?0:1,expected===100?/First try/:/You chose/)
 assert.equal(loops,0)
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.numbers-connect')),{best:100,last:97})
assert.equal(nodes['#advancePairs'].textContent,'Next Stage')
nodes['#advancePairs'].click()
assert.equal(keyboard.location.hash,'#numbers-checkout')
assert.equal(nodes['#track'].hidden,true)
assert.equal(nodes['#connect'].hidden,true)
assert.equal(nodes['#checkout'].hidden,false)
assert.equal(nodes['#beatSwitch'].hidden,false)
assert.equal(nodes['#trail'].words.at(-1),'03 / Checkout')
const prices=JSON.parse(fs.readFileSync('checkout.json','utf8'))
const amounts=[5000,2000,1000,500,200,100]
const cash=nodes['#wallet'].children
const pay=nodes['#payCash']
const allPrices=prices.flat()
for(const [price,spoken] of allPrices){
 assert.doesNotMatch(spoken,/ça fait|dollar|sous/i)
 assert.equal(price%100,0)
 assert.equal(spoken,numbers.find(([n])=>Number(n)===price/100)[1])
 const wav=fs.readFileSync('public/audio/price-'+price+'.wav')
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.ok(wav.length>10000)
}
cash[0].click();nodes['#undoCash'].click()
assert.equal(nodes['#sum'].textContent,'$0')
nodes['#cashRestart'].click()
for(const expected of [100,90]){
 const openingPrice=nodes['#cashCaption'].textContent
 nodes['#cashRestart'].click()
 if(expected===100)assert.notEqual(nodes['#cashCaption'].textContent,openingPrice)
 const seen=new Set()
 for(let i=0;i<10;i++){
  assert.equal(nodes['#cashRound'].textContent,'Round '+(i+1)+' / 10')
  assert.equal(nodes['#cashCaption'].hidden,true)
  const [cents]=allPrices.find(([,phrase])=>nodes['#cashCaption'].textContent.endsWith(' · '+phrase))
  seen.add(cents)
  assert.equal(cash.length,6)
  assert.equal(pay.disabled,true)
  if(i===0){
   await nodes['#listenPrice'].click()
   await nodes['#listenPrice'].click()
  }
  if(expected===90&&i===1){
   await new Promise(resolve=>setImmediate(resolve))
   const before=clips
   cash[0].click();cash[0].click();cash[0].click();pay.click()
   await new Promise(resolve=>setImmediate(resolve))
   assert.equal(clips,before+1)
   assert.equal(nodes['#cashCaption'].hidden,false)
   assert.ok(nodes['#cashCaption'].textContent.startsWith('$'+(cents/100)+' · '))
   assert.match(nodes['#cashFeedback'].textContent,/Too much/)
   assert.equal(pay.textContent,'Next purchase')
   assert.ok(cash.every(key=>key.disabled))
   assert.equal(nodes['#skipCash'].hidden,true)
   pay.click()
   continue
  }
  let left=cents
  amounts.forEach((v,k)=>{while(left>=v){assert.ok(!cash[k].hidden);cash[k].click();left-=v}})
  assert.equal(left,0)
  assert.equal(nodes['#sum'].textContent,'$'+(cents/100))
  pay.click()
  if(i<9){assert.equal(nodes['#cashCaption'].hidden,false);pay.click()}
 }
 assert.equal(seen.size,10)
 assert.equal(nodes['#cashScore'].textContent,expected+'%')
 await checkReview('cash',10,expected===100?0:1,expected===100?/First try/:/You paid \$150/)
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.numbers-checkout')),{best:100,last:90})
nodes['#cashRestart'].click()
for(let i=0;i<10;i++){
 await new Promise(resolve=>setImmediate(resolve))
 const before=clips
 assert.equal(nodes['#skipCash'].hidden,false)
 nodes['#skipCash'].click()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(clips,before+1)
 assert.equal(nodes['#cashCaption'].hidden,false)
 assert.equal(nodes['#skipCash'].hidden,true)
 assert.equal(pay.disabled,false)
 if(i===9)assert.equal(pay.textContent,'See score')
 pay.click()
}
assert.equal(nodes['#cashScore'].textContent,'0%')
assert.match(nodes['#cashFeedback'].textContent,/10 skipped/)
await checkReview('cash',10,10,/Skipped/)
assert.equal(pay.textContent,'Next Stage')
pay.click()
assert.equal(keyboard.location.hash,'#numbers-bingo')
assert.equal(nodes['#checkout'].hidden,true)
keyboard.location.hash='#numbers-checkout';keyboard.onhashchange()
for(let i=0;i<10;i++){
 cash[0].click();cash[0].click();cash[0].click()
 pay.click()
 assert.equal(pay.textContent,i===9?'See score':'Next purchase')
 assert.equal(nodes['#cashCaption'].hidden,false)
 pay.click()
}
assert.equal(nodes['#cashScore'].textContent,'0%')
assert.match(nodes['#cashFeedback'].textContent,/· 0 skipped/)
console.log('Checkout: whole dollars, one attempt, automatic corrections, scores and navigation passed')

const spokenNumbers=new Map(numbers.map(([n])=>[fs.readFileSync('public/audio/number-'+n+'.wav','base64'),n]))
let called
const decode=AudioContext.prototype.decodeAudioData
AudioContext.prototype.decodeAudioData=function(a){
 called=spokenNumbers.get(Buffer.from(a).toString('base64'))
 return decode.call(this,a)
}
const settle=()=>new Promise(resolve=>setImmediate(resolve))
keyboard.location.hash='#numbers-bingo';keyboard.onhashchange()
assert.equal(nodes['#bingo'].hidden,false)
assert.equal(nodes['#trail'].words.at(-1),'04 / Bingo')
assert.equal(nodes['#beatSwitch'].hidden,false)
assert.equal(nodes['#transport'].hidden,true)
const cells=()=>nodes['#bingoGrid'].children
const cardSet=()=>cells().map(t=>t.textContent).sort().join(',')
const lineSets=[[0,5,10,15],[3,6,9,12]]
for(let n=0;n<4;n++){
 lineSets.push([0,1,2,3].map(i=>n*4+i),[0,1,2,3].map(i=>n+4*i))
}
let lastScore
for(let run=0;run<12;run++){
 let total=0
 const previous=storage.get('ffr.score.v1.numbers-bingo')
 for(let round=1;round<=3;round++){
  const old=cardSet()
  nodes[round===1?'#bingoRestart':'#bingoNext'].click()
  assert.equal(nodes['#bingoRound'].textContent,'Round '+round+' of 3')
  await settle()
  assert.notEqual(cardSet(),old)
  assert.equal(loops,1)
  assert.equal(cells().length,16)
  assert.equal(new Set(cells().map(t=>t.textContent)).size,16)
  const seen=new Set()
  for(let turn=1;turn<=16;turn++){
   const digit=called
   assert.ok(!seen.has(digit))
   seen.add(digit)
   const tile=cells().find(t=>t.textContent===digit)
   assert.ok(tile&&!tile.disabled)
   nodes['#bingoReplay'].click();await settle()
   assert.equal(called,digit)
   if(run%2&&turn===1){
    cells().find(t=>t!==tile).click();await settle()
    assert.equal(called,digit)
    assert.match(nodes['#bingoMessage'].textContent,/Listen again/)
   }
   tile.click();await settle()
   const wins=lineSets.filter(line=>line.every(i=>seen.has(cells()[i].textContent)))
   assert.equal(nodes['#bingoNext'].hidden,!wins.length)
   if(wins.length){
    assert.equal(loops,0)
    assert.equal(cells().filter(t=>t.className==='winning').length,new Set(wins.flat()).size)
    total+=turn
    lastScore=Math.round((total-round*(run%2))*100/total)
    if(round<3){
     assert.equal(nodes['#bingoNext'].textContent,'Next Round')
     assert.equal(storage.get('ffr.score.v1.numbers-bingo'),previous)
    }
    assert.equal(nodes['#bingoCount'].textContent,lastScore+'% accuracy')
    if(round===3){
     await checkReview('bingo',total,3*(run%2),run%2?/You chose/:/First try/)
     assert.equal(called,nodes['#bingoReview'].children[2].children[0].words[1])
    }else assert.equal(nodes['#bingoReview'].hidden,true)
    break
   }
  }
 }
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.numbers-bingo')),{best:100,last:lastScore})
assert.equal(nodes['#bingoNext'].textContent,'Next Level')
nodes['#bingoNext'].click()
assert.equal(keyboard.location.hash,'#etre-listen')
assert.equal(nodes['#bingo'].hidden,true)
console.log('Bingo: 12 shuffled games, audio calls, retries, line detection, accuracy and progression passed')
const have=JSON.parse(fs.readFileSync('avoir.json'))
for(const [index,rate] of [[0,.5],[2,2],[1,1]]){
 keyboard.location.hash='#avoir-listen';keyboard.onhashchange()
 assert.equal(nodes.h1.words.join(''),'Avoir')
 nodes['#speed'+index].click()
 const before=clips
 await nodes['#start'].click()
 assert.equal(clips-before,45)
 for(const review of [false,true])have.pairs.forEach(([fr,en],i)=>{
  const base=review?40+i*2:4+i*4
  for(const [offset,language] of (review?[[0,0],[1,1]]:[[0,0],[1.5,0],[2.75,1]])){
   const delay=have.secondWordMs[i][language]
   for(const dt of delay?[0,delay/1000]:[0]){
    const t=(base+offset+dt)/rate
    audio.currentTime=t+.1;frame()
    assert.equal(nodes.h1.words.join(''),fr)
    assert.equal(nodes.h2.words.join(''),en)
    hit(t,keys['←↓↑→'.indexOf(nodes['#n0'].textContent)])
   }
  }
 })
 audio.currentTime=60/rate+.2;frame()
 assert.match(nodes['#hint'].textContent,/87 \/ 87 words hit/)
 assert.equal(nodes['#start'].textContent,'Next Stage')
 escapeMenu()
}
assert.equal(JSON.parse(storage.get('ffr.score.v1.avoir-listen')).best,100)
console.log('Avoir passed at all speeds')

const letterAudio=new Map(JSON.parse(fs.readFileSync('alphabet.json')).map(([ch])=>[fs.readFileSync('public/audio/letter-'+ch+'.wav','base64'),ch]))
let spokenLetter,plays=0
AudioContext.prototype.decodeAudioData=function(a){
 spokenLetter=letterAudio.get(Buffer.from(a).toString('base64'))
 plays++
 return decode.call(this,a)
}
keyboard.location.hash='#alphabet-sound-match';keyboard.onhashchange()
assert.equal(nodes['#sound'].hidden,false)
assert.equal(nodes['#trail'].words.at(-1),'02 / Sound Match')
for(const correct of [10,6,0]){
 nodes['#soundRestart'].click();await settle()
 const heard=new Set()
 for(let i=0;i<10;i++){
  const target=spokenLetter
  assert.ok(target&&!heard.has(target))
  heard.add(target)
  const options=nodes['#soundGrid'].children
  assert.equal(options.length,4)
  assert.equal(new Set(options.map(t=>t.textContent)).size,4)
  nodes['#soundReplay'].click();await settle()
  assert.equal(spokenLetter,target)
  const before=plays
  const right=options.find(t=>t.textContent===target)
  const wrong=options.find(t=>t!==right)
  ;(i<correct?right:wrong).click();await settle()
  assert.ok(options.every(t=>t.disabled))
  assert.equal(right.className,'marked')
  if(i>=correct){
   assert.equal(wrong.className,'wrong')
   assert.equal(plays,before+1)
   assert.equal(spokenLetter,target)
  }
  nodes['#soundNext'].click();await settle()
 }
 assert.equal(nodes['#soundResult'].textContent,correct*10+'%')
 const recap=nodes['#soundReview'].children
 assert.deepEqual(recap.map(t=>t.textContent),[...heard])
 assert.equal(recap.filter(t=>t.className==='hit').length,correct)
 recap[0].click();await settle()
 assert.equal(spokenLetter,recap[0].textContent)
 assert.equal(loops,0)
 assert.equal(nodes['#soundNext'].textContent,'Next Stage')
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.alphabet-sound-match')),{best:100,last:0})
nodes['#soundNext'].click()
assert.equal(keyboard.location.hash,'#alphabet-passport-control')
keyboard.location.hash='#alphabet-spell-it';keyboard.onhashchange()
assert.equal(nodes['#soundTitle'].textContent,'Spell It')
console.log('Sound Match: 30 prompts, replay, corrections, scoring and next lesson passed')
await settle()
for(const name of JSON.parse(fs.readFileSync('names.json')).flat()){
 const clip=fs.readFileSync('public/audio/name-'+name+'.wav','base64')
 assert.ok(fs.readFileSync('FFR.html','utf8').includes(clip))
 letterAudio.set(clip,name)
}
const scheduledLetters=[]
AudioContext.prototype.decodeAudioData=function(a){
 return {...decode.call(this,a),letter:letterAudio.get(Buffer.from(a).toString('base64'))}
}
AudioContext.prototype.createBufferSource=function(){
 const source=node(),start=source.start,stop=source.stop
 source.start=function(t){
  if(this.buffer.letter)scheduledLetters.push({letter:this.buffer.letter,t,source:this})
  start.call(this)
 }
 source.stop=function(){this.stopped=true;stop.call(this)}
 return source
}
function checkHighlights(container,name){
 const start=audio.currentTime
 for(let i=0;i<=name.length;i++){
  audio.currentTime=start+i*.85+.03
  frame()
  assert.deepEqual(container.children.map(c=>c['data-speaking']),[...name].map((_,k)=>String(i===k||i===name.length)))
 }
 audio.currentTime+=1;frame()
 assert.ok(container.children.every(c=>c['data-speaking']==='false'))
}
const typeLetter=key=>keyboard.onkeydown({key,code:key,target:nodes['#spellSlots'],preventDefault(){}})
const spellKeys=nodes['#spellKeys'].children
assert.equal(spellKeys.length,26)
const tapLetter=key=>spellKeys.find(t=>t.textContent===key).click()
const currentName=(reveal=true)=>{
 const sequence=scheduledLetters.filter(x=>!x.source.stopped).map(x=>x.letter)
 if(!reveal){
  assert.ok(sequence.every(ch=>ch.length===1),'Prompts must contain only individual letters')
  return sequence.join('')
 }
 const spoken=sequence.pop()
 assert.equal(spoken,sequence.join(''))
 return spoken
}
let lastDeck=[]
for(const perfect of [true,false]){
 nodes['#soundRestart'].click();await settle()
 const namesPlayed=[]
 for(let i=0;i<10;i++){
  const name=currentName(false)
  assert.ok(!lastDeck.includes(name))
  namesPlayed.push(name)
  assert.ok(i<9?name.length===3+Math.floor(i/3):[6,7].includes(name.length))
  assert.equal(nodes['#spellSlots'].children.length,name.length)
  assert.equal(nodes['#spellCheck'].disabled,true)
  nodes['#soundReplay'].click();nodes['#soundReplay'].click();await settle()
  assert.equal(currentName(false),name)
  const voices=scheduledLetters.filter(x=>!x.source.stopped)
  assert.ok(voices.every((x,k)=>!k||x.t-voices[k-1].t>=.8))
  tapLetter('A');typeLetter('z');typeLetter('Backspace')
  assert.equal(nodes['#spellSlots'].words.join(''),'A')
  const slots=nodes['#spellSlots']
  slots.children[2].click();tapLetter('C')
  assert.deepEqual(slots.words.slice(0,3),['A','','C'])
  slots.children[1].click();typeLetter('b')
  slots.children[0].click();tapLetter('D')
  assert.equal(slots.words.join(''),'DBC')
  slots.children[1].click();nodes['#spellErase'].click()
  assert.deepEqual(slots.words.slice(0,3),['D','','C'])
  assert.equal(nodes['#spellCheck'].disabled,true)
  nodes['#spellErase'].click();nodes['#spellErase'].click()
  assert.equal(slots.words.join(''),'')
  assert.equal(nodes['#spellErase'].disabled,true)
  slots.children[0].click()
  assert.equal(currentName(false),name)
  if(!perfect&&i===0)nodes['#spellSkip'].click()
  else{
   for(const ch of !perfect&&i===1?'ZZZ':name)i%2?tapLetter(ch):typeLetter(ch.toLowerCase())
   assert.equal(nodes['#spellCheck'].disabled,false)
   if(i%2)nodes['#spellCheck'].click()
   else typeLetter('Enter')
  }
  await settle()
  checkHighlights(nodes['#spellSlots'],name)
  assert.ok(voices.every(v=>v.source.stopped))
  assert.equal(nodes['#spellSlots'].words.join(''),name)
  assert.equal(nodes['#soundNext'].hidden,false)
  assert.equal(currentName(),name)
  nodes['#soundNext'].click();await settle()
 }
 lastDeck=namesPlayed
 assert.equal(new Set(namesPlayed).size,10)
 assert.equal(nodes['#soundResult'].textContent,perfect?'100%':'80%')
 assert.equal(nodes['#soundNext'].textContent,'Next Stage')
 nodes['#soundReview'].children[1].click();await settle()
 assert.equal(currentName(),namesPlayed[1])
 checkHighlights(nodes['#soundReview'].children[1],namesPlayed[1])
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.alphabet-spell-it')),{best:100,last:80})
nodes['#soundNext'].click()
assert.equal(keyboard.location.hash,'#alphabet-invaders')
console.log('Spell It: 20 names, letter scheduling, keyboard, touch, skip, review and navigation passed')

keyboard.location.hash='#alphabet-secret-code';keyboard.onhashchange()
const endCode=()=>scheduledLetters.filter(x=>!x.source.stopped).at(-1).source.onended()
for(const misses of [0,2,3]){
 nodes['#soundRestart'].click()
 await settle()
 const length=misses===3?3:10
 for(let i=0;i<length;i++){
  const buttons=nodes['#soundGrid'].children
  assert.equal(new Set(buttons.map(b=>b.textContent)).size,9)
  const code=currentName(false)
  assert.equal(code.length,2+Math.floor(i/2))
  assert.ok(buttons.every(b=>b.disabled))
  typeLetter(code[0])
  assert.equal(nodes['#codeSlots'].words.join(''),'')
  const oldEnd=scheduledLetters.at(-1).source.onended
  nodes['#soundReplay'].click();await settle()
  oldEnd()
  assert.ok(buttons.every(b=>b.disabled))
  assert.equal(currentName(false),code)
  endCode()
  assert.ok(buttons.every(b=>!b.disabled))
  const guess=i<misses?[...code].reverse().join(''):code
  for(const ch of guess)i%2?typeLetter(ch):buttons.find(b=>b.textContent===ch).click()
  assert.equal(nodes['#codeSlots'].words.join(''),guess)
  assert.equal(nodes['#soundNext'].textContent,i===length-1?'See score':'Next round')
  nodes['#soundNext'].click();await settle()
 }
 assert.equal(loops,0)
 assert.equal(nodes['#soundResult'].textContent,(length-misses)*10+'%')
 const review=nodes['#soundReview'].children
 assert.equal(review.length,length)
 assert.equal(review.filter(t=>t.className==='missed').length,misses)
 review[0].click();await settle()
 assert.equal(currentName(false),review[0].words[0])
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.alphabet-secret-code')),{best:100,last:0})
nodes['#soundNext'].click()
assert.equal(keyboard.location.hash,'#numbers-listen')
assert.equal(nodes['#sound'].hidden,true)
for(const route of ['alphabet-sound-match','alphabet-spell-it','alphabet-secret-code']){
 keyboard.location.hash='#'+route;keyboard.onhashchange()
 nodes['#soundRestart'].click();await settle()
 assert.equal(nodes['#codeSlots'].hidden,route!=='alphabet-secret-code')
 assert.equal(nodes['#spellPanel'].hidden,route!=='alphabet-spell-it')
}
console.log('Secret Code: audio gate, replays, lengths, lives, scoring, review and routing passed')
keyboard.location.hash='#alphabet-passport-control';keyboard.onhashchange()
assert.equal(nodes['#trail'].words.at(-1),'03 / Passport Control')
for(const score of [100,0,50]){
 nodes['#soundRestart'].click();await settle()
 const names=[]
 let altered=0
 for(let i=0;i<10;i++){
  const name=currentName(false)
  names.push(name)
  const printed=nodes['#passLetters'].words.join('')
  const errors=[...name].map((c,k)=>c===printed[k]?-1:k).filter(k=>k>=0)
  assert.ok(errors.length<=1)
  altered+=errors.length
  nodes['#soundReplay'].click();await settle()
  assert.equal(currentName(false),name)
  if(!errors.length)nodes[score===0?'#passNoBtn':'#passYes'].click()
  else if(score===50)nodes['#passYes'].click()
  else{
   nodes['#passNoBtn'].click()
   assert.equal(nodes['#soundNext'].hidden,true)
   nodes['#passLetters'].children[(errors[0]+Number(score===0))%name.length].click()
  }
  await settle()
  assert.equal(currentName(),name)
  assert.equal(nodes['#passLetters'].words.join(''),name)
  assert.equal(nodes['#passStamp'].textContent,errors.length?'Rejected':'Approved')
  assert.equal(nodes['#soundNext'].hidden,false)
  nodes['#soundNext'].click();await settle()
 }
 assert.equal(altered,5)
 assert.equal(new Set(names).size,10)
 assert.equal(nodes['#soundResult'].textContent,score+'%')
 assert.equal(nodes['#soundReview'].children.filter(c=>c.className==='missed').length,10-score/10)
 nodes['#soundReview'].children[0].click();await settle()
 assert.equal(currentName(),names[0])
}
assert.deepEqual(JSON.parse(storage.get('ffr.score.v1.alphabet-passport-control')),{best:100,last:50})
nodes['#soundNext'].click()
assert.equal(keyboard.location.hash,'#alphabet-invaders')
assert.equal(nodes['#passport'].hidden,true)
console.log('Passport Control: 30 inspections, decisions, corrections, reviews and routing passed')

let priorTargets=[],priorOpening=[]
for(const misses of [0,2,3]){
 nodes['#soundRestart'].click()
 nodes['#flight'].click()
 await settle()
 const waves=misses===3?3:25
 const sequence=new Set()
 for(let i=0;i<waves;i++){
  const target=currentName(false)
  assert.notEqual(target,priorTargets[i])
  sequence.add(target)
  const tiles=nodes['#targets'].children
  if(i===0){
   assert.ok(tiles.every(t=>!priorOpening.includes(t.textContent)))
   priorOpening=tiles.map(t=>t.textContent)
  }
  assert.equal(tiles.length,i<8?3:i<17?4:5)
  assert.equal(new Set(tiles.map(t=>t.textContent)).size,tiles.length)
  assert.ok(tiles.every(t=>t.disabled))
  endCode()
  assert.ok(tiles.every(t=>!t.disabled))
  if(!i){
   nodes['#flight'].click()
   assert.equal(nodes['#flight'].textContent,'Resume')
   nodes['#flight'].click();await settle()
   assert.equal(currentName(false),target)
   endCode()
  }
  frame(100)
  if(i<misses){
   if(!i){frame(5349);assert.ok(tiles.every(t=>!t.disabled));frame(5350)}
   else tiles.find(t=>t.textContent!==target).click()
  }else if(i%2)typeLetter(target)
  else tiles.find(t=>t.textContent===target).click()
  assert.equal(tiles.find(t=>t.textContent===target).className,'hit')
  assert.equal(nodes['#soundNext'].hidden,true)
  if(i<misses){await settle();assert.equal(currentName(false),target);endCode()}
  frame(7000);frame(7199)
  assert.equal(nodes['#soundRound'].textContent,'Wave '+(i+1)+' / 25')
  frame(7200);await settle()
 }
 assert.equal(sequence.size,waves)
 if(waves===25&&priorTargets.length)assert.ok(priorTargets.some(ch=>!sequence.has(ch)))
 priorTargets=[...sequence]
 assert.equal(nodes['#soundResult'].textContent,(waves-misses)*4+'%')
 assert.equal(nodes['#soundReview'].children.filter(t=>t.className==='missed').length,misses)
 if(!misses)assert.match(nodes['#soundTotal'].textContent,/8500 pts/)
 nodes['#soundReview'].children[0].click();await settle()
 assert.equal(currentName(false),[...sequence][0])
}
nodes['#soundNext'].click()
assert.equal(keyboard.location.hash,'#numbers-listen')
assert.equal(nodes['#invasion'].hidden,true)
console.log('Invaders: all waves, keyboard, touch, pause, timeout, lives, combo and review passed')
await import('./analytics.test.mjs')
const lines=JSON.parse(fs.readFileSync('chat.json')).flat()
let chatVoice,chatTimer,chatDelay
keyboard.performance={now:()=>0}
const makeVoice=AudioContext.prototype.createBufferSource
AudioContext.prototype.createBufferSource=function(){
 const source=makeVoice.call(this)
 const start=source.start
 source.start=function(t){if(!this.loop){chatVoice=this;this.scheduledAt=t}start.call(this,t)}
 return source
}
keyboard.setTimeout=(fn,delay)=>{chatDelay=delay;chatTimer=fn;return 1}
keyboard.clearTimeout=()=>{chatTimer=undefined}
keyboard.location.hash='#etre-text-me';keyboard.onhashchange()
assert.equal(nodes['#chatBox'].className,'')
assert.equal(nodes['#translate']['aria-pressed'],'true')
nodes['#translate'].click()
assert.equal(nodes['#chatBox'].className,'frenchOnly')
assert.equal(nodes['#translate']['aria-pressed'],'false')
const lastTopics=()=>JSON.parse(storage.get('ffr.textMe.lastTopics'))
for(const mistakes of [2,0]){
 const prior=lastTopics()
 nodes['#chatRestart'].click()
 assert.equal(nodes['#chatBox'].className,'')
 assert.notEqual(lastTopics()[0],prior[0])
 assert.ok(lastTopics().some(x=>!prior.includes(x)))
 let firstLine
 const used=new Set()
 for(let i=0;i<10;i++){
  const draft=nodes['#draft'].textContent
  const line=lines.find((row,index)=>(i===0||index===firstLine+i)&&row[3].replace(/\[.*?\]/,'___')===draft)
  const word=line[3].match(/\[(.*?)\]/)[1]
  if(i===0)firstLine=lines.indexOf(line)
  else assert.equal(lines.indexOf(line),firstLine+i)
  assert.equal(nodes['#chatCount'].textContent,'Reply '+(i+1)+' / 10')
  assert.equal(lines.indexOf(line)%10,i)
  used.add(word)
  const opts=nodes['#chatOptions'].children
  assert.equal(new Set(opts.map(x=>x.textContent)).size,3)
  opts.find(x=>(x.textContent===word)===(i>=mistakes)).click()
  assert.equal(nodes['#draft'].textContent,draft.replace('___',word))
  assert.equal(nodes['#chatNext'].hidden,true)
  await settle()
  assert.equal(chatTimer,undefined)
  assert.equal(chatVoice.scheduledAt,audio.currentTime+.32)
  chatVoice.onended()
  if(!i){
   nodes['#chatReplay'].click()
   assert.equal(chatTimer,undefined)
   await settle()
   assert.equal(chatVoice.scheduledAt,audio.currentTime)
   chatVoice.onended()
  }
  assert.equal(chatDelay,i<mistakes?2800:1800)
  assert.ok(opts.every(x=>x.disabled))
  assert.equal(opts.some(x=>x.className==='chatWrong'),i<mistakes)
  assert.equal(opts.find(x=>x.className==='chatRight').textContent,'✓ '+word)
  assert.ok(nodes['#chatStatus'].textContent.includes(word))
  assert.equal(nodes['#chatStatus'].className,i<mistakes?'chatHint':'chatHint positive')
  assert.equal(nodes['#chatStatus'].textContent.startsWith('Correct! '),i>=mistakes)
  const tick=chatTimer
  chatTimer=undefined
  tick()
 }
 assert.equal(used.size,6)
 assert.equal(nodes['#chatPercent'].textContent,(100-10*mistakes)+'%')
 assert.equal(nodes['#chatReview'].children.length,mistakes||10)
 const chatFilter=nodes['#chatFilter'],chatReview=nodes['#chatReview']
 assert.equal(chatFilter.hidden,!mistakes)
 if(mistakes){
  assert.ok(chatReview.children.every(b=>b.className==='chatMiss'))
  assert.equal(chatFilter.textContent,'Show all answers')
  chatFilter.click()
  assert.equal(chatReview.children.length,10)
  assert.equal(chatReview.children.filter(b=>b.className==='chatHit').length,8)
  assert.equal(chatFilter.textContent,'Show mistakes only')
  chatFilter.click()
  assert.equal(chatReview.children.length,mistakes)
 }
 nodes['#chatReview'].children[0].click()
 await settle()
}
assert.equal(JSON.parse(storage.get('ffr.score.v1.etre-text-me')).best,100)
nodes['#chatNext'].click()
assert.equal(keyboard.location.hash,'#avoir-listen')
console.log('Text Me: translations, one conversation of 10 replies, six conjugations, review, scores and next lesson passed')
keyboard.location.hash='#etre-swipe-it';keyboard.onhashchange()
const swCard=nodes['#swCard']
swCard.setPointerCapture=()=>{}
for(const mistakes of [3,0]){
 nodes['#swRestart'].click()
 const covered=new Set()
 let valid=0
 for(let i=0;i<15;i++){
  const phrase=nodes['#swPhrase'].textContent
  const [answer,meaning]=pairs.find(([fr])=>fr.split(' ')[0]===phrase.split(' ')[0])
  covered.add(answer.split(' ')[1])
  assert.equal(nodes['#swMeaning'].textContent,meaning)
  if(phrase===answer)valid++
  const right=(phrase===answer)===(i>=mistakes)
  if(i%3===0){
   const e={button:0,pointerId:1,clientX:100,clientY:50}
   swCard.onpointerdown(e);swCard.onpointerup({...e,clientX:110})
   assert.equal(nodes['#swFeedback'].hidden,true)
   swCard.onpointerdown(e);swCard.onpointerup({...e,clientX:right?185:15})
  }else if(i%3===1)keyboard.onkeydown({code:right?'ArrowRight':'ArrowLeft',preventDefault(){}})
  else nodes[right?'#swRight':'#swLeft'].click()
  assert.equal(nodes['#swAnswer'].textContent,answer)
  assert.equal(nodes['#swFeedback'].hidden,false)
  await settle()
  if(!i){nodes['#swReplay'].click();await settle()}
  chatVoice.onended()
  assert.equal(chatDelay,i<mistakes?2800:1800)
  assert.equal(nodes['#swFeedback'].className,i<mistakes?'swMiss':'')
  assert.equal(nodes['#swOriginal'].hidden,i>=mistakes||phrase===answer)
  assert.equal(nodes['#swStatus'].textContent.startsWith('✕'),i<mistakes)
  const advance=chatTimer;chatTimer=undefined;advance()
 }
 assert.equal(covered.size,6)
 assert.ok(valid===7||valid===8)
 assert.equal(nodes['#swScore'].textContent,mistakes?'80%':'100%')
 assert.equal(nodes['#swReview'].children.length,mistakes||15)
 const filter=nodes['#swFilter'],review=nodes['#swReview']
 assert.equal(filter.hidden,!mistakes)
 if(mistakes){
  assert.equal(filter.textContent,'Show all answers')
  assert.ok(review.children.every(b=>b.className==='swWrong'&&b.children[0].textContent==='✕'))
  filter.click()
  assert.equal(review.children.length,15)
  assert.equal(review.children.filter(b=>b.className==='swRight').length,12)
  assert.equal(filter.textContent,'Show mistakes only')
  filter.click()
  assert.equal(review.children.length,3)
 }
 review.children[0].click();await settle()
}
nodes['#swNext'].click()
assert.equal(keyboard.location.hash,'#etre-trust-issues')
console.log('Swipe It: swipes, buttons, keys, six forms, replay, scores, review and next stage passed')
for(const [route,key] of [
 ['alphabet-sound-match'],['alphabet-spell-it','spell.previous'],
 ['alphabet-passport-control','passport.previous'],['alphabet-secret-code'],
 ['avoir-blaster'],['avoir-memory'],['avoir-bag'],['etre-trust-issues'],['numbers-connect'],['numbers-checkout'],['numbers-bingo'],['etre-swipe-it'],
 ['alphabet-invaders','invaders.lastRun'],['etre-text-me','textMe.lastTopics']
]){
 const storageKey='ffr.'+(key||'opening.'+route)
 let previous
 for(let i=0;i<5;i++){
  keyboard.location.hash='#levels';keyboard.onhashchange()
  keyboard.location.hash='#'+route;keyboard.onhashchange()
  const current=storage.get(storageKey)
  assert.ok(current,route)
  assert.notEqual(current,previous,route)
  previous=current
 }
}
console.log('Fresh openings on five entries for all fourteen non-rhythm games passed')
keyboard.location.hash='#etre-trust-issues';keyboard.onhashchange()
const trustedForms=Object.fromEntries(pairs.map(([phrase])=>phrase.split(' ')))
for(const errors of [3,0]){
 nodes['#caseRestart'].click()
 assert.equal(nodes['#caseCount'].hidden,false)
 assert.ok(!fs.readFileSync('index.html','utf8').includes('id="caseEnglish"'))
 const winners=new Set(),verbsUsed=new Set()
 for(let i=0;i<10;i++){
  const cards=nodes['#suspects'].children
  assert.equal(cards.length,5)
  assert.ok(cards.every(card=>card.children[1].children.length===2))
  const correct=cards.filter(card=>{
   const line=card.children[1].children[1]
   return trustedForms[line.textContent.trim()]===line.children[0].textContent.split(' ')[0]
  })
  assert.equal(correct.length,1)
  winners.add(cards.indexOf(correct[0]))
  verbsUsed.add(correct[0].children[1].children[1].children[0].textContent.split(' ')[0])
  const choice=i<errors?cards.find(c=>c!==correct[0]):correct[0]
  if(i%2)choice.click()
  else keyboard.onkeydown({key:String(cards.indexOf(choice)+1)})
  assert.equal(nodes['#caseStatus'].className,i<errors?'fooled':'found')
  assert.equal(nodes['#suspects'].children.filter(c=>c.className==='found').length,1)
  for(const card of nodes['#suspects'].children){
   const line=card.children[1].children[1]
   const verb=line.children.find(x=>x.className==='verbKey')
   assert.equal(verb.textContent,trustedForms[line.textContent.trim()])
  }
  if(!i)nodes['#caseReplay'].click()
  await settle()
  chatVoice.onended()
  assert.equal(chatDelay,i<errors?2200:1800)
  const nextCase=chatTimer;chatTimer=undefined;nextCase()
 }
 assert.equal(winners.size,5)
 assert.equal(verbsUsed.size,6)
 assert.equal(nodes['#caseScore'].textContent,(100-errors*10)+'%')
 assert.equal(nodes['#caseReview'].children.length,errors||10)
 if(errors){nodes['#caseFilter'].click();assert.equal(nodes['#caseReview'].children.length,10)}
}
nodes['#caseNext'].click()
assert.equal(keyboard.location.hash,'#etre-text-me')
console.log('Spot the right one: five friends, exactly one correct sentence, feedback, scores, review and progression passed')
keyboard.location.hash='#avoir-bag';keyboard.onhashchange()
const bagData=JSON.parse(fs.readFileSync('bag.json'))
nodes['#bagEnglish'].click()
assert.equal(nodes['#bagHint'].hidden,true)
nodes['#bagEnglish'].click()
nodes['#bagRestart'].click()
const bagWords=new Set(),bagForms=new Set()
for(let i=0;i<10;i++){
 const subject=nodes['#bagSubject'].textContent.trim()
 const verb=bagData.people.find(p=>p[0]===subject)[1]
 bagForms.add(verb);bagWords.add(nodes['#bagNoun'].textContent)
 const opts=nodes['#bagOptions'].children
 assert.equal(new Set(opts.map(x=>x.textContent)).size,4)
 opts.find(b=>(b.textContent===verb)===(i!==0)).click()
 assert.equal(nodes['#bagVerb'].textContent,verb)
 await settle()
 chatVoice.onended()
 if(!i){
  nodes['#bagReplay'].click()
  assert.equal(chatTimer,undefined)
  await settle();chatVoice.onended()
 }
 assert.equal(chatDelay,i?1800:2800)
 const advance=chatTimer;chatTimer=undefined;advance()
}
assert.equal(bagForms.size,6)
assert.equal(bagWords.size,10)
assert.equal(nodes['#bagScore'].textContent,'90%')
assert.equal(nodes['#bagReview'].children.length,1)
nodes['#bagFilter'].click()
assert.equal(nodes['#bagReview'].children.length,10)
assert.equal(nodes['#bagNext'].textContent,'Next Stage')
console.log('Bag: ten items, six forms, English hints, replay, score and review passed')
let memNow=0,tid=0
const tasks=new Map()
keyboard.performance.now=()=>memNow
keyboard.setTimeout=(fn,ms)=>{tasks.set(++tid,{fn,at:memNow+ms});return tid}
keyboard.clearTimeout=id=>tasks.delete(id)
function advanceMemory(ms){
 const until=memNow+ms
 while(tasks.size){
  const [id,t]=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0]
  if(t.at>until)break
  tasks.delete(id);memNow=t.at;t.fn()
 }
 memNow=until
}
nodes['#bagNext'].click()
assert.equal(keyboard.location.hash,'#avoir-memory')
const tiles=nodes['#memGrid'].children
assert.equal(tiles.length,16)
const targets={'J’':'ai',Tu:'as',Il:'a',Elle:'a',On:'a',Nous:'avons',Vous:'avez',Ils:'ont',Elles:'ont'}
const pronouns=tiles.filter(t=>targets[t.textContent])
const verbs=tiles.filter(t=>!targets[t.textContent])
const matches=pronouns.map(p=>[p,verbs.splice(verbs.findIndex(v=>v.textContent===targets[p.textContent]),1)[0]])
assert.equal(matches.length,8)
advanceMemory(1500)
assert.ok(tiles.every(t=>!t.textContent&&t.className==='back'&&t['aria-label'].startsWith('Card,')))
for(const side of [0,1]){
 matches[0][side].click();matches[1][side].click()
 assert.equal(matches[0][side].className,'miss')
 advanceMemory(550)
 assert.ok(tiles.every(t=>t.className==='back'))
}
for(const [p,v] of matches){
 v.click();p.click();assert.match(p.className,/hit/);advanceMemory(400)
 assert.ok(tiles.every(t=>t.className==='back'&&!t.disabled&&!t.textContent))
}
assert.equal(nodes['#memPoints'].textContent,'1300')
assert.ok(tiles.every(t=>t.className.endsWith('back')))
nodes['#memRestart'].click()
const reset=nodes['#memGrid'].children
const wrong=reset.find(t=>t.textContent==='Tu'),bad=reset.find(t=>t.textContent==='ai')
advanceMemory(1500);wrong.click();bad.click()
assert.match(wrong.className,/miss/)
advanceMemory(60000)
assert.equal(nodes['#memReview'].children.length,1)
assert.equal(nodes['#memNext'].textContent,'Next Stage')
nodes['#memNext'].click()
assert.equal(nodes['#memory'].hidden,true)
assert.equal(tasks.size,0)
console.log('Memory Match: preview, 8 matches, combo, refill, restart, timeout, review and routing passed')
assert.equal(keyboard.location.hash,'#avoir-blaster')
const duckForms={...targets,On:'a'}
const duckCounts={}
const ducks=()=>nodes['#pond'].children.slice(0,5).map(lane=>lane.children[0])
ducks()[0].click()
nodes['#duckRestart'].click()
assert.equal(tasks.size,0)
for(let i=0;i<18;i++){
 const subject=nodes['#duckSubject'].textContent.trim()
 duckCounts[subject]=(duckCounts[subject]||0)+1
 const verb=duckForms[subject]
 assert.equal(new Set(nodes['#pond'].children.slice(0,5).map(l=>l.className)).size,5)
 const opts=ducks().map(b=>b.children[0].textContent)
 assert.equal(new Set(opts).size,5)
 const wrap=nodes['#pond'].children.slice(5).map(l=>l.children[0])
 assert.deepEqual(wrap.map(b=>b.children[0].textContent),opts)
 assert.equal(opts.length,5)
 assert.ok(opts.includes(verb))
 assert.ok(ducks().every(b=>b['aria-label']===b.children[0].textContent))
 const index=opts.findIndex(v=>(v===verb)===(i!==0))
 const beforeShot=clicks
 if(i%2)keyboard.onkeydown({key:String(index+1)})
 else (i%4?wrap:ducks())[index].click()
 assert.equal(clicks,beforeShot+2)
 assert.equal(nodes['#duckVerb'].textContent,verb)
 assert.equal(ducks()[opts.indexOf(verb)].className,'bullseye')
 assert.equal(ducks()[index].className,i?'bullseye':'offTarget')
 ducks()[index].click()
 await settle()
 advanceMemory(i?1000:1550)
}
assert.equal(Object.keys(duckCounts).length,9)
assert.ok(Object.values(duckCounts).every(n=>n===2))
assert.equal(nodes['#duckScore'].textContent,'94%')
assert.equal(nodes['#duckReview'].children.length,1)
nodes['#duckFilter'].click()
assert.equal(nodes['#duckReview'].children.length,18)
nodes['#duckReview'].children[0].click()
await settle()
assert.equal(JSON.parse(storage.get('ffr.score.v1.avoir-blaster')).best,94)
assert.equal(nodes['#duckNext'].textContent,'Back to Menu')
nodes['#duckNext'].click()
assert.equal(nodes['#blaster'].hidden,true)
console.log('Avoir Blaster: 18 shots, nine pronouns, restart, keys, feedback, scoring, review and menu passed')
