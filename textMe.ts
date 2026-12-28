import scenes from './chat.json'
import {shuffled} from './shuffle'
import {boardAudio} from './boardAudio'
import {metrics} from './analytics'
import {saveScore} from './scores'

const forms=['suis','es','est','sommes','êtes','sont']
const hints:Record<string,string>={
 suis:'With je (I), use suis.',
 es:'With tu (you), use es.',
 est:'With il, elle or on, use est.',
 sommes:'With nous (we), use sommes.',
 êtes:'With vous (you), use êtes.',
 sont:'With ils or elles (they), use sont.'
}
function hint(q:{form:string,reply:string}){
 if(q.reply.startsWith('L’entrée'))return 'L’entrée is singular. Like elle, it takes est.'
 if(q.reply.includes('la musique est'))return 'La musique is singular. Like elle, it takes est.'
 if(q.reply.includes('il est neuf'))return 'To tell the time, say il est.'
 return hints[q.form]
}
const people=['Camille','Lucas','Léa','Hugo']
const topics=['Before class','Pizza night','Running late','Festival plans','Lost and found','Dinner at Léa’s','Karaoke','Movie night']
const exchanges=scenes.map((scene,i)=>scene.map(([who,fr,en,line,meaning],j)=>{
 const form=line.match(/\[(.+?)\]/)![1]
 return {who,fr,en,form,meaning,topic:topics[i],clip:'./audio/chat-'+i+'-'+j+'-',
  draft:line.replace('['+form+']','___'),reply:line.replace(/[\[\]]/g,'')}
}))
const rounds=3,perRound=5
function deal(previous:string[]){
 // Keep follow-ups together and include all six forms in every game.
 const order=shuffled(exchanges)
 const sets:typeof exchanges[]=[]
 function collect(from:number,picked:typeof exchanges){
  if(picked.length===rounds){
   if(new Set(picked.flat().map(q=>q.form)).size===forms.length)sets.push(picked)
   return
  }
  for(let i=from;i<order.length;i++)collect(i+1,[...picked,order[i]])
 }
 collect(0,[])
 const fresh=sets.filter(set=>set.some(scene=>!previous.includes(scene[0].topic)))
 const chosen=shuffled(fresh.length?fresh:sets)[0]
 const first=shuffled(chosen.filter(scene=>scene[0].topic!==previous[0]))[0]
 return [first,...shuffled(chosen.filter(scene=>scene!==first))].flat()
}
export function textMe(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(key:string)=>document.querySelector<HTMLElement>('#'+key)!
 const thread=get('thread'),status=get('chatStatus'),options=get('chatOptions'),advance=get('chatNext')
 const storageKey='ffr.textMe.lastTopics'
 let previous:string[]=[],timer:number|undefined
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'null')
  if(Array.isArray(saved)&&[5,rounds].includes(saved.length)&&saved.every(x=>topics.includes(x)))previous=saved
 }catch{/* Keep the last selection in memory if storage is blocked. */}
 const audio=boardAudio(volume,status,()=>{
  if(locked)queueNext(1800)
  else status.textContent='Audio unavailable. You can still reply.'
 })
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
 function cancelNext(){
  if(timer!==undefined)window.clearTimeout(timer)
  timer=undefined
 }
 function queueNext(delay:number){
  cancelNext()
  timer=window.setTimeout(()=>{
   timer=undefined
   if(answers.length===deck.length)finish()
   else ask()
  },delay)
 }
 function speak(){
  cancelNext()
  const clip=deck[answers.length-Number(locked)].clip+(locked?'1':'0')+'.wav'
  audio.pronounce(clip,undefined,locked?()=>queueNext(answers[answers.length-1]===deck[answers.length-1].form?200:1500):undefined)
 }
 function ask(){
  const q=deck[answers.length]
  locked=false
  advance.hidden=true
  const round=Math.floor(answers.length/perRound)+1
  const reply=answers.length%perRound+1
  if(reply===1){
   thread.replaceChildren()
   part(thread,'div','Round '+round+' · '+q.topic,'topic')
  }
  bubble(false)
  if(answers.length)audio.ring()
  get('chatCount').textContent='Round '+round+'/'+rounds+' · Reply '+reply+'/'+perRound
  get('draft').textContent=q.draft
  get('gloss').textContent=q.meaning
  options.replaceChildren()
  const count=[3,4,6][round-1]
  options.className=count===4?'four':''
  const choices=shuffled([q.form,...shuffled(forms.filter(x=>x!==q.form)).slice(0,count-1)])
  choices.forEach(choice=>{
   const btn=part(options,'button',choice)
   btn.lang='fr'
   btn.onclick=()=>answer(choice)
  })
  if(answers.length)(options.children[0] as HTMLElement).focus()
  status.className=''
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
  if(correct){
   options.replaceChildren()
   status.textContent='Correct!'
   return
  }
  for(const btn of Array.from(options.children) as HTMLButtonElement[]){
   btn.disabled=true
   if(btn.textContent===choice){
    btn.className='chatWrong'
    btn.textContent='✕ '+choice
   }else if(btn.textContent===q.form){
    btn.className='chatRight'
    btn.textContent='✓ '+q.form
   }
  }
  status.className='chatHint'
  status.textContent='Not quite! You chose “'+choice+'”. '+hint(q)
 }
 function finish(){
  locked=false
  audio.stop();audio.finish()
  const missed=deck.filter((q,i)=>answers[i]!==q.form)
  const hits=deck.length-missed.length
  const score=Math.round(100*hits/deck.length)
  saveScore('etre-text-me',score)
  get('chatBox').hidden=true
  get('chatResults').hidden=false
  get('chatPercent').textContent=score+'%'
  get('chatPraise').textContent=score===100?'Perfect replies!':score>=70?'Nice work!':'Keep practising!'
  get('chatTotal').textContent=hits+' of '+deck.length+' correct · Tap '+(missed.length?'a correction':'a reply')+' to listen.'
  const review=get('chatReview')
  review.replaceChildren()
  for(const q of missed.length?missed:deck){
   const item=part(review,'button','')
   const index=deck.indexOf(q)
   part(item,'small','Round '+(Math.floor(index/perRound)+1)+' · '+q.topic+(missed.length?' · '+answers[index]+' → '+q.form:''))
   part(item,'span',q.reply).lang='fr'
   if(english)part(item,'small',q.meaning)
   item.onclick=()=>{metrics.replay();audio.pronounce(q.clip+'1.wav')}
  }
  const action=next()
  advance.hidden=false
  advance.textContent=action.label;advance.onclick=action.run
  get('chatPercent').focus()
 }
 function enter(){
  metrics.start()
  audio.start()
  deck=deal(previous);answers=[]
  previous=deck.filter((_,i)=>i%perRound===0).map(q=>q.topic)
  try{localStorage.setItem(storageKey,JSON.stringify(previous))}catch{/* Session only. */}
  advance.onclick=null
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
 return {board:'chat',enter,setMusic:audio.setMusic,leave(){cancelNext();audio.leave();return true}}
}
