import {metrics} from './analytics'
import {numberReview} from './numberReview'
import numbers from './numbers.json'
import {freshOpening,shuffled} from './shuffle'
import {saveScore} from './scores'
import {boardAudio} from './boardAudio'

const axis=[0,1,2,3]
const lines=[
 ...axis.map(row=>axis.map(col=>row*4+col)),
 ...axis.map(col=>axis.map(row=>row*4+col)),
 [0,5,10,15],[3,6,9,12]
]

export function createBingo(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const grid=get('bingoGrid'),message=get('bingoMessage'),advance=get('bingoNext')
 const replay=get('bingoReplay'),restart=get('bingoRestart')
 const call=get('bingoCall'),count=get('bingoCount')
 const audio=boardAudio(volume,message,()=>{
  message.textContent='Audio unavailable. Find '+card[order[turn]][1]+'.'
 })
 const review=numberReview('bingoReview',audio.pronounce)
 let firstWrong=''
 let card:typeof numbers=[],order:number[]=[]
 const rounds=3
 let round=0,total=0
 let turn=0,correct=0,missed=false,won=false
 const marked=new Set<number>()
 const tiles:HTMLButtonElement[]=[]
 function speak(){
  if(!won)audio.pronounce('./audio/number-'+card[order[turn]][0]+'.wav')
 }
 function prompt(){
  firstWrong=''
  missed=false
  call.textContent='Call '+String(turn+1).padStart(2,'0')
  count.textContent=turn+' / 16 marked'
  speak()
 }
 function win(winners:number[][]){
  won=true
  audio.stop();audio.finish();audio.ring()
  const final=round===rounds
  const score=Math.round(100*correct/total)
  if(final)saveScore('numbers-bingo',score)
  tiles.forEach((tile,i)=>{
   tile.disabled=true
   if(winners.some(line=>line.includes(i)))tile.className='winning'
  })
  grid.className='complete'
  call.textContent='Bingo!'
  count.textContent=score+'% accuracy'
  message.className=''
  message.textContent=correct+' of '+total+' calls correct on the first try '+(final?'across all three rounds.':'so far.')
  replay.hidden=true
  if(final){
   restart.textContent='Play again'
   grid.hidden=get('bingoRule').hidden=true
   get('bingoScore').hidden=false
   get('bingoScore').textContent=score+'%'
   review.show()
  }
  const action=final?next():{label:'Next Round',run:startRound}
  advance.textContent=action.label
  advance.onclick=action.run
  advance.hidden=false
  if(final)get('bingoScore').focus()
  else advance.focus()
 }
 function pick(i:number){
  if(won||marked.has(i))return
  const target=order[turn]
  const [digit,word]=card[target]
  for(const tile of tiles)if(tile.className==='wrong')tile.className=''
  metrics.answer(i===target)
  if(i!==target){
   if(!missed)firstWrong=card[i][0]
   missed=true
   tiles[i].className='wrong'
   message.className='retry'
   message.textContent='Listen again. Find “'+word+'”.'
   speak()
   return
  }
  review.add({answer:digit,word,clip:'./audio/number-'+digit+'.wav',
   context:'Round '+round+' · Call '+(turn+1),mistake:missed?'You chose '+firstWrong:undefined})
  if(!missed)correct++
  marked.add(i)
  const tile=tiles[i]
  const focused=document.activeElement===tile
  tile.disabled=true
  tile.className='marked'
  tile.setAttribute('aria-label',digit+', marked')
  turn++
  total++
  const winners=lines.filter(line=>line.every(index=>marked.has(index)))
  if(winners.length){win(winners);return}
  message.className=''
  message.textContent='✓ '+digit+' · '+word+' — Listen for the next number.'
  if(focused)tiles.find(t=>!t.disabled)?.focus({preventScroll:true})
  prompt()
 }
 function enter(){
  metrics.start()
  review.reset()
  round=total=correct=0
  startRound()
 }
 function startRound(){
  review.hide()
  get('bingoScore').hidden=true
  grid.hidden=get('bingoRule').hidden=false
  round++
  get('bingoRound').textContent='Round '+round+' of '+rounds
  const deck=shuffled(numbers)
  if(card.length&&deck.slice(0,16).every(row=>card.includes(row)))deck.reverse()
  if(round===1)freshOpening('numbers-bingo',deck,row=>String(row[0]),16)
  card=deck.slice(0,16)
  order=shuffled(card.map((_,i)=>i))
  if(round===1)freshOpening('numbers-bingo-call',order,i=>String(card[i][0]))
  turn=0
  won=false
  marked.clear()
  grid.className=message.className=''
  grid.replaceChildren()
  tiles.length=0
  card.forEach(([digit],i)=>{
   const tile=document.createElement('button')
   tile.textContent=digit
   tile.onclick=()=>pick(i)
   tiles.push(tile)
   grid.append(tile)
  })
  message.textContent='Replay as often as you like. Only your first guess counts.'
  restart.textContent='Restart'
  replay.hidden=false
  advance.hidden=true
  replay.focus()
  audio.start()
  prompt()
 }
 restart.onclick=()=>{metrics.restart();enter()}
 replay.onclick=()=>{metrics.replay();speak()}
 return {board:'bingo',enter,setMusic:audio.setMusic,leave(){audio.leave();return true}}
}
