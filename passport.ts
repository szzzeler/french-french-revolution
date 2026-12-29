import {metrics} from './analytics'
import {nameDeck} from './spell'
import {shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import {saveScore} from './scores'

type Traveller={name:string,printed:string,error:number}
function issue(name:string,valid:boolean):Traveller{
 const error=valid?-1:Math.floor(Math.random()*name.length)
 const chars=[...name]
 if(!valid){
  const original=chars[error]
  const group=['GJ','EI','UQ','BP','MN','FV','DT','CS','VW','AO','LR','HK','XYZ'].find(g=>g.includes(original))!
  chars[error]=shuffled([...group].filter(ch=>ch!==original))[0]
 }
 return {name,printed:chars.join(''),error}
}

// Small geometric portraits, independent of the spelling and the decision.
function portrait(n:number){
 const skin=['#edb589','#bd7856','#8e5845','#ffd2ad','#d2946b'][n%5]
 const hair=['#28242d','#52342c','#151e28','#89432d','#c38642'][Math.floor(n/2)%5]
 const top=['#295865','#933d50','#474672','#255e50','#495729'][n%5]
 const styles=['M16 43Q8 4 48 7Q86 3 80 46L69 35L55 24Q39 43 16 43','M15 44Q2 31 15 23Q11 6 32 8Q45 -3 57 8Q80 4 80 22Q95 31 79 46L69 34Q45 40 24 32Z','M15 49Q10 9 46 8Q85 5 80 55L71 42Q49 35 43 21Q40 35 15 49','M15 43Q13 10 48 11Q82 9 81 44Q50 22 15 43']
 return `<svg viewBox="0 0 96 112" aria-hidden="true">
 <rect width="96" height="112" fill="#a9c7b5"/><circle cx="48" cy="54" r="43" fill="#dce7bb"/>
 ${n%3===0?'<rect x="12" y="15" width="72" height="87" rx="32" fill="'+hair+'"/>':''}
 <path fill="${top}" d="M3 112Q5 84 48 82Q91 84 93 112"/>
 <rect x="37" y="68" width="22" height="26" rx="10" fill="${skin}"/>
 <ellipse cx="48" cy="51" rx="30" ry="33" fill="${skin}"/>
 <path fill="${hair}" d="${styles[n%4]}"/>
 <g fill="#201d23"><circle cx="36" cy="51" r="2.6"/><circle cx="60" cy="51" r="2.6"/></g>
 <g fill="none" stroke="#211f25" stroke-width="2" stroke-linecap="round">
 <path d="M30 44h10m16 0h10M41 68q7 6 14 0"/>
 ${n%2?'<circle cx="35" cy="51" r="9"/><circle cx="61" cy="51" r="9"/><path d="M44 51h8"/>':''}</g></svg>`
}

export function passportControl(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const panel=get('passport'),message=get('soundMessage'),advance=get('soundNext')
 const letters=get('passLetters'),actions=get('passDecisions'),stamp=get('passStamp')
 const audio=boardAudio(volume,message,()=>{message.textContent='Audio unavailable. Try Replay.'})
 let deck:Traveller[]=[],faces:number[]=[],index=0,hits=0
 let phase:'check'|'locate'|'answer'|'results'='check'
 const decisions:string[]=[]
 function speak(name:string,reveal=false,box?:HTMLElement){
  const clips=[...name].map(ch=>'./audio/letter-'+ch+'.wav')
  if(reveal)clips.push('./audio/name-'+name+'.wav')
  audio.pronounce(clips,box?i=>{
   Array.from(box.children).forEach((el,k)=>el.setAttribute('data-speaking',String(i===k||i===name.length)))
  }:undefined)
 }
 function draw(text:string){
  letters.replaceChildren()
  ;[...text].forEach((ch,i)=>{
   const tile=document.createElement('button')
   tile.textContent=ch
   tile.disabled=phase!=='locate'
   tile.setAttribute('aria-label','Letter '+(i+1)+', '+ch)
   tile.onclick=()=>{if(phase==='locate')resolve(i)}
   if(phase==='answer'&&i===deck[index].error)tile.className='corrected'
   letters.append(tile)
  })
 }
 function ask(){
  phase='check'
  const person=deck[index]
  get('soundRound').textContent='Round '+(index+1)+' of 10'
  get('soundScore').textContent=hits+' correct'
  get('passNo').textContent='FFR / '+String(index+1).padStart(2,'0')
  get('passFace').innerHTML=portrait(faces[index])
  get('passLabel').textContent='Given name'
  stamp.hidden=advance.hidden=true
  actions.hidden=false
  draw(person.printed)
  message.textContent='Replay as often as you like.'
  get('soundReplay').focus({preventScroll:true})
  speak(person.name)
 }
 function resolve(choice:number){
  if(phase==='answer'||phase==='results')return
  phase='answer'
  const {name,printed,error}=deck[index]
  const correct=choice===error
  const decision=choice===-1?'Approved':choice===-2?'Rejected':'Picked '+printed[choice]+' at '+(choice+1)
  decisions.push(correct?'':decision)
  metrics.answer(correct)
  if(correct)hits++
  get('soundScore').textContent=hits+' correct'
  actions.hidden=true
  stamp.hidden=false
  stamp.className=error===-1?'approved':'rejected'
  stamp.textContent=error===-1?'Approved':'Rejected'
  get('passLabel').textContent='Correct name'
  draw(name)
  message.textContent=(correct?'Correct! ':'Not quite. ')+(error===-1?'The name matched.':printed+' → '+name+' · Letter '+(error+1)+' should be '+name[error]+'.')
  speak(name,true,letters)
  advance.textContent=index===9?'See score':'Next traveller'
  advance.hidden=false
  advance.focus({preventScroll:true})
 }
 get('passYes').onclick=()=>{if(phase==='check')resolve(-1)}
 get('passNoBtn').onclick=()=>{
  if(phase!=='check')return
  if(deck[index].error===-1){resolve(-2);return}
  phase='locate'
  actions.hidden=true
  draw(deck[index].printed)
  message.textContent='Tap the incorrect letter on the passport.'
  ;(letters.children[0] as HTMLElement).focus({preventScroll:true})
 }
 function finish(){
  phase='results'
  audio.stop();audio.finish()
  saveScore('alphabet-passport-control',hits*10)
  panel.hidden=get('soundRule').hidden=true
  get('sound').className='finished'
  get('soundSummary').hidden=get('soundAgain').hidden=false
  get('soundResult').textContent=hits*10+'%'
  get('soundPraise').textContent=hits===10?'Perfect inspection!':hits>=8?'Sharp eyes!':hits>=6?'Good progress!':'Keep practising!'
  get('soundTotal').textContent=hits+' of 10 names verified'
  const review=get('soundReview')
  review.className='names passports'
  review.setAttribute('aria-label','Replay correct names')
  review.replaceChildren()
  deck.forEach(({name,printed},i)=>{
   const tile=document.createElement('button')
   tile.className=decisions[i]?'missed':'hit'
   const row=document.createElement('strong')
   for(const ch of name){
    const span=document.createElement('span')
    span.textContent=ch
    row.append(span)
   }
   tile.append(row)
   const detail=document.createElement('small')
   detail.textContent='ID: '+printed+' · '+(decisions[i]||(name===printed?'Approved':'Rejected'))
   tile.append(detail)
   tile.onclick=()=>{metrics.replay();speak(name,true,row)}
   review.append(tile)
  })
  message.textContent='Tap a name to hear its spelling and pronunciation.'
  const action=next()
  advance.textContent=action.label
  advance.onclick=action.run
  get('soundResult').focus()
 }
 function enter(){
  metrics.start()
  const valid=shuffled([true,true,true,true,true,false,false,false,false,false])
  deck=nameDeck('passport').map((name,i)=>issue(name,valid[i]))
  faces=shuffled(Array.from({length:20},(_,i)=>i))
  decisions.length=index=hits=0
  get('sound').className='inspection'
  get('sound').setAttribute('aria-label','Passport Control')
  get('soundTitle').textContent='Passport Control'
  get('soundTag').textContent='L’alphabet · Stage 03'
  get('soundRule').textContent='Listen to the spelling. Approve a match or reject it and tap the incorrect letter.'
  get('soundGrid').hidden=get('spellPanel').hidden=get('soundSummary').hidden=get('soundAgain').hidden=true
  panel.hidden=get('soundRule').hidden=get('soundReplay').hidden=false
  get('soundAgain').onclick=get('soundRestart').onclick=()=>{metrics.restart();enter()}
  get('soundReplay').onclick=()=>{metrics.replay();speak(deck[index].name,phase==='answer',phase==='answer'?letters:undefined)}
  advance.onclick=()=>{if(phase==='answer')++index===10?finish():ask()}
  audio.start()
  ask()
 }
 return {board:'sound',enter,setMusic:audio.setMusic,leave(){panel.hidden=true;audio.leave();return true}}
}
