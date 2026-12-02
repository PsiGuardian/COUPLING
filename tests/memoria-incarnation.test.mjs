import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AevumStore} from '../adapters/hydros/aevum-store.mjs';
import {PerennitasStore} from '../adapters/hydros/perennitas-store.mjs';
import {migratePerennitas} from '../adapters/hydros/immutabilis-migration.mjs';
import {manifest,verifySegment,verifyAnchor,restoreHistorical} from '../adapters/hydros/memoria-archive.mjs';
const genesis={sequence:0,balance:0};
const pins=[{name:'fixture',commit:'a'.repeat(40)}];
const validateCore=c=>Number.isSafeInteger(c?.sequence)&&c.sequence>=0&&c.balance===c.sequence;
const prepareCore=(c,r)=>{if(r.expectedSequence!==c.sequence)throw Error('stale');const sequence=c.sequence+1;return {core:{sequence,balance:sequence},result:{sequence}};};
const api={version:1,validateCore,prepareCore,validate(c){const {history,...core}=c;return validateCore(core)&&history.length===c.sequence;},prepare(c,r){const {history,...core}=c;const n=prepareCore(core,r);return {retry:false,checkpoint:{...n.core,history:[...history,{request:r,result:n.result}]},result:n.result};}};
test('offline migration and verified historical replay, without source changes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'memoria-'));let old,s;
 try{
  old=PerennitasStore.create(join(dir,'old.sqlite'),api,'world',{...genesis,history:[]});
  for(let i=0;i<6;i++)old.transact({id:'tx-'+i,expectedSequence:i});
  const before=old.inspect(),dest=join(dir,'new.sqlite');
  const migration=migratePerennitas({source:old,api,worldKey:'world',genesis,destination:dest});
  assert.equal(migration.sequence,6);assert.deepEqual(old.inspect(),before);
  s=AevumStore.open(dest,api,'world');
  const segments=[[1,3],[4,6]].map(([a,b])=>{const segment=s.exportSegment(a,b);return {segment,manifest:manifest(segment,pins)};});
  const m=segments[0].manifest,mh=verifySegment(segments[0].segment,m);
  assert.equal(verifyAnchor(m,{world:'world',sequence:3,tip:m.tip,manifestHash:mh}),true);
  assert.throws(()=>verifyAnchor(m,{world:'wrong'}),/anchor/);
  const tampered=structuredClone(segments[0].segment);tampered.rows[0].result='{"sequence":99}';
  assert.throws(()=>verifySegment(tampered,m),/integrity/);
  const end=s.inspect();
  for(const target of [0,2,3,5,6])assert.equal(restoreHistorical({api,genesis,segments,world:'world',target,providers:pins}).core.sequence,target);
  assert.throws(()=>restoreHistorical({api,genesis,segments:[segments[1]],world:'world',target:6,providers:pins}),/continuity/);
  assert.deepEqual(s.inspect(),end);
  assert.deepEqual(s.transact({id:'tx-0',expectedSequence:0}),{retry:true,result:{sequence:1}});
 }finally{s?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
});
