import letters from './alphabet.json'
import {lang,translate} from './languages'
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
const alphabetCues=[...letters.map((_,id)=>({id,time:(8+4*id)*beat,limit:3.8*beat})),
 ...letters.map((_,id)=>({id,time:(8+letters.length*4+2*id)*beat,limit:1.9*beat}))]
export let speech=verbs,end=verbEnd,alphabet=false
export function chooseLesson(isAlphabet:boolean){
 alphabet=isAlphabet
 speech=alphabet?alphabetCues:verbs
 end=alphabet?(12+letters.length*6)*beat:verbEnd
}
export function persianVoice(){
 return typeof speechSynthesis==='undefined'?undefined:speechSynthesis.getVoices().find(v=>/^fa([-_]|$)/i.test(v.lang))
}
export let repeatFrench=false
export class Player{
 voice=!alphabet&&lang==='fa'?persianVoice():undefined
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
 clips:AudioBuffer[]=[]
 start=0
 constructor(readonly speed=1){this.master.connect(this.ctx.destination)}
 async load(){
 const urls=alphabet?letters.map(([ch])=>'./audio/letter-'+ch+'.wav'):data.pairs.flatMap((_,i)=>[0,1,2,3].map(j=>'./audio/'+i+'-'+j+'.wav'))
 repeatFrench=lang==='fa'&&!this.voice
 if(!alphabet)data.pairs.forEach((_,i)=>{
 if(lang==='zh-HK'||lang==='pt-BR')urls[4*i+3]='./audio/'+lang+'-'+i+'.wav'
 if(repeatFrench)urls[4*i+3]=urls[4*i+2]
 })
 if(this.speed!==1)urls.forEach((url,i)=>urls[i]=url.replace("./audio/","./audio/"+this.speed+"/"))
 if(data.instrumental)urls.push(data.instrumental)
 this.clips=await Promise.all(urls.map(async url=>this.ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())))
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
 run(){
 const ctx=this.ctx
 this.start=ctx.currentTime+.1
 const sample=(id:number,t:number,limit:number)=>{
 const src=ctx.createBufferSource()
 src.buffer=this.clips[id]
 src.playbackRate.value=limit===Infinity?this.speed:Math.max(1,src.buffer.duration*this.speed/limit)
 src.connect(this.master);src.start(this.start+t/this.speed);src.stop(this.start+end/this.speed)
 }
 for(const cue of speech)if(!this.voice||cue.id%4!==3)sample(cue.id,cue.time,cue.limit)
 if(data.instrumental)return sample(this.clips.length-1,0,Infinity)
 // Synthesised kick, clap and offbeat hats
 const noise=ctx.createBuffer(1,ctx.sampleRate*.14,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 for(let n=0;n<Math.round(end/beat);n++){
 const t=this.start+n*beat/this.speed,k=ctx.createOscillator(),g=ctx.createGain()
 k.frequency.setValueAtTime(150,t);k.frequency.exponentialRampToValueAtTime(44,t+.075)
 g.gain.setValueAtTime(.29,t);g.gain.exponentialRampToValueAtTime(.0001,t+.27)
 k.connect(g).connect(this.master);k.start(t);k.stop(t+.28)
 for(const hat of n%2?[false,true]:[true]){
 const time=t+(hat?beat/(2*this.speed):0),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain()
 s.buffer=noise;f.type='highpass';f.frequency.value=hat?7800:1500
 a.gain.setValueAtTime(hat?.085:.12,time);a.gain.exponentialRampToValueAtTime(.0001,time+(hat?.06:.13))
 s.connect(f).connect(a).connect(this.master);s.start(time)
 }
 }
 }
}
