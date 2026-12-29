import {metrics} from './analytics'
import {lang,tr,select} from './languages'
import {readScore,temporary} from './scores'
import catalog from './catalog.json'
type Entry={slug?:string,name:string,description?:string,game?:string,children?:Entry[]}
type Mode={enter:()=>void,leave:()=>boolean,board?:string,keydown?:(e:KeyboardEvent)=>void}
export function createMenu(modes:Record<string,Mode>,redraw:()=>void){
 const get=(id:string)=>document.querySelector<HTMLElement>('#'+id)!
 const menu=get('menu'),list=get('options'),launch=get('launch')
 const path:Entry[]=[]
 let mode:Mode|undefined
 const selected:number[]=[]
 function playable(entry:Entry):string[]{
 if(entry.game&&modes[entry.game])return [entry.game]
 return (entry.children||[]).flatMap(playable)
 }
 function progress(entry:Entry){
 const ids=playable(entry)
 if(!ids.length)return ''
 const scores=ids.map(readScore).filter(s=>s!==undefined)
 if(entry.game){
 const s=scores[0]
 return s?tr('Best')+' '+s.best+'%  ·  '+tr('Last')+' '+s.last+'%':tr('Not played')
 }
 const average=scores.length?Math.round(scores.reduce((sum,s)=>sum+s.best,0)/scores.length):null
 return (average===null?'':tr('Avg. best')+' '+average+'%  ·  ')+scores.length+'/'+ids.length+' '+tr('stages played')
 }
 const picker=get('language') as HTMLSelectElement
 const multilingual=false
 if(multilingual){
 try{select(localStorage.getItem('ffr.locale')||'en')}catch{}
 picker.value=lang
 picker.onchange=()=>{
 select(picker.value)
 try{localStorage.setItem('ffr.locale',lang)}catch{}
 render();picker.focus()
 }
 }else select('en')
 function navigate(depth:number){
 if(mode&&!mode.leave())return
 mode=undefined
 path.length=depth
 render()
 }
 function breadcrumbs(){
 const trail=get('trail')
 const header=get('homeHeader')
 header.hidden=!!path.length
 const icon=get('brandIcon')
 if(!path.length)get('brandSlot').append(icon)
 trail.replaceChildren()
 trail.hidden=!path.length
 const numbered=(entry:Entry,depth:number)=>String(selected[depth]+1).padStart(2,'0')+' / '+tr(entry.name)
 const names=path.map((entry,i)=>i?numbered(entry,i):'Menu')
 if(path.length)names.unshift('Home')
 if(mode===modes["alphabet-secret-code"])names.push("Secret Code")
 else if(mode===modes["alphabet-spell-it"])names.push("Spell It")
 else if(mode)names.push(numbered(path[path.length-1].children![selected[path.length]],path.length))
 names.forEach((name,i)=>{
 const here=i===names.length-1
 const part=document.createElement(here?'span':'button')
 part.textContent=name
 if(i===0)part.append(icon)
 if(here)part.setAttribute('aria-current','page')
 else part.onclick=()=>navigate(i)
 trail.append(part)
 })
 }
 const share=get('share')
 let shareTimer:number
 function route(){
 if(mode===modes["alphabet-secret-code"])return "alphabet-secret-code"
 if(mode===modes["alphabet-spell-it"])return "alphabet-spell-it"
 if(mode)return path[path.length-1].children![selected[path.length]].game!
 return path.length===0?'':path.length===1?'levels':path[path.length-1].slug!
 }
 function syncLink(){
 const key=route()
 const hash=key?'#'+key:''
 if(window.history&&window.location.hash!==hash){
 try{window.history.pushState(null,'',window.location.pathname+window.location.search+hash)}
 catch{window.location.hash=hash}
 }
 share.hidden=!path.length
 share.textContent='Copy exercise link'
 }
 share.onclick=async()=>{
 const key=route()
 const link='https://szzzeler.github.io/french-french-revolution/#'+key
 try{
 await navigator.clipboard.writeText(link)
 metrics.copied(key)
 if(key!==route())return
 share.textContent='Copied!'
 clearTimeout(shareTimer)
 shareTimer=window.setTimeout(()=>{share.textContent='Copy exercise link'},1600)
 }catch{window.prompt('Copy exercise link',link)}
 }
 function render(){
 metrics.view(route())
 syncLink()
 picker.hidden=!multilingual||!!mode
 document.querySelector('html')!.lang=lang
 get('selection').dir=lang==='fa'?'rtl':'ltr'
 get('tag').textContent=tr('RHYTHM  /  LANGUAGE')
 launch.textContent='▶  '+tr('Play')
 get('volLabel').textContent=tr('VOL')
 get('stage').textContent='01  /  '+tr('Listen & Remember')
 get('reset').setAttribute('aria-label',tr('Restart'))

 ;['Left','Down','Up','Right'].forEach((k,i)=>get('p'+i).setAttribute('aria-label',tr(k)))

 const current=path[path.length-1]
 menu.hidden=!!mode
 get('beatSwitch').hidden=!mode
 get('track').hidden=get('transport').hidden=!mode||!!mode.board
 get('blaster').hidden=mode?.board!=='blaster'
 get('memory').hidden=mode?.board!=='memory'
 get('bag').hidden=mode?.board!=='bag'
 get('trust').hidden=mode?.board!=='trust'
 get('swipe').hidden=mode?.board!=='swipe'
 get('chat').hidden=mode?.board!=='chat'
 get('sound').hidden=mode?.board!=='sound'
 get('connect').hidden=mode?.board!=='connect'
 get('bingo').hidden=mode?.board!=='bingo'
 get('checkout').hidden=mode?.board!=='checkout'
 breadcrumbs()
 get('cover').hidden=!!current
 get('selection').hidden=!current
 if(mode){mode.enter();redraw();return}
 if(!current){launch.focus();redraw();return}
 get('step').textContent='Step '+path.length+' of 3'
 get('heading').textContent=['','Choose a level','Choose a lesson','Choose a stage'][path.length]||current.name
 get('saveNote').textContent=temporary?tr('Storage unavailable. New scores last for this session only.'):''
 list.replaceChildren()
 current.children?.forEach((entry,i)=>{
 const button=document.createElement('button')
 const handler=entry.game?modes[entry.game]:undefined
 button.disabled=!entry.children?.length&&!handler
 const line=(tag:string,text:string)=>{
 const part=document.createElement(tag);part.textContent=tr(text);button.append(part)
 }
 line('small',(['','Level','Lesson','Stage'][path.length]||'')+' '+String(i+1).padStart(2,'0'))
 line('span',entry.name)
 line('em',entry.description||'')
 const summary=progress(entry)
 if(summary)line('output',summary)
 line('b',button.disabled?'Coming soon':'→')
 button.onclick=()=>{
 if(button.disabled)return
 selected[path.length]=i
 if(handler)mode=handler
 else path.push(entry)
 render()
 }
 list.append(button)
 })
 const options=Array.from(list.querySelectorAll('button'))
 options[selected[path.length]||0]?.focus()
 redraw()
 }
 launch.onclick=()=>{path.push(catalog);render()}
 function goBack(){
 navigate(Math.max(0,path.length-(mode?0:1)))
 }
 function activeStage(id:string){
  if(id==='alphabet-spell-it')return 'alphabet-passport-control'
  if(id==='alphabet-secret-code')return 'alphabet-invaders'
  return id
 }
 function readLink(target=window.location?.hash.slice(1)||''){
 if(mode&&!mode.leave()){syncLink();return}
 mode=undefined
 path.length=0
 selected.length=0
 if(target==='levels')path.push(catalog)
 for(const [li,level] of catalog.children.entries()){
 if(level.slug===target&&level.children){path.push(catalog,level);selected[1]=li;break}
 for(const [ji,lesson] of (level.children||[]).entries()){
 const stageId=activeStage(target)
 const si=lesson.children.findIndex(stage=>'game' in stage&&stage.game===stageId)
 if(lesson.slug!==target&&si<0)continue
 path.push(catalog,level,lesson)
 selected[1]=li;selected[2]=ji
 if(si>=0&&modes[target]){selected[3]=si;mode=modes[target]}
 break
 }
 if(path.length>1)break
 }
 render()
 }
 window.onhashchange=()=>{if(window.location.hash.slice(1)!==route())readLink()}
 readLink()
 function finishAction(){
 const ids=playable(catalog)
 const next=ids[ids.indexOf(activeStage(route()))+1]
 if(!next)return {label:'Back to Menu',run:goBack}
 const sameLesson=playable(path[path.length-1]).includes(next)
 return {label:sameLesson?'Next Stage':'Next Level',run:()=>{metrics.next(next);readLink(next)}}
 }
 return {finishAction,menuKey:(e:KeyboardEvent)=>{
 if(e.target===picker)return true
 if(e.code==='Escape'&&path.length){e.preventDefault();if(!e.repeat)goBack();return true}
 if(mode){mode.keydown?.(e);return !!mode.board}
 if(e.code==='ArrowDown'||e.code==='ArrowUp'){
 e.preventDefault()
 const items=Array.from(list.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
 if(path.length&&items.length){
 const idx=items.findIndex(x=>x===document.activeElement)
 items[(idx+(e.code==='ArrowDown'?1:-1)+items.length)%items.length].focus()
 }
 }
 return true
 }
}
}
