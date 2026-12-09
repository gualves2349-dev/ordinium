if(!/^(localhost|127\.0\.0\.1):[0-9]+$/.test(process.env.FIRESTORE_EMULATOR_HOST||''))throw Error('Execute exclusivamente no emulador Firestore local');
import { initializeTestEnvironment, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp, writeBatch, serverTimestamp } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
let env;const future=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const svcs={combo:{active:true,priceCents:12000,duration:60,comboParts:['acab','cab','nariz']},acab:{active:true,priceCents:3000,duration:20,comboParts:[]},cab:{active:true,priceCents:4000,duration:30,comboParts:[]},nariz:{active:true,priceCents:2000,duration:10,comboParts:[]},plat:{active:true,priceCents:10000,duration:90,comboParts:[]},corte:{active:true,priceCents:6000,duration:30,comboParts:[]}};
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-ordinium-intervalo',firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});await env.clearFirestore();
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();
 for(const [org,sub,idx] of [['paid',true,true],['trial',false,true],['paidold',true,false],['trialold',false,false]]){
  await setDoc(doc(d,'establishments',org),{ownerUid:'m-'+org,name:org,createdAt:Timestamp.now()});
  if(sub)await setDoc(doc(d,'platformSubscriptions',org),{status:'active',expiresAt:Timestamp.fromMillis(Date.now()+86400000*30)});
  await setDoc(doc(d,'publicCatalogs',org),idx?{name:org,index:{s:svcs,p:{p:{active:true,serviceIds:Object.keys(svcs)}}}}:{name:org});
  await setDoc(doc(d,'establishments',org,'professionals','p'),{uid:'staff',active:true,serviceIds:Object.keys(svcs)});
  for(const [k,v] of Object.entries(svcs))await setDoc(doc(d,'establishments',org,'services',k),{...v,name:k});
  await setDoc(doc(d,'establishments',org,'availability','p'),{week:Array.from({length:7},()=>({active:true,start:'09:00',end:'20:00',breakStart:'12:00',breakEnd:'13:00'})),daysOff:[]});
 }
 await setDoc(doc(d,'commercialSettings','public'),{trialDays:7});
});});
after(async()=>env?.cleanup());
let n=1;
function book(org,ids,price,dur,slotsBefore){const uid='anon'+n,date=future(n++),d=env.authenticatedContext(uid,{firebase:{sign_in_provider:'anonymous'}}).firestore();
 const id='bk'+uid,b=writeBatch(d),r=(k,i)=>doc(d,'establishments',org,k,i);
 return (async()=>{await env.withSecurityRulesDisabled(async c=>setDoc(doc(c.firestore(),'establishments',org,'bookingLocks','p_'+date),{professional:'p',date,orderedVersion:1,slots:slotsBefore}));
 b.set(r('quickLimits',uid),{at:serverTimestamp(),booking:id});
 b.set(r('bookingRequests',id),{uid,email:'',name:'T',phone:'5547999999999',professional:'p',service:ids[0],serviceIds:ids,date,time:'13:00',priceCents:price,status:'pending',createdAt:serverTimestamp()});
 const slot={id,start:780,end:780+dur};let i=slotsBefore.findIndex(x=>x.start>=780);if(i<0)i=slotsBefore.length;
 b.set(r('bookingLocks','p_'+date),{professional:'p',date,orderedVersion:1,insertIndex:i,slots:[...slotsBefore.slice(0,i),slot,...slotsBefore.slice(i)]});
 return b.commit();})();}
const many=Array.from({length:47},(_,k)=>({id:'m'+k,start:k*5,end:k*5+5}));
const existing=[{id:'x1',start:540,end:570},{id:'x2',start:600,end:630},{id:'x3',start:1080,end:1110}];
for(const org of ['paid','trial','paidold','trialold']){
 test(org+' 1 servico',()=>assertSucceeds(book(org,['acab'],3000,20,existing)));
 test(org+' 2 servicos',()=>assertSucceeds(book(org,['acab','corte'],9000,50,existing)));
 test(org+' 3 servicos',()=>assertSucceeds(book(org,['acab','plat','corte'],19000,140,existing)));
}
for(const org of ['paid','trial'])test(org+' 3 servicos agenda quase cheia (47)',()=>assertSucceeds(book(org,['combo','plat','corte'],28000,180,many)));
