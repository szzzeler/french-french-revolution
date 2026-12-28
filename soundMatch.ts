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
  get('Round').textContent='Complete'
  get('Score').textContent=hits+' / '+rounds+' correct'
  get('Result').textContent=score+'%'
  get('Result').hidden=false
  message.textContent=score===100?'Perfect! You recognised every letter.':score>=80?'Great listening! Try for all ten.':'Try again and replay the tricky sounds.'
  const action=next()
  advance.textContent=action.label
  advance.onclick=action.run
 }
 function enter(){
  deck=shuffled(alphabet).slice(0,rounds)
  round=hits=0
  advance.onclick=continueRound
  grid.hidden=replay.hidden=get('Rule').hidden=false
  get('Result').hidden=true
  audio.start()
  ask()
 }
 get('Restart').onclick=enter
 replay.onclick=play
 return {board:'sound',enter,setMusic:audio.setMusic,leave(){audio.leave();return true}}
}
