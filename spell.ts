import {shuffled} from './shuffle'

import names from './names.json'
const previousKey='ffr.spell.previous'
let previous:string[]=[]
try{previous=(localStorage.getItem(previousKey)||'').split(',')}catch{}
export function nameDeck(){
 const deck=names.flatMap((group,i)=>{
  const count=[3,3,3,1][i]
  const fresh=group.filter(name=>!previous.includes(name))
  return shuffled(fresh.length>=count?fresh:group).slice(0,count)
 })
 previous=deck
 try{localStorage.setItem(previousKey,deck.join(','))}catch{}
 return deck
}
export function spellingInput(submit:(guess:string)=>void){
 const get=(id:string)=>document.querySelector<HTMLButtonElement>('#spell'+id)!
 const keys=get('Keys'),slots=get('Slots'),check=get('Check'),clear=get('Clear')
 let answer='',guess='',locked=true
 function draw(){
  slots.replaceChildren()
  const text=locked?answer:guess
  slots.setAttribute('aria-label',(locked?'Answer: ':'Your spelling: ')+text.split('').join(' '))
  for(let i=0;i<answer.length;i++){
   const slot=document.createElement('span')
   slot.textContent=text[i]||''
   slot.className=locked?(guess[i]===answer[i]?'right':'fix'):i===guess.length?'current':''
   slots.append(slot)
  }
  check.disabled=guess.length!==answer.length
  clear.disabled=!guess.length
 }
 function finish(skip=false){
  if(locked||(!skip&&guess.length!==answer.length))return
  locked=true
  if(skip)guess=''
  get('Controls').hidden=true
  draw()
  submit(guess)
 }
 function type(key:string){
  if(locked)return
  if(key==='Backspace')guess=guess.slice(0,-1)
  else if(key==='Enter'){finish();return}
  else if(guess.length<answer.length)guess+=key.toUpperCase()
  draw()
 }
 function keydown(e:KeyboardEvent){
  if(locked||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.key||''
  if(key==='Enter'&&e.target!==slots&&e.target!==document.body)return
  if(!/^[a-z]$/i.test(key)&&key!=='Backspace'&&key!=='Enter')return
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
 clear.onclick=()=>{
  if(locked)return
  guess=''
  draw()
  slots.focus({preventScroll:true})
 }
 return {keydown,ask(name:string){
  answer=name;guess='';locked=false
  get('Controls').hidden=false
  draw()
  slots.focus({preventScroll:true})
 }}
}
