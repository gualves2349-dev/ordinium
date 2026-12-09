import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { connectAuthEmulator, getAuth } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { connectFirestoreEmulator, getFirestore } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js';
import { enableAppCheck } from './firebase-config.js?v=9032';
import { createBookingGateway, createCallableBookingAdapter, requestsLocalDemoEmulators } from './booking-gateway.js?v=9076';

export function createOrdiniumFirebaseRuntime(baseApp, name, { hostname = location.hostname, searchParams = new URLSearchParams(location.search) } = {}) {
  const localDemo = requestsLocalDemoEmulators(hostname, searchParams);
  const wantsCallable = searchParams.get('bookingGateway') === 'callable';
  if (wantsCallable && !localDemo) throw new Error('O gateway callable experimental só pode ser ativado no demo local.');

  const appOptions = localDemo ? { ...baseApp.options, projectId: 'demo-ordinium' } : baseApp.options;
  const app = initializeApp(appOptions, localDemo ? `${name}-demo-ordinium` : name);
  if (!localDemo) enableAppCheck(app);

  const auth = getAuth(app);
  const db = getFirestore(app);
  let functions = null;
  let bookingGateway = null;
  if (localDemo) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    functions = getFunctions(app, 'southamerica-east1');
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    if (wantsCallable) {
      const callable = createCallableBookingAdapter({ functions, httpsCallable });
      bookingGateway = createBookingGateway({ mode: 'callable', callable });
    }
  }
  return Object.freeze({ app, auth, db, functions, bookingGateway, localDemo });
}
