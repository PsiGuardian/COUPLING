// Native material-bond adapter. The provider owns the constitutive law, never ZETA.
import {canonicalIntent} from '../../src/intent-ledger.mjs';
import {persistentRef} from '../../src/contractus-registry.mjs';
const check=b=>{if(!b)throw Error('TRANSACTIO bond adapter');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const positive=x=>Number.isFinite(x)&&x>0;
export function bondProvider({provider,world,currentTick,actorBinding,law}){
 check(typeof world?.nativeState==='function'&&typeof world.step==='function'&&typeof currentTick==='function'&&typeof actorBinding==='function');
 persistentRef(provider,'body','probe');check(law&&['dryFactor','peakFactor','wetFactor','peakSaturation'].every(k=>Number.isFinite(law[k])));
 const model=Object.fromEntries(['dryFactor','peakFactor','wetFactor','peakSaturation'].map(k=>[k,law[k]])),offer={capability:'material.bond',contractVersion:'1.0.0',unit:'link',frame:'world'};
 const exists=(s,key)=>s.mechanics.bodies.some(b=>b.id===key);
 function parse(raw){
  const i=canonicalIntent(raw),p=i.parameters,tick=currentTick();
  check(nat(tick)&&tick>=i.tick&&i.target.provider===provider&&i.target.kind==='body'&&JSON.stringify(i.capability)===JSON.stringify(offer)&&p&&nat(p.expectedRevision)&&positive(p.areaM2)&&positive(p.thicknessM)&&Object.keys(p).every(k=>['expectedRevision','otherBody','materialSlot','linkId','areaM2','thicknessM'].includes(k)));
  for(const k of ['otherBody','materialSlot','linkId'])persistentRef(provider,'body',p[k]);
  const actor=actorBinding(i.actor);
  const command={id:i.id,kind:'bond',expectedRevision:p.expectedRevision,actor,a:i.target.key,b:p.otherBody,linkId:p.linkId,materialSlot:p.materialSlot,areaM2:p.areaM2,thicknessM:p.thicknessM,law:structuredClone(model)};
  return {i,tick,p,actor,command};
 }
 const confirmed=(i,tick,receipt)=>({intentId:i.id,provider,tick,status:'confirmed',receiptId:i.id,data:{nativeReceipt:receipt}});
 return {offer,resolve(r){check(r.provider===provider&&r.kind==='body');return exists(world.nativeState(),r.key)?persistentRef(provider,'body',r.key):null;},
  execute(raw){const {i,tick,p,actor,command}=parse(raw),s=world.nativeState(),refused=reason=>({intentId:i.id,provider,tick,status:'refused',reason});
   if(tick!==i.tick)return refused('stale-tick');if(p.expectedRevision!==s.revision)return refused('revision-conflict');
   if(i.target.generation!==0||!exists(s,i.target.key)||!exists(s,p.otherBody)||!s.matter.slots.some(x=>x.id===p.materialSlot))return refused('stale-reference');
   if(typeof actor!=='string'||!s.matter.actors.some(x=>x.id===actor))return refused('actor-binding');
   const r=world.step(command);check(r.status==='committed'&&r.receipt?.id===i.id&&r.receipt.kind==='bond'&&r.receipt.revision===s.revision+1);return confirmed(i,tick,r.receipt);
  },
  reconcile(raw){const {i,tick,actor,command}=parse(raw);check(i.target.generation===0&&typeof actor==='string');const row=world.nativeState().journal.find(r=>r.id===i.id);if(!row)return null;
   check(row.command===JSON.stringify(command)&&row.receipt?.id===i.id&&row.receipt.kind==='bond'&&row.receipt.revision===command.expectedRevision+1);return confirmed(i,tick,row.receipt);
  }
 };
}
