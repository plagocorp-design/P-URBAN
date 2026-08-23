import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react({ fastRefresh: false })],
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    // Desactivar HMR para evitar errores de WebSocket en entornos restringidos
    hmr: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor libraries
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('@mui')) {
              return 'vendor-mui';
            }
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            return 'vendor-other';
          }
          
          // Application chunks
          if (id.includes('src/components/Admin/')) {
            const match = id.split('src/components/Admin/')[1];
            const base = match ? match.split('.')[0].replace(/\\|\//g, '-') : 'admin-components';
            return `admin-${base}`;
          }
          if (id.includes('src/components/Instructor/')) {
            const match = id.split('src/components/Instructor/')[1];
            const base = match ? match.split('.')[0].replace(/\\|\//g, '-') : 'instructor-components';
            return `instructor-${base}`;
          }
        }
      }
    }
  }
})
