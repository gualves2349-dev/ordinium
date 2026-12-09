import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'functions/package.json'), 'utf8'));
assert.equal(pkg.main, 'src/index.mjs', 'main do pacote precisa apontar para o entrypoint production');
assert.equal(pkg.dependencies['firebase-admin'], '14.5.1');
assert.equal(pkg.dependencies['firebase-functions'], '7.4.0');

const packageRoot = resolve(root, 'functions');
const entry = resolve(packageRoot, pkg.main);
const visited = new Set();
function scan(file) {
  if (visited.has(file)) return;
  visited.add(file);
  const source = readFileSync(file, 'utf8');
  assert.doesNotMatch(source, /seedDevDemo|createFakeSeedGate|seed-gate|devSeedRuns|diagnostic/i,
    `código de seed/diagnóstico entrou no grafo do entrypoint: ${file}`);
  for (const match of source.matchAll(/(?:from\s*|import\s*\()(['"])([^'"]+)\1/g)) {
    const specifier = match[2];
    if (!specifier.startsWith('.')) continue;
    const dependency = resolve(dirname(file), specifier);
    assert.ok(dependency.startsWith(packageRoot + sep), `import sai da raiz Functions implantável: ${specifier}`);
    scan(dependency);
  }
}
scan(entry);
assert.ok(visited.has(resolve(packageRoot, 'src/booking-service.mjs')), 'serviço de domínio deve estar dentro do pacote Functions');
assert.ok(visited.has(resolve(packageRoot, 'src/booking-error.mjs')), 'erro de domínio deve estar dentro do pacote Functions');

const devEntry = readFileSync(resolve(root, 'functions-dev/src/index.mjs'), 'utf8');
assert.match(devEntry, /FUNCTIONS_EMULATOR === 'true'/);
assert.match(devEntry, /projectId === 'demo-ordinium'/);
assert.match(devEntry, /seedDevDemo/);
assert.match(readFileSync(resolve(root, 'firebase.phase-c.json'), 'utf8'), /"source":\s*"functions-dev"/);
const productionConfig = JSON.parse(readFileSync(resolve(root, 'firebase.phase-prod.json'), 'utf8'));
const productionFunctions = productionConfig.functions?.find(item => item.source === 'functions');
assert.ok(productionFunctions, 'firebase.phase-prod.json precisa apontar para functions');
assert.ok(productionFunctions.ignore?.includes('src/*.test.mjs'), 'artefato production precisa excluir testes internos');
assert.ok(productionFunctions.ignore?.includes('src/seed-gate.mjs'), 'artefato production precisa excluir o gate de seed');

console.log(JSON.stringify({ productionEntry: 'functions/src/index.mjs', scannedModules: [...visited].map(file => file.slice(root.length + 1)), seedEndpointInProductionGraph: false, devEntryDemoGuard: true, excludedProductionFiles: ['src/*.test.mjs', 'src/seed-gate.mjs'] }, null, 2));
