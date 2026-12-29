import {renderBeat} from './audio'

export function boardAudio(volume:()=>number,message:HTMLElement,onError:()=>void){
 let context:AudioContext|undefined
 const voices:AudioBufferSourceNode[]=[]
 let started=false
 let enabled=true
 let loop:AudioBufferSourceNode|undefined
 let pending:AudioContext|undefined
 let bar:Promise<AudioBuffer>|undefined
 function stopBeat(){
  loop?.stop()
  loop=undefined
 }
 function unlock(){
  if(started&&enabled&&context&&context.state!=='running'){
   void context.resume().catch(()=>{})
  }
 }
 async function startBeat(){
  if(!started||!enabled||loop||pending)return
  let ctx:AudioContext|undefined
  try{
   ctx=context??=new AudioContext()
   pending=ctx
   // Schedule on the suspended clock too. A browser may defer resume until a gesture.
   unlock()
   const buffer=await (bar??=renderBeat(ctx.sampleRate))
   if(ctx!==context||!enabled||!started)return
   const gain=ctx.createGain()
   gain.gain.value=volume()*.32
   loop=ctx.createBufferSource()
   loop.buffer=buffer
   loop.loop=true
   loop.connect(gain).connect(ctx.destination)
   loop.start()
  }catch{
   if(ctx!==context)return
   bar=undefined
   if(started)message.textContent='Beat unavailable. You can still play.'
  }finally{if(pending===ctx)pending=undefined}
 }
 function setMusic(on:boolean){
  enabled=on
  if(!enabled)stopBeat()
  else if(started)startBeat()
 }
 let clearCue:(()=>void)|undefined
 let request=0
 function stop(){
  request++
  clearCue?.();clearCue=undefined
  for(const voice of voices.splice(0))voice.stop()
 }
 async function pronounce(clip:string|string[],cue?:(index:number)=>void,done?:()=>void,delay=0){
  stop()
  const token=request
  try{
   const ctx=context??=new AudioContext()
   await ctx.resume()
   const clips=typeof clip==='string'?[clip]:clip
   const buffers=await Promise.all(clips.map(async url=>ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())))
   if(token!==request)return
   const gain=ctx.createGain()
   gain.gain.value=volume()
   const starts:number[]=[]
   let time=ctx.currentTime+delay
   for(const buffer of buffers){
    const voice=ctx.createBufferSource()
    voices.push(voice)
    voice.buffer=buffer
    voice.connect(gain).connect(ctx.destination)
    starts.push(time)
    voice.start(time)
    time+=Math.max(.85,buffer.duration+.18)
   }
   if(done)voices[voices.length-1].onended=()=>{if(token===request)done()}
   if(cue){
    const end=starts[starts.length-1]+buffers[buffers.length-1].duration
    let current=-1
    clearCue=()=>cue(-1)
    function sync(){
     if(token!==request)return
     const now=ctx.currentTime-(ctx.outputLatency||0)
     if(now>=end){clearCue?.();clearCue=undefined;return}
     const before=current
     while(current+1<starts.length&&now>=starts[current+1])current++
     if(before!==current)cue?.(current)
     requestAnimationFrame(sync)
    }
    sync()
   }
  }catch{if(token===request)onError()}
 }
 function start(){
  started=true
  window.addEventListener?.('click',unlock)
  window.addEventListener?.('keydown',unlock)
  unlock()
  startBeat()
 }
 function finish(){started=false;stopBeat()}
 function leave(){
  window.removeEventListener?.('click',unlock)
  window.removeEventListener?.('keydown',unlock)
  started=false;stopBeat();stop();context?.close();context=undefined;pending=undefined
 }
 function ring(){
  const ctx=context
  if(!ctx)return
  // Short, overlapping metal strikes for the register bell.
  for(const hz of [1250,1680,3140]){
   const bell=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
   bell.frequency.value=hz
   gain.gain.setValueAtTime(.045*volume(),t)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.38)
   bell.connect(gain).connect(ctx.destination);bell.start(t);bell.stop(t+.4)
  }
 }
 // Short arcade shot: a sharp click over a descending laser sweep.
 function shot(){
  const ctx=context??=new AudioContext()
  void ctx.resume().catch(()=>{})
  const now=ctx.currentTime
  for(const [start,end,length,level] of [[2200,340,.045,.11],[1080,68,.18,.25]]){
   const tone=ctx.createOscillator(),gain=ctx.createGain()
   tone.type='triangle'
   tone.frequency.setValueAtTime(start,now)
   tone.frequency.exponentialRampToValueAtTime(end,now+length)
   gain.gain.setValueAtTime(.0001,now)
   gain.gain.linearRampToValueAtTime(Math.max(.0001,volume()*level),now+.003)
   gain.gain.exponentialRampToValueAtTime(.0001,now+length)
   tone.connect(gain).connect(ctx.destination)
   tone.start(now);tone.stop(now+length)
  }
 }
 function zap(hit:boolean){
  const ctx=context
  if(!ctx)return
  const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  osc.type='triangle'
  osc.frequency.setValueAtTime(hit?1200:260,t)
  osc.frequency.exponentialRampToValueAtTime(hit?240:65,t+.14)
  gain.gain.setValueAtTime(.19*volume(),t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.18)
  osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+.2)
 }
 // Leave a short gap before the spoken answer so the cue stays distinct.
 function verdict(hit:boolean){
  const ctx=context
  if(!ctx)return 0
  void ctx.resume().catch(()=>{})
  const now=ctx.currentTime
  const tones=hit?[660,990]:[310,185]
  tones.forEach((hz,i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=now+i*.115
   osc.type=hit?'sine':'triangle'
   osc.frequency.value=hz
   gain.gain.setValueAtTime(Math.max(.0001,volume()*(hit?.17:.23)),t)
   gain.gain.exponentialRampToValueAtTime(.0001,t+(i?.24:.16))
   osc.connect(gain).connect(ctx.destination)
   osc.start(t);osc.stop(t+.25)
  })
  return .32
 }
 return {start,finish,leave,pronounce,stop,ring,zap,shot,verdict,setMusic,unlock,startBeat}
}
