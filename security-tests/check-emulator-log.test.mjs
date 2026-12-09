import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeLog } from './check-emulator-log.mjs';

test('checker counts one Firestore timeout event even when its message repeats in the stack', () => {
  const log = [
    'Dec 08, 2026 10:45:14 AM com.google.cloud.datastore.emulator.impl.util.WrappedStreamObserver onError',
    'WARNING: Operation failed: Transaction lock timeout.',
    'com.google.cloud.datastore.core.exception.DatastoreException: Transaction lock timeout.',
    '\tat com.google.cloud.datastore.emulator.impl.transactions.ReactiveLockManager.acquireLocks(ReactiveLockManager.java:70)',
    '',
    'Dec 08, 2026 10:45:14 AM com.google.cloud.datastore.emulator.impl.util.WrappedStreamObserver onError',
    'WARNING: Operation failed: Transaction lock timeout.',
    'com.google.cloud.datastore.core.exception.DatastoreException: Transaction lock timeout.',
  ].join('\n');
  const report = analyzeLog(log);
  assert.equal(report.transactionErrorBlocks, 2);
  assert.equal(report.transactionLockTimeout, 2);
  assert.equal(report.transactionAbort, 2);
});

test('checker keeps expression and Rules evaluation errors strict', () => {
  const report = analyzeLog('maximum of 1000 expressions to evaluate\nevaluation error');
  assert.equal(report.expressionLimit, 1);
  assert.equal(report.evaluationError, 1);
});

 test('timeouts outside wrappers and overlapping abort signals remain fatal', () => {
  const report = analyzeLog('Jan 01, 2027 10:00:00 AM example\nABORTED: Transaction lock timeout\n2027-01-01T10:00:01Z other\nDEADLINE_EXCEEDED');
  assert.equal(report.transactionLockTimeout, 1);
  assert.equal(report.transactionAbortOther, 1);
  assert.equal(report.transactionAbort, 2);
});
