import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/lib.ts',
    keepalive: 'src/keepalive.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2018',
  external: [
    'react',
    'react-dom',
    'react-router-dom',
  ],
  outDir: 'dist',
})
