import path from 'path'
import { defineConfig, mergeConfig } from 'vite'
import config from './vite.config'

// Builds the test copy: the same app, with the in-browser test database instead of the real one.
const real = path.resolve(__dirname, 'src/lib/supabase')
export default mergeConfig(
  config,
  defineConfig({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://demo.invalid'),
    },
    resolve: { alias: [] },
    optimizeDeps: { exclude: ['@electric-sql/pglite'] },
    plugins: [
      {
        name: 'demo-database',
        enforce: 'pre',
        resolveId(id) {
          if (id === '@/lib/supabase' || id === real)
            return path.resolve(__dirname, 'demo/supabase.ts')
        },
        transformIndexHtml: { order: 'pre', handler: (html) => ({
          html: html.replace("script-src 'self'", "script-src 'self' 'wasm-unsafe-eval'"),
          tags: [
          { tag: 'script', attrs: { type: 'module', src: '/demo/bar.ts' }, injectTo: 'body' },
          { tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' },
          ],
        }) },
      },
    ],
  })
)
