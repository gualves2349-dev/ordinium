// Sem cache de dados autenticados. O FCM usa este mesmo service worker.
self.addEventListener('notificationclick',event=>{event.notification.close();const org=event.notification.data?.org;const url=new URL('./index.html',self.registration.scope);url.searchParams.set('acesso','customer');if(org)url.searchParams.set('agenda',org);event.waitUntil(self.clients.openWindow(url.href));});
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey": "PREENCHER_API_KEY", "authDomain": "ordinium.firebaseapp.com", "projectId": "ordinium", "storageBucket": "ordinium.firebasestorage.app", "messagingSenderId": "PREENCHER_MESSAGING_SENDER_ID", "appId": "PREENCHER_APP_ID"});
firebase.messaging().onBackgroundMessage(p=>self.registration.showNotification(p.data?.title||'Ordinium',{body:p.data?.body||'Abra a central para consultar.',icon:new URL('icon-192.png',self.registration.scope).href,tag:p.data?.tag||'ordinium',data:{org:p.data?.org}}));
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',()=>{});

// Release 44.30: network-first browser defaults; no application data cache.

// Release 44.40
// Release 44.50

// Release 44.60
// Release 44.70

// Release 44.72
// Release 44.73

// Release 44.74
