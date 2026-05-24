import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2018',
  external: [
    'react',
    'react-dom',
    'react-router-dom',
    'axios',
  ],
  outDir: 'dist',
})
