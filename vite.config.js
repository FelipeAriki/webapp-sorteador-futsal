import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Gera um único HTML, que abre até com dois cliques
export default defineConfig({ plugins: [react(), viteSingleFile()] })
