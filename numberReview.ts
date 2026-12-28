import {metrics} from './analytics'
type Attempt={answer:string,word:string,clip:string,context:string,mistake?:string}

export function numberReview(id:string,play:(clip:string)=>void){
 const root=document.querySelector<HTMLElement>('#'+id)!
 const attempts:Attempt[]=[]
 function hide(){
  root.hidden=true
  root.replaceChildren()
 }
 function show(){
  const misses=attempts.filter(a=>a.mistake)
  let all=misses.length===0
  root.hidden=false
  root.replaceChildren()
  const header=document.createElement('div')
  const title=document.createElement('strong')
  const toggle=document.createElement('button')
  const grid=document.createElement('div')
  header.className='reviewHeading'
  grid.className='reviewGrid'
  header.append(title)
  if(misses.length&&misses.length<attempts.length)header.append(toggle)
  const hint=document.createElement('div')
  hint.className='reviewHint'
  hint.textContent='Tap a card to hear the correct answer.'
  root.append(header)
  root.append(hint)
  root.append(grid)
  function render(){
   title.textContent=all?'All answers ('+attempts.length+')':'To practise ('+misses.length+')'
   toggle.textContent=all?'Show missed':'Show all'
   grid.replaceChildren()
   for(const entry of all?attempts:misses){
    const tile=document.createElement('button')
    tile.className=entry.mistake?'missed':'hit'
    const context=document.createElement('small')
    context.textContent=entry.context
    const answer=document.createElement('strong')
    answer.textContent=entry.answer
    const word=document.createElement('span')
    word.lang='fr-CA'
    word.textContent=entry.word
    const detail=document.createElement('span')
    detail.className='reviewDetail'
    detail.textContent=entry.mistake?'× '+entry.mistake:'✓ First try'
    tile.append(context);tile.append(answer);tile.append(word);tile.append(detail)
    tile.onclick=()=>{metrics.replay();play(entry.clip)}
    grid.append(tile)
   }
  }
  toggle.onclick=()=>{all=!all;render()}
  render()
 }
 return {add(entry:Attempt){attempts.push(entry)},hide,show,reset(){attempts.length=0;hide()}}
}
