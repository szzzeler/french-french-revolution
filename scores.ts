import {metrics} from './analytics'
type Score={last:number,best:number}
const session=new Map<string,Score>()
const key=(id:string)=>'ffr.score.v1.'+id
export let temporary=false
function valid(n:number){return Number.isInteger(n)&&n>=0&&n<=100}
export function readScore(id:string):Score|undefined{
 if(temporary&&session.has(id))return session.get(id)
 {
 try{
 const raw=localStorage.getItem(key(id))
 if(raw){
 const score=JSON.parse(raw)
 if(score&&valid(score.last)&&valid(score.best)&&score.best>=score.last)return score
 }
 }catch{/* A blocked or invalid save should never prevent play. */}
 }
 return session.get(id)
}
export function saveScore(id:string,last:number){
 if(!valid(last))return
 metrics.complete(id,last)
 const score={last,best:Math.max(last,readScore(id)?.best??0)}
 session.set(id,score)
 try{localStorage.setItem(key(id),JSON.stringify(score))}
 catch{temporary=true}
}
