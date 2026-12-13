// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://douglasbushea98-debug.github.io',
  base: '/victoria-and-douglas',
  output: 'static',
  vite: {
    plugins: [tailwindcss()],
  },
});
