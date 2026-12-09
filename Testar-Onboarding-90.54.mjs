import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=readFileSync(new URL('./public/app.js',import.meta.url),'utf8');
const fn=source.match(/function setupAllowed54\(name\)\{[^\n]+\}/)[0];
const ctx=vm.createContext({setupUnitReady54:false});vm.runInContext(fn,ctx);
for(const [ready,allowed] of [[false,['dashboard','settings']],[true,['dashboard','services','professionals','schedule']]]){ctx.setupUnitReady54=ready;for(const name of ['dashboard','settings','services','professionals','schedule','appointments','customers','reports','finance','satisfaction','campaign70'])assert.equal(ctx.setupAllowed54(name),allowed.includes(name),name);}
assert.match(source,/setupPendingOrd && !setupAllowed54\(name\)/);
assert.match(source,/await onboarding491\(\);await syncCatalog\(org\)/);
console.log('Onboarding: 24 verificações locais OK (matriz de menus e integração estática).');
