import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  server: {
    // During `npm run dev`, forward backend requests to the ASP.NET server, so the
    // app can call relative URLs like fetch('/api/rooms/QZ4K7P') with no CORS setup.
    proxy: {
      '/api': 'http://localhost:5188',
      // SignalR (not used yet). `ws` forwards the WebSocket connection too.
      '/hubs': { target: 'http://localhost:5188', ws: true },
    },
  },
})
