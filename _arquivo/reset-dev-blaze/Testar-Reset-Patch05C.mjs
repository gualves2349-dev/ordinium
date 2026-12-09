import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),p=require('./functions-reset-dev/policy.cjs');
const auth={uid:'admin',token:{email_verified:true}};
assert(p.authorize(p.PROJECT,auth,true));assert(!p.authorize('ordinium-prod',auth,true));assert(!p.authorize(p.PROJECT,auth,false));assert(!p.authorize(p.PROJECT,{uid:'a',token:{}},true));assert(!p.authorize(p.PROJECT,null,true));
assert(p.eligible(true,{status:'inactive'},true));assert(!p.eligible(true,{status:'active'},true));assert(!p.eligible(true,{status:'inactive'},false));assert(!p.eligible(false,{status:'inactive'},true));assert(!p.validId('../other'));assert(!p.COLLECTIONS.includes('members'));
const d={ref:{path:'a/b'},updateTime:{seconds:1,nanoseconds:0}};assert.notEqual(p.fingerprint([d]),p.fingerprint([{...d,updateTime:{seconds:2,nanoseconds:0}}]));console.log('Patch05C: 12 verificações de política local OK; integração Firebase não executada.');
