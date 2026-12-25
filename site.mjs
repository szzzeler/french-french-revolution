import fs from 'node:fs'
const page=fs.readFileSync('docs/index.html','utf8')
const catalog=JSON.parse(fs.readFileSync('catalog.json','utf8'))
for(const [,id] of page.matchAll(/href="game.html#([^"]+)"/g)){
 if(!catalog.children.some(level=>level.children?.some(lesson=>lesson.children.some(stage=>stage.game===id))))throw Error('Missing stage '+id)
}
const game=fs.readFileSync('FFR.html','utf8')
fs.writeFileSync('docs/game.html',game.replace('<header>','<header><a href="./index.html#lessons" style="color:#daff00;text-decoration:none">← Website</a>'))
