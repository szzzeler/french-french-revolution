import {pairs} from './avoir.json'
import {shuffled,freshOpening} from './shuffle'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const stage='avoir-blaster'
const prompts=pairs.map(([phrase],id)=>{
 const [subject,verb]=phrase.split(' ')
 return {id,phrase,subject:id===0?'J’':subject+' ',verb:id===0?'ai':verb,clip:'./audio/avoir-'+id+'-0.wav'}
})
const forms=[...new Set(prompts.map(p=>p.verb))]
function deal(){
 const first=freshOpening(stage,shuffled(prompts),p=>p.subject)
 const second=shuffled(prompts)
 if(first[first.length-1]===second[0])second.push(second.shift()!)
 return first.concat(second).map(q=>({...q,options:shuffled([q.verb,...shuffled(forms.filter(v=>v!==q.verb)).slice(0,4)])}))
}
// The outline and label stay separate from the feedback fill.
const costumes=[
 '<path d="M70 9H125V3H114L112-17H81L79 3H70Z"/>',
 '<path d="M82 6Q50-20 55 4Q51 24 82 10Q110 22 106 1Q107-18 82 6Z"/><circle cx="82" cy="8" r="6"/>',
 '<path d="M71 12Q77-14 101-11Q118-9 120 9L134 12Q128 18 106 14Z"/>',
 '<path d="M75 11L69-12L85-4L94-18L104-4L119-13L115 11Z"/>',
 '<path d="M76 17H125L121 30Q107 37 98 25Q85 37 79 26Z"/><path d="M89 20l-5 5m29-5-6 6" stroke-width="2"/>'
]
const duckArt=(style:number)=>`<svg aria-hidden="true" viewBox="0 -22 148 114" fill="currentColor" stroke="var(--duck-line)" stroke-width="3.5" stroke-linejoin="round">
<path d="M7 39Q25 52 48 42Q60 38 79 40C67 23 78 5 98 5Q118 4 122 27Q132 30 143 25Q142 41 119 41Q141 71 107 84H43Q9 81 7 39Z"/>
<circle cx="103" cy="22" r="4" fill="var(--duck-line)" stroke="none"/>
${costumes[style]}</svg>`
export function blasterGame(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const pond=get('pond'),hint=get('duckHint')
 const audio=boardAudio(volume,hint,()=>{})
 let deck:ReturnType<typeof deal>=[],answers:string[]=[],buttons:HTMLButtonElement[]=[]
 let phase='off',hits=0,combo=0,best=0,timer:number|undefined
 function stats(){
  get('duckHits').textContent='Hits '+hits
  get('duckCombo').textContent='Combo '+combo
  ;(get('duckBar') as HTMLProgressElement).value=answers.length
 }
 function ask(){
  phase='aim'
  const q=deck[answers.length]
  get('duckCount').textContent='Shot '+(answers.length+1)+' / '+deck.length
  get('duckSubject').textContent=q.subject
  get('duckVerb').textContent='___'
  hint.className=''
  hint.textContent='Pick the duck with the correct form of avoir.'
  pond.className=''
  pond.replaceChildren()
  const styles=shuffled([0,1,2,3,4])
  // A second, pointer-only copy fills the edge as the first row wraps.
  pond.style.setProperty('--pace',((5.4-answers.length*.12)*5/6)+'s')
  buttons=q.options.map((verb,i)=>{
   const lane=document.createElement('div')
   lane.className='duckLane duckStyle'+styles[i]
   const b=document.createElement('button')
   b.setAttribute('aria-keyshortcuts',String(i+1))
   b.setAttribute('aria-label',verb)
   b.lang='fr'
   b.innerHTML=duckArt(styles[i])
   const label=document.createElement('span')
   label.textContent=verb;b.append(label)
   b.onclick=()=>shoot(i)
   lane.append(b);pond.append(lane)
   return b
  })
  q.options.forEach((verb,i)=>{
   const wrap=document.createElement('div')
   wrap.className='duckLane wrapDuck'
   wrap.setAttribute('aria-hidden','true')
   const copy=document.createElement('button')
   copy.tabIndex=-1;copy.lang='fr'
   const label=document.createElement('span')
   label.textContent=verb
   copy.innerHTML=duckArt(styles[i]);copy.append(label)
   copy.onclick=()=>shoot(i)
   wrap.append(copy);pond.append(wrap)
  })
 }
 function shoot(i:number){
  if(phase!=='aim')return
  phase='feedback'
  const q=deck[answers.length],pick=q.options[i],hit=pick===q.verb
  answers.push(pick);metrics.answer(hit)
  if(hit)hits++
  combo=hit?combo+1:0;best=Math.max(combo,best);stats()
  pond.className='still'
  buttons.forEach((b,k)=>{
   b.disabled=true
   b.className=q.options[k]===q.verb?'bullseye':k===i?'offTarget':'dim'
  })
  get('duckVerb').textContent=q.verb
  hint.className=hit?'bullseye':'offTarget'
  hint.textContent=hit?'✓ Nice shot! '+q.phrase+'.':'✕ You picked “'+pick+'”. Use “'+q.phrase+'”.'
  audio.shot()
  audio.pronounce(q.clip,undefined,undefined,.2)
  timer=window.setTimeout(()=>answers.length===deck.length?finish():ask(),hit?1000:1550)
 }
 function finish(){
  phase='results';audio.finish()
  const score=Math.round(100*hits/deck.length)
  saveScore(stage,score)
  get('duckStats').hidden=true;get('duckPlay').hidden=true;get('duckResults').hidden=false
  get('duckScore').textContent=score+'%';get('duckScore').focus()
  get('duckSummary').textContent=hits+' / '+deck.length+' hits · Best combo '+best
  const filter=get('duckFilter'),review=get('duckReview')
  let all=hits===deck.length
  filter.hidden=all||!hits
  function render(){
   filter.textContent=all?'Show mistakes only':'Show all answers'
   review.replaceChildren();review.scrollTop=0
   deck.forEach((q,i)=>{
    const hit=answers[i]===q.verb
    if(hit&&!all)return
    const item=document.createElement('button')
    item.className=hit?'bullseye':'offTarget'
    item.textContent=(hit?'✓ ':'✕ ')+(i+1)+' · '+(hit?'':'Your pick · '+answers[i]+' → ')
    const answer=document.createElement('b')
    answer.lang='fr';answer.textContent=q.phrase;item.append(answer)
    item.onclick=()=>{metrics.replay();audio.pronounce(q.clip)}
    review.append(item)
   })
  }
  filter.onclick=()=>{all=!all;render()};render()
  const action=next()
  get('duckNext').textContent=action.label;get('duckNext').onclick=action.run
 }
 function enter(){
  window.clearTimeout(timer);audio.stop();audio.start();metrics.start()
  deck=deal();answers=[];hits=combo=best=0
  get('duckStats').hidden=false;get('duckPlay').hidden=false;get('duckResults').hidden=true
  stats();ask()
 }
 get('duckRestart').onclick=()=>{metrics.restart();enter()}
 return {board:'blaster',enter,setMusic:audio.setMusic,leave(){
  phase='off';window.clearTimeout(timer);audio.leave();return true
 },keydown(e:KeyboardEvent){
  if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[1-5]$/.test(e.key))shoot(Number(e.key)-1)
 }}
}
