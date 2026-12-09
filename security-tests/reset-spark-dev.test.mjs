import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,collection,deleteDoc,updateDoc,deleteField,writeBatch} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
if(!/^127\.0\.0\.1:8181$/.test(process.env.FIRESTORE_EMULATOR_HOST||''))throw Error('Emulador local obrigatório');
const id='d3R1UPrg6pcZNmaAoAIwiqeFzeE2';
test('Reset Spark: autorização, isolamento e lote atômico',async()=>{
 const e=await initializeTestEnvironment({projectId:'demo-ordinium-reset',firestore:{rules:readFileSync(new URL('../firestore.reset-spark-dev.rules',import.meta.url),'utf8')}});
 try{await e.clearFirestore();await e.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'platformAdmins','admin'),{});for(const org of [id,'other','unseeded']){await setDoc(doc(d,'establishments',org),{name:'Demo',ownerUid:'manager',brand:{address:'Demo'}});await setDoc(doc(d,'platformSubscriptions',org),{status:'inactive'});if(org!=='unseeded')await setDoc(doc(d,'establishments',org,'homTools','seed'),{completedAt:new Date()});await setDoc(doc(d,'establishments',org,'services','s'),{name:'Demo'});await setDoc(doc(d,'establishments',org,'members','manager'),{uid:'manager'});await setDoc(doc(d,'publicCatalogs',org),{name:'Demo'});}});
 const ctx=(uid,verified=true)=>e.authenticatedContext(uid,{email_verified:verified,firebase:{sign_in_provider:'password'}}).firestore();const a=ctx('admin'),m=ctx('manager'),u=ctx('admin',false);const svc=(d,org=id)=>doc(d,'establishments',org,'services','s');
 await assertFails(deleteDoc(svc(m)));await assertFails(deleteDoc(svc(u)));await assertSucceeds(getDoc(svc(a,'other')));await assertFails(deleteDoc(svc(a,'unseeded')));await assertFails(getDoc(svc(a,'unseeded')));await assertFails(deleteDoc(doc(a,'establishments',id,'members','manager')));await assertFails(updateDoc(doc(a,'establishments',id),{ownerUid:'attacker'}));await assertFails(setDoc(svc(a),{name:'injected'}));
 await assertSucceeds(getDocs(collection(a,'establishments',id,'services')));
 await e.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'platformSubscriptions',id),{status:'active'}));await assertFails(deleteDoc(svc(a)));await e.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'platformSubscriptions',id),{status:'inactive'}));
 const b=writeBatch(a);b.delete(svc(a));b.delete(doc(a,'establishments',id,'homTools','seed'));b.delete(doc(a,'publicCatalogs',id));b.update(doc(a,'establishments',id),{brand:deleteField()});await assertSucceeds(b.commit());
 await e.withSecurityRulesDisabled(async c=>{const d=c.firestore();if((await getDoc(svc(d))).exists()||!(await getDoc(svc(d,'other'))).exists()||!(await getDoc(doc(d,'establishments',id,'members','manager'))).exists()||(await getDoc(doc(d,'establishments',id))).data().ownerUid!=='manager')throw Error('Integridade violada');});await assertFails(deleteDoc(svc(a)));await assertSucceeds(deleteDoc(svc(a,'other')));
 }finally{await e.cleanup();}
});
