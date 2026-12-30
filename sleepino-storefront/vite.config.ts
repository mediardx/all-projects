import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync, brotliCompressSync } from 'node:zlib'

function bundleReport(): Plugin {
  return {
    name: 'sleepino-bundle-report',
    generateBundle(_options, bundle) {
      const rows = Object.values(bundle).filter((item) => item.type === 'chunk').map((chunk) => ({
        file: chunk.fileName, entry: chunk.isEntry, bytes: Buffer.byteLength(chunk.code),
        gzip: gzipSync(chunk.code).length, brotli: brotliCompressSync(chunk.code).length,
        imports: chunk.imports, dynamicImports: chunk.dynamicImports,
        modules: Object.entries(chunk.modules).map(([id, info]) => ({ id: id.replaceAll(String.fromCharCode(92), '/').split('/node_modules/').pop(), bytes: info.renderedLength }))
          .sort((a, b) => b.bytes - a.bytes).slice(0, 20),
      }))
      mkdirSync('performance-results', { recursive: true })
      writeFileSync('performance-results/bundle.json', JSON.stringify(rows, null, 2))
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'SLEEPINO_')
  const proxy = { '/api': 'http://127.0.0.1:' + (env.SLEEPINO_PORT || 8787) }
  return {
    plugins: [react({ babel: { plugins: [['babel-plugin-react-compiler', { target: '19' }]] } }), tailwindcss(), ...(mode === 'analyze' || process.env.ANALYZE === '1' ? [bundleReport()] : [])],
    ...(mode === 'analyze' ? { build: { outDir: 'dist-analyze' } } : {}),
    ...(mode === 'profile' ? {
      resolve: { alias: [{ find: 'react-dom/client', replacement: 'react-dom/profiling' }] },
      build: { outDir: 'dist-profile' },
    } : {}),
    server: { proxy },
    preview: { proxy },
  }
})
