// Descarga banderas PNG (ancho 2560, alta resolución para que no se vean
// borrosas al hacer zoom) desde flagcdn a public/flags/<codigo>.png
// Uso:  node scripts/descargar-banderas.mjs mx gt co ve
//       node scripts/descargar-banderas.mjs          (sin argumentos: baja todas las de PAISES)
// El código es el ISO 3166-1 alpha-2 en minúsculas (mx, gt, co, us, es, jp...).
import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public', 'flags');
await mkdir(OUT, {recursive: true});

let codes = process.argv.slice(2).map((c) => c.toLowerCase());
if (codes.length === 0) {
  const src = await readFile(path.resolve('src', 'GloboPaises.tsx'), 'utf8');
  codes = [...src.matchAll(/code:\s*'([a-z-]{2,8})'/g)].map((m) => m[1]);
}

for (const code of [...new Set(codes)]) {
  const file = path.join(OUT, `${code}.png`);
  if (existsSync(file)) {
    console.log(`= ${code} ya existe`);
    continue;
  }
  const res = await fetch(`https://flagcdn.com/w2560/${code}.png`);
  if (!res.ok) {
    console.log(`x ${code} ERROR ${res.status} (revisa el código)`);
    continue;
  }
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  console.log(`+ ${code} descargada`);
}
