import {shuffled} from './shuffle'

import names from './names.json'
const lastNames=new Map<string,string[]>()
export function nameDeck(stage='spell'){
 const previousKey='ffr.'+stage+'.previous'
 let previous=lastNames.get(stage)??[]
 if(!previous.length)try{previous=(localStorage.getItem(previousKey)||'').split(',')}catch{}
 const deck=names.flatMap((group,i)=>{
  const count=[3,3,3,1][i]
  const fresh=group.filter(name=>!previous.includes(name))
  return shuffled(fresh.length>=count?fresh:group).slice(0,count)
 })
 lastNames.set(stage,deck)
 try{localStorage.setItem(previousKey,deck.join(','))}catch{}
 return deck
}
export function spellingInput(submit:(guess:string)=>void){
 const get=(id:string)=>document.querySelector<HTMLButtonElement>('#spell'+id)!
 const keys=get('Keys'),slots=get('Slots'),check=get('Check'),erase=get('Erase')
 let answer='',guess:string[]=[],locked=true,cursor=0
 function select(index:number){
  cursor=index
  Array.from(slots.children).forEach((slot,i)=>{
   slot.className=i===cursor?'current':''
   slot.setAttribute('aria-pressed',String(i===cursor))
  })
 }
 function draw(){
  slots.replaceChildren()
  const text=locked?[...answer]:guess
  slots.setAttribute('aria-label',(locked?'Answer: ':'Your spelling: ')+text.map(ch=>ch||'blank').join(' '))
  text.forEach((letter,i)=>{
   const slot=document.createElement(locked?'span':'button')
   slot.textContent=letter
   if(locked)slot.className=guess[i]===answer[i]?'right':'fix'
   else{
    slot.setAttribute('aria-label','Letter '+(i+1)+' of '+answer.length+', '+(letter||'blank'))
    slot.onclick=()=>select(i)
    slot.onfocus=()=>select(i)
   }
   slots.append(slot)
  })
  if(!locked)select(cursor)
  check.disabled=guess.includes('')
  erase.disabled=!guess.some(Boolean)
 }
 function finish(skip=false){
  if(locked||(!skip&&guess.includes('')))return
  locked=true
  if(skip)guess.fill('')
  get('Controls').hidden=true
  draw()
  submit(guess.join(''))
 }
 function type(key:string){
  if(locked)return
  if(key==='Enter'){finish();return}
  if(key==='Backspace'||key==='Delete'){
   if(!guess[cursor]){
    const last=guess.slice(0,cursor).map(Boolean).lastIndexOf(true)
    cursor=last>=0?last:guess.map(Boolean).lastIndexOf(true)
    if(cursor<0){cursor=0;return}
   }
   guess[cursor]=''
  }else{
   if(cursor===guess.length)return
   guess[cursor]=key.toUpperCase()
   const next=guess.indexOf('',cursor+1)
   cursor=next>=0?next:guess.includes('')?guess.indexOf(''):guess.length
  }
  draw()
 }
 function keydown(e:KeyboardEvent){
  if(locked||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.key||''
  const inSlots=e.target===slots||Array.from(slots.children).some(slot=>slot===e.target)
  if(inSlots&&(key==='ArrowLeft'||key==='ArrowRight')){
   e.preventDefault()
   const index=Math.max(0,Math.min(answer.length-1,cursor+(key==='ArrowLeft'?-1:1)))
   ;(slots.children[index] as HTMLElement).focus()
   return
  }
  if(key==='Enter'&&!inSlots&&e.target!==document.body)return
  if(!/^[a-z]$/i.test(key)&&!['Backspace','Delete','Enter'].includes(key))return
  e.preventDefault()
  if(e.repeat&&key!=='Backspace')return
  slots.focus({preventScroll:true})
  type(key)
 }
 for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
  const button=document.createElement('button')
  button.textContent=letter
  button.onclick=()=>type(letter)
  keys.append(button)
 }
 check.onclick=()=>finish()
 get('Skip').onclick=()=>finish(true)
 erase.onclick=()=>type('Backspace')
 return {keydown,ask(name:string){
  answer=name;guess=Array(name.length).fill('');cursor=0;locked=false
  get('Controls').hidden=false
  draw()
  slots.focus({preventScroll:true})
 }}
}
