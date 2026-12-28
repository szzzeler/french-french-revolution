import { readFileSync } from 'node:fs'

// Static hosting serves the compiled player. Vite serves and builds the playable game.
export default ({command})=>({
  define:{__FFR_PLATFORM__:JSON.stringify(command==='build'?'itch':'development')},
  plugins: [{
    name: 'game-entry',
    transformIndexHtml: {
      order: 'pre',
      handler: () => readFileSync(new URL('./game-template.html', import.meta.url), 'utf8')
    }
  }]
})
