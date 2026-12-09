export function nationalPhone(value){let d=String(value??'').replace(/\D/g,'');if(d.startsWith('55')&&d.length>=12)d=d.slice(2);return d;}
export function canonicalPhone(value){const d=nationalPhone(value);return /^\d{10,11}$/.test(d)?'+55'+d:'';}
export function maskPhone(value){const d=nationalPhone(value).slice(0,11);if(!d)return '';if(d.length<=2)return '('+d;const n=d.slice(2),cut=n.length>8?5:4;return '('+d.slice(0,2)+') '+n.slice(0,cut)+(n.length>cut?'-'+n.slice(cut):'');}
export function matchingHistory(rows,number){return Array.isArray(rows)&&!!canonicalPhone(number)&&rows.every(r=>canonicalPhone(r.phone)===canonicalPhone(number));}
