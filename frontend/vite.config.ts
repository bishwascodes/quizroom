import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  server: {
    // Same-origin in dev, so no CORS setup is needed.
    proxy: {
      '/api': 'http://localhost:5188',
      // SignalR needs ws for the WebSocket upgrade.
      '/hubs': { target: 'http://localhost:5188', ws: true },
    },
    allowedHosts: ['chooser-startle-underpass.ngrok-free.dev'],
  },
})
