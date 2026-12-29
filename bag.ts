import data from './bag.json'
import {shuffled,freshOpening} from './shuffle'
import {portrait} from './portrait'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const forms=[...new Set(data.people.map(p=>p[1]))]
const art=[
 '<path fill="#ffae60" d="M65 76L68 38L87 51Q100 47 113 51L132 38L135 76Q135 104 100 104T65 76Z"/><path d="M83 69v6m34-6v6M96 81h8l-4 4zM74 83l-15-3m15 9-15 3m67-9 15-3m-15 9 15 3"/>',
 '<path fill="#ff666e" d="M100 53C62 32 56 85 81 102Q88 107 100 102C143 122 145 32 100 53Z"/><path fill="#bafa64" d="M100 51Q96 29 125 32Q123 49 100 51L94 34"/>',
 '<path fill="#f8f4dc" d="M71 46h60v60H71Q60 98 71 88Z"/><path fill="#80bfff" d="M65 96V48Q65 39 74 39H132V92H72Z"/><path d="M76 40v49M88 56h32M88 64h23"/>',
 '<path fill="#ffc54a" fill-rule="evenodd" d="M94 72a22 22 0 1 1 12 11l-25 25H63V95L74 94V84L84 83ZM121 55a6 6 0 1 0 0.1 0Z"/>',
 '<circle cx="100" cy="73" r="36" fill="#ff8b44"/><path fill="none" d="M64 73h72M100 37v72M74 48q27 25 0 50M126 48q-27 25 0 50"/>',
 '<path fill="#c0a0ff" d="M85 34h30v79H85Z"/><circle cx="100" cy="73" r="28" fill="#fcf9e5"/><path fill="none" d="M100 54v19l14 8"/>',
 '<path fill="#78dc8f" d="M100 110V66Q103 109 128 85Q106 81 100 100Z"/><path fill="#ff99c1" d="M86 48a14 14 0 1 1 28 0a14 14 0 1 1 8 26a14 14 0 1 1-22 15a14 14 0 1 1-22-15a14 14 0 1 1 8-26Z"/><circle cx="100" cy="65" r="12" fill="#ffcd42"/>',
 '<path fill="#ffcd52" d="M65 108l6-25 46-46 19 19-46 46Z"/><path fill="#ff8eae" d="M108 46l11-11 19 19-11 11Z"/><path fill="#ffe7cc" d="M65 108l6-25 19 19Z"/>',
 '<path fill="#ffdc44" d="M120 34l12 4-3 11Q150 116 61 99L59 92Q115 87 120 34Z"/><path fill="none" d="M78 96Q124 90 125 59"/>',
 '<rect x="75" y="33" width="50" height="80" rx="10" fill="#8ddaff"/><path d="M92 40h16M86 73l16-16m-6 23 17-17" stroke="#fff"/>'
]
function deal(){
 const offset=shuffled([0,3,6])[0]
 return freshOpening('avoir-bag',shuffled(data.items.map(([noun,en],i)=>{
  const j=(i+offset)%data.people.length
  const [subject,verb,translation]=data.people[j]
  return {subject:subject+(j?' ':''),verb,noun,hint:translation+' '+en+'.',i,j,
   clip:'./audio/bag-'+i+'-'+j+'.wav',
   options:shuffled([verb,...shuffled(forms.filter(x=>x!==verb)).slice(0,3)])}
 })),q=>String(q.i))
}
export function bagGame(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const options=get('bagOptions'),english=get('bagEnglish'),status=get('bagStatus'),replay=get('bagReplay')
 let deck:ReturnType<typeof deal>=[],answers:string[]=[],phase='off',timer:number|undefined
 const audio=boardAudio(volume,status,()=>{if(phase==='feedback')advance(3200)})
 function cancel(){if(timer!==undefined)window.clearTimeout(timer);timer=undefined}
 function advance(ms:number){
  cancel()
  timer=window.setTimeout(()=>answers.length===deck.length?finish():ask(),ms)
 }
 function speak(delay=0){
  cancel()
  const i=answers.length-1,q=deck[i]
  audio.pronounce(q.clip,undefined,()=>advance(answers[i]===q.verb?1800:2800),delay)
 }
 function ask(){
  phase='ask'
  const q=deck[answers.length]
  replay.hidden=true
  get('bagCount').textContent='Round '+(answers.length+1)+' / 10'
  get('bagScene').className=''
  get('bagItem').innerHTML=art[q.i]
  const owners=get('owners')
  owners.replaceChildren()
  for(let i=0;i<(q.j>=4?2:1);i++)portrait(owners,(q.j+i)%5)
  get('bagSubject').textContent=q.subject
  get('bagVerb').textContent='___'
  get('bagNoun').textContent=' '+q.noun+'.'
  get('bagHint').textContent=q.hint
  status.className=''
  status.textContent='Choose the correct form of avoir.'
  options.replaceChildren()
  q.options.forEach((word,i)=>{
   const b=document.createElement('button')
   b.lang='fr';b.textContent=word
   b.setAttribute('aria-keyshortcuts',String(i+1))
   b.onclick=()=>choose(i)
   options.append(b)
  })
 }
 function choose(i:number){
  if(phase!=='ask')return
  phase='feedback'
  const q=deck[answers.length],word=q.options[i],hit=word===q.verb
  answers.push(word);metrics.answer(hit)
  Array.from(options.children).forEach((el,k)=>{
   const b=el as HTMLButtonElement
   b.disabled=true
   if(q.options[k]===q.verb){b.className='bagRight';b.textContent='✓ '+q.verb}
   else if(i===k){b.className='bagWrong';b.textContent='✕ '+word}
  })
  get('bagScene').className='unpacked'
  get('bagVerb').textContent=q.verb
  status.className=hit?'bagRight':'bagWrong'
  status.textContent=(hit?'✓ Correct! ':'✕ You chose “'+word+'”. Use “')+q.subject+q.verb+(hit?'.':'”.')
  replay.hidden=false
  speak(audio.verdict(hit))
 }
 function finish(){
  phase='results';audio.finish();audio.stop()
  const hits=answers.filter((w,i)=>w===deck[i].verb).length
  saveScore('avoir-bag',hits*10)
  for(const id of ['bagBoard','bagCount','bagEnglish','bagReplay'])get(id).hidden=true
  get('bagResults').hidden=false
  get('bagScore').textContent=hits*10+'%'
  get('bagScore').focus()
  const filter=get('bagFilter'),review=get('bagReview')
  filter.hidden=!hits||hits===deck.length
  let all=hits===deck.length
  function render(){
   filter.textContent=all?'Show mistakes only':'Show all answers'
   review.replaceChildren();review.scrollTop=0
   deck.forEach((q,i)=>{
    const hit=q.verb===answers[i]
    if(hit&&!all)return
    const b=document.createElement('button')
    b.className=hit?'bagRight':'bagWrong'
    const label=document.createElement('small')
    label.textContent=(hit?'✓':'✕')+' Round '+(i+1)+(hit?'':' · Your pick · '+answers[i])
    const line=document.createElement('div')
    line.lang='fr';line.textContent='▶ '+q.subject
    const verb=document.createElement('b'),noun=document.createElement('span')
    verb.textContent=q.verb;noun.textContent=' '+q.noun+'.'
    line.append(verb);line.append(noun)
    b.append(label);b.append(line)
    b.onclick=()=>{metrics.replay();audio.pronounce(q.clip)}
    review.append(b)
   })
  }
  filter.onclick=()=>{all=!all;render()}
  render()
  const action=next()
  get('bagNext').textContent=action.label;get('bagNext').onclick=action.run
 }
 function enter(){
  cancel();audio.stop();audio.start();metrics.start()
  deck=deal();answers=[]
  get('bagResults').hidden=true
  for(const id of ['bagBoard','bagCount','bagEnglish'])get(id).hidden=false
  ask()
 }
 english.onclick=()=>{
  const hint=get('bagHint')
  hint.hidden=!hint.hidden
  english.setAttribute('aria-pressed',String(!hint.hidden))
 }
 get('bagRestart').onclick=()=>{metrics.restart();enter()}
 replay.onclick=()=>{if(phase==='feedback'){metrics.replay();speak()}}
 return {board:'bag',enter,setMusic:audio.setMusic,leave(){
  phase='off';cancel();audio.leave();return true
 },keydown(e:KeyboardEvent){
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[1-4]$/.test(e.key))choose(Number(e.key)-1)
 }}
}
