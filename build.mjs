// Složí celý projekt do jednoho souboru index.html. Spuštění: npm install, npm run build
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync('blender/koridor.glb.gz', gzipSync(readFileSync('blender/koridor.glb'), { level: 9 }));
const { outputFiles } = await build({ entryPoints: ['src/hlavni.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'inline', loader: { '.glsl': 'text', '.gz': 'binary', '.woff2': 'binary' } });
const js = outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync('index.html', readFileSync('src/stranka.html', 'utf8').replace('/*APP*/', () => js));
console.log('index.html', Math.round(js.length / 1024), 'kB');
