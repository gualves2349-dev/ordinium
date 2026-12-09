import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const countMatches = (text, pattern) => [...text.matchAll(pattern)].length;
const wrapperHeader = /WrappedStreamObserver\s+(?:onError|onNext|onCompleted)|WrappedStreamObserver\.onError/iu;
const transactionSignal = /transaction lock timeout|\bABORTED\b|\bDEADLINE[_ -]EXCEEDED\b/iu;
const correlationPattern = /(?:correlationId|requestId|traceId)\s*[=:]\s*["']?([\w-]+)/iu;
const transactionIdPattern = /(?:transactionId|transaction_id|transaction id|txnId)\s*[=:]\s*["']?([\w-]+)/iu;

function splitWrappedBlocks(log) {
  const lines = log.replace(/\r/g, '').split('\n');
  const starts = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (wrapperHeader.test(lines[i])) starts.push(i);
  }
  return { lines, starts, blocks: starts.map((start, index) => ({
    start,
    end: starts[index + 1] ?? lines.length,
    lines: lines.slice(start, starts[index + 1] ?? lines.length),
  })) };
}

function classifySignal(text) {
  if (/transaction lock timeout/iu.test(text)) return 'lockTimeout';
  if (/\b(?:ABORTED|DEADLINE[_ -]EXCEEDED)\b/iu.test(text)) return 'abortOther';
  return null;
}

function parseEvents(log) {
  const { lines, starts, blocks } = splitWrappedBlocks(log);
  const wrapped = blocks.filter(block => transactionSignal.test(block.lines.join('\n')));
  const outsideLines = [];
  const wrappedRanges = blocks.map(({ start, end }) => [start, end]);
  let rangeIndex = 0;
  for (let i = 0; i < lines.length; i += 1) {
    while (rangeIndex < wrappedRanges.length && i >= wrappedRanges[rangeIndex][1]) rangeIndex += 1;
    const inWrapper = rangeIndex < wrappedRanges.length
      && i >= wrappedRanges[rangeIndex][0] && i < wrappedRanges[rangeIndex][1];
    if (!inWrapper && transactionSignal.test(lines[i])) outsideLines.push({ line: i + 1, text: lines[i] });
  }

  const wrapperEvents = wrapped.map(block => {
    const text = block.lines.join('\n');
    return {
      line: block.start + 1,
      kind: classifySignal(text),
      correlationId: text.match(correlationPattern)?.[1] ?? null,
      transactionId: text.match(transactionIdPattern)?.[1] ?? null,
    };
  });

  const transactionIds = [...new Set(wrapperEvents.map(event => event.transactionId).filter(Boolean))];
  const correlationIds = [...new Set(wrapperEvents.map(event => event.correlationId).filter(Boolean))];
  const lockTimeoutBlocks = wrapperEvents.filter(event => event.kind === 'lockTimeout').length;
  const otherAbortBlocks = wrapperEvents.filter(event => event.kind === 'abortOther').length;
  const uncorrelatedWrappedEvents = wrapperEvents.filter(event => !event.correlationId).length;
  return {
    wrapperHeaders: starts.length,
    transactionErrorBlocks: wrapperEvents.length,
    transactionLockTimeoutBlocks: lockTimeoutBlocks,
    transactionAbortOtherBlocks: otherAbortBlocks,
    unwrappedTransactionTextOccurrences: outsideLines.length,
    uncorrelatedWrappedEvents,
    correlationIdsKnown: correlationIds.length,
    uniqueTransactionCount: transactionIds.length ? transactionIds.length : null,
    transactionIdentity: transactionIds.length ? 'explicit transaction IDs in log' : 'not available from emulator log',
    wrapperEvents,
    unwrappedOccurrences: outsideLines,
  };
}

export function analyzeLog(log) {
  const textOccurrences = {
    expressionLimit: countMatches(log, /maximum of 1000 expressions to evaluate/giu),
    evaluationError: countMatches(log, /evaluation error/giu),
    undefinedProperty: countMatches(log, /Property [^\n]* is undefined/giu),
    missingFunction: countMatches(log, /Function not found error/giu),
    nullEvaluation: countMatches(log, /Null value error/giu),
    transactionLockTimeout: countMatches(log, /Transaction lock timeout/giu),
    transactionAbort: countMatches(log, /\bABORTED\b|\bDEADLINE[_ -]EXCEEDED\b/giu),
    functionWorkerFailure: countMatches(log, /Failed to handle request|Failed to start functions|Failed to load function/giu),
    metadataLookupWarning: countMatches(log, /MetadataLookupWarning/giu),
  };
  const events = parseEvents(log);
  return {
    textOccurrences,
    ...textOccurrences,
    transactionErrorBlocks: events.transactionErrorBlocks,
    transactionLockTimeout: events.transactionLockTimeoutBlocks,
    transactionAbort: events.transactionLockTimeoutBlocks + events.transactionAbortOtherBlocks,
    transactionAbortOther: events.transactionAbortOtherBlocks,
    transactionErrorsOutsideWrappedBlocks: events.unwrappedTransactionTextOccurrences,
    uncorrelatedTransactionEvents: events.uncorrelatedWrappedEvents + events.unwrappedTransactionTextOccurrences,
    uniqueTransactionCount: events.uniqueTransactionCount,
    transactionIdentity: events.transactionIdentity,
    correlationIdsKnown: events.correlationIdsKnown,
    wrapperHeaders: events.wrapperHeaders,
    lockTimeoutRecovery: events.transactionLockTimeoutBlocks
      ? 'unproven by logs; transaction-level correlation and retry outcome are not available'
      : 'no lock timeout block observed',
    wrapperEvents: events.wrapperEvents,
    unwrappedOccurrences: events.unwrappedOccurrences,
  };
}

export function evaluateReport(report) {
  return Boolean(report.expressionLimit || report.evaluationError || report.undefinedProperty
    || report.missingFunction || report.nullEvaluation || report.transactionAbort
    || report.transactionErrorsOutsideWrappedBlocks
    || report.functionWorkerFailure);
}

function run() {
  const [, , path, ...args] = process.argv;
  if (!path) throw Error('Uso: node check-emulator-log.mjs <firestore-debug.log>');
  if (args.length) throw Error(`Opção não suportada: ${args.join(' ')}. Lock timeout é sempre reportado e reprovado; o checker não infere retry nem recuperação.`);
  const report = analyzeLog(readFileSync(path, 'utf8'));
  console.log(JSON.stringify(report, null, 2));
  if (evaluateReport(report)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();
