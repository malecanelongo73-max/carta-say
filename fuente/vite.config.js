import { defineConfig } from 'vite'
// El sitio compilado queda en la carpeta de arriba; las imágenes y modelos viven en ../recursos.
export default defineConfig({ base: './', publicDir: false, build: { outDir: '..', emptyOutDir: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 900, modulePreload: { polyfill: false } } })
