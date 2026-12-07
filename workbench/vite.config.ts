import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'charts', test: /node_modules.*(?:recharts|d3-|victory)/ },
            { name: 'react', test: /node_modules.*(?:react-dom|react\/|scheduler)/ },
          ],
        },
      },
    },
  },
  css: { postcss: { plugins: [] } },
});
