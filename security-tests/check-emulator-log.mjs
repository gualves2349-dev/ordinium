import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const matches = (text, pattern) => [...text.matchAll(pattern)].length;

export function analyzeLog(log) {
  // Firestore emits each failure as a WrappedStreamObserver block, often with
  // the same exception repeated on several lines. Count the block once.
  const normalizedLog = log.replace(/\r/g, '');
  const header = /^(?:[A-Z][a-z]{2} \d{1,2}, \d{4} .*|\d{4}-\d{2}-\d{2}[T ].*)$/;
  const blocks = [];
  let current = [];
  for (const line of normalizedLog.split('\n')) {
    if (header.test(line) && current.length) { blocks.push(current.join('\n')); current = []; }
    current.push(line);
  }
  if (current.length) blocks.push(current.join('\n'));
  const observerBlocks = blocks.filter(block => /WrappedStreamObserver onError/m.test(block));
  const lock = /Transaction lock timeout/i;
  const abort = /ABORTED:|DEADLINE_EXCEEDED|deadline-exceeded/i;
  const lockTimeoutBlocks = blocks.filter(block => lock.test(block)).length;
  const otherAbortBlocks = blocks.filter(block => !lock.test(block) && abort.test(block)).length;
  return {
    expressionLimit: matches(log, /maximum of 1000 expressions to evaluate/g),
    evaluationError: matches(log, /evaluation error/gi),
    undefinedProperty: matches(log, /Property [^\n]* is undefined/g),
    missingFunction: matches(log, /Function not found error/g),
    nullEvaluation: matches(log, /Null value error/g),
    transactionAbort: lockTimeoutBlocks + otherAbortBlocks,
    transactionLockTimeout: lockTimeoutBlocks,
    transactionAbortOther: otherAbortBlocks,
    transactionErrorBlocks: observerBlocks.length,
    functionWorkerFailure: matches(log, /Failed to handle request|Failed to start functions|Failed to load function/gi),
    metadataLookupWarning: matches(log, /MetadataLookupWarning/gi),
  };
}

function run() {
  const [, , path, ...args] = process.argv;
  if (!path) throw Error('Uso: node check-emulator-log.mjs <firestore-debug.log>');
  if (args.length) throw Error('Opções não suportadas: checker estrito.');
  const report = analyzeLog(readFileSync(path, 'utf8'));
  report.lockTimeoutPolicy = 'strict';
  console.log(JSON.stringify(report, null, 2));
  const fatal = report.expressionLimit || report.evaluationError || report.undefinedProperty
    || report.missingFunction || report.nullEvaluation || report.transactionAbortOther
    || report.functionWorkerFailure
    || report.transactionLockTimeout;
  if (fatal) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();
