export function readAppCheckPolicy(environment = process.env) {
  const enforceAppCheck = environment.ORDINIUM_ENFORCE_APP_CHECK === 'true';
  const consumeAppCheckToken = environment.ORDINIUM_CONSUME_APP_CHECK_TOKEN === 'true';
  if (consumeAppCheckToken && !enforceAppCheck) {
    throw new Error('Consume App Check tokens requires enforcement to be explicitly enabled.');
  }
  return Object.freeze({ enforceAppCheck, consumeAppCheckToken });
}
