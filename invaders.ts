import {metrics} from './analytics'
import letters from './alphabet.json'
import {boardAudio} from './boardAudio'
import {shuffled} from './shuffle'
import {saveScore} from './scores'

const waves=25
const alphabet=letters.map(row=>row[0])
const clip=(ch:string)=>'./audio/letter-'+ch+'.wav'
type Phase='ready'|'loading'|'falling'|'paused'|'feedback'|'results'|'off'
export function invaders(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const field=get('arena'),panel=get('invasion'),targets=get('targets'),control=get('flight')
 const message=get('soundMessage'),advance=get('soundNext'),replay=get('soundReplay')
 const history:{target:string,shot:string}[]=[]
 let phase:Phase='off',deck:string[]=[],tiles:HTMLButtonElement[]=[]
 let lives=3,hits=0,points=0,streak=0,best=0,progress=0,last=0,frame=0
 const runKey='ffr.invaders.lastRun'
 let previous:string[]=[],previousOpening:string[]=[]
 try{
  const saved=JSON.parse(localStorage.getItem(runKey)||'null')
  if(Array.isArray(saved?.order)&&saved.order.length===alphabet.length&&alphabet.every(ch=>saved.order.includes(ch)))previous=saved.order
  if(Array.isArray(saved?.opening)&&saved.opening.length===3)previousOpening=saved.opening
 }catch{/* Keep shuffling in memory when storage is unavailable. */}
 function newDeck(){
  // Include the unused 26th letter so the omitted letter changes too.
  const order=shuffled(alphabet)
  for(let i=0;i<order.length;i++){
   if(order[i]!==previous[i])continue
   const j=order.findIndex((ch,k)=>k!==i&&ch!==previous[i]&&order[i]!==previous[k])
   ;[order[i],order[j]]=[order[j],order[i]]
  }
  if(previousOpening.includes(order[0])){
   const j=order.findIndex((ch,k)=>!previousOpening.includes(ch)&&ch!==previous[0]&&order[0]!==previous[k])
   ;[order[0],order[j]]=[order[j],order[0]]
  }
  return order
 }
 const audio=boardAudio(volume,message,()=>{
  if(phase==='feedback')continueAfter(900)
  if(phase==='loading'){phase='paused';control.hidden=false;control.textContent='Retry audio'}
  message.textContent='Audio unavailable. Try again.'
 })
 function stats(){
  get('soundRound').textContent='Wave '+Math.min(history.length+1,waves)+' / '+waves
  get('soundScore').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives)
  get('soundScore').setAttribute('aria-label',lives+' lives left')
  get('flightPoints').textContent=points+' PTS'
  get('flightCombo').textContent=streak+' combo · ×'+multiplier()
 }
 function multiplier(){return Math.min(4,1+Math.floor(streak/3))}
 function paint(){
  field.style.setProperty('--fall',String(progress))
  get('flightTime').style.setProperty('transform','scaleX('+(1-progress)+')')
 }
 function tick(now:number){
  if(phase!=='falling')return
  if(last)progress=Math.min(1,progress+(now-last)/(5250-2750*history.length/(waves-1)))
  last=now
  paint()
  if(progress>=1){shoot('');return}
  frame=requestAnimationFrame(tick)
 }
 function launch(){
  if(phase==='ready'){
   metrics.start()
   previousOpening=tiles.map(tile=>tile.textContent!)
   previous=deck
   try{localStorage.setItem(runKey,JSON.stringify({order:deck,opening:previousOpening}))}catch{/* In-memory fallback. */}
  }
  phase='loading'
  control.hidden=true
  message.textContent='Listen…'
  audio.start()
  audio.pronounce(clip(deck[history.length]),undefined,()=>{
   if(phase!=='loading')return
   phase='falling'
   tiles.forEach(tile=>tile.disabled=false)
   control.textContent='Pause'
   control.hidden=false
   message.textContent='Tap the target or press its letter key.'
   last=0
   frame=requestAnimationFrame(tick)
  })
 }
 function prepare(){
  progress=0
  paint();stats()
  const target=deck[history.length]
  const count=history.length<8?3:history.length<17?4:5
  const choices=shuffled([target,...shuffled(alphabet.filter(ch=>ch!==target&&(history.length>0||!previousOpening.includes(ch)))).slice(0,count-1)])
  targets.replaceChildren()
  targets.style.setProperty('--lanes',String(count))
  tiles=choices.map(ch=>{
   const tile=document.createElement('button')
   tile.textContent=ch
   tile.disabled=true
   tile.onclick=()=>shoot(ch)
   targets.append(tile)
   return tile
  })
  advance.hidden=true
 }
 function pause(){
  if(phase==='feedback'){
   if(!lives||history.length===waves){finish();return}
   prepare()
  }else if(phase!=='falling'&&phase!=='loading')return
  phase='paused'
  cancelAnimationFrame(frame)
  audio.stop();audio.finish()
  tiles.forEach(tile=>tile.disabled=true)
  control.textContent='Resume'
  control.hidden=false
  message.textContent='Paused. Resume to hear the letter again.'
 }
 function shoot(shot:string){
  if(phase!=='falling'||(shot&&!tiles.some(t=>t.textContent===shot)))return
  phase='feedback'
  cancelAnimationFrame(frame)
  const target=deck[history.length],correct=shot===target
  history.push({target,shot})
  control.hidden=true
  for(const tile of tiles){
   tile.disabled=true
   tile.className=tile.textContent===target?'hit':tile.textContent===shot?'missed':'dim'
  }
  if(correct){
   hits++;streak++;best=Math.max(best,streak)
   const gain=100*multiplier()
   points+=gain
   message.textContent='Hit! '+target+' · +'+gain+' pts'
  }else{
   lives--;streak=0
   message.textContent=(shot?'You hit '+shot+'.':'Time’s up!')+' The target was '+target+'.'
  }
  metrics.answer(correct,shot?undefined:'timeout')
  audio.zap(correct)
  stats()
  get('soundRound').textContent='Wave '+history.length+' / '+waves
  if(correct)continueAfter(200)
  else repeatTarget()
 }
 function repeatTarget(){
  cancelAnimationFrame(frame)
  audio.pronounce(clip(history[history.length-1].target),undefined,()=>continueAfter(200))
 }
 function continueAfter(delay:number){
  let start:number|undefined
  function transition(now:number){
   if(phase!=='feedback')return
   start??=now
   if(now-start<delay){frame=requestAnimationFrame(transition);return}
   if(!lives||history.length===waves){finish();return}
   prepare();launch()
  }
  frame=requestAnimationFrame(transition)
 }
 function finish(){
  phase='results'
  audio.stop();audio.finish()
  saveScore('alphabet-invaders',hits*100/waves)
  panel.hidden=replay.hidden=get('soundRule').hidden=true
  get('sound').className='finished'
  get('soundSummary').hidden=get('soundAgain').hidden=false
  get('soundResult').textContent=hits*100/waves+'%'
  get('soundPraise').textContent=!lives?'Out of lives':hits===waves?'Perfect defence!':'Waves cleared!'
  get('soundTotal').textContent=hits+' / '+waves+' hit · '+points+' pts · Best combo '+best
  const review=get('soundReview')
  review.className='invaderReview'
  review.setAttribute('aria-label','Replay targets in wave order')
  review.replaceChildren()
  for(const {target,shot} of history){
   const tile=document.createElement('button')
   tile.textContent=target
   tile.className=target===shot?'hit':'missed'
   if(target!==shot){
    const detail=document.createElement('small')
    detail.textContent=shot?'Hit '+shot:'Late'
    tile.append(detail)
   }
   tile.onclick=()=>{metrics.replay();audio.pronounce(clip(target))}
   review.append(tile)
  }
  message.textContent='Tap a letter to hear the correct target.'
  get('soundResult').focus()
  const action=next()
  advance.hidden=false
  advance.textContent=action.label
  advance.onclick=action.run
 }
 function enter(){
  cancelAnimationFrame(frame)
  audio.stop();audio.finish()
  phase='ready'
  deck=newDeck()
  lives=3;hits=streak=best=points=history.length=0
  get('sound').className='invaders'
  get('sound').setAttribute('aria-label','Alphabet Invaders')
  get('soundTag').textContent='L’alphabet · Stage 04'
  get('soundTitle').textContent='Alphabet Invaders'
  get('soundRule').textContent='Shoot the letter you hear before it reaches the line. A miss costs one life.'
  get('soundGrid').hidden=get('spellPanel').hidden=get('soundSummary').hidden=get('soundAgain').hidden=true
  panel.hidden=get('soundRule').hidden=replay.hidden=control.hidden=false
  control.textContent='Start'
  message.textContent=waves+' waves · 3 lives · Tap or type to shoot.'
  get('soundRestart').onclick=get('soundAgain').onclick=()=>{metrics.restart();enter()}
  replay.onclick=()=>{
   if(phase==='falling'||phase==='feedback')metrics.replay()
   if(phase==='falling')audio.pronounce(clip(deck[history.length]))
   else if(phase==='feedback')repeatTarget()
   else if(phase==='ready'||phase==='paused')launch()
  }
  control.onclick=()=>phase==='falling'?pause():launch()
  advance.onclick=null
  prepare()
  control.focus({preventScroll:true})
  window.addEventListener?.('blur',pause)
 }
 return {board:'sound',enter,setMusic:audio.setMusic,leave(){
  window.removeEventListener?.('blur',pause)
  phase='off';cancelAnimationFrame(frame);audio.leave();panel.hidden=true
  get('soundScore').removeAttribute?.('aria-label')
  return true
 },keydown(e:KeyboardEvent){
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&e.key&&/^[a-z]$/i.test(e.key))shoot(e.key.toUpperCase())
 }}
}
