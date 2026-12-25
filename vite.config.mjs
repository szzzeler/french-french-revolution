import { readFileSync } from 'node:fs'

// Static hosting serves the homepage. Vite serves and builds the playable game.
export default {
  plugins: [{
    name: 'game-entry',
    transformIndexHtml: {
      order: 'pre',
      handler: () => readFileSync(new URL('./game-template.html', import.meta.url), 'utf8')
    }
  }]
}
