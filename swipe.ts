import lesson from './lesson.json'
import {freshOpening,shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const subjects=lesson.pairs.map(([phrase,meaning],id)=>{
 const [subject,verb]=phrase.split(' ')
 return {phrase,meaning,id,subject,verb,clip:'./audio/'+id+'-2.wav'}
})
const verbs=[...new Set(subjects.map(s=>s.verb))]
function deal(){
 // Every pronoun appears once, plus one extra example of each verb.
 const extra=verbs.map(v=>shuffled(subjects.filter(s=>s.verb===v))[0])
 const moreValid=shuffled(subjects.filter(s=>!extra.includes(s))).slice(0,Math.random()<.5?1:2)
 const cards=[...subjects,...extra].map((s,i)=>{
  const right=i<subjects.length&&(extra.includes(s)||moreValid.includes(s))
  const shown=right?s.verb:shuffled(verbs.filter(v=>v!==s.verb))[0]
  return {...s,right,text:s.subject+' '+shown}
 })
 return freshOpening('etre-swipe-it',shuffled(cards),c=>c.subject)
}
type Card=ReturnType<typeof deal>[number]
export function swipeIt(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const card=get('swCard'),feedback=get('swFeedback'),status=get('swStatus')
 const replay=get('swReplay'),review=get('swReview')
 let feedbackDelay=1800
 const audio=boardAudio(volume,status,()=>{if(phase==='feedback')schedule(feedbackDelay+1000)})
 let deck:Card[]=[],misses:Card[]=[],index=0,timer:number|undefined
 let phase:'off'|'question'|'feedback'|'results'='off'
 let drag:{id:number,x:number,y:number}|undefined
 function cancel(){
  if(timer!==undefined)window.clearTimeout(timer)
  timer=undefined
  drag=undefined
  card.style.setProperty('--dx','0px')
  card.style.setProperty('--tilt','0deg')
 }
 function show(){
  cancel()
  phase='question'
  const q=deck[index]
  get('swCount').textContent='Card '+(index+1)+' / '+deck.length
  get('swHits').textContent=(index-misses.length)+' correct'
  get('swProgress').style.setProperty('width',100*index/deck.length+'%')
  get('swPhrase').textContent=q.text
  get('swMeaning').textContent=q.meaning
  card.className=''
  feedback.hidden=true
  get('swChoices').hidden=false
  get('swInstruction').hidden=false
 }
 function schedule(ms:number){
  timer=window.setTimeout(()=>{
   timer=undefined
   if(++index===deck.length)finish()
   else show()
  },ms)
 }
 function speak(delay=0){
  cancel()
  audio.pronounce(deck[index].clip,undefined,()=>schedule(feedbackDelay),delay)
 }
 function choose(right:boolean){
  if(phase!=='question')return
  phase='feedback'
  const q=deck[index],hit=q.right===right
  if(!hit)misses.push(q)
  metrics.answer(hit)
  const delay=audio.verdict(hit)
  card.className=right?'flyRight':'flyLeft'
  get('swChoices').hidden=get('swInstruction').hidden=true
  feedback.hidden=false
  feedbackDelay=hit?1800:2800
  feedback.className=hit?'':'swMiss'
  status.textContent=hit?'✓ You got it!':'✕ Not quite!'
  get('swVerdict').textContent=hit?(q.right?'The card was correct.':'You spotted the mistake!'):
   right?'You chose Correct. The card was incorrect.':'You chose Incorrect. The card was correct.'
  get('swOriginal').hidden=hit||q.right
  get('swOriginal').textContent=q.text
  get('swAnswer').textContent=q.phrase
  get('swEnglish').textContent=q.meaning
  get('swTip').textContent='With “'+q.subject+'”, use “'+q.verb+'”.'
  get('swHits').textContent=(index+1-misses.length)+' correct'
  get('swProgress').style.setProperty('width',100*(index+1)/deck.length+'%')
  speak(delay)
 }
 function finish(){
  phase='results'
  audio.finish();audio.stop()
  const hits=deck.length-misses.length,score=Math.round(100*hits/deck.length)
  saveScore('etre-swipe-it',score)
  get('swPlay').hidden=true
  get('swResults').hidden=false
  get('swScore').textContent=score+'%'
  get('swScore').focus()
  const filter=get('swFilter')
  filter.hidden=!misses.length||!hits
  let all=!misses.length
  function renderReview(){
   get('swSummary').textContent=hits+' of '+deck.length+' correct · '+(all?'All answers':'Mistakes only')
   filter.textContent=all?'Show mistakes only':'Show all answers'
   review.replaceChildren()
   review.scrollTop=0
   deck.forEach((q,i)=>{
    const missed=misses.includes(q)
    if(!all&&!missed)return
    const button=document.createElement('button')
    button.className=missed?'swWrong':'swRight'
    const icon=document.createElement('span')
    icon.textContent=missed?'✕':'✓'
    icon.setAttribute('aria-label',missed?'Missed':'Answered correctly')
    const phrase=document.createElement('span')
    phrase.lang='fr'
    phrase.textContent=q.phrase
    const label=document.createElement('small')
    label.textContent='Card '+(i+1)+' · '+(q.right?'Correct as shown':'Shown as “'+q.text+'”')+' · '+q.meaning
    const play=document.createElement('span')
    play.textContent='▶'
    play.setAttribute('aria-label','Replay')
    button.append(icon,phrase,label,play)
    button.onclick=()=>{metrics.replay();audio.pronounce(q.clip)}
    review.append(button)
   })
  }
  filter.onclick=()=>{all=!all;renderReview()}
  renderReview()
  const action=next()
  get('swNext').textContent=action.label
  get('swNext').onclick=action.run
 }
 function enter(){
  cancel();audio.stop();audio.start();metrics.start()
  deck=deal();misses=[];index=0
  get('swResults').hidden=true;get('swPlay').hidden=false
  show()
 }
 get('swRestart').onclick=()=>{metrics.restart();enter()}
 get('swLeft').onclick=()=>choose(false)
 get('swRight').onclick=()=>choose(true)
 replay.onclick=()=>{if(phase==='feedback'){metrics.replay();speak()}}
 card.onpointerdown=e=>{
  if(phase!=='question'||e.button!==0||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  card.setPointerCapture(e.pointerId)
 }
 card.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x
  card.style.setProperty('--dx',dx+'px')
  card.style.setProperty('--tilt',dx/12+'deg')
 }
 card.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(dy))choose(dx>0)
  else cancel()
 }
 card.onpointercancel=card.onlostpointercapture=()=>{if(drag)cancel()}
 return {board:'swipe',enter,setMusic:audio.setMusic,leave(){
  phase='off';cancel();audio.leave();return true
 },keydown(e:KeyboardEvent){
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.code))return
  e.preventDefault()
  if(!e.repeat)choose(e.code==='ArrowRight')
 }}
}
