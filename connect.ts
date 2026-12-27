import {renderBeat} from './audio'
import numbers from './numbers.json'
import {saveScore} from './scores'

type Pair={left:string,right:string,clip:string}
type Action={label:string,run:()=>void}
function shuffled<T>(items:T[]){
 const copy=items.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
export function numberConnect(next:()=>Action,volume:()=>number){
 const pairs=numbers.map(([n,word])=>({left:word,right:n,clip:'./audio/number-'+n+'.wav'}))
 const rounds=[0,4,9,15,22].map((start,i,starts)=>pairs.slice(start,starts[i+1]))
 return matchingGame('numbers-connect',rounds,next,volume)
}

function matchingGame(id:string,rounds:Pair[][],next:()=>Action,volume:()=>number){
 const get=(key:string)=>document.querySelector<HTMLElement>('#'+key)!
 const board=get('pairGame'),message=get('pairMessage'),advance=get('advancePairs'),result=get('pairScore')
 const total=rounds.flat().length
 let round=0,firstTry=0
 let context:AudioContext|undefined
 let voice:AudioBufferSourceNode|undefined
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
  if(!started||!enabled||loop||pending||!result.hidden)return
  let ctx:AudioContext|undefined
  try{
   ctx=context??=new AudioContext()
   pending=ctx
   // Schedule on the suspended clock too. A browser may defer resume until a gesture.
   unlock()
   const buffer=await (bar??=renderBeat(ctx.sampleRate))
   if(ctx!==context||!enabled||!result.hidden)return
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
   if(started)message.textContent='Beat unavailable. You can still match the cards.'
  }finally{if(pending===ctx)pending=undefined}
 }
 function setMusic(on:boolean){
  enabled=on
  if(!enabled)stopBeat()
  else if(started)startBeat()
 }
 let request=0
 function stop(){
  request++
  voice?.stop()
  voice=undefined
 }
 async function pronounce(pair:Pair){
  stop()
  const token=request
  try{
   const ctx=context??=new AudioContext()
   await ctx.resume()
   const buffer=await ctx.decodeAudioData(await (await fetch(pair.clip)).arrayBuffer())
   if(token!==request)return
   const gain=ctx.createGain()
   gain.gain.value=volume()
   voice=ctx.createBufferSource()
   voice.buffer=buffer
   voice.connect(gain).connect(ctx.destination)
   voice.start()
  }catch{if(token===request)message.textContent='Audio unavailable. You can still match the cards.'}
 }
 function finish(){
  started=false;stopBeat()
  const score=Math.round(100*firstTry/total)
  saveScore(id,score)
  board.hidden=true
  result.hidden=false
  result.textContent=score+'%'
  const praise=score===100?'Perfect round of matches!':score>=90?'Excellent work!':score>=80?'Great work!':score>=70?'Good progress!':'Keep practising!'
  message.textContent=praise+' '+firstTry+' of '+total+' pairs matched on the first try.'
  const action=next()
  advance.textContent=action.label
  advance.onclick=action.run
  advance.focus()
 }
 function deal(){
  stop()
  result.hidden=true
  board.hidden=false
  advance.hidden=true
  const pairs=rounds[round],n=pairs.length
  const words=get('words'),digits=get('digits'),wires=get('wires')
  words.replaceChildren();digits.replaceChildren();wires.replaceChildren()
  get('roundNo').textContent='Round '+(round+1)+' / '+rounds.length
  message.textContent='Select a word to hear it. Aim for first-try matches.'
  const missed=new Set<Pair>()
  let matches=0
  function progress(){get('pairCount').textContent=matches+' / '+n+' matched'}
  progress()
  type Card={pair:Pair,word:boolean,index:number,button:HTMLButtonElement}
  let selected:Card|undefined
  const cards:Card[]=[]
  function clear(card:Card){
   card.button.className=''
   card.button.setAttribute('aria-pressed','false')
  }
  function choose(card:Card){
   if(card.button.disabled)return
   unlock()
   startBeat()
   for(const other of cards)if(other.button.className==='wrong')clear(other)
   if(card.word)pronounce(card.pair)
   const previous=selected
   if(previous)clear(previous)
   selected=undefined
   if(previous===card){message.textContent='Selection cleared.';return}
   if(!previous||previous.word===card.word){
    selected=card
    card.button.className='picked'
    card.button.setAttribute('aria-pressed','true')
    message.textContent=card.word?'Choose the matching number.':'Choose the French word.'
    return
   }
   const [left,right]=card.word?[card,previous]:[previous,card]
   if(left.pair!==right.pair){
    missed.add(left.pair)
    left.button.className=right.button.className='wrong'
    message.textContent='Try again. '+left.pair.left+' doesn’t match '+right.pair.right+'.'
    return
   }
   if(!missed.has(left.pair))firstTry++
   for(const c of [left,right]){
    c.button.disabled=true
    c.button.className='locked'
   }
   const line=document.createElementNS('http://www.w3.org/2000/svg','path')
   const y=(c:Card)=>100*(c.index+.5)/n
   line.setAttribute('d','M0 '+y(left)+' C45 '+y(left)+' 55 '+y(right)+' 100 '+y(right))
   wires.append(line)
   matches++;progress()
   message.textContent='Correct! '+left.pair.left+' = '+right.pair.right
   if(matches===n){
    advance.hidden=false
    if(round===rounds.length-1){finish();return}
    message.textContent='Round complete! '+(n-missed.size)+' of '+n+' on the first try.'
    advance.textContent='Next Round'
    advance.onclick=()=>{round++;deal()}
    advance.focus()
   }else cards.find(c=>!c.button.disabled)?.button.focus({preventScroll:true})
  }
  const left=shuffled(pairs),right=shuffled(pairs)
  if(left.every((p,i)=>right[i]===p))right.push(right.shift()!)
  for(const word of [true,false]){
   const column=word?words:digits
   ;(word?left:right).forEach((pair,index)=>{
    const button=document.createElement('button')
    const card={button,pair,word,index}
    cards.push(card)
    button.textContent=word?pair.left:pair.right
    clear(card)
    button.onclick=()=>choose(card)
    column.append(button)
   })
  }
  cards[0].button.focus({preventScroll:true})
 }
 function enter(){
  round=firstTry=0
  deal()
  started=true
  window.addEventListener?.('click',unlock)
  window.addEventListener?.('keydown',unlock)
  unlock()
  startBeat()
 }
 get('retryPairs').onclick=enter
 return {board:true,enter,setMusic,leave(){
  window.removeEventListener?.('click',unlock)
  window.removeEventListener?.('keydown',unlock)
  started=false;stopBeat();stop();context?.close();context=undefined;pending=undefined
  return true
 }}
}
