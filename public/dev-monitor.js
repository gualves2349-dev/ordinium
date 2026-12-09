/* DEV 90.48: bounded in-memory events; no messages, URLs, identifiers or stacks. */
(()=>{
 const rows=[], allowed=new Set(['error','rejection','offline','online','csp','operation']);
 const add=kind=>{if(!allowed.has(kind))return;rows.push({at:new Date().toISOString(),kind});if(rows.length>100)rows.shift();if(kind!=='online')window.dispatchEvent(new CustomEvent('ordinium-health',{detail:kind}));};
 window.addEventListener('error',()=>add('error'));
 window.addEventListener('unhandledrejection',()=>add('rejection'));
 window.addEventListener('offline',()=>add('offline'));
 window.addEventListener('online',()=>add('online'));
 window.addEventListener('securitypolicyviolation',()=>add('csp'));
 const snapshot=()=>({release:String(self.ORDINIUM_RELEASE||'90.70'),online:navigator.onLine,events:rows.slice()});
 Object.defineProperties(window,{ordiniumHealthRecord:{value:add},ordiniumHealthSnapshot:{value:snapshot},ordiniumDevReport:{value:()=>JSON.stringify(snapshot(),null,2)}});
})();
