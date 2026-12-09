// 90.14 Spark: all writes are Firestore transactions protected by security rules.
import {getAuth} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,doc,query,where,getDocFromServer,getDocsFromServer,runTransaction,serverTimestamp,setDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const openStates=['pending','confirmed','completed'];
const inactiveStates=['cancelled','no_show'];
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=150&&!v.includes('/');
const asRows=s=>s.docs.map(d=>({id:d.id,...d.data()}));
const isDelivered=r=>!!r&&(!r.state||r.state==='delivered');
const fail=message=>{throw Error(message)};
// A missing or cancelled booking releases a reservation; a completed booking does not.
export function buildRewardRows(goals,records,count,bookings,bookingId='',closed=new Set()){
 const old=new Map(records.map(r=>[r.goal,r]));
 const milestones=new Map(goals.map(m=>[m.goal,m]));
 for(const r of records)if(!milestones.has(r.goal)&&r.name)milestones.set(r.goal,{goal:r.goal,name:r.name});
 const b=bookings.get(bookingId),eligible=Math.max(0,count-(b?.status==='completed'?1:0));
 return [...milestones.values()].sort((a,b)=>a.goal-b.goal).map(m=>{
  const r=old.get(m.goal),prior=bookings.get(r?.bookingId),released=closed.has(r?.bookingId)||(prior&&inactiveStates.includes(prior.status));
  const delivered=isDelivered(r),reserved=r?.state==='reserved'&&!released;
  return {goal:m.goal,name:r?.name||m.name,state:delivered?'delivered':reserved?'reserved':eligible>=m.goal?'available':'locked',bookingId:reserved||delivered?r?.bookingId||'':'',origin:r?.origin||'',date:r?.date||'',time:r?.time||'',at:r?.redeemedAt?.toMillis?.()||0,requested:r?.requestedAt?.toMillis?.()||0};
 });
}
export function loyaltyApi(app){
 const db=getFirestore(app),auth=getAuth(app),ref=(org,c,id)=>doc(db,'establishments',org,c,id),col=(org,c)=>collection(db,'establishments',org,c),accessRef=(org,staff,uid)=>doc(db,'establishments',org,'loyaltyStaffAccess',staff,'clients',uid);
 const known=new Set(),syncing=new Map(),accessing=new Map();
 const actor=()=>auth.currentUser?.uid||fail('Entre na sua conta.');
 async function ensureAccess(org,b){
  const a=actor(),key=org+'|'+a+'|'+b.uid+'|'+b.professional;
  if(accessing.has(key))return accessing.get(key);
  const task=(async()=>{const path=accessRef(org,a,b.uid),s=await getDocFromServer(path);if(s.data()?.professional!==b.professional)await setDoc(path,{professional:b.professional,bookingId:b.id});})();
  accessing.set(key,task);try{await task;}catch(e){accessing.delete(key);throw e;}
 }
 // Existing completed appointments are immutable. Manager imports the initial verified balance once.
 // Each subsequent completion is required by rules to increment it in the same transaction.
 async function syncLegacy(org,rows){
  const a=actor(),key=org+'|'+a;if(syncing.has(key))return syncing.get(key);
  const task=(async()=>{const uids=[...new Set(rows.filter(b=>b.status==='completed'&&validId(b.uid)).map(b=>b.uid))].filter(uid=>!known.has(key+'|'+uid));
   if(!uids.length)return;
   for(let i=0;i<uids.length;i+=4)await Promise.all(uids.slice(i,i+4).map(async uid=>{
    const path=ref(org,'loyaltyPoints9014',uid);
    await runTransaction(db,async tx=>{const old=(await tx.get(path)).data();if(old?.initialized===true)return;const history=await getDocsFromServer(query(col(org,'bookingRequests'),where('uid','==',uid)));const count=history.docs.filter(d=>d.data().status==='completed').length;if(count<(old?.count||0))fail('Histórico de pontos inconsistente.');tx.set(path,{count,initialized:true,lastBooking:'',updatedAt:serverTimestamp()});});
    known.add(key+'|'+uid);
   }));
  })();syncing.set(key,task);try{await task;}finally{syncing.delete(key);}
 }
 async function list(org,{bookingId='',staff=false,manager=false}={}){
  let b=null,uid=actor();
  if(bookingId){const s=await getDocFromServer(ref(org,'bookingRequests',bookingId));if(!s.exists())fail('Atendimento não encontrado.');b={id:s.id,...s.data()};uid=b.uid;if(staff&&!manager)await ensureAccess(org,b);}
  const [goals,points]=await Promise.all([getDocsFromServer(col(org,'milestones')),getDocFromServer(ref(org,'loyaltyPoints9014',uid))]);
  const gs=asRows(goals);let records,bookings=new Map(),closed=new Set(),actualCount=points.data()?.count||0;
  if(staff&&!manager){
   // Per-customer access is authorized by a real appointment assigned to this professional.
   records=(await Promise.all(gs.map(m=>getDocFromServer(ref(org,'milestoneRedemptions',uid+'_'+m.goal))))).filter(s=>s.exists()).map(s=>s.data());
   if(b)bookings.set(b.id,b);
   await Promise.all(records.filter(r=>r.state==='reserved'&&r.bookingId&&r.bookingId!==b?.id).map(async r=>{if((await getDocFromServer(ref(org,'loyaltyClosed9014',r.bookingId))).exists())closed.add(r.bookingId);}));
  }else{
   const [red,hist]=await Promise.all([getDocsFromServer(query(col(org,'milestoneRedemptions'),where('uid','==',uid))),getDocsFromServer(query(col(org,'bookingRequests'),where('uid','==',uid)))]);
   records=asRows(red);bookings=new Map(asRows(hist).map(x=>[x.id,x]));actualCount=[...bookings.values()].filter(x=>x.status==='completed').length;
   for(const r of records)if(r.state==='reserved'&&!bookings.has(r.bookingId))closed.add(r.bookingId);
  }
  const count=points.data()?.count||0;
  return {rows:buildRewardRows(gs,records,count,bookings,bookingId,closed),count,actualCount,initialized:points.data()?.initialized===true,uid,goals:gs.map(m=>m.goal),priorBookings:[...new Set(records.filter(r=>r.state==='reserved'&&r.bookingId).map(r=>r.bookingId))]};
 }
 async function managerIndex(org,bookings){
  const [goals,points,records]=await Promise.all([getDocsFromServer(col(org,'milestones')),getDocsFromServer(col(org,'loyaltyPoints9014')),getDocsFromServer(col(org,'milestoneRedemptions'))]);
  const gs=asRows(goals),pm=new Map(points.docs.map(d=>[d.id,d.data().count||0])),rm=new Map(),bm=new Map(bookings.map(b=>[b.id,b]));
  for(const r of asRows(records)){if(!rm.has(r.uid))rm.set(r.uid,[]);rm.get(r.uid).push(r);}
  return b=>{const rs=rm.get(b.uid)||[],closed=new Set(rs.filter(r=>r.state==='reserved'&&!bm.has(r.bookingId)).map(r=>r.bookingId));return buildRewardRows(gs,rs,pm.get(b.uid)||0,bm,b.id,closed);};
 }
 async function mutate(org,action,{bookingId,goal,staff=false,manager=false}){
  const a=actor();if(!validId(bookingId)||!Number.isInteger(goal)||goal<1||goal>10000)fail('Recompensa inválida.');
  const bp=ref(org,'bookingRequests',bookingId);
  if(staff&&!manager){const s=await getDocFromServer(bp);if(!s.exists())fail('Atendimento não encontrado.');await ensureAccess(org,{id:s.id,...s.data()});}
  return runTransaction(db,async tx=>{
   const b=(await tx.get(bp)).data();if(!b||!validId(b.uid))fail('Atendimento não encontrado.');
   const target=ref(org,'milestoneRedemptions',b.uid+'_'+goal),prior=(await tx.get(target)).data();
   if(isDelivered(prior))fail('Este prêmio já foi entregue.');
   if(action==='release'){
    if(prior?.state!=='reserved'||prior.bookingId!==bookingId)fail('Não existe reserva neste atendimento.');
    tx.update(target,{state:'released',releasedAt:serverTimestamp(),releasedBy:a});return {state:'released'};
   }
   const [ms,ps]=await Promise.all([tx.get(ref(org,'milestones',String(goal))),tx.get(ref(org,'loyaltyPoints9014',b.uid))]);
   if(!ms.exists())fail('Recompensa não encontrada.');
   if((ps.data()?.count||0)-(b.status==='completed'?1:0)<goal)fail('Pontuação insuficiente antes deste atendimento.');
   const same=prior?.state==='reserved'&&prior.bookingId===bookingId;
   if(prior?.state==='reserved'&&!same){
    let previousClosed=false;
    const marker=await tx.get(ref(org,'loyaltyClosed9014',prior.bookingId));previousClosed=marker.exists();
    if(!previousClosed&&(!staff||manager)){const p=await tx.get(ref(org,'bookingRequests',prior.bookingId));previousClosed=!p.exists()||inactiveStates.includes(p.data()?.status);}
    if(!previousClosed)fail('Prêmio reservado em outro atendimento.');
   }
   if(action==='reserve'){
    if(b.uid!==a||!['pending','confirmed'].includes(b.status))fail('Somente o cliente pode solicitar em atendimento aberto.');
    if(same)return {state:'reserved'};
   }else if(action==='deliver'){
    if(!['confirmed','completed'].includes(b.status)||(!same&&b.date!==day()))fail('Registre a entrega presencial no atendimento de hoje ou confirme uma recompensa já reservada.');
   }else fail('Ação inválida.');
   const base={uid:b.uid,goal,name:same?prior.name:ms.data().name,bookingId,date:b.date,time:b.time,professional:b.professional,origin:same?prior.origin:action==='reserve'?'online':'presencial',requestedAt:same?prior.requestedAt:serverTimestamp()};
   tx.set(target,action==='reserve'?{...base,state:'reserved'}:{...base,state:'delivered',redeemedAt:serverTimestamp(),redeemedBy:a});return {state:action==='reserve'?'reserved':'delivered'};
  });
 }
 return async (org,action,extra={})=>{
  if(!validId(org))fail('Unidade inválida.');
  if(action==='sync')return syncLegacy(org,extra.rows);
  if(action==='index')return managerIndex(org,extra.rows);
  if(action==='access'){const s=await getDocFromServer(ref(org,'bookingRequests',extra.bookingId));if(!s.exists())fail('Atendimento não encontrado.');return ensureAccess(org,{id:s.id,...s.data()});}
  if(action==='list')return list(org,extra);
  if(action==='watch'){const {uid,goals,priorBookings,onChange}=extra;const paths=[ref(org,'loyaltyPoints9014',uid),...goals.map(g=>ref(org,'milestoneRedemptions',uid+'_'+g)),...priorBookings.map(id=>ref(org,'loyaltyClosed9014',id))];let timer;const stops=paths.map(path=>onSnapshot(path,{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;clearTimeout(timer);timer=setTimeout(onChange,120);},e=>console.warn('Monitoramento de recompensa',e)));return ()=>{clearTimeout(timer);for(const stop of stops)stop();};}
  return mutate(org,action,extra);
 };
}
const make=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
function askRewards(rows){
 if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return Promise.resolve(confirm('Você possui '+rows.map(x=>x.name).join(', ')+' para ESTE atendimento. OK: solicitar; Cancelar: guardar para outra visita.'));
 return new Promise(resolve=>{const d=make('dialog');d.style.cssText='width:min(90vw,440px);background:#1b2027;color:#eee;border:1px solid #c9a45c;border-radius:14px;padding:20px;';const h=make('h3','Sua recompensa está disponível!');h.style.color='#dfbc72';const p=make('p','Você tem '+(rows.length===1?'um prêmio':'prêmios')+' disponível(is) para este agendamento: '+rows.map(r=>r.name).join(', ')+'. Deseja solicitar agora ou guardar para outra visita?');const yes=make('button',rows.length===1?'Solicitar meu prêmio neste atendimento':'Solicitar todos os prêmios neste atendimento'),no=make('button','Deixar para outra visita');yes.type=no.type='button';yes.style.cssText='width:100%;margin:8px 0;background:#dfbc72;color:#171717;padding:12px;border-radius:8px';no.style.cssText='width:100%;background:transparent;color:#eee;border:1px solid #777;padding:12px;border-radius:8px';const finish=value=>{d.close();d.remove();resolve(value);};yes.onclick=()=>finish(true);no.onclick=()=>finish(false);d.addEventListener('cancel',e=>{e.preventDefault();finish(false);});d.append(h,p,yes,no);document.body.append(d);d.showModal();});
}
export function claimPanel(anchor,api,org){
 const box=make('section');box.style.cssText='border:1px solid #c9a45c;border-radius:12px;padding:12px;margin:12px 0;background:#242016;';anchor.after(box);let rows=[],checks=[],loaded=false;
 const ready=(async()=>{box.textContent='Consultando recompensas de fidelidade…';try{const result=await api(org,'list');rows=result.rows.filter(r=>r.state==='available');box.replaceChildren();loaded=true;if(!rows.length){if(result.rows.some(r=>r.state==='locked'&&r.goal<=result.actualCount)){box.textContent='Você conquistou uma recompensa. A sincronização inicial de pontos pelo gestor ainda está pendente; solicite ao profissional se necessário.';}else box.hidden=true;return;}const title=make('strong','🎁 Sua recompensa está disponível!');title.style.color='#dfbc72';box.append(title,make('p','Retire seu prêmio no atendimento que está agendando agora. Não é necessário esperar outra visita.'));for(const r of rows){const l=make('label');l.style.cssText='display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #a68b53;border-radius:8px;margin:8px 0;cursor:pointer';const c=document.createElement('input');c.type='checkbox';c.style.cssText='width:auto;accent-color:#4ade80;flex:none';const text=make('span');text.append(make('strong',r.name),make('small',' · '+r.goal+' pontos'),make('p','Quero resgatar meu prêmio neste atendimento'));text.lastChild.style.margin='4px 0 0';l.append(c,text);c.onchange=()=>{l.style.borderColor=c.checked?'#4ade80':'#a68b53';l.style.color=c.checked?'#4ade80':'';l.style.background=c.checked?'#14291c':'';};checks.push({c,r});box.append(l);}}catch(e){console.warn('Fidelidade',e);box.textContent='Não foi possível consultar recompensas. Você pode agendar normalmente e solicitar pessoalmente.';}})();
 return {box,async choose(){await ready;if(!loaded)return [];if(checks.length&&!checks.some(x=>x.c.checked)&&await askRewards(rows))for(const x of checks){x.c.checked=true;x.c.onchange();}return checks.filter(x=>x.c.checked).map(x=>x.r.goal);}};
}
export async function reserveSelected(api,org,bookingId,goals){const failed=[];for(const goal of goals)try{await api(org,'reserve',{bookingId,goal});}catch(e){console.warn('Reserva de recompensa',e);failed.push(goal);}return failed;}
export function rewardText(r){if(!r)return '';const source=r.origin==='online'?'Reivindicado via agendamento online':r.origin==='presencial'?'Reivindicado pessoalmente':'';const booked=[r.date?.split('-').reverse().join('/'),r.time].filter(Boolean).join(' às ');const when=r.at?new Date(r.at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';return r.state==='delivered'?'✓ Prêmio entregue'+(source?' · '+source:'')+(when?' · Entrega: '+when:'')+(booked?' · Atendimento: '+booked:''):r.state==='reserved'?'Solicitado online · aguardando entrega'+(booked?' · '+booked:''):r.state==='available'?'Disponível para resgate':'';}
// Unsubscribe when a calendar view is replaced or the role/session changes.
export function disposeStaffRewards(root){if(!root)return;for(const node of root.querySelectorAll('[data-loyalty-watch]'))node.loyaltyDispose9014?.();}
// Embed within booking info, not the inline action toolbar. Never render generic empty buttons.
export function staffRewards(anchor,api,org,b,{manager=false,initialRows=null}={}){
 if(!b.uid||!openStates.includes(b.status))return;
 const wrap=make('div');wrap.style.cssText='display:none;margin:8px 0 0;max-width:100%;min-width:0;';anchor.append(wrap);let busy=false,expanded=false,disposed=false,watchStop=null,watchKey='',loading=false,queued=false;
 if(!manager){anchor.dataset.loyaltyWatch='1';anchor.loyaltyDispose9014=()=>{disposed=true;watchStop?.();};}
 function relevant(rows){return rows.filter(r=>(r.bookingId===b.id&&['reserved','delivered'].includes(r.state))||(r.state==='available'&&b.date===day()&&['confirmed','completed'].includes(b.status)));}
 const params={bookingId:b.id,staff:true,manager};
 function paint(rows){
  if(disposed)return;
  const rs=relevant(rows);wrap.replaceChildren();wrap.style.display=rs.length?'block':'none';if(!rs.length)return;
  for(const r of rs){const badge=make('div');badge.style.cssText='font-size:13px;line-height:1.4;margin:4px 0;overflow-wrap:anywhere;color:'+(r.state==='delivered'?'#83db9a':'#dfbc72');badge.textContent=(r.state==='delivered'?'✓ Entregue':r.state==='reserved'?'🎁 Solicitado online':'🎁 Prêmio disponível')+' · '+r.name;wrap.append(badge);if(r.state==='delivered'){const detail=make('small',rewardText(r).replace(/^✓ Prêmio entregue(?: · )?/,''));detail.style.cssText='display:block;color:#aeb5bf;font-size:12px;line-height:1.4;margin:0 0 5px;overflow-wrap:anywhere';if(detail.textContent)wrap.append(detail);}}
  const actionable=rs.filter(r=>r.state==='reserved'||r.state==='available');if(!actionable.length)return;
  if(b.status==='pending')return;
  const toggle=make('button',expanded?'Fechar recompensas':'Gerenciar recompensa'+(actionable.length>1?'s':''));toggle.type='button';toggle.className='secondary';toggle.style.cssText='width:auto;max-width:100%;margin:4px 0;padding:6px 10px;font-size:13px;white-space:normal';toggle.onclick=()=>{expanded=!expanded;paint(rows);};wrap.append(toggle);
  if(!expanded)return;
  for(const r of actionable){const row=make('div');row.style.cssText='padding:10px;margin-top:6px;border:1px solid #464039;border-radius:8px;';row.append(make('strong',r.name),make('p',rewardText(r)));const actions=make('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
   const add=(label,action,message)=>{const button=make('button',label);button.type='button';button.style.cssText='width:auto;max-width:100%;margin:0;white-space:normal;padding:8px';if(action==='deliver')button.style.cssText+=';background:#166534;color:#fff;border-color:#166534';button.onclick=async()=>{if(busy||!confirm(message))return;busy=true;for(const el of wrap.querySelectorAll('button'))el.disabled=true;try{await api(org,action,{...params,goal:r.goal});const fresh=await api(org,'list',params);paint(fresh.rows);}catch(e){alert(e.message||'Não foi possível atualizar a recompensa.');try{paint((await api(org,'list',params)).rows);}catch(err){console.warn(err);}}finally{busy=false;for(const el of wrap.querySelectorAll('button'))el.disabled=false;if(queued&&!disposed){queued=false;refresh();}}};actions.append(button);};
   if((r.state==='reserved'||b.date===day())&&['confirmed','completed'].includes(b.status))add(r.state==='reserved'?'Confirmar entrega do prêmio':'Registrar resgate presencial e entrega','deliver','Confirma que '+r.name+' já foi efetivamente entregue ao cliente?'+(b.date>day()?' Atenção: o atendimento está agendado para uma data futura.':''));
   if(r.state==='reserved')add('Liberar prêmio não entregue','release','Liberar '+r.name+' para outra visita?');
   row.append(actions);wrap.append(row);
  }
 }
 async function refresh(){if(disposed)return;if(busy||loading){queued=true;return;}loading=true;try{const data=await api(org,'list',params);if(disposed)return;paint(data.rows);if(!manager){const key=JSON.stringify([data.uid,data.goals,data.priorBookings]);if(key!==watchKey){watchStop?.();watchKey=key;const stop=await api(org,'watch',{uid:data.uid,goals:data.goals,priorBookings:data.priorBookings,onChange:refresh});if(disposed)stop();else watchStop=stop;}}}catch(e){console.warn('Recompensas do atendimento',e);}finally{loading=false;if(queued&&!disposed&&!busy){queued=false;refresh();}}}
 if(initialRows!==null)paint(initialRows);else refresh();
}
