import prices from './checkout.json'
import {saveScore} from './scores'
import {boardAudio} from './boardAudio'

// Each price has a plausible purchase. The last round mixes different shops.
const items=[
 ['Apple','Cookie','Croissant','Coffee','Muffin','Sandwich','Soup','Salad','Lunch special','Lunch box'],
 ['Notebook','Pencil case','Sketchbook','Paperback','Planner','Dictionary','Magazine bundle','Pen set','Workbook','Art supplies'],
 ['T-shirt','Cap','Scarf','Sweatshirt','Sweater','Jeans','Shoes','Winter coat'],
 ['Banana','Yogurt','Bread','Juice','Cheese','Eggs','Vegetables','Fruit basket','Olive oil','Grocery bag'],
 ['Espresso','Baguette','Hot chocolate','Bagel sandwich','Breakfast','Lunch','Comic book','Movie ticket','Bouquet','Water bottle','Backpack','Jacket']
]
const shops=['Café','Bookshop','Clothing store','Grocery store']
const mixed=['Café','Bakery','Café','Bakery','Diner','Diner','Bookshop','Cinema','Florist','Sports shop','Sports shop','Clothing store']
const denominations=[5000,2000,1000,500,200,100,25,10,5]
const money=(cents:number)=>'$'+(cents/100).toFixed(2)
const perRound=3
const count=prices.length*perRound

function makeOrders(){
 return prices.flatMap((group,r)=>{
  const options=group.map(([amount,phrase],i)=>({
   cents:Number(amount),phrase:String(phrase),item:items[r][i],shop:shops[r]??mixed[i]
  }))
  return Array.from({length:perRound},()=>options.splice(Math.floor(Math.random()*options.length),1)[0])
 })
}

export function createCheckout(next:()=>{label:string,run:()=>void},volume:()=>number){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const btn=(id:string)=>get(id) as HTMLButtonElement
 const pay=btn('payCash'),undo=btn('undoCash'),clear=btn('clearCash'),listen=btn('listenPrice')
 const feedback=get('cashFeedback'),caption=get('cashCaption'),wallet=get('wallet')
 const audio=boardAudio(volume,feedback,()=>{
  caption.hidden=false
  feedback.textContent='Audio unavailable. Read the French price above.'
 })
 let orders:ReturnType<typeof makeOrders>
 let index=0,correct=0,missed=false,paid=false
 const cash:number[]=[]
 const total=()=>cash.reduce((sum,c)=>sum+c,0)
 const keys=denominations.map(cents=>{
  const key=document.createElement('button')
  key.className=cents>=500?'note':'coin'
  key.textContent=cents>=100?'$'+cents/100:cents+'¢'
  key.onclick=()=>{if(!paid){cash.push(cents);update()}}
  wallet.append(key)
  return key
 })
 function update(){
  get('sum').textContent=money(total())
  undo.disabled=clear.disabled=paid||!cash.length
  pay.disabled=!paid&&!cash.length
  keys.forEach((key,i)=>{
   key.disabled=paid
   key.hidden=index<3*perRound&&denominations[i]<100
   const n=cash.filter(c=>c===denominations[i]).length
   key.setAttribute('data-count',n?'×'+n:'')
   key.setAttribute('aria-label',key.textContent+', '+n+' selected')
  })
  if(!paid){
   feedback.className=''
   feedback.textContent=missed?'Try again. Replay the price as often as you like.':''
  }
 }
 function replay(){
  audio.pronounce('./audio/price-'+orders[index].cents+'.wav')
 }
 function show(){
  const order=orders[index],round=Math.floor(index/perRound)+1
  cash.length=0
  paid=missed=false
  get('cashScore').hidden=true
  get('till').hidden=false
  get('cashRound').textContent='Round '+round+' / '+prices.length
  get('cashProgress').textContent='Purchase '+(index%perRound+1)+' / '+perRound
  get('purchase').textContent=order.item
  get('store').textContent=order.shop
  get('sumTitle').textContent='Your payment'
  get('cashHint').textContent=round>=4?'“Virgule” marks the decimal point. Pay the exact amount.':'Listen to the cashier. Tap cash to pay the exact amount.'
  caption.textContent=order.phrase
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
  const result=get('cashScore')
  result.hidden=false
  result.textContent=score+'%'
  const praise=score===100?'Perfect checkout!':score>=90?'Excellent!':score>=80?'Great work!':score>=70?'Good progress!':'Keep practising!'
  feedback.textContent='✓ '+money(total())+' paid. '+praise+' '+correct+' of '+count+' payments correct on your first try.'
  const action=next()
  pay.textContent=action.label
  pay.onclick=action.run
  pay.focus()
 }
 function submit(){
  if(!cash.length||paid)return
  const diff=total()-orders[index].cents
  if(diff){
   missed=true
   feedback.className='shortfall'
   feedback.textContent=diff<0?'Too little. Add some cash.':'Too much. Undo or clear your payment.'
   caption.hidden=false
   return
  }
  if(!missed)correct++
  paid=true
  audio.stop();audio.ring()
  get('sumTitle').textContent='Paid'
  feedback.className='paid'
  feedback.textContent='✓ Exact payment! '+money(total())
  caption.hidden=false
  update()
  if(index===count-1){finish();return}
  pay.textContent=(index+1)%perRound?'Next purchase':'Next round'
  pay.onclick=()=>{index++;show()}
 }
 listen.onclick=replay
 undo.onclick=()=>{cash.pop();update()}
 clear.onclick=()=>{cash.length=0;update()}
 function enter(){
  orders=makeOrders()
  index=correct=0
  audio.start()
  show()
 }
 btn('cashRestart').onclick=enter
 return {board:'checkout',enter,setMusic:audio.setMusic,leave(){audio.leave();return true}}
}
