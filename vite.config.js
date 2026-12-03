import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { editStreams } from './server/edit-streams.js'
import { channels } from './src/video-editing/channels.js'

const currentDirectory = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), editStreams(channels)],
  resolve: { alias: { '@': resolve(currentDirectory, 'src') } },
  build: {
    rollupOptions: {
      input: {
        portfolio: resolve(currentDirectory, 'index.html'),
        development: resolve(currentDirectory, 'development.html'),
        designing: resolve(currentDirectory, 'designing.html'),
        contentCreation: resolve(currentDirectory, 'content-creation.html'),
        writing: resolve(currentDirectory, 'writing.html'),
        videoEditing: resolve(currentDirectory, 'video-editing.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
          if (id.includes('/node_modules/gsap/')) return 'gsap'
        },
      },
    },
  },
})

