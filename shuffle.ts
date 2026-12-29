export function shuffled<T>(items:T[]){
 const copy=items.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}

// Remember only game content IDs. Keep working in memory if storage is blocked.
const openings=new Map<string,string>()
export function freshOpening<T>(stage:string,deck:T[],key:(item:T)=>string,count=1){
 const storageKey='ffr.opening.'+stage
 let previous=openings.get(stage)
 if(previous===undefined){
  try{previous=localStorage.getItem(storageKey)??undefined}catch{}
 }
 const signature=()=>JSON.stringify(deck.slice(0,count).map(key).sort())
 if(signature()===previous){
  const other=deck.findIndex((item,i)=>i>=count&&key(item)!==key(deck[0]))
  if(other>=0)[deck[0],deck[other]]=[deck[other],deck[0]]
 }
 const current=signature()
 openings.set(stage,current)
 try{localStorage.setItem(storageKey,current)}catch{}
 return deck
}
