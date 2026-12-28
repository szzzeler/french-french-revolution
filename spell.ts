import {shuffled} from './shuffle'

const names=[
 ['LUC','MIA','EVA','SAM','TOM','LOU','MAX','KIM'],
 ['PAUL','EMMA','HUGO','JADE','LINA','ANNA','MARC','NOAH'],
 ['MARIE','LOUIS','ALICE','SARAH','JULES','SIMON','JULIE','CLARA'],
 ['MARTIN','JULIEN','CAMILLE','GABRIEL','ANTOINE','CHARLES']
]
export function nameDeck(){
 return names.flatMap((group,i)=>shuffled(group).slice(0,[3,3,3,1][i]))
}
export function spellingInput(submit:(guess:string)=>void){
 const get=(id:string)=>document.querySelector<HTMLButtonElement>('#spell'+id)!
 const keys=get('Keys'),slots=get('Slots'),check=get('Check'),erase=get('Erase')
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
  erase.disabled=!guess.length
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
 erase.onclick=()=>type('Backspace')
 return {keydown,ask(name:string){
  answer=name;guess='';locked=false
  get('Controls').hidden=false
  draw()
  slots.focus({preventScroll:true})
 }}
}
