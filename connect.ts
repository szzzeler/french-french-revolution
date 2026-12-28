import {metrics} from './analytics'
import {numberReview} from './numberReview'
import {shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import numbers from './numbers.json'
import {saveScore} from './scores'

type Pair={left:string,right:string,clip:string}
type Action={label:string,run:()=>void}
export function numberConnect(next:()=>Action,volume:()=>number){
 const pairs=numbers.map(([n,word])=>({left:word,right:n,clip:'./audio/number-'+n+'.wav'}))
 return matchingGame('numbers-connect',pairs,[0,4,9,15,22],next,volume)
}

function matchingGame(id:string,pool:Pair[],starts:number[],next:()=>Action,volume:()=>number){
 const get=(key:string)=>document.querySelector<HTMLElement>('#'+key)!
 const board=get('pairGame'),message=get('pairMessage'),advance=get('advancePairs'),result=get('pairScore')
 const total=pool.length
 let rounds:Pair[][]=[]
 let round=0,firstTry=0
 const audio=boardAudio(volume,message,()=>{message.textContent='Audio unavailable. You can still match the cards.'})
 const review=numberReview('pairReview',audio.pronounce)
 function finish(){
  review.show()
  audio.finish()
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
  result.focus()
 }
 function deal(){
  audio.stop()
  result.hidden=true
  board.hidden=false
  advance.hidden=true
  const pairs=rounds[round],n=pairs.length
  const words=get('words'),digits=get('digits'),wires=get('wires')
  words.replaceChildren();digits.replaceChildren();wires.replaceChildren()
  get('roundNo').textContent='Round '+(round+1)+' / '+rounds.length
  message.textContent='Select a word to hear it. Match on the first try for a point.'
  const missed=new Map<Pair,string>()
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
   audio.unlock()
   audio.startBeat()
   for(const other of cards)if(other.button.className==='wrong')clear(other)
   if(card.word)audio.pronounce(card.pair.clip)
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
   metrics.answer(left.pair===right.pair)
   if(left.pair!==right.pair){
    if(!missed.has(left.pair))missed.set(left.pair,right.pair.right)
    left.button.className=right.button.className='wrong'
    message.textContent='Try again. '+left.pair.left+' doesn’t match '+right.pair.right+'.'
    return
   }
   const wrong=missed.get(left.pair)
   if(wrong===undefined)firstTry++
   review.add({answer:left.pair.right,word:left.pair.left,clip:left.pair.clip,context:'Round '+(round+1),
    mistake:wrong===undefined?undefined:'You chose '+wrong})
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
  // Capture the pointer on the starting card so either column can start a drag.
  let dragging=false
  function wireCard(card:Card){
   const button=card.button
   let suppressClick=false
   button.onclick=e=>{if(!suppressClick||!e?.detail)choose(card)}
   button.onpointerdown=down=>{
    if(!down.isPrimary||down.button!==0||button.disabled||dragging)return
    suppressClick=false
    const id=down.pointerId
    button.setPointerCapture(id)
    let preview:SVGPathElement|undefined
    let target:Card|undefined
    function move(e:PointerEvent){
     if(e.pointerId!==id)return
     if(!preview){
      if(Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<7)return
      dragging=suppressClick=true
      if(selected)clear(selected)
      selected=undefined
      choose(card)
      preview=document.createElementNS('http://www.w3.org/2000/svg','path')
      preview.setAttribute('class','liveWire')
      wires.append(preview)
     }
     target?.button.classList.remove('drop')
     target=cards.find(c=>{
      if(c.word===card.word||c.button.disabled)return false
      const r=c.button.getBoundingClientRect()
      return e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-3&&e.clientY<=r.bottom+3
     })
     target?.button.classList.add('drop')
     const r=wires.getBoundingClientRect()
     const x0=card.word?0:100,y0=100*(card.index+.5)/n
     const x=target?100-x0:100*(e.clientX-r.left)/r.width
     const y=target?100*(target.index+.5)/n:100*(e.clientY-r.top)/r.height
     const mid=(x0+x)/2
     preview.setAttribute('d',`M${x0} ${y0} C${mid} ${y0} ${mid} ${y} ${x} ${y}`)
    }
    function end(e:PointerEvent){
     if(e.pointerId!==id)return
     button.onpointermove=button.onpointerup=button.onpointercancel=button.onlostpointercapture=null
     if(!preview)return
     if(e.type==='pointerup')move(e)
     preview.remove()
     dragging=false
     target?.button.classList.remove('drop')
     if(target&&e.type==='pointerup')choose(target)
     else{clear(card);selected=undefined;message.textContent='Drop on a card in the opposite column.'}
    }
    button.onpointermove=move
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=end
   }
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
    wireCard(card)
    column.append(button)
   })
  }
  cards[0].button.focus({preventScroll:true})
 }
 function enter(){
  metrics.start()
  const deck=shuffled(pool)
  // Even if the shuffle repeats the opening set, give the player a fresh round.
  if(rounds.length&&deck.slice(0,starts[1]).every(p=>rounds[0].includes(p)))deck.reverse()
  rounds=starts.map((start,i)=>deck.slice(start,starts[i+1]))
  review.reset()
  round=firstTry=0
  deal()
  audio.start()
 }
 get('retryPairs').onclick=()=>{metrics.restart();enter()}
 return {board:"connect",enter,setMusic:audio.setMusic,leave(){
  audio.leave()
  return true
 }}
}
