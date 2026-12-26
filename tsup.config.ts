import { defineConfig } from 'tsup';

export default defineConfig((options) => {
  const isCliBuild = !options.outDir || options.outDir === 'dist';
  return {
    entry: isCliBuild ? { cli: 'src/cli.ts' } : options.entry,
    format: ['esm'],
    platform: 'node',
    target: 'node18',
    outDir: options.outDir ?? 'dist',
    clean: true,
    bundle: true,
    splitting: false,
    sourcemap: false,
    minify: false,
    keepNames: false,
    removeNodeProtocol: false,
    ...(isCliBuild ? { banner: { js: '#!/usr/bin/env node' } } : {}),
  };
});
