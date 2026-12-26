import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    hmr: {
      // Agar telefon/boshqa qurilmadan kirsangiz, o'z IP manzilingizni yozing:
      // host: '192.168.1.50',
      protocol: 'ws',
    },
    watch: {
      usePolling: true,
      interval: 150,
    },
  },
})
