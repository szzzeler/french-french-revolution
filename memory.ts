import {pairs} from './avoir.json'
import {freshOpening,shuffled} from './shuffle'
import {metrics} from './analytics'
import {saveScore} from './scores'
import {boardAudio} from './boardAudio'

const stage='avoir-memory'
const words=pairs.map(([phrase],id)=>{
 const [subject,verb]=id===0?['J’','ai']:phrase.split(' ')
 return {subject,verb,phrase,id}
})
type Card={id:number,subject:boolean}
type Attempt={id:number,pick:string,hit:boolean}
function cards(ids:number[]){
 return shuffled(ids.flatMap(id=>[{id,subject:true},{id,subject:false}]))
}
let best=0
export function memoryGame(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const grid=get('memGrid'),prompt=get('memPrompt')
 const audio=boardAudio(volume,prompt,()=>{})
 const buttons:HTMLButtonElement[]=[]
 let deck:Card[]=[],log:Attempt[]=[],empty:number[]=[]
 let phase='off',first=-1,points=0,combo=0,peak=0,deadline=0
 let clock:number|undefined,feedback:number|undefined
 function clear(){
  window.clearTimeout(clock);window.clearTimeout(feedback)
 }
 function paint(i:number,state='back'){
  const b=buttons[i],c=deck[i],w=words[c.id]
  b.className=(c.subject?'pronoun ':'verb ')+state
  const label=c.subject?'Pronoun':'Verb'
  b.textContent=state==='back'||state==='empty'?'':c.subject?w.subject:w.verb
  b.setAttribute('aria-label',(state==='empty'?'Matched':label+' '+(b.textContent||'card'))+', '+(i+1))
  b.disabled=state==='empty'||phase==='preview'
 }
 function stats(){
  get('memPoints').textContent=String(points)
  get('memCombo').textContent=String(combo)+(combo>=5?' ×2':combo>=3?' ×1.5':'')
 }
 function timeLeft(ms:number){
  get('memTime').textContent=Math.ceil(ms/1000)+'s'
  ;(get('memBar') as HTMLProgressElement).value=ms/1000
 }
 function tick(){
  const left=deadline-window.performance.now()
  if(phase==='preview'){
   if(left>0)prompt.textContent='Memorise the cards · '+Math.ceil(left/1000)
   else{
    phase='play';deadline=window.performance.now()+60000
    deck.forEach((_,i)=>paint(i))
    prompt.textContent='Match a yellow pronoun with a dark verb.'
   }
  }else if(left<=0){finish();return}
  else timeLeft(left)
  clock=window.setTimeout(tick,100)
 }
 function refill(){
  // Two pairs allow a shuffle without moving unseen cards.
  const remaining=new Set(deck.filter((c,i)=>c.subject&&!empty.includes(i)).map(c=>c.id))
  const pool=shuffled(words.filter(w=>!remaining.has(w.id)))
  const a=pool[0],b=pool.find(w=>w.verb!==a.verb)??pool[1]
  const fresh=cards([a.id,b.id])
  empty.forEach((i,k)=>{deck[i]=fresh[k];paint(i)})
  empty=[]
 }
 function flip(i:number){
  if(phase!=='play'||empty.includes(i))return
  if(window.performance.now()>=deadline){finish();return}
  if(first===i){paint(i);first=-1;prompt.textContent='Pick one of each colour.';return}
  if(first<0||deck[first].subject===deck[i].subject){
   if(first>=0)paint(first)
   first=i;paint(i,'open')
   prompt.textContent=deck[i].subject?'Find the matching verb.':'Find a matching pronoun.'
   return
  }
  phase='feedback'
  const other=first
  first=-1
  const [p,v]=deck[i].subject?[i,other]:[other,i]
  const w=words[deck[p].id],pick=words[deck[v].id].verb,hit=w.verb===pick
  log.push({id:w.id,pick,hit});metrics.answer(hit)
  combo=hit?combo+1:0;peak=Math.max(peak,combo)
  const gain=hit?(combo>=5?200:combo>=3?150:100):0
  points+=gain;stats()
  paint(p,hit?'hit':'miss');paint(v,hit?'hit':'miss')
  prompt.textContent=hit?'✓ '+w.phrase+'  +'+gain:'✕ Correct form · '+w.phrase
  const delay=audio.verdict(hit)
  if(hit)audio.pronounce('./audio/avoir-'+w.id+'-0.wav',undefined,undefined,delay)
  feedback=window.setTimeout(()=>{
   phase='play'
   if(hit){
    empty.push(p,v);paint(p,'empty');paint(v,'empty')
    if(empty.length===4)refill()
   }else{paint(p);paint(v)}
  },hit?660:900)
 }
 function finish(){
  clear();phase='results';audio.finish()
  const hits=log.filter(x=>x.hit).length
  const accuracy=log.length?Math.round(100*hits/log.length):0
  saveScore(stage,accuracy)
  const key='ffr.points.'+stage
  best=Math.max(points,best)
  try{
   const saved=Number(localStorage.getItem(key))
   if(Number.isSafeInteger(saved))best=Math.max(best,saved)
   localStorage.setItem(key,String(best))
  }catch{/* Session best still works. */}
  get('memPlay').hidden=true;get('memResults').hidden=false
  get('memTotal').textContent=String(points);get('memTotal').focus()
  get('memBest').textContent='Personal best · '+best+' points'
  get('memSummary').textContent=hits+' matched · '+accuracy+'% accuracy · Best combo '+peak
  const filter=get('memFilter'),review=get('memReview')
  let all=hits===log.length
  filter.hidden=!hits||all
  function render(){
   filter.textContent=all?'Show mistakes only':'Show all answers'
   review.replaceChildren();review.scrollTop=0
   if(!log.length)review.textContent='Try flipping one yellow card and one dark card.'
   log.forEach(({id,pick,hit},i)=>{
    if(hit&&!all)return
    const b=document.createElement('button')
    b.className=hit?'hit':'miss'
    b.textContent=(hit?'✓ ':'✕ ')+(i+1)+' · '+(hit?'':'Your pick · '+pick+' → ')
    const answer=document.createElement('b')
    answer.lang='fr';answer.textContent=words[id].phrase
    b.append(answer)
    b.onclick=()=>{metrics.replay();audio.pronounce('./audio/avoir-'+id+'-0.wav')}
    review.append(b)
   })
  }
  filter.onclick=()=>{all=!all;render()};render()
  const action=next()
  get('memNext').textContent=action.label;get('memNext').onclick=action.run
 }
 function enter(){
  clear();audio.stop();audio.start();metrics.start()
  phase='preview';first=-1;points=combo=peak=0;empty=[];log=[]
  get('memPlay').hidden=false;get('memResults').hidden=true
  const omitted=shuffled([2,3,4,7,8])[0]
  deck=freshOpening(stage,cards(words.filter(w=>w.id!==omitted).map(w=>w.id)),c=>c.subject?words[c.id].subject:words[c.id].verb)
  grid.replaceChildren();buttons.length=0
  deck.forEach((_,i)=>{
   const b=document.createElement('button')
   b.lang='fr';b.onclick=()=>flip(i)
   buttons.push(b);grid.append(b);paint(i,'open')
  })
  stats();timeLeft(60000);deadline=window.performance.now()+3000;tick()
 }
 get('memRestart').onclick=()=>{metrics.restart();enter()}
 return {board:'memory',enter,setMusic:audio.setMusic,leave(){
  phase='off';clear();audio.leave();return true
 }}
}
