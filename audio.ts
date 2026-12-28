import numbers from './numbers.json'
import letters from './alphabet.json'
import {lang,translate} from './languages'
import have from './avoir.json'
import data from './lesson.json'
export const beat=60/data.bpm
const verbEnd=beat*(12+12*data.pairs.length)
// Single timeline for the voice clips and the playable notes.
const verbs=data.pairs.flatMap((_,i)=>[
 ...[0,1.5,3,5.5].map((offset,j)=>({
 id:4*i+j,time:(8+i*8+offset)*beat,limit:(j<2?1.45:2.3)*beat
 })),
 ...[2,3].map((j,k)=>({
 id:4*i+j,time:(8+8*data.pairs.length+i*4+k*2)*beat,limit:1.95*beat
 }))
]).sort((a,b)=>a.time-b.time)
export let avoir=false,pairs=data.pairs,secondWordMs=data.secondWordMs
// Repeat the connected French phrase before the English response.
const haveCues=have.pairs.flatMap((_,i)=>{
 const intro=8+8*i, review=8+8*have.pairs.length+4*i
 return [intro,intro+3,intro+5.5,review,review+2].map((offset,j)=>({
  id:2*i+Number(j===2||j===4),time:offset*beat,limit:1.95*beat
 }))
}).sort((a,b)=>a.time-b.time)
const alphabetCues=[...letters.map((_,id)=>({id,time:(8+4*id)*beat,limit:3.8*beat})),
 ...letters.map((_,id)=>({id,time:(8+letters.length*4+2*id)*beat,limit:1.9*beat}))]
const countCues=Array.from({length:numbers.length*2},(_,i)=>({
 id:i,time:(4+2*i)*beat,limit:1.9*beat
}))
export let speech=verbs,end=verbEnd,alphabet=false,counting=false
export function chooseLesson(id:string){
 avoir=id==='avoir-listen'
 const lesson=avoir?have:data
 pairs=lesson.pairs
 secondWordMs=lesson.secondWordMs
 alphabet=id==='alphabet-listen'
 counting=id==='numbers-listen'
 if(counting){
 speech=countCues
 end=(4+countCues.length*2)*beat
 return
 }
 speech=alphabet?alphabetCues:avoir?haveCues:verbs
 end=alphabet?(12+letters.length*6)*beat:avoir?(12+12*pairs.length)*beat:verbEnd
}
export function persianVoice(){
 return typeof speechSynthesis==='undefined'?undefined:speechSynthesis.getVoices().find(v=>/^fa([-_]|$)/i.test(v.lang))
}
export let repeatFrench=false
export class Player{
 voice=!avoir&&!alphabet&&!counting&&lang==='fa'?persianVoice():undefined
 spoken=new Set<number>()
 speak(t:number){
 if(!this.voice)return
 for(const cue of speech){
 if(cue.id%4!==3||cue.time>t||this.spoken.has(cue.time))continue
 this.spoken.add(cue.time)
 if(t-cue.time>.15)continue
 const utterance=new SpeechSynthesisUtterance(translate(Math.floor(cue.id/4),''))
 utterance.lang='fa-IR';utterance.voice=this.voice;utterance.rate=1.15;utterance.volume=this.master.gain.value
 speechSynthesis.cancel();speechSynthesis.speak(utterance)
 }
 }
 silence(){if(this.voice)speechSynthesis.cancel()}

