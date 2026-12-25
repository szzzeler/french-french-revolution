import fs from 'node:fs'
fs.copyFileSync('FFR.html','index.html')
// Keep older bookmarks and lesson links working.
for(const file of ['docs/index.html','docs/game.html']){
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><title>French French Revolution</title><a href="../">Play French French Revolution</a><script>location.replace("../"+location.hash)</script>\n')
}
