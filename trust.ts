import scenes from './chat.json'
import {shuffled,freshOpening} from './shuffle'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const friends=['Camille','Lucas','Léa','Hugo','Noa']
const forms=['suis','es','est','sommes','êtes','sont']
// Only self-contained pronoun sentences with an existing French recording.
const pool=scenes.flatMap((scene,i)=>scene.flatMap((row,j)=>{
 const fr=row[3]
 const match=fr.match(/^(Je|Tu|Il|Elle|Nous|Vous|Ils|Elles) \[(\w+|êtes)\](.+)$/)
 if(!match||fr.includes('Lucas')||fr.includes('prêt pour')||fr.includes('partant')||fr.length>36)return []
 const [,subject,verb,end]=match
 return [{subject,verb,end,clip:'./audio/chat-'+i+'-'+j+'-1.wav'}]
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
 let deck:ReturnType<typeof deal>=[],answers:number[]=[],phase='off',timer:number|undefined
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
 // Five solid profiles share a shoulder line and distinct hairstyles.
 function portrait(parent:HTMLElement,i:number){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 64 72')
  svg.setAttribute('aria-hidden','true')
  const shape=document.createElementNS(svg.namespaceURI,'path')
  const hair=[
   'M14 40Q9 5 32 6Q54 5 51 40L44 46L20 45Z M24 9a9 9 0 1 1 18 0a9 9 0 1 1-18 0',
   'M16 28Q12 20 16 13L12 11Q22 11 25 5L27 8L40 4L39 8Q55 9 47 30Z',
   'M20 44Q7 51 3 44Q11 41 9 26Q8 13 19 14Q30 0 44 12Q52 18 48 36L42 43Z',
   'M16 28Q9 26 13 19Q11 10 20 11Q22 3 30 7Q38 0 43 9Q52 7 51 17Q58 24 48 31Z',
   'M15 36Q8 7 32 6Q53 6 51 31Q51 40 57 45Q42 50 32 42Q19 49 7 44Q14 42 15 36'
  ]
  shape.setAttribute('d','M2 70Q2 54 17 51L25 47V41Q16 35 16 23Q16 9 32 9Q48 9 48 23Q48 35 39 41V47L47 51Q62 54 62 70Z '+hair[i])
  shape.setAttribute('fill','currentColor')
  svg.append(shape);parent.append(svg)
 }
 function draw(index:number,choice?:number){
  list.replaceChildren()
  deck[index].forEach((q,i)=>{
   const reveal=choice!==undefined
   const card=add(list,'button','',(reveal?(q.right?'found':choice===i?'fooled':'fixed'):'question')) as HTMLButtonElement
   card.setAttribute('data-friend',String(i))
   portrait(card,i)
   const body=add(card,'div','','speech')
   add(body,'b',q.name+(reveal?(q.right?' · ✓ Correct':choice===i?' · ✕ Your pick':''):''))
   const line=add(body,'div',q.subject+' ','statement')
   line.lang='fr'
   if(reveal&&!q.right)add(line,'s',q.shown+' ')
   add(line,'span',reveal?q.verb:q.shown,reveal?'verbKey':'')
   add(line,'span',q.end)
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
  const index=answers.length-1,group=deck[index]
  const winner=group.find(q=>q.right)!
  const pause=group[answers[index]].right?1800:2200
  audio.pronounce(winner.clip,undefined,()=>schedule(pause),delay)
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
  replay.hidden=true;get('caseCount').hidden=true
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
    const answer=add(item,'div','▶ '+winner.subject+' ')
    answer.lang='fr'
    add(answer,'span',winner.verb,'verbKey')
    add(answer,'span',winner.end)
    if(!chosen.right){
     const correction=add(item,'small','Your pick · '+chosen.name+' · '+chosen.subject+' ')
     add(correction,'s',chosen.shown)
     add(correction,'span',' → '+chosen.subject+' ')
     add(correction,'span',chosen.verb,'verbKey')
    }
    item.onclick=()=>{metrics.replay();audio.pronounce(winner.clip)}
   })
  }
  filter.onclick=()=>{all=!all;render()}
  render()
  const action=next()
  get('caseNext').textContent=action.label;get('caseNext').onclick=action.run
 }
 function enter(){
  cancel();audio.stop();audio.start();metrics.start()
  deck=deal();answers=[]
  get('caseCount').hidden=false
  get('caseResults').hidden=true;get('caseBoard').hidden=false
  ask()
 }
 get('caseRestart').onclick=()=>{metrics.restart();enter()}
 replay.onclick=()=>{if(phase==='feedback'){metrics.replay();speak()}}
 return {board:'trust',enter,setMusic:audio.setMusic,leave(){
  phase='off';cancel();audio.leave();return true
 },keydown(e:KeyboardEvent){
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[1-5]$/.test(e.key))choose(Number(e.key)-1)
 }}
}
