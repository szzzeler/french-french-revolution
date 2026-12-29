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
 if(/^(La porte|Oui, le cours)/.test(q.reply))return 'A singular noun takes est.'
 if(/^(Les musiciens|Les lunettes|Oui, les lumières)/.test(q.reply))return 'A plural noun takes sont.'
 return hints[q.form]
}
const people=['Camille','Lucas','Léa','Hugo']
const topics=['Before class','Pizza night','Running late','Festival plans','Lost and found','Dinner at Léa’s','Karaoke','Movie night']
const exchanges=scenes.map((scene,i)=>scene.map(([who,fr,en,line,meaning],j)=>{
 const form=line.match(/\[(.+?)\]/)![1]
 return {who,fr,en,form,meaning,topic:topics[i],clip:'./audio/chat-'+i+'-'+j+'-',
  draft:line.replace('['+form+']','___'),reply:line.replace(/[\[\]]/g,'')}
}))
function deal(previous:string[]){
 return shuffled(exchanges.filter(scene=>scene[0].topic!==previous[0]))[0]
}
export function textMe(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(key:string)=>document.querySelector<HTMLElement>('#'+key)!
 const thread=get('thread'),status=get('chatStatus'),options=get('chatOptions'),advance=get('chatNext')
 const storageKey='ffr.textMe.lastTopics'
 let previous:string[]=[],timer:number|undefined
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'null')
  if(Array.isArray(saved)&&[1,3,5].includes(saved.length)&&saved.every(x=>topics.includes(x)))previous=saved
 }catch{/* Keep the last selection in memory if storage is blocked. */}
 const audio=boardAudio(volume,status,()=>{
  if(locked)queueNext(3000)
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
 function speak(delay=0){
  cancelNext()
  const clip=deck[answers.length-Number(locked)].clip+(locked?'1':'0')+'.wav'
  audio.pronounce(clip,undefined,locked?()=>queueNext(answers[answers.length-1]===deck[answers.length-1].form?1800:2800):undefined,delay)
 }
 function ask(){
  const q=deck[answers.length]
  locked=false
  advance.hidden=true
  if(!answers.length)part(thread,'div',q.topic,'topic')
  bubble(false)
  if(answers.length)audio.ring()
  get('chatCount').textContent='Reply '+(answers.length+1)+' / '+deck.length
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
  const delay=audio.verdict(correct)
  bubble(true)
  speak(delay)
  get('draft').textContent=q.reply
  for(const btn of Array.from(options.children) as HTMLButtonElement[]){
   btn.disabled=true
   if(!correct&&btn.textContent===choice){
    btn.className='chatWrong'
    btn.textContent='✕ '+choice
   }else if(btn.textContent===q.form){
    btn.className='chatRight'
    btn.textContent='✓ '+q.form
   }
  }
  status.className=correct?'chatHint positive':'chatHint'
  status.textContent=(correct?'Correct! ':'Not quite! You chose “'+choice+'”. ')+hint(q)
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
  const review=get('chatReview'),filter=get('chatFilter')
  let all=!missed.length
  filter.hidden=!hits||!missed.length
  function renderReview(){
   get('chatTotal').textContent=hits+' of '+deck.length+' correct · '+(all?'All answers':'Mistakes only')+' · Tap to replay'
   filter.textContent=all?'Show mistakes only':'Show all answers'
   review.replaceChildren()
   review.scrollTop=0
   deck.forEach((q,index)=>{
    const wrong=answers[index]!==q.form
    if(!wrong&&!all)return
    const item=part(review,'button','',wrong?'chatMiss':'chatHit')
    part(item,'small',(wrong?'✕ Missed':'✓ Correct')+' · Reply '+(index+1),'reviewLabel')
    if(wrong){
     const correction=part(item,'div','', 'correction')
     part(correction,'s',answers[index]).lang='fr'
     part(correction,'b',' → '+q.form).lang='fr'
    }
    part(item,'span',q.reply).lang='fr'
    if(english)part(item,'small',q.meaning)
    item.onclick=()=>{metrics.replay();audio.pronounce(q.clip+'1.wav')}
   })
  }
  filter.onclick=()=>{all=!all;renderReview()}
  renderReview()
  const action=next()
  advance.hidden=false
  advance.textContent=action.label;advance.onclick=action.run
  get('chatPercent').focus()
 }
 function enter(){
  setEnglish(true)
  metrics.start()
  audio.start()
  deck=deal(previous);answers=[]
  previous=[deck[0].topic]
  try{localStorage.setItem(storageKey,JSON.stringify(previous))}catch{/* Session only. */}
  advance.onclick=null
  get('chatBox').hidden=false;get('chatResults').hidden=true
  thread.replaceChildren()
  ask()
 }
 function setEnglish(enabled:boolean){
  english=enabled
  get('translate').setAttribute('aria-pressed',String(english))
  get('chatBox').className=english?'':'frenchOnly'
 }
 get('translate').onclick=()=>{setEnglish(!english);bottom()}
 get('chatRestart').onclick=()=>{metrics.restart();enter()}
 get('chatReplay').onclick=()=>{metrics.replay();speak()}
 return {board:'chat',enter,setMusic:audio.setMusic,leave(){cancelNext();audio.leave();return true}}
}
