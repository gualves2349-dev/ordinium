import {readFileSync} from 'node:fs';
const b=readFileSync(process.argv[2]);
const log=b.toString(b[0]===255&&b[1]===254?'utf16le':'utf8').replace(/\x1b\[[0-9;]*m/g,'').replace(/\r/g,'');
let pending=[]; const scenarios=[];
for(const line of log.split('\n')){
 if(/maximum of 1000 expressions|Transaction lock timeout|evaluation error|Property .* is undefined|Function not found error|Null value error/i.test(line))pending.push(line.trim());
 if(/^(?:ok|not ok) \d+ - /.test(line)){if(pending.length)scenarios.push({test:line,expression:pending.filter(x=>x.includes('maximum of 1000 expressions')).length,timeouts:pending.filter(x=>x.includes('Transaction lock timeout')).length,evaluationLines:pending.filter(x=>/evaluation error/i.test(x)).length});pending=[];}
}
console.log(JSON.stringify({note:'Proximidade no TAP, nao prova causal nem altera o checker estrito.',scenarios,unassociated:pending},null,2));
