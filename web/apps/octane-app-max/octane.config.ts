import { defineConfig, RenderRoute } from '@octanejs/vite-plugin'
export default defineConfig({ router: { routes: [new RenderRoute({ path: '/', entry: '/src/app/App.tsrx' })] } })
