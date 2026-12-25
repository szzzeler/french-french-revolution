import fs from 'node:fs'
const page=fs.readFileSync('docs/index.html','utf8')
const catalog=JSON.parse(fs.readFileSync('catalog.json','utf8'))
for(const [,id] of page.matchAll(/href="game.html#([^"]+)"/g)){
 if(!catalog.children.some(level=>level.children?.some(lesson=>lesson.children.some(stage=>stage.game===id))))throw Error('Missing stage '+id)
}
const game=fs.readFileSync('FFR.html','utf8')
fs.writeFileSync('docs/game.html',game.replace('<header>','<header><a href="./index.html#lessons" style="color:#daff00;text-decoration:none">← Website</a>'))
// GitHub Pages can serve either the repository root or docs/.
fs.writeFileSync('index.html',page.replace('href="site.css"', 'href="docs/site.css"').replaceAll('href="game.html','href="docs/game.html'))
