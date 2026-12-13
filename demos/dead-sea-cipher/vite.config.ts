import { defineConfig, configDefaults } from 'vitest/config';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

export default defineConfig({
  base: '/crypto-lab-dead-sea-cipher/',
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
    rollupOptions: { input: { index: 'index.html' } },
  },
  plugins: [
    pyodideAssets(),
    pythonKit({ fileName: 'dead-sea-cipher-python-kit.zip', prefix: 'dead-sea-cipher-python-kit' }),
  ],
  test: {
    globals: true,
    environment: 'node',
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
} as any);
