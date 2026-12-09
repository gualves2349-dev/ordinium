import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const read=p=>readFileSync(p,'utf8');
const cfg=JSON.parse(read('.firebaserc')), hosting=JSON.parse(read('firebase.json'));
if(cfg.projects.default!=='ordinium-7e14f'||hosting.hosting.public!=='public')throw Error('Destino DEV incorreto');
for(const p of ['public/firebase-config.js','public/sw.js'])if(!/"projectId"\s*:\s*"ordinium-7e14f"/.test(read(p)))throw Error('Destino divergente: '+p);
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.js$/.test(p)){const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:read(p),encoding:'utf8'});if(r.status!==0)throw Error(p+' '+r.stderr);}}}
walk('public');console.log('Preflight DEV: OK');
