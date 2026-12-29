import {metrics} from './analytics'
import {nameDeck,spellingInput} from './spell'
import letters from './alphabet.json'
import {freshOpening,shuffled} from './shuffle'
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
 let spelling=false
 const panel=document.querySelector<HTMLElement>('#spellPanel')!
 function pronounce(text:string,reviewTile?:HTMLElement){
  const clips=[...text].map(letter=>'./audio/letter-'+letter+'.wav')
  const reveal=spelling&&(answered||!!reviewTile)
  if(reveal)clips.push('./audio/name-'+text+'.wav')
  const container=reviewTile??document.querySelector<HTMLElement>('#spellSlots')!
  const highlight=(index:number)=>{
   Array.from(container.children).forEach((slot,i)=>{
    slot.setAttribute('data-speaking',String(index===i||index===text.length))
   })
  }
  audio.pronounce(clips,reveal?highlight:undefined)
 }
 const input=spellingInput(guess=>{
  const target=deck[round]
  const correct=guess===target
  message.textContent=correct?'Correct! '+target:(guess?'You typed '+guess+'. ':'Skipped. ')+'The name is '+target+'.'
  metrics.answer(correct,guess?undefined:'skipped')
  record(correct)
  play()
 })
 function record(correct:boolean){
  answered=true
  results.push(correct)
  if(correct)hits++
  get('Score').textContent=hits+' correct'
  advance.textContent=round===rounds-1?'See score':'Next round'
  advance.hidden=false
  advance.focus({preventScroll:true})
 }
 function play(){
  pronounce(deck[round])
 }
 function ask(){
  answered=false
  const target=deck[round]
  get('Round').textContent='Round '+(round+1)+' of '+rounds
  get('Score').textContent=hits+' correct'
  message.textContent='Replay as often as you like.'
  advance.hidden=true
  if(spelling){
   input.ask(target)
   play()
   return
  }
  const group=groups.find(pair=>pair.includes(target))
  const options=group?[...group]:[target]
  options.push(...shuffled(alphabet.filter(ch=>!options.includes(ch))).slice(0,4-options.length))
  grid.replaceChildren()
  const tiles=shuffled(options).map(letter=>{
   const tile=document.createElement('button')
   tile.textContent=letter
   tile.onclick=()=>{
    if(answered)return
    const correct=letter===target
    if(!correct) {tile.className='wrong';play()}
    for(const button of tiles){
     button.disabled=true
     if(button.textContent===target)button.className='marked'
    }
    const ipa=letters.find(([ch])=>ch===target)![2]
    message.textContent=(correct?'Correct! ':'The answer is ')+target+' · /'+ipa+'/'
    metrics.answer(correct)
    record(correct)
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
  saveScore(spelling?'alphabet-spell-it':'alphabet-sound-match',score)
  panel.hidden=true
  grid.hidden=replay.hidden=get('Rule').hidden=true
  get('').className='finished'
  get('Summary').hidden=get('Again').hidden=false
  get('Result').textContent=score+'%'
  get('Praise').textContent=score===100?'Perfect ear!':score>=90?'Almost perfect!':score>=80?'Great listening!':score>=70?'Nice work!':'Keep practising!'
  get('Total').textContent=hits+' of '+rounds+(spelling?' names correct':' letters correct')
  const review=get('Review')
  review.setAttribute('aria-label',spelling?'Replay names in round order':'Replay letters in round order')
  review.replaceChildren()
  deck.forEach((letter,i)=>{
   const tile=document.createElement('button')
   tile.className=results[i]?'hit':'missed'
   if(spelling){
    for(const ch of letter){
     const span=document.createElement('span')
     span.textContent=ch
     tile.append(span)
    }
   }else tile.textContent=letter
   tile.setAttribute('aria-label','Replay '+letter+(results[i]?', correct':', missed'))
   tile.onclick=()=>{metrics.replay();pronounce(letter,tile)}
   review.append(tile)
  })
  message.textContent=score===100?'Tap any letter to hear it again.':'Tap a letter to listen again. × marks a miss.'
  if(spelling)message.textContent='Tap a name to hear its spelling and pronunciation.'
  get('Result').focus()
  const action=next()
  advance.textContent=action.label
  advance.onclick=action.run
 }
 function enter(){
  metrics.start()
  get('Again').onclick=get('Restart').onclick=()=>{metrics.restart();enter()}
  replay.onclick=()=>{metrics.replay();play()}
  deck=spelling?nameDeck():freshOpening('alphabet-sound-match',shuffled(alphabet),ch=>ch).slice(0,rounds)
  const title=spelling?'Spell It':'Sound Match'
  get('').setAttribute('aria-label',title)
  get('Title').textContent=title
  get('Tag').textContent='L’alphabet · Stage '+(spelling?'03':'02')
  get('Rule').textContent=spelling?'Listen to the letters. Type or tap the name.':'Listen and tap the letter you hear.'
  panel.hidden=!spelling
  grid.hidden=spelling
  get('Review').className=spelling?'names':''
  round=hits=0
  results.length=0
  get('').className=''
  get('Summary').hidden=get('Again').hidden=true
  advance.onclick=continueRound
  replay.hidden=get('Rule').hidden=false
  audio.start()
  ask()
 }
 const shared={board:'sound',setMusic:audio.setMusic,leave(){audio.leave();return true}}
 return {...shared,enter(){spelling=false;enter()},
  spell:{...shared,keydown:input.keydown,enter(){spelling=true;enter()}}}
}
