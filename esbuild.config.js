const esbuild = require('esbuild');

async function build() {
  console.log('Building TypeScript resources...');
  
  // 1. Сборка основного процесса
  await esbuild.build({
    entryPoints: ['src/main.ts'],
    bundle: true,
    platform: 'node',
    target: 'node18',
    outfile: 'dist/main.js',
    external: ['electron'],
    minify: true,
  });

  // 2. Сборка моста безопасности
  await esbuild.build({
    entryPoints: ['src/preload.ts'],
    bundle: true,
    platform: 'node',
    target: 'node18',
    outfile: 'dist/preload.js',
    external: ['electron'],
    minify: true,
  });

  // 3. Сборка интерфейса (Renderer)
  await esbuild.build({
    entryPoints: ['src/renderer.ts'],
    bundle: true,
    platform: 'browser',
    target: 'chrome110',
    outfile: 'dist/renderer.js',
    minify: true,
  });

  console.log('Build finished successfully!');
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});