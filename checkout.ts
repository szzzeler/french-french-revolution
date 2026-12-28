import {metrics} from './analytics'
import {numberReview} from './numberReview'
import prices from './checkout.json'
import {saveScore} from './scores'
import {boardAudio} from './boardAudio'

// Each price has a plausible purchase. The last group mixes different shops.
const items=[
 ['Apple','Cookie','Croissant','Coffee','Muffin','Sandwich','Soup','Salad','Lunch special','Lunch box'],
 ['Notebook','Pencil case','Sketchbook','Paperback','Planner','Dictionary','Magazine bundle','Pen set','Workbook','Art supplies'],
 ['T-shirt','Cap','Scarf','Sweatshirt','Sweater','Jeans','Shoes','Winter coat'],
 ['Banana','Yogurt','Bread','Juice','Cheese','Eggs','Vegetables','Fruit basket','Olive oil','Grocery bag'],
 ['Espresso','Baguette','Hot chocolate','Bagel sandwich','Breakfast','Lunch','Comic book','Movie ticket','Bouquet','Water bottle','Backpack','Jacket']
]
const shops=['Café','Bookshop','Clothing store','Grocery store']
const mixed=['Café','Bakery','Café','Bakery','Diner','Diner','Bookshop','Cinema','Florist','Sports shop','Sports shop','Clothing store']
const denominations=[5000,2000,1000,500,200,100]
const money=(cents:number)=>'$'+(cents/100)
const count=10
const purchases=prices.flatMap((group,r)=>group.map(([amount,phrase],i)=>({
 cents:Number(amount),phrase:String(phrase),item:items[r][i],shop:shops[r]??mixed[i]
})))

function makeOrders(previousFirst?:number){
 // Draw prices without replacement, then choose an item for each price.
 const pool=[...new Set(purchases.map(p=>p.cents))]
 if(previousFirst!==undefined)pool.push(...pool.splice(pool.indexOf(previousFirst),1))
 return Array.from({length:count},(_,i)=>{
  const available=pool.length-(i===0&&previousFirst!==undefined?1:0)
  const [price]=pool.splice(Math.floor(Math.random()*available),1)
  const choices=purchases.filter(p=>p.cents===price)
  return choices[Math.floor(Math.random()*choices.length)]
 })
}

export function createCheckout(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const btn=(id:string)=>get(id) as HTMLButtonElement
 const pay=btn('payCash'),undo=btn('undoCash'),clear=btn('clearCash'),listen=btn('listenPrice')
 const skip=btn('skipCash')
 const feedback=get('cashFeedback'),caption=get('cashCaption'),wallet=get('wallet')
 const audio=boardAudio(volume,feedback,()=>{
  caption.hidden=false
  feedback.textContent='Audio unavailable. Read the French price.'
 })
 const review=numberReview('cashReview',audio.pronounce)
 let orders:ReturnType<typeof makeOrders>=[]
 let index=0,correct=0,skipped=0,resolved=false
 const cash:number[]=[]
 const total=()=>cash.reduce((sum,c)=>sum+c,0)
 const keys=denominations.map(cents=>{
  const key=document.createElement('button')
  key.className=cents>=500?'note':'coin'
  key.textContent='$'+cents/100
  key.onclick=()=>{if(!resolved){cash.push(cents);update()}}
  wallet.append(key)
  return key
 })
 function update(){
  get('cashProgress').textContent=correct+' correct'
  get('sum').textContent=money(total())
  undo.disabled=clear.disabled=resolved||!cash.length
  pay.disabled=!resolved&&!cash.length
  keys.forEach((key,i)=>{
   key.disabled=resolved
   const n=cash.filter(c=>c===denominations[i]).length
   key.setAttribute('data-count',n?'×'+n:'')
   key.setAttribute('aria-label',key.textContent+', '+n+' selected')
  })
  if(!resolved){
   feedback.className=''
   feedback.textContent=''
  }
 }
 function replay(){
  audio.pronounce('./audio/price-'+orders[index].cents+'.wav')
 }
 function show(){
  const order=orders[index],round=index+1
  cash.length=0
  resolved=false
  get('cashScore').hidden=true
  get('till').hidden=false
  get('cashRound').textContent='Round '+round+' / '+count
  get('purchase').textContent=order.item
  get('store').textContent=order.shop
  get('sumTitle').textContent='Your payment'
  get('cashHint').textContent='Listen to the cashier. Tap cash to pay the exact amount.'
  caption.textContent=money(order.cents)+' · '+order.phrase
  skip.hidden=false
  caption.hidden=true
  pay.textContent='Pay'
  pay.onclick=submit
  update()
  listen.focus()
  replay()
 }
 function finish(){
  audio.stop();audio.finish()
  const score=Math.round(100*correct/count)
  saveScore('numbers-checkout',score)
  get('till').hidden=true
  caption.hidden=true
  review.show()
  const result=get('cashScore')
  result.hidden=false
  result.textContent=score+'%'
  const praise=score===100?'Perfect checkout!':score>=90?'Excellent!':score>=80?'Great work!':score>=70?'Good progress!':'Keep practising!'
  feedback.className=''
  feedback.textContent=praise+' '+correct+' of '+count+' correct on the first try · '+skipped+' skipped'
  const action=next()
  pay.textContent=action.label
  pay.onclick=action.run
  result.focus()
 }
 function submit(){
  if(!cash.length||resolved)return
  const diff=total()-orders[index].cents
  if(diff){
   feedback.className='shortfall'
   feedback.textContent=diff<0?'Too little.':'Too much.'
   reveal()
   complete('wrong')
   return
  }
  correct++
  audio.stop();audio.ring()
  get('sumTitle').textContent='Paid'
  feedback.className='paid'
  feedback.textContent='✓ Exact payment! '+money(total())
  caption.hidden=false
  complete('correct')
 }
 function reveal(){
  caption.hidden=false
  replay()
 }
 skip.onclick=()=>{
  if(resolved)return
  skipped++
  feedback.className=''
  feedback.textContent='Skipped. Listen again before continuing.'
  reveal()
  complete('skipped')
 }
 function complete(outcome:'correct'|'wrong'|'skipped'){
  metrics.answer(outcome==='correct',outcome==='skipped'?'skipped':undefined)
  const order=orders[index]
  review.add({answer:money(order.cents),word:order.phrase+(order.cents===100?' dollar':' dollars'),
   clip:'./audio/price-'+order.cents+'.wav',context:order.item,
   mistake:outcome==='skipped'?'Skipped':outcome==='wrong'?'You paid '+money(total()):undefined})
  resolved=true
  skip.hidden=true
  update()
  if(index===count-1){
   if(outcome==='correct'){finish();return}
   pay.textContent='See score'
   pay.onclick=finish
   pay.focus()
   return
  }
  pay.textContent='Next purchase'
  pay.onclick=()=>{index++;show()}
  pay.focus()
 }
 listen.onclick=()=>{metrics.replay();replay()}
 undo.onclick=()=>{cash.pop();update()}
 clear.onclick=()=>{cash.length=0;update()}
 function enter(){
  metrics.start()
  review.reset()
  orders=makeOrders(orders[0]?.cents)
  index=correct=skipped=0
  audio.start()
  show()
 }
 btn('cashRestart').onclick=()=>{metrics.restart();enter()}
 return {board:'checkout',enter,setMusic:audio.setMusic,leave(){audio.leave();return true}}
}
