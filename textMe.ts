import scenes from './chat.json'
import {shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const forms=['suis','es','est','sommes','êtes','sont']
const people=['Camille','Lucas','Léa','Hugo']
const topics=['Before class','Pizza night','Running late','Festival plans','Lost and found','Dinner at Léa’s','Karaoke','Movie night']
const exchanges=scenes.map((scene,i)=>scene.map(([who,fr,en,line,meaning],j)=>{
 const form=line.match(/\[(.+?)\]/)![1]
 return {who,fr,en,form,meaning,topic:topics[i],clip:'./audio/chat-'+i+'-'+j+'-',
  draft:line.replace('['+form+']','___'),reply:line.replace(/[\[\]]/g,'')}
}))
function deal(){
 // Keep follow-ups together and include all six forms in every game.
 const order=shuffled(exchanges)
 const sets:typeof exchanges[]=[]
 function collect(from:number,picked:typeof exchanges){
  if(picked.length===5){
   if(new Set(picked.flat().map(q=>q.form)).size===forms.length)sets.push(picked)
   return
  }
  for(let i=from;i<order.length;i++)collect(i+1,[...picked,order[i]])
 }
 collect(0,[])
 return shuffled(sets)[0].flat()
}
export function textMe(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(key:string)=>document.querySelector<HTMLElement>('#'+key)!
 const thread=get('thread'),status=get('chatStatus'),options=get('chatOptions'),advance=get('chatNext')
 const audio=boardAudio(volume,status,()=>status.textContent='Audio unavailable. You can still reply.')
 let deck:ReturnType<typeof deal>=[],answers:string[]=[],english=true,locked=false
 function part(parent:HTMLElement,tag:string,text:string,cls=''){
  const el=document.createElement(tag)
  el.className=cls;el.textContent=text;parent.append(el)
  return el
 }
 function bottom(){thread.scrollTop=thread.scrollHeight}
 function bubble(out:boolean){
  const q=deck[answers.length-Number(out)]
  const row=part(thread,'div','',out?'outgoing':'incoming')
  if(!out){
   const avatar=part(row,'span',q.who[0],'avatar who'+people.indexOf(q.who))
   avatar.setAttribute('aria-hidden','true')
  }
  const box=part(row,'div','','bubble')
  if(!out)part(box,'b',q.who,'who'+people.indexOf(q.who))
  part(box,'div',out?q.reply:q.fr).lang='fr'
  part(box,'small',out?q.meaning:q.en,'translation')
  if(out)part(box,'span',answers[answers.length-1]===q.form?'🔥':'💡','reaction')
  bottom()
 }
 function speak(){audio.pronounce(deck[answers.length-Number(locked)].clip+(locked?'1':'0')+'.wav')}
 function ask(){
  const q=deck[answers.length]
  locked=false
  advance.hidden=true
  if(answers.length%2===0)part(thread,'div',q.topic,'topic')
  bubble(false)
  if(answers.length)audio.ring()
  get('chatCount').textContent='Reply '+(answers.length+1)+' / 10'
  get('draft').textContent=q.draft
  get('gloss').textContent=q.meaning
  options.replaceChildren()
  const choices=shuffled([q.form,...shuffled(forms.filter(x=>x!==q.form)).slice(0,2)])
  choices.forEach(choice=>{
   const btn=part(options,'button',choice)
   btn.lang='fr'
   btn.onclick=()=>answer(choice)
  })
  if(answers.length)(options.children[0] as HTMLElement).focus()
  status.textContent='Choose the missing verb to send your reply.'
  speak()
 }
 function answer(choice:string){
  if(locked)return
  locked=true
  const q=deck[answers.length],correct=choice===q.form
  answers.push(choice)
  metrics.answer(correct)
  audio.zap(correct)
  bubble(true)
  speak()
  get('draft').textContent=q.reply
  options.replaceChildren()
  status.textContent=correct?'Correct!':'You chose “'+choice+'”. Use “'+q.form+'” here.'
  advance.hidden=false
  advance.textContent=answers.length===10?'See score':'Next message'
  advance.onclick=()=>answers.length===10?finish():ask()
  advance.focus({preventScroll:true})
 }
 function finish(){
  audio.stop();audio.finish()
  const missed=deck.filter((q,i)=>answers[i]!==q.form)
  const score=100-missed.length*10
  saveScore('etre-text-me',score)
  get('chatBox').hidden=true
  get('chatResults').hidden=false
  get('chatPercent').textContent=score+'%'
  get('chatPraise').textContent=score===100?'Perfect replies!':score>=70?'Nice work!':'Keep practising!'
  get('chatTotal').textContent=score/10+' of 10 correct · Tap '+(missed.length?'a correction':'a reply')+' to listen.'
  const review=get('chatReview')
  review.replaceChildren()
  for(const q of missed.length?missed:deck){
   const item=part(review,'button','')
   if(missed.length)part(item,'small',answers[deck.indexOf(q)]+' → '+q.form)
   part(item,'span',q.reply).lang='fr'
   if(english)part(item,'small',q.meaning)
   item.onclick=()=>{metrics.replay();audio.pronounce(q.clip+'1.wav')}
  }
  const action=next()
  advance.textContent=action.label;advance.onclick=action.run
  get('chatPercent').focus()
 }
 function enter(){
  metrics.start()
  audio.start()
  deck=deal();answers=[]
  get('chatBox').hidden=false;get('chatResults').hidden=true
  thread.replaceChildren()
  ask()
 }
 get('translate').onclick=()=>{
  english=!english
  get('translate').setAttribute('aria-pressed',String(english))
  get('chatBox').className=english?'':'frenchOnly'
  bottom()
 }
 get('chatRestart').onclick=()=>{metrics.restart();enter()}
 get('chatReplay').onclick=()=>{metrics.replay();speak()}
 return {board:'chat',enter,setMusic:audio.setMusic,leave(){audio.leave();return true}}
}
