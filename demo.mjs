import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const folder=fileURLToPath(new URL('./.runtime/demo/',import.meta.url));
mkdirSync(folder,{recursive:true});
const child=spawn(process.execPath,['server.mjs'],{
  cwd:fileURLToPath(new URL('.',import.meta.url)),
  env:{...process.env,MASJID_BIND_HOST:'127.0.0.1',MASJID_PUBLIC_ORIGIN:'',MASJID_DATA_DIR:folder,PORT:process.env.PORT||'3001',MASJID_DEMO:'1'},
  stdio:'inherit',
});
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>child.kill(signal));
child.once('exit',code=>{process.exitCode=code ?? 0;});
