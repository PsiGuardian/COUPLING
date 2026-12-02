import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {AevumStore} from '../adapters/hydros/aevum-store.mjs';
const api={version:1,validateCore:c=>Number.isSafeInteger(c?.sequence)&&c.sequence>=0&&c.balance===c.sequence,prepareCore(c){const sequence=c.sequence+1;return {core:{sequence,balance:sequence},result:{sequence}};}};
for(const phase of ['after-journal','after-head'])test('SIGKILL '+phase+' rolls back journal and head',()=>{
 const dir=mkdtempSync(join(tmpdir(),'aeternitas-')),path=join(dir,'head.sqlite');let s;
 const moduleUrl=new URL('../adapters/hydros/aevum-store.mjs',import.meta.url).href;
 try{
  s=AevumStore.create(path,api,'world',{sequence:0,balance:0});
  s.transact({id:'first',expectedSequence:0});const saved=s.inspect();s.close();s=null;
  const code=`import {AevumStore} from ${JSON.stringify(moduleUrl)};
const phase=process.argv[1],path=process.argv[2];
const api={version:1,validateCore:c=>Number.isSafeInteger(c?.sequence)&&c.sequence>=0&&c.balance===c.sequence,prepareCore(c){const sequence=c.sequence+1;return {core:{sequence,balance:sequence},result:{sequence}};}};
const s=AevumStore.open(path,api,'world',{faultInjection:p=>{if(p===phase)process.kill(process.pid,'SIGKILL');}});
s.transact({id:'second',expectedSequence:1});process.exit(42);`;
  const r=spawnSync(process.execPath,['--input-type=module','-e',code,phase,path],{timeout:15000});
  assert.equal(r.signal,'SIGKILL',String(r.stderr));
  s=AevumStore.open(path,api,'world');assert.deepEqual(s.inspect(),saved);assert.equal(s.audit().sequence,1);
  assert.deepEqual(s.transact({id:'first',expectedSequence:0}),{retry:true,result:{sequence:1}});
  assert.deepEqual(s.transact({id:'second',expectedSequence:1}),{retry:false,result:{sequence:2}});
  assert.deepEqual(s.transact({id:'second',expectedSequence:1}),{retry:true,result:{sequence:2}});
  assert.equal(s.audit().sequence,2);
 }finally{s?.close();rmSync(dir,{recursive:true,force:true});}
});
