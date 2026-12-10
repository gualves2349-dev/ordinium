// 90.80: modo claro/escuro. Guarda a última escolha no aparelho, por estabelecimento (sem leituras no Firestore).
(()=>{const q=new URLSearchParams(location.search),root=document.documentElement;
const org=()=>window.ORDINIUM_THEME_ORG||q.get('agenda')||'';
const key=o=>'ordinium-theme:'+(o||'geral');
const read=()=>{try{return localStorage.getItem(key(org()))||localStorage.getItem('ordinium-theme:last')||'dark';}catch{return 'dark';}};
let btn=null;
const apply=t=>{root.dataset.theme=t==='light'?'light':'dark';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'#f6f4ef':'#0d0f13';if(btn){const l=t==='light';btn.textContent=l?'☾':'☀';btn.title=l?'Usar modo escuro':'Usar modo claro';btn.setAttribute('aria-label',btn.title);}};
window.ordTheme={setOrg(o){window.ORDINIUM_THEME_ORG=o||'';apply(read());},toggle(){const t=root.dataset.theme==='light'?'dark':'light';try{localStorage.setItem(key(org()),t);localStorage.setItem('ordinium-theme:last',t);}catch{}apply(t);}};
apply(read());
const mount=()=>{btn=document.createElement('button');btn.type='button';btn.id='theme9080';btn.className='ux-theme9080';btn.onclick=()=>window.ordTheme.toggle();const host=document.querySelector('header .header-right')||document.querySelector('main header');if(host)host.append(btn);else{btn.classList.add('float9080');document.body.append(btn);}apply(read());};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',mount):mount();})();
