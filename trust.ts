import scenes from './chat.json'
import {shuffled,freshOpening} from './shuffle'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const friends=['Camille','Lucas','Léa','Hugo','Noa']
const forms=['suis','es','est','sommes','êtes','sont']
// Only self-contained pronoun sentences with an existing French recording.
const pool=scenes.flatMap((scene,i)=>scene.flatMap((row,j)=>{
 const [,,,fr,en]=row
 const match=fr.match(/^(Je|Tu|Il|Elle|Nous|Vous|Ils|Elles) \[(\w+|êtes)\](.+)$/)
 if(!match||fr.includes('Lucas')||fr.includes('prêt pour')||fr.includes('partant')||fr.length>36)return []
 const [,subject,verb,end]=match
 return [{subject,verb,end,en,clip:'./audio/chat-'+i+'-'+j+'-1.wav'}]
}))
function deal(){
 const verbs=freshOpening('etre-trust-issues',shuffled(forms),x=>x)
 const targets=[...verbs,...shuffled(forms).slice(0,4)]
 const positions=shuffled([...friends,...friends])
 const decks=Object.fromEntries(forms.map(v=>[v,shuffled(pool.filter(q=>q.verb===v))]))
 return targets.map((target,i)=>{
  const others=shuffled(forms.filter(v=>v!==target))
  return friends.map(name=>{
   const right=name===positions[i]
   const verb=right?target:others.pop()!
   const group=decks[verb]
   const q=group.shift()!
   group.push(q)
   const shown=right?verb:shuffled(forms.filter(v=>v!==verb))[0]
   return {...q,name,right,shown,phrase:q.subject+' '+verb+q.end}
  })
 })
}
export function trustIssues(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const list=get('suspects'),status=get('caseStatus'),replay=get('caseReplay')
 let deck:ReturnType<typeof deal>=[],answers:number[]=[],english=true,phase='off',timer:number|undefined
 const audio=boardAudio(volume,status,()=>{if(phase==='feedback')schedule(4500)})
 function add(parent:HTMLElement,tag:string,text:string,cls=''){
  const item=document.createElement(tag)
  item.className=cls;item.textContent=text;parent.append(item);return item
 }
 function cancel(){
  if(timer!==undefined)window.clearTimeout(timer)
  timer=undefined
 }
 function schedule(delay:number){
  timer=window.setTimeout(()=>{
   timer=undefined
   if(answers.length===deck.length)finish()
   else ask()
  },delay)
 }
 function draw(index:number,choice?:number){
  list.replaceChildren()
  deck[index].forEach((q,i)=>{
   const reveal=choice!==undefined
   const card=add(list,'button','',reveal?(q.right?'found':choice===i?'fooled':'fixed'):'') as HTMLButtonElement
   const avatar=add(card,'span',q.name[0],'avatar who'+i)
   avatar.setAttribute('aria-hidden','true')
   const body=add(card,'div','')
   add(body,'b',q.name+(reveal?(q.right?' · ✓ Correct':choice===i?' · ✕ Your pick':''):''))
   const line=add(body,'div',q.subject+' ','statement')
   line.lang='fr'
   if(reveal&&!q.right)add(line,'s',q.shown+' ')
   add(line,'span',(reveal?q.verb:q.shown)+q.end)
   add(body,'small',q.en,'translation')
   add(card,'span',reveal?(q.right?'✓':'✕'):String(i+1),'caseKey')
   card.disabled=reveal
   card.onclick=()=>choose(i)
  })
 }
 function ask(){
  phase='ask'
  replay.hidden=true
  get('caseCount').textContent='Case '+(answers.length+1)+' / 10'
  status.className=''
  status.textContent='Pick the only friend using être correctly.'
  draw(answers.length)
 }
 function speak(delay=0){
  cancel()
  const winner=deck[answers.length-1].find(q=>q.right)!
  audio.pronounce(winner.clip,undefined,()=>schedule(2600),delay)
 }
 function choose(i:number){
  if(phase!=='ask')return
  phase='feedback'
  const index=answers.length,group=deck[index],winner=group.find(q=>q.right)!
  const hit=group[i].right
  answers.push(i);metrics.answer(hit)
  draw(index,i)
  status.className=hit?'found':'fooled'
  status.textContent=(hit?'✓ You got it! ':'✕ Fooled! ')+winner.name+' got it right. With “'+winner.subject+'”, use “'+winner.verb+'”.'
  replay.hidden=false
  speak(audio.verdict(hit))
 }
 function finish(){
  phase='results'
  audio.finish();audio.stop()
  const missed=answers.filter((a,i)=>!deck[i][a].right).length
  const score=(answers.length-missed)*10
  saveScore('etre-trust-issues',score)
  get('caseBoard').hidden=true;get('caseResults').hidden=false
  get('caseScore').textContent=score+'%'
  get('caseScore').focus()
  const filter=get('caseFilter'),review=get('caseReview')
  filter.hidden=!missed||!score
  let all=!missed
  function render(){
   filter.textContent=all?'Show mistakes only':'Show all answers'
   review.replaceChildren();review.scrollTop=0
   answers.forEach((a,i)=>{
    const chosen=deck[i][a],winner=deck[i].find(q=>q.right)!
    if(!all&&chosen.right)return
    const item=add(review,'button','',chosen.right?'found':'fooled')
    add(item,'small',(chosen.right?'✓':'✕')+' Case '+(i+1)+' · '+winner.name+' got it right')
    add(item,'div','▶ '+winner.phrase).lang='fr'
    if(!chosen.right)add(item,'small','Your pick · '+chosen.name+' · '+chosen.subject+' '+chosen.shown+' → '+chosen.subject+' '+chosen.verb)
    item.onclick=()=>{metrics.replay();audio.pronounce(winner.clip)}
   })
  }
  filter.onclick=()=>{all=!all;render()}
  render()
  const action=next()
  get('caseNext').textContent=action.label;get('caseNext').onclick=action.run
 }
 function translate(on:boolean){
  english=on
  get('caseEnglish').setAttribute('aria-pressed',String(on))
  get('caseBoard').className=on?'':'frenchOnly'
 }
 function enter(){
  cancel();audio.stop();audio.start();metrics.start()
  deck=deal();answers=[];translate(true)
  get('caseResults').hidden=true;get('caseBoard').hidden=false
  ask()
 }
 get('caseRestart').onclick=()=>{metrics.restart();enter()}
 get('caseEnglish').onclick=()=>translate(!english)
 replay.onclick=()=>{if(phase==='feedback'){metrics.replay();speak()}}
 return {board:'trust',enter,setMusic:audio.setMusic,leave(){
  phase='off';cancel();audio.leave();return true
 },keydown(e:KeyboardEvent){
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[1-5]$/.test(e.key))choose(Number(e.key)-1)
 }}
}
