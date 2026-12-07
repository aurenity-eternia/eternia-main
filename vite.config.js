// import react from '@vitejs/plugin-react'
// import { defineConfig } from 'vite'


// export default defineConfig({
//   plugins: [react()],
// })
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react' // keep your existing plugins

export default defineConfig({
  plugins: [react()], // keep your existing plugins
  server: {
    host: true,
    allowedHosts: ['.trycloudflare.com'],
  },
})