 ctx=new AudioContext()
 master=this.ctx.createGain()
 music=this.ctx.createGain()
 clips:AudioBuffer[]=[]
 start=0
 banks=new Map<number,AudioBuffer[]>()
 scheduled:AudioScheduledSourceNode[]=[]
 constructor(public speed=1){this.music.connect(this.master);this.master.connect(this.ctx.destination)}
 async load(){
 await Promise.all([.5,1,2].map(rate=>this.loadBank(rate)))
 }
 async loadBank(rate:number){
 const urls=counting?numbers.flatMap(([n])=>['./audio/number-'+n+'.wav','./audio/number-en-'+n+'.wav']):alphabet?letters.map(([ch])=>'./audio/letter-'+ch+'.wav'):avoir?have.pairs.flatMap((pair,i)=>pair.map((_,j)=>'./audio/avoir-'+i+'-'+j+'.wav')):data.pairs.flatMap((_,i)=>[0,1,2,3].map(j=>'./audio/'+i+'-'+j+'.wav'))
 repeatFrench=lang==='fa'&&!this.voice
 if(!alphabet&&!counting&&!avoir)data.pairs.forEach((_,i)=>{
 if(lang==='zh-HK'||lang==='pt-BR')urls[4*i+3]='./audio/'+lang+'-'+i+'.wav'
 if(repeatFrench)urls[4*i+3]=urls[4*i+2]
 })
 if(rate!==1)urls.forEach((url,i)=>urls[i]=url.replace("./audio/","./audio/"+rate+"/"))
 if(data.instrumental)urls.push(data.instrumental)
 this.banks.set(rate,await Promise.all(urls.map(async url=>this.ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()))))
 }
 elapsed(){
 return (this.ctx.currentTime-this.start-(this.ctx.outputLatency||0))*this.speed
 }
 perfect(){
 const t=this.ctx.currentTime,click=this.ctx.createOscillator(),gain=this.ctx.createGain()
 click.frequency.setValueAtTime(1450,t)
 click.frequency.exponentialRampToValueAtTime(2300,t+.045)
 gain.gain.setValueAtTime(0,t)
 gain.gain.linearRampToValueAtTime(.085,t+.004)
 gain.gain.exponentialRampToValueAtTime(.0001,t+.08)
 click.connect(gain).connect(this.master);click.start(t);click.stop(t+.085)
 }
 changeSpeed(rate:number){
 if(this.speed===rate)return
 const position=Math.max(0,this.ctx.currentTime-this.start)*this.speed
 if(position>=end)return
 this.stopTrack()
 this.speed=rate
 this.run(position)
 }
 stopTrack(){
 this.silence()
 this.spoken.clear()
 for(const source of this.scheduled)source.stop()
 this.scheduled=[]
 }
 run(position?:number){
 const ctx=this.ctx
 this.clips=this.banks.get(this.speed)!
 this.start=ctx.currentTime+(position===undefined?.1:-position/this.speed)
 const from=position??0
 const sample=(id:number,t:number,limit:number,output=this.master)=>{
 const src=ctx.createBufferSource()
 src.buffer=this.clips[id]
 src.playbackRate.value=limit===Infinity?this.speed:Math.max(1,src.buffer.duration*this.speed/limit)
 const skip=Math.max(0,from-t)/this.speed*src.playbackRate.value
 if(skip>=src.buffer.duration)return
 this.scheduled.push(src)
 src.connect(output);src.start(this.start+Math.max(t,from)/this.speed,skip);src.stop(this.start+end/this.speed)
 }
 for(const cue of speech)if(!this.voice||cue.id%4!==3)sample(cue.id,cue.time,cue.limit)
 if(data.instrumental)return sample(this.clips.length-1,0,Infinity,this.music)
 scheduleDrums(ctx,this.music,this.start,this.speed,from,Math.round(end/beat),this.scheduled)
 }
}

// Render one bar for untimed games so the loop stays on beat without timers.
export function renderBeat(rate:number){
 const ctx=new OfflineAudioContext(1,Math.round(4*beat*rate),rate)
 scheduleDrums(ctx,ctx.destination,0,1,0,4,[])
 return ctx.startRendering()
}
function scheduleDrums(ctx:BaseAudioContext,output:AudioNode,start:number,speed:number,from:number,count:number,scheduled:AudioScheduledSourceNode[]){
 // Synthesised kick, clap and offbeat hats
 const noise=ctx.createBuffer(1,ctx.sampleRate*.14,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 for(let n=0;n<count;n++){
 if((n+.5)*beat<from)continue
 const t=start+n*beat/speed
 if(n*beat>=from){
 const k=ctx.createOscillator(),g=ctx.createGain()
 scheduled.push(k)
 k.frequency.setValueAtTime(150,t);k.frequency.exponentialRampToValueAtTime(44,t+.075)
 g.gain.setValueAtTime(.29,t);g.gain.exponentialRampToValueAtTime(.0001,t+.27)
 k.connect(g).connect(output);k.start(t);k.stop(t+.28)
 }
 for(const hat of n%2?[false,true]:[true]){
 if((n+(hat?.5:0))*beat<from)continue
 const time=t+(hat?beat/(2*speed):0),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain()
 scheduled.push(s)
 s.buffer=noise;f.type='highpass';f.frequency.value=hat?7800:1500
 a.gain.setValueAtTime(hat?.085:.12,time);a.gain.exponentialRampToValueAtTime(.0001,time+(hat?.06:.13))
 s.connect(f).connect(a).connect(output);s.start(time)
 }
 }
 }
