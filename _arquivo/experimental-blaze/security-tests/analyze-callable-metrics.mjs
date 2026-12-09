import { readFileSync } from 'node:fs';

const path = process.argv[2];
if (!path) throw Error('Uso: node analyze-callable-metrics.mjs <emulator-run.log>');
const log = readFileSync(path, 'utf8');
const events = [];
for (const line of log.split(/\r?\n/)) {
  const match = line.match(/^>\s+(\{.*\})\s*$/);
  if (!match) continue;
  try {
    const item = JSON.parse(match[1]);
    if (item.correlationId && ['callable.succeeded', 'callable.failed'].includes(item.message)) events.push(item);
  } catch { /* Emulador também escreve JSON de outros serviços. */ }
}
const success = events.filter(event => event.message === 'callable.succeeded');
const failure = events.filter(event => event.message === 'callable.failed');
const failureCodes = Object.fromEntries([...new Set(failure.map(event => event.errorCode || 'unknown'))]
  .sort().map(code => [code, failure.filter(event => (event.errorCode || 'unknown') === code).length]));
const percentile = (values, p) => values.length ? values[Math.min(values.length - 1, Math.ceil(values.length * p) - 1)] : null;
const durations = success.map(event => event.durationMs).filter(Number.isFinite).sort((a, b) => a - b);
const report = {
  requests: events.length,
  succeeded: success.length,
  failed: failure.length,
  expectedFailureCodes: failureCodes,
  appCheckMissing: events.filter(event => event.appCheck === 'missing').length,
  durationMs: { p50: percentile(durations, .50), p95: percentile(durations, .95), p99: percentile(durations, .99) },
  averageFirestoreReads: success.length ? success.reduce((sum, item) => sum + (item.firestoreReads || 0), 0) / success.length : null,
  totalFirestoreWrites: success.reduce((sum, item) => sum + (item.firestoreWrites || 0), 0),
  transactionRetries: success.reduce((sum, item) => sum + (item.transactionRetries || 0), 0),
  correlationIdsUnique: new Set(events.map(event => event.correlationId)).size === events.length,
  personalDataFieldsLogged: success.some(event => ['uid', 'email', 'phone', 'name', 'payload'].some(key => Object.hasOwn(event, key))),
};
console.log(JSON.stringify(report, null, 2));
if (!events.length || !report.correlationIdsUnique || report.personalDataFieldsLogged) process.exitCode = 1;
