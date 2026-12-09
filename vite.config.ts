import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const ollamaCloudProxy = {
  '/api/ollama-cloud': {
    target: 'https://ollama.com',
    changeOrigin: true,
    secure: true,
    rewrite: (p: string) => p.replace(/^\/api\/ollama-cloud/, ''),
  },
};

export default defineConfig({
  base: './',
  plugins: [svelte()],
  server: {
    proxy: ollamaCloudProxy,
  },
  preview: {
    proxy: ollamaCloudProxy,
  },
  build: {
    target: 'es2022',
    cssMinify: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'curriculum-m2', test: /\/curriculum\/module2/, minSize: 0 },
            { name: 'curriculum-m3', test: /\/curriculum\/module3/, minSize: 0 },
            { name: 'curriculum-m4', test: /\/curriculum\/module4/, minSize: 0 },
            { name: 'curriculum-m5', test: /\/curriculum\/module5/, minSize: 0 },
            { name: 'curriculum-m6', test: /\/curriculum\/module6/, minSize: 0 },
            { name: 'curriculum-m7', test: /\/curriculum\/module7/, minSize: 0 },
            { name: 'curriculum-m8', test: /\/curriculum\/module8/, minSize: 0 },
            { name: 'curriculum-m9', test: /\/curriculum\/module9/, minSize: 0 },
            { name: 'curriculum-m10', test: /\/curriculum\/module10/, minSize: 0 },
            { name: 'curriculum-cheatsheet', test: /\/curriculum\/cheatsheet/, minSize: 0 },
            { name: 'curriculum-nix-resources', test: /\/curriculum\/nixResources/, minSize: 0 },
            { name: 'curriculum-linux-resources', test: /\/curriculum\/linuxResources/, minSize: 0 },
            { name: 'teardown-models', test: /\/diagrams\/teardownModels/, minSize: 0 },
          ],
        },
      },
    },
  },
});
