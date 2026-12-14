import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Multi-página: cada pasta (sistema/, canais/...) tem o seu index.html, gerado por scripts/paginas.mjs.
// base relativa: o build (dist/) funciona na raiz do domínio ou em subpasta (ex.: localhost/_Dev/kovaro/dist/)
const entradas: string[] = JSON.parse(readFileSync(resolve(__dirname, 'scripts/entradas.json'), 'utf8'));

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: { input: Object.fromEntries(entradas.map((f) => [f.replace(/\/?index\.html$/, '') || 'inicio', resolve(__dirname, f)])) },
  },
});
