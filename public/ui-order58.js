const collator = new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
export const byName58=(a,b)=>collator.compare(String(a?.name??''),String(b?.name??''))||collator.compare(String(a?.id??''),String(b?.id??''));
export function byCategory58(a,b){const key=x=>String(x||'Sem categoria').trim()||'Sem categoria';a=key(a);b=key(b);return Number(a==='Sem categoria')-Number(b==='Sem categoria')||collator.compare(a,b);}
export function orderedCatalog58(cat){return {...cat,professionals:[...(cat.professionals||[])].sort(byName58),services:[...(cat.services||[])].sort((a,b)=>byCategory58(a.category,b.category)||byName58(a,b))};}
export function closeEditor58(form){const editor=form?.closest('details');if(editor)editor.open=false;}
