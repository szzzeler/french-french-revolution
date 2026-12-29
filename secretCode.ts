import {metrics} from './analytics'
import letters from './alphabet.json'
import {freshOpening,shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import {saveScore} from './scores'

const alphabet=letters.map(([letter])=>letter)
const rounds=10
const clips=(code:string)=>[...code].map(ch=>'./audio/letter-'+ch+'.wav')
type Phase='listen'|'type'|'answer'|'results'|'off'

export function secretCode(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#sound'+id)!
 const grid=get('Grid'),message=get('Message'),advance=get('Next'),replay=get('Replay')
 const slots=document.querySelector<HTMLElement>('#codeSlots')!
 const history:{code:string,guess:string}[]=[]
 let phase:Phase='off',lives=3,hits=0,code='',guess=''
 let tiles:HTMLButtonElement[]=[]
 const audio=boardAudio(volume,message,()=>{message.textContent='Audio unavailable. Try Replay.'})
 function status(){
  get('Score').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives)
  get('Score').setAttribute('aria-label',lives+' lives left')
 }
 function draw(){
  slots.replaceChildren()
  for(let i=0;i<code.length;i++){
   const slot=document.createElement('span')
   slot.textContent=guess[i]||''
   slot.className=phase==='answer'?(guess[i]===code[i]?'right':'wrong'):phase==='type'&&i===guess.length?'current':''
   slots.append(slot)
  }
 }
 function listen(){
  if(phase==='answer'){audio.pronounce(clips(code));return}
  if(phase!=='listen'&&phase!=='type')return
  phase='listen'
  guess=''
  draw()
  tiles.forEach(tile=>tile.disabled=true)
  message.textContent='Listen for '+code.length+' letters. No sound? Tap Replay.'
  audio.pronounce(clips(code),undefined,()=>{
   if(phase!=='listen')return
   phase='type'
   tiles.forEach(tile=>tile.disabled=false)
   message.textContent='Your turn! Tap the letters in order.'
   draw()
  })
 }
 function pick(ch:string){
  if(phase!=='type'||!tiles.some(t=>t.textContent===ch))return
  guess+=ch
  draw()
  if(guess.length!==code.length)return
  phase='answer'
  const correct=guess===code
  history.push({code,guess})
  metrics.answer(correct)
  if(correct)hits++
  else lives--
  status()
  draw()
  tiles.forEach(tile=>tile.disabled=true)
  message.textContent=correct?'Code cracked!':'Correct code: '+[...code].join('  ')+' · One life lost.'
  if(!correct)listen()
  advance.textContent=!lives||history.length===rounds?'See score':'Next round'
  advance.hidden=false
  advance.focus({preventScroll:true})
 }
 function ask(){
  const round=history.length
  const choices=shuffled(alphabet).slice(0,9)
  if(round===0){
   const first=freshOpening('alphabet-secret-code',shuffled(choices),ch=>ch)
   code=first.slice(0,2).join('')
  }else{
   do{code=shuffled(choices).slice(0,2+Math.floor(round/2)).join('')}
   while(history.some(h=>h.code===code))
  }
  get('Round').textContent='Round '+(round+1)+' of '+rounds
  status()
  grid.replaceChildren()
  tiles=choices.map(ch=>{
   const tile=document.createElement('button')
   tile.textContent=ch
   tile.onclick=()=>pick(ch)
   grid.append(tile)
   return tile
  })
  advance.hidden=true
  replay.focus({preventScroll:true})
  phase='listen'
  listen()
 }
 function finish(){
  phase='results'
  audio.stop();audio.finish()
  const score=hits*10
  saveScore('alphabet-secret-code',score)
  grid.hidden=slots.hidden=replay.hidden=get('Rule').hidden=true
  get('').className='finished'
  get('Summary').hidden=get('Again').hidden=false
  get('Result').textContent=score+'%'
  get('Praise').textContent=!lives?'Out of lives':hits===rounds?'All codes cracked!':'Great memory!'
  get('Total').textContent=hits+' of 10 codes cracked · '+history.length+' played'
  const review=get('Review')
  review.className='names codes'
  review.setAttribute('aria-label','Replay codes in round order')
  review.replaceChildren()
  for(const {code,guess} of history){
   const tile=document.createElement('button')
   tile.className=code===guess?'hit':'missed'
   const label=document.createElement('span')
   label.textContent=code
   tile.append(label)
   if(code!==guess){
    const detail=document.createElement('small')
    detail.textContent='You: '+guess
    tile.append(detail)
   }
   tile.onclick=()=>{metrics.replay();audio.pronounce(clips(code))}
   review.append(tile)
  }
  message.textContent='Tap a code to hear the correct sequence.'
  get('Result').focus()
  const action=next()
  advance.textContent=action.label
  advance.onclick=action.run
 }
 function enter(){
  metrics.start()
  hits=history.length=0
  lives=3
  get('').className='secret'
  get('').setAttribute('aria-label','Secret Code')
  get('Title').textContent='Secret Code'
  get('Tag').textContent='L’alphabet · Stage 04'
  get('Rule').textContent='Listen, then repeat the code in order. Each miss costs one life. Replay starts the code again.'
  get('Summary').hidden=get('Again').hidden=document.querySelector<HTMLElement>('#spellPanel')!.hidden=true
  get('Rule').hidden=replay.hidden=grid.hidden=slots.hidden=false
  grid.setAttribute('aria-label','Code keypad')
  get('Again').onclick=get('Restart').onclick=()=>{metrics.restart();enter()}
  replay.onclick=()=>{metrics.replay();listen()}
  advance.onclick=()=>{if(phase==='answer')lives&&history.length<rounds?ask():finish()}
  audio.start()
  ask()
 }
 return {board:'sound',enter,setMusic:audio.setMusic,leave(){
  phase='off';audio.leave();slots.hidden=true
  get('Score').removeAttribute?.('aria-label')
  grid.setAttribute('aria-label','Choose a letter')
  return true
 },keydown(e:KeyboardEvent){
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||!e.key||!/^[a-z]$/i.test(e.key))return
  pick(e.key.toUpperCase())
 }}
}
