// AETAS candidate: validate a transaction receipt, never compute damage or repair.
const CAP=1_000_000, MAX_STOCK=100_000_000;
const ok=(b,m)=>{if(!b)throw Error('AETAS receipt: '+m);};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const sum=a=>a.reduce((s,n)=>s+n,0);
const vector=(v,n,max)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(x=>nat(x)&&x<=max);
const ids=v=>Array.isArray(v)&&v.length>=2&&v.length<=32&&Array.from(v).every(x=>typeof x==='string'&&x.length>0)&&new Set(v).size===v.length;
const bodyKey=x=>typeof x==='string'&&/^(human|animal):[1-9][0-9]*$/.test(x)&&Number.isSafeInteger(Number(x.split(':')[1]));
export function assertAetasReceipt(before,after){
 ok(before?.version===1&&after?.version===1&&nat(before.tick)&&after.tick===before.tick,'version/tick');
 ok(bodyKey(before.organismKey)&&after.organismKey===before.organismKey,'organism identity');
 ok(ids(before.regionIds)&&ids(after.regionIds)&&before.regionIds.length===after.regionIds.length&&before.regionIds.every((id,i)=>id===after.regionIds[i]),'region identity');
 const n=before.regionIds.length;
 ok(vector(before.stocksMicro,n,MAX_STOCK)&&vector(after.stocksMicro,n,MAX_STOCK)&&vector(after.paidMicro,n,MAX_STOCK)&&sum(before.stocksMicro)<=MAX_STOCK,'reserve');
 ok(vector(before.damagePpm,n,CAP)&&vector(after.damagePpm,n,CAP)&&vector(after.addedPpm,n,CAP)&&vector(after.repairedPpm,n,CAP),'damage bounds');
 for(let i=0;i<n;i++){
  const d=before.damagePpm[i],a=after.addedPpm[i],r=after.repairedPpm[i],p=after.paidMicro[i];
  ok(a<=CAP-d&&r<=d+a&&after.damagePpm[i]===d+a-r,'damage balance');
  ok((r===0)===(p===0),'unfunded repair or unused debit');
  ok(p<=before.stocksMicro[i]&&after.stocksMicro[i]===before.stocksMicro[i]-p,'local reserve balance');
 }
 ok(sum(before.stocksMicro)-sum(after.paidMicro)===sum(after.stocksMicro),'global reserve balance');
 return true;
}
