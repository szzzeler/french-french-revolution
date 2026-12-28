import letters from './alphabet.json'
import {shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import {saveScore} from './scores'

const alphabet=letters.map(([letter])=>letter)
const groups=['GJ','EI','UQ','BP','MN','FV','DT','CS','VW']
const rounds=10

export function soundMatch(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#sound'+id)!
 const grid=get('Grid'),message=get('Message'),advance=get('Next'),replay=get('Replay')
 const audio=boardAudio(volume,message,()=>{
  message.textContent='Audio unavailable. Try Replay or restart the exercise.'
 })
 let deck:string[]=[],round=0,hits=0,answered=false
 const results:boolean[]=[]
 function play(){
  audio.pronounce('./audio/letter-'+deck[round]+'.wav')
 }
 function ask(){
  answered=false
  const target=deck[round]
  const group=groups.find(pair=>pair.includes(target))
  const options=group?[...group]:[target]
  options.push(...shuffled(alphabet.filter(ch=>!options.includes(ch))).slice(0,4-options.length))
  get('Round').textContent='Round '+(round+1)+' of '+rounds
  get('Score').textContent=hits+' correct'
  message.textContent='Replay as often as you like.'
  advance.hidden=true
  grid.replaceChildren()
  const tiles=shuffled(options).map(letter=>{
   const tile=document.createElement('button')
   tile.textContent=letter
   tile.onclick=()=>{
    if(answered)return
    answered=true
    const correct=letter===target
    results.push(correct)
    if(correct)hits++
    else {tile.className='wrong';play()}
    for(const button of tiles){
     button.disabled=true
     if(button.textContent===target)button.className='marked'
    }
    get('Score').textContent=hits+' correct'
    const ipa=letters.find(([ch])=>ch===target)![2]
    message.textContent=(correct?'Correct! ':'The answer is ')+target+' · /'+ipa+'/'
    advance.textContent=round===rounds-1?'See score':'Next round'
    advance.hidden=false
    advance.focus({preventScroll:true})
   }
   grid.append(tile)
   return tile
  })
  replay.focus({preventScroll:true})
  play()
 }
 function continueRound(){
  if(!answered)return
  if(++round<rounds){ask();return}
  audio.stop();audio.finish()
  const score=Math.round(hits*100/rounds)
  saveScore('alphabet-sound-match',score)
  grid.hidden=replay.hidden=get('Rule').hidden=true
  get('').className='finished'
  get('Summary').hidden=get('Again').hidden=false
  get('Result').textContent=score+'%'
  get('Praise').textContent=score===100?'Perfect ear!':score>=90?'Almost perfect!':score>=80?'Great listening!':score>=70?'Nice work!':'Keep practising!'
  get('Total').textContent=hits+' of '+rounds+' letters correct'
  const review=get('Review')
  review.replaceChildren()
  deck.forEach((letter,i)=>{
   const tile=document.createElement('button')
   tile.className=results[i]?'hit':'missed'
   tile.textContent=letter
   tile.setAttribute('aria-label','Replay '+letter+(results[i]?', correct':', missed'))
   tile.onclick=()=>audio.pronounce('./audio/letter-'+letter+'.wav')
   review.append(tile)
  })
  message.textContent=score===100?'Tap any letter to hear it again.':'Tap a letter to listen again. × marks a miss.'
  get('Result').focus()
  const action=next()
  advance.textContent=action.label
  advance.onclick=action.run
 }
 function enter(){
  deck=shuffled(alphabet).slice(0,rounds)
  round=hits=0
  results.length=0
  get('').className=''
  get('Summary').hidden=get('Again').hidden=true
  advance.onclick=continueRound
  grid.hidden=replay.hidden=get('Rule').hidden=false
  audio.start()
  ask()
 }
 get('Again').onclick=get('Restart').onclick=enter
 replay.onclick=play
 return {board:'sound',enter,setMusic:audio.setMusic,leave(){audio.leave();return true}}
}
