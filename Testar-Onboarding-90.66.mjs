import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const js=read('./public/app.js'),css=read('./public/style.css'),html=read('./public/index.html');
assert.match(js,/unitDetails494=collapse\('editOrg','Dados da unidade'\);unitDetails494.id='unitDetails494'/);
assert.match(css,/body\.setup-ord #settings > :not\(#unitDetails494\):not\(h2\)/);
assert.doesNotMatch(css,/body\.setup-ord #settings > :not\(#editOrg\)/);
assert.match(css,/body\.setup-ord #settings #unitDetails494 > :not\(summary\):not\(#editOrg\)/);
assert.match(js,/panel.id='seedPanel65'/);
assert.match(css,/body\.setup-ord\.setup-unit-ready54 #dashboard > #seedPanel65/);
assert.ok(/app\.js\?v=\d+/.test(html));
for(const file of ['style.css','hom-status.js'])assert.ok(new RegExp(file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\?v=\\d+").test(html));
const status=read('./public/hom-status.js');
assert.match(status,/ORDINIUM · DESENVOLVIMENTO · /);assert.match(status,/ORDINIUM_RELEASE/);
const release=read('./public/release.js');assert.match(release,/ORDINIUM_RELEASE = '\d+\.\d+'/);assert.ok(html.indexOf('release.js')>-1&&html.indexOf('release.js')<html.indexOf('hom-status.js'));
assert.match(status,/SEM CONEXÃO/);
assert.match(status,/addEventListener\('online',update\)/);
assert.match(status,/addEventListener\('offline',update\)/);
console.log('Onboarding 90.66: 13 verificacoes estaticas OK.');


