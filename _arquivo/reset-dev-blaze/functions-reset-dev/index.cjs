const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {PROJECT,COLLECTIONS,validId,authorize,eligible,fingerprint}=require('./policy.cjs');
const app=initializeApp(), db=getFirestore(app);
const fail=(code,msg)=>{throw new HttpsError(code,msg)};
exports.resetUnitDev05c=onCall({region:'us-central1',enforceAppCheck:true,maxInstances:2,timeoutSeconds:120},async req=>{
 const project=process.env.GCLOUD_PROJECT||process.env.GOOGLE_CLOUD_PROJECT||app.options.projectId;
 if(project!==PROJECT||!req.auth?.uid||req.auth.token.email_verified!==true)fail('permission-denied','Acesso exclusivo do Super Admin DEV.');
 const {id,mode,confirmation,revision}=req.data||{};
 if(!validId(id)||!['preview','execute'].includes(mode))fail('invalid-argument','Solicitação inválida.');
 if(mode==='execute'&&(confirmation!==`RESET ${id}`||typeof revision!=='string'))fail('invalid-argument','Confirmação inválida.');
 const root=db.doc(`establishments/${id}`),sub=db.doc(`platformSubscriptions/${id}`),marker=root.collection('homTools').doc('seed'),admin=db.doc(`platformAdmins/${req.auth.uid}`);
 return db.runTransaction(async tx=>{
  const [a,r,s,m]=await tx.getAll(admin,root,sub,marker);
  if(!authorize(project,req.auth,a.exists))fail('permission-denied','Super Admin não autorizado.');
  if(!eligible(r.exists,s.data(),m.exists))fail('failed-precondition','Inative a unidade e confirme que possui carga fictícia.');
  const collections=await root.listCollections();
  if(collections.some(c=>!COLLECTIONS.includes(c.id)&&c.id!=='members'))fail('failed-precondition','Coleção desconhecida; reset bloqueado.');
  const docs=[];
  const add=async(ref,depth=0)=>{if(depth>2)fail('failed-precondition','Estrutura não suportada.');const snap=await tx.get(ref.limit(201));const listed=await ref.listDocuments();if(listed.length!==snap.size||listed.some(d=>!snap.docs.some(x=>x.id===d.id)))fail('failed-precondition','Documentos órfãos ou alteração concorrente; reset bloqueado.');for(const d of snap.docs){docs.push(d);if(docs.length>200)fail('resource-exhausted','Mais de 200 registros; reset bloqueado.');const nested=await d.ref.listCollections();for(const c of nested){if(ref.id!=='loyaltyStaffAccess'||c.id!=='clients')fail('failed-precondition','Subcoleção desconhecida; reset bloqueado.');await add(c,depth+1);}}};
  for(const c of COLLECTIONS)await add(root.collection(c));
  const catalog=await tx.get(db.doc(`publicCatalogs/${id}`));if(catalog.exists)docs.push(catalog);
  for(const p of docs.filter(d=>d.ref.parent.path===`${root.path}/professionals`)){const uid=p.get('uid');if(uid){if(!validId(uid))fail('failed-precondition','Vínculo inválido.');const link=await tx.get(db.doc(`staffAccess/${uid}/profiles/${id}_${p.id}`));if(link.exists){if(link.get('org')!==id||link.get('professional')!==p.id)fail('failed-precondition','Vínculo divergente.');docs.push(link);}}}
  if(docs.length>200)fail('resource-exhausted','Limite de registros excedido.');
  const rev=fingerprint([r,s,...docs]);const counts={};for(const d of docs){const k=d.ref.path.startsWith(root.path+'/')?d.ref.path.split('/')[2]:d.ref.path.split('/')[0];counts[k]=(counts[k]||0)+1;}
  if(mode==='preview')return {name:r.get('name'),id,count:docs.length,counts,revision:rev};
  if(revision!==rev)fail('failed-precondition','Dados mudaram. Gere nova prévia.');
  const backup=db.collection('devResetBackups05c').doc();
  tx.create(backup,{org:id,adminUid:req.auth.uid,createdAt:FieldValue.serverTimestamp(),count:docs.length,revision:rev});
  for(const [i,d] of [r,s,...docs].entries())tx.create(backup.collection('documents').doc(String(i)),{path:d.ref.path,data:d.data()});
  for(const d of docs)tx.delete(d.ref);
  tx.update(root,{brand:FieldValue.delete()});
  return {id,count:docs.length,backupId:backup.id};
 });
});
