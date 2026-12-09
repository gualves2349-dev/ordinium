import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
export const app=initializeApp({"apiKey": "AIzaSyCTZThyq-RdJA8CEUpeCaJg0OGCNS5IXjA", "authDomain": "ordinium-7e14f.firebaseapp.com", "projectId": "ordinium-7e14f", "storageBucket": "ordinium-7e14f.firebasestorage.app", "messagingSenderId": "962771824802", "appId": "1:962771824802:web:dc15d88e1278b5d83e27fb"});

import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js';
const checks9024 = new WeakMap();
export function enableAppCheck(app) {
  if (checks9024.has(app)) return checks9024.get(app);
  const check = initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider('6Lc7sDguAAAAAGTbj-yuGzWMZUUQwZMcG720bcw1'),
    isTokenAutoRefreshEnabled: true
  });
  checks9024.set(app, check);
  return check;
}
