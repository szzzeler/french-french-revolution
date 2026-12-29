import fs from 'node:fs'
import {build} from 'esbuild'
const read=f=>fs.readFileSync(f,'utf8')
const data=JSON.parse(read('lesson.json'))
const urls=data.pairs.flatMap((_,i)=>[0,1,2,3].map(j=>'./audio/'+i+'-'+j+'.wav'))
JSON.parse(read('avoir.json')).pairs.forEach((pair,i)=>pair.forEach((_,j)=>urls.push('./audio/avoir-'+i+'-'+j+'.wav')))
for(const lang of ['zh-HK','pt-BR'])data.pairs.forEach((_,i)=>urls.push('./audio/'+lang+'-'+i+'.wav'))
for(const [ch] of JSON.parse(read('alphabet.json')))urls.push('./audio/letter-'+ch+'.wav')
for(const [number] of JSON.parse(read('numbers.json')))urls.push('./audio/number-'+number+'.wav','./audio/number-en-'+number+'.wav')
for(const url of urls.slice())for(const speed of [.5,2])urls.push(url.replace('./audio/','./audio/'+speed+'/'))
for(const name of JSON.parse(read('names.json')).flat())urls.push('./audio/name-'+name+'.wav')
for(const [price] of JSON.parse(read('checkout.json')).flat())urls.push('./audio/price-'+price+'.wav')
JSON.parse(read('chat.json')).forEach((scene,i)=>scene.forEach((_,j)=>urls.push('./audio/chat-'+i+'-'+j+'-0.wav','./audio/chat-'+i+'-'+j+'-1.wav')))
for(const file of fs.readdirSync('public/audio'))if(/^bag-.*\.wav$/.test(file))urls.push('./audio/'+file)
if(data.instrumental)urls.push(data.instrumental)
const files=Object.fromEntries(urls.map(u=>[u,fs.readFileSync('public/'+u).toString('base64')]))
const result=await build({entryPoints:['main.ts'],bundle:true,write:false,format:'iife',define:{__FFR_PLATFORM__:JSON.stringify('web'),fetch:'getAudio'}})
const script='const files='+JSON.stringify(files)+';async function getAudio(url){return {arrayBuffer:async()=>Uint8Array.from(atob(files[url]),c=>c.charCodeAt(0)).buffer}};'+result.outputFiles[0].text
fs.writeFileSync('FFR.html',read('game-template.html').replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+read('style.css')+'</style>').replace(/<script.*?<\/script>/,()=>'<script>'+script+'</script>'))
