import { initializeTestEnvironment, assertSucceeds } from '@firebase/rules-unit-testing';
if(!/^(localhost|127\.0\.0\.1):[0-9]+$/.test(process.env.FIRESTORE_EMULATOR_HOST||''))throw Error('Execute exclusivamente no emulador Firestore local');
import { doc, setDoc, Timestamp, writeBatch, serverTimestamp } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
const RULES=new URL('../firestore.rules',import.meta.url);
let env;
const future=n=>{const d=new Date(Date.now()+n*86400000);return d.toISOString().slice(0,10)};
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-ordinium-combo',firestore:{rules:readFileSync(RULES,'utf8')}});await env.clearFirestore();
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();
 for(const [org,sub] of [['paid',true],['trial',false],['legacy',true]]){
  await setDoc(doc(d,'establishments',org),{ownerUid:'m-'+org,name:org,createdAt:Timestamp.now()});
  if(sub)await setDoc(doc(d,'platformSubscriptions',org),{status:'active',expiresAt:Timestamp.fromMillis(Date.now()+86400000*30)});
  await setDoc(doc(d,'publicCatalogs',org),{name:org,index:{s:Object.fromEntries(['s1','s2','s3'].map(x=>[x,{active:true,priceCents:1000,duration:30,comboParts:[]}])),p:{p:{active:true,serviceIds:['s1','s2','s3']}}}});
  if(org==='legacy')await setDoc(doc(d,'publicCatalogs',org),{name:org});
  await setDoc(doc(d,'establishments',org,'professionals','p'),{uid:'staff',active:true,serviceIds:['s1','s2','s3']});
  for(const s of ['s1','s2','s3'])await setDoc(doc(d,'establishments',org,'services',s),{active:true,priceCents:1000,duration:30});
  await setDoc(doc(d,'establishments',org,'availability','p'),{week:Array.from({length:7},()=>({active:true,start:'08:00',end:'20:00',breakStart:'',breakEnd:''})),daysOff:[]});
 }
 await setDoc(doc(d,'commercialSettings','public'),{trialDays:7});
 for(let i=0;i<40;i++)await setDoc(doc(d,'customerAccounts','cust'+i),{role:'customer'});
});});
after(async()=>env?.cleanup());
function book(org,ids,uid,anon,date){const d=anon?env.authenticatedContext(uid,{firebase:{sign_in_provider:'anonymous'}}).firestore():env.authenticatedContext(uid,{email_verified:true,email:uid+'@x.test',firebase:{sign_in_provider:'password'}}).firestore();
 const id='bk-'+uid+'-'+ids.length+org,b=writeBatch(d),r=(k,i)=>doc(d,'establishments',org,k,i);
 b.set(r('quickLimits',uid),{at:serverTimestamp(),booking:id});
 b.set(r('bookingRequests',id),{uid,email:anon?'':uid+'@x.test',name:'T',phone:'5547999999999',professional:'p',service:ids[0],serviceIds:ids,date,time:'10:00',priceCents:1000*ids.length,status:'pending',createdAt:serverTimestamp()});
 b.set(r('bookingLocks','p_'+date),{professional:'p',date,orderedVersion:1,insertIndex:0,slots:[{id,start:600,end:600+30*ids.length}]});
 return b.commit();}
let n=10;
for(const org of ['paid','trial','legacy'])for(const anon of [true,false])for(const k of [1,2,3])
 test(`${org} ${anon?'anon':'conta'} ${k} servico(s)`,()=>assertSucceeds(book(org,['s1','s2','s3'].slice(0,k),(anon?'anon':'cust')+n,anon,future(n++))));

import { assertFails } from '@firebase/rules-unit-testing';
test('indice: preco adulterado em combo bloqueado',async()=>{const d=env.authenticatedContext('cust',{email_verified:true,email:'cust@x.test',firebase:{sign_in_provider:'password'}}).firestore();const date=future(90),id='tamper',b=writeBatch(d),r=(k,i)=>doc(d,'establishments','paid',k,i);b.set(r('quickLimits','cust'),{at:serverTimestamp(),booking:id});b.set(r('bookingRequests',id),{uid:'cust',email:'cust@x.test',name:'T',phone:'5547999999999',professional:'p',service:'s1',serviceIds:['s1','s2'],date,time:'10:00',priceCents:1500,status:'pending',createdAt:serverTimestamp()});b.set(r('bookingLocks','p_'+date),{professional:'p',date,orderedVersion:1,insertIndex:0,slots:[{id,start:600,end:660}]});await assertFails(b.commit());});
test('indice: duracao encurtada em combo bloqueada',async()=>{const d=env.authenticatedContext('cust',{email_verified:true,email:'cust@x.test',firebase:{sign_in_provider:'password'}}).firestore();const date=future(91),id='short',b=writeBatch(d),r=(k,i)=>doc(d,'establishments','paid',k,i);b.set(r('quickLimits','cust'),{at:serverTimestamp(),booking:id});b.set(r('bookingRequests',id),{uid:'cust',email:'cust@x.test',name:'T',phone:'5547999999999',professional:'p',service:'s1',serviceIds:['s1','s2'],date,time:'10:00',priceCents:2000,status:'pending',createdAt:serverTimestamp()});b.set(r('bookingLocks','p_'+date),{professional:'p',date,orderedVersion:1,insertIndex:0,slots:[{id,start:600,end:630}]});await assertFails(b.commit());});
import { getDocs, query, where, collection } from 'firebase/firestore';
const verified=uid=>env.authenticatedContext(uid,{email_verified:true,email:uid+'@x.test',firebase:{sign_in_provider:'password'}}).firestore();
test('90.69 gestor consulta janela da agenda por data',()=>assertSucceeds(getDocs(query(collection(verified('m-paid'),'establishments','paid','bookingRequests'),where('date','>=','2026-01-01')))));
test('90.69 funcionario consulta janela propria por profissional e data',()=>assertSucceeds(getDocs(query(collection(verified('staff'),'establishments','paid','bookingRequests'),where('professional','==','p'),where('date','>=','2026-01-01')))));
test('90.69 funcionario nao consulta janela de toda a unidade',()=>assertFails(getDocs(query(collection(verified('staff'),'establishments','paid','bookingRequests'),where('date','>=','2026-01-01')))));
test('90.69 gestor publica catalogo com indice',()=>assertSucceeds(setDoc(doc(verified('m-paid'),'publicCatalogs','paid'),{name:'paid',brand:{},reward:null,policy:'',professionals:[],services:[],index:{s:{s1:{active:true,priceCents:1000,duration:30,comboParts:[]},s2:{active:true,priceCents:1000,duration:30,comboParts:[]},s3:{active:true,priceCents:1000,duration:30,comboParts:[]}},p:{p:{active:true,serviceIds:['s1','s2','s3']}}}})));
test('90.69 catalogo rejeita indice com campo extra',()=>assertFails(setDoc(doc(verified('m-paid'),'publicCatalogs','paid'),{name:'paid',brand:{},reward:null,policy:'',professionals:[],services:[],index:{s:{},p:{},x:1}})));
test('90.69 terceiro nao publica catalogo de outra unidade',()=>assertFails(setDoc(doc(verified('m-trial'),'publicCatalogs','paid'),{name:'x',brand:{},reward:null,policy:'',professionals:[],services:[]})));
