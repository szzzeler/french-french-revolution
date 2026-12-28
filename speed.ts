import {metrics} from './analytics'
const rates=[0.5,1,2] as const
export type Speed=typeof rates[number]
export function speedPicker(update:(rate:Speed)=>void){
 const panel=document.querySelector<HTMLElement>('#speeds')!
 const buttons=rates.map((_,i)=>document.querySelector<HTMLButtonElement>('#speed'+i)!)
 let stage='',current:Speed=1
 function choose(rate:Speed){
 buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(rates[i]===rate)))
 current=rate
 update(rate)
 }
 buttons.forEach((button,i)=>button.onclick=()=>{
 if(panel.hidden)return
 if(current!==rates[i])metrics.speed(rates[i])
 choose(rates[i])
 try{localStorage.setItem('ffr.speed.'+stage,String(rates[i]))}catch{}
 })
 return {
 open(id:string){
 stage=id
 let rate=1
 try{rate=Number(localStorage.getItem('ffr.speed.'+stage))}catch{}
 choose(rate===.5||rate===2?rate:1)
 panel.hidden=false
 },
 hide(){panel.hidden=true}
 }
}
