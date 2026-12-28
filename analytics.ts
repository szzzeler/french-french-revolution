import catalog from './catalog.json'
import {version} from './package.json'

declare const __FFR_PLATFORM__: 'web'|'itch'|'development'
type EventName='page_view'|'stage_start'|'stage_restart'|'stage_complete'|'practice_complete'|
 'answer_submit'|'audio_replay'|'speed_change'|'exercise_link_copy'|'next_stage_click'|'feedback_submit'
type Sink=(name:EventName,fields:Readonly<Record<string,string|number>>)=>void
type Screen={page_id:string,level_id?:string,lesson_id?:string,stage_id?:string}
const screens=new Map<string,Screen>([['home',{page_id:'home'}],['levels',{page_id:'levels'}]])
for(const level of catalog.children){
 if(!level.slug)continue
 const level_id=level.slug
 screens.set(level_id,{page_id:level_id,level_id})
 for(const lesson of level.children||[]){
  const lesson_id=lesson.slug
  screens.set(lesson_id,{page_id:lesson_id,level_id,lesson_id})
  for(const stage of lesson.children){
   if('game' in stage&&stage.game)screens.set(stage.game,{page_id:stage.game,level_id,lesson_id,stage_id:stage.game})
  }
 }
}
for(const id of ['alphabet-secret-code','alphabet-spell-it']){
 screens.set(id,{...screens.get('alphabet')!,page_id:id,stage_id:id})
}

let screen:Screen|undefined, sink:Sink|undefined, consent=false
let started=false,finished=false
// No provider in production. Never buffer or backfill events on opt-in.
export function setAnalyticsConsent(granted:boolean,provider?:Sink){
 consent=granted===true
 sink=consent?provider:undefined
}
function emit(name:EventName,fields:Record<string,string|number>={}){
 if(!consent||!sink||!screen)return
 try{
  const event={...screen,game_version:version,platform_id:__FFR_PLATFORM__,...fields}
  void Promise.resolve(sink(name,event)).catch(()=>{})
 }catch{/* A provider failure must not interrupt gameplay. */}
}
export const metrics={
 view(route:string){
  const next=screens.get(route||'home')
  if(screen===next)return
  screen=next
  started=finished=false
  emit('page_view')
 },
 start(){
  if(!screen?.stage_id||started)return
  started=true
  emit('stage_start')
 },
 restart(){
  if(started)emit('stage_restart')
  started=finished=false
 },
 complete(id:string,score?:number){
  if(!started||finished||screen?.stage_id!==id)return
  finished=true
  if(score===undefined)emit('practice_complete')
  else if(Number.isInteger(score)&&score>=0&&score<=100)emit('stage_complete',{score_percent:score})
 },
 answer(correct:boolean,miss?:'skipped'|'timeout'){
  if(started&&!finished)emit('answer_submit',{outcome:correct?'correct':miss||'wrong'})
 },
 replay(){emit('audio_replay',{source:finished?'review':'exercise'})},
 speed(speed:0.5|1|2){emit('speed_change',{speed})},
 copied(route:string){if(screen?.page_id===route)emit('exercise_link_copy')},
 next(id:string){if(screens.get(id)?.stage_id)emit('next_stage_click',{next_stage_id:id})},
 feedback(){emit('feedback_submit')}
}
