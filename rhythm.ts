import {lang} from './languages'
import {repeatFrench} from './audio'
import {alphabet,counting,speech} from './audio'
const pattern=[0,1,2,3,2,1,0,3,0,2,1,3,1,2,3,0]
import {avoir,pairs,secondWordMs} from './audio'
// Estimated word boundaries in connected speech, shared with the lyric display.
function makeNotes(){return speech.flatMap(({time,id})=>{
 if(alphabet||counting)return [{time,word:0}]
 const row=Math.floor(id/(avoir?2:4)),part=avoir?2+id%2:id%4
 if(part<2)return [{time,word:part}]
 return pairs[row][part-2].trim().split(/\s+/).map((_,index)=>({
 time:time+(index?part===3&&lang!=='en'&&!repeatFrench ? 0.43:secondWordMs[row][repeatFrench?0:part-2]/1000:0),
 word:(part-2)*2+index
 }))
}).map((note,i)=>({...note,lane:pattern[i%pattern.length]}))

}
const labels={perfect:'PERFECT!',good:'GOOD!',early:'TOO EARLY!',late:'TOO LATE!',miss:'MISS!'}
const rewards:Record<number,string>={10:'GREAT!',20:'AWESOME!',30:'AMAZING!',50:'INCREDIBLE!'}
export let notes=makeNotes()
export function refreshNotes(){notes=makeNotes()}
export class Rhythm{
 event=0;kind='';reward='';rewardUntil=0;lastMiss=-1
 cursor=0;hits=0;combo=0;best=0;attempted=false
 get percentage(){return Math.round(100*this.hits/notes.length)}
 message='';until=0
 feedback(t:number,kind:keyof typeof labels){
 this.event++;this.kind=kind;this.message=labels[kind];this.until=t+.42
 }
 advance(t:number){
 while(this.cursor<notes.length&&notes[this.cursor].time<t-.19){
 this.lastMiss=this.cursor++;this.combo=0
 if(this.attempted)this.feedback(t,'miss')
 }
 }
 tap(t:number,lane:number):boolean|undefined{
 this.advance(t)
 const note=notes[this.cursor]
 const missed=notes[this.lastMiss]
 if(missed&&lane===missed.lane&&t-missed.time<=.34&&(!note||note.lane!==lane||Math.abs(note.time-t)>.19)){
 this.lastMiss=-1;this.feedback(t,'late');return
 }
 if(!note)return
 this.attempted=true
 const diff=Math.abs(note.time-t)
 if(diff>.19){this.feedback(t,'early');return}
 // Let a player recover the next word if the previous one was skipped.
 const next=notes[this.cursor+1]
 if(next&&next.lane===lane&&Math.abs(next.time-t)<diff){
 this.combo=0;this.cursor++;return this.tap(t,lane)
 }
 this.cursor++
 if(note.lane!==lane){this.combo=0;this.feedback(t,'miss');return}
 this.hits++;this.combo++;this.best=Math.max(this.best,this.combo)
 const perfect=diff<=.085
 this.feedback(t,perfect?'perfect':'good')
 const reward=this.combo===notes.length?'FULL COMBO!':rewards[this.combo]
 if(reward){
 this.reward=this.combo+'× '+reward;this.rewardUntil=t+1.15
 }
 return perfect
 }
}
