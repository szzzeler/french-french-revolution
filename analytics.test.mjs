import assert from 'node:assert/strict'
import {build} from 'esbuild'
import vm from 'node:vm'
import fs from 'node:fs'
const source=await build({entryPoints:['analytics.ts'],bundle:true,write:false,format:'cjs',define:{__FFR_PLATFORM__:'"web"'}})
const context={module:{exports:{}}}
vm.runInNewContext(source.outputFiles[0].text,context)
const {metrics:m,setAnalyticsConsent:consent}=context.module.exports
const events=[]
const sink=(name,fields)=>events.push({name,...fields})
const stage='alphabet-invaders'
m.view('home')
consent(false,sink)
m.view(stage);m.start();m.answer(true);m.complete(stage,100)
assert.equal(events.length,0)
consent(true,sink)
assert.equal(events.length,0)
m.view('home');m.view(stage);m.view(stage)
m.start();m.start();m.answer(false,'timeout');m.restart();m.start()
m.complete(stage,96);m.complete(stage,96);m.replay();m.next('numbers-listen')
m.view('numbers-listen');m.speed(0.5);m.start();m.complete('numbers-listen');m.copied('numbers-listen')
assert.deepEqual(events.map(e=>e.name),['page_view','page_view','stage_start','answer_submit','stage_restart','stage_start','stage_complete','audio_replay','next_stage_click','page_view','speed_change','stage_start','practice_complete','exercise_link_copy'])
assert.equal(events[6].score_percent,96)
assert.equal(events[7].source,'review')
assert.equal(events[3].outcome,'timeout')
assert.equal(events[3].lesson_id,'alphabet')
assert.equal(events[3].level_id,'beginner')
assert.equal(events[3].platform_id,'web')
assert.equal(events[3].game_version,JSON.parse(fs.readFileSync('package.json')).version)
const count=events.length
m.view('unknown?email=someone@example.org');m.start();m.replay()
assert.equal(events.length,count)
consent(false);m.view(stage);m.start();m.answer(true)
assert.equal(events.length,count)
consent(true,()=>{throw Error('offline')})
m.replay()
consent(true,async()=>{throw Error('offline')})
m.replay()
consent(false)
for(const file of ['index.html',...(fs.existsSync('dist/assets')?fs.readdirSync('dist/assets'):[]).filter(x=>x.endsWith('.js')).map(x=>'dist/assets/'+x)]){
 assert.doesNotMatch(fs.readFileSync(file,'utf8'),/googletagmanager\.com|google-analytics\.com|gtag\(/)
}
console.log('Analytics: consent, privacy, event order, practice, deduplication and provider failure passed')
