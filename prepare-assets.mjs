import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.',import.meta.url));
const assets = join(root,'public','assets');
mkdirSync(assets,{recursive:true});
for (const name of ['masjid.jpg','ruang-ibadah.jpg','suasana.webm','contoh-naskah.pdf']) {
  const target=join(assets,name);
  if (!existsSync(target)) {
    const encoded=readFileSync(join(root,'bundled-media',name+'.base64'),'ascii');
    writeFileSync(target,Buffer.from(encoded,'base64'),{flag:'wx'});
  }
}
