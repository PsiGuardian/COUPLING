import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {AevumStore} from '../adapters/hydros/aevum-store.mjs';
import {manifest} from '../adapters/hydros/memoria-archive.mjs';
import {checkpointManifest,restoreFromCheckpoint} from '../adapters/hydros/resurrectio-checkpoint.mjs';
const pins=[{name:'fixture',commit:'a'.repeat(40)}];
const api={version:1,validateCore:c=>Number.isSafeInteger(c?.sequence)&&c.sequence>=0&&c.balance===c.sequence,prepareCore(c){const sequence=c.sequence+1;return {core:{sequence,balance:sequence},result:{sequence}};}};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
test('intermediate checkpoint, anchored manifest, suffix replay and tampering',()=>{
 const dir=mkdtempSync(join(tmpdir(),'resurrectio-'));let s;
 try{
  s=AevumStore.create(join(dir,'head.sqlite'),api,'world',{sequence:0,balance:0});
  for(let i=0;i<4;i++)s.transact({id:'tx-'+i,expectedSequence:i});
  const snapshot=s.exportCheckpoint(),m=checkpointManifest(snapshot,pins),anchor={world:'world',sequence:4,manifestHash:hash(m)};
  for(let i=4;i<8;i++)s.transact({id:'tx-'+i,expectedSequence:i});
  const segment=s.exportSegment(5,8),segments=[{segment,manifest:manifest(segment,pins)}];
  const options={api,snapshot,providers:pins,anchor,segments,target:7};
  assert.deepEqual(restoreFromCheckpoint(options).core,{sequence:7,balance:7});
  assert.deepEqual(restoreFromCheckpoint({...options,target:4}).core,snapshot.core);
  assert.throws(()=>restoreFromCheckpoint({...options,target:9}),/target unavailable/);
  assert.throws(()=>restoreFromCheckpoint({...options,anchor:{...anchor,manifestHash:'0'.repeat(64)}}),/anchor/);
  const bad=structuredClone(snapshot);bad.core.balance=99;
  assert.throws(()=>restoreFromCheckpoint({...options,snapshot:bad}),/integrity/);
  assert.equal(s.inspect().core.sequence,8);
 }finally{s?.close();rmSync(dir,{recursive:true,force:true});}
});
test('SIGKILL before commit and after commit preserves head and idempotence',()=>{
 const dir=mkdtempSync(join(tmpdir(),'resurrectio-kill-')),path=join(dir,'head.sqlite');let s;
 const moduleUrl=new URL('../adapters/hydros/aevum-store.mjs',import.meta.url).href;
 try{
  s=AevumStore.create(path,api,'world',{sequence:0,balance:0});s.close();s=null;
  for(const phase of ['before','after']){
   const code=`import {AevumStore} from ${JSON.stringify(moduleUrl)};
const phase=process.argv[1],path=process.argv[2];
const api={version:1,validateCore:c=>Number.isSafeInteger(c?.sequence)&&c.sequence>=0&&c.balance===c.sequence,prepareCore(c){if(phase==='before')process.kill(process.pid,'SIGKILL');const sequence=c.sequence+1;return {core:{sequence,balance:sequence},result:{sequence}};}};
const s=AevumStore.open(path,api,'world');s.transact({id:'tx',expectedSequence:0});process.kill(process.pid,'SIGKILL');`;
   const r=spawnSync(process.execPath,['--input-type=module','-e',code,phase,path],{timeout:15000});
   assert.equal(r.signal,'SIGKILL',String(r.stderr));
   s=AevumStore.open(path,api,'world');assert.equal(s.audit().sequence,phase==='before'?0:1);
   if(phase==='after')assert.deepEqual(s.transact({id:'tx',expectedSequence:0}),{retry:true,result:{sequence:1}});
   s.close();s=null;
  }
 }finally{s?.close();rmSync(dir,{recursive:true,force:true});}
});
