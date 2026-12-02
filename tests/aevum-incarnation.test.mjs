import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AevumStore} from '../adapters/hydros/aevum-store.mjs';
const api={version:1,validateCore:c=>Number.isSafeInteger(c?.sequence)&&c.sequence>=0&&c.balance===c.sequence,prepareCore(c,r){if(r.action!=='credit')throw Error('refused');return {core:{sequence:c.sequence+1,balance:c.balance+1},result:{sequence:c.sequence+1}};}};
test('AEVUM durable retries and endurance with synthetic detached core',()=>{
 const dir=mkdtempSync(join(tmpdir(),'aevum-')),path=join(dir,'head.sqlite');let s;
 const count=Number(process.env.AEVUM_COUNT??4096);
 assert.ok([1024,4096,65536].includes(count));
 try{
  s=AevumStore.create(path,api,'world',{sequence:0,balance:0});
  const first={id:'tx-0',expectedSequence:0,action:'credit'};
  for(let i=0;i<count;i++)assert.equal(s.transact({id:'tx-'+i,expectedSequence:i,action:'credit'}).retry,false);
  const saved=s.inspect();assert.equal(saved.core.sequence,count);assert.equal(s.audit().sequence,count);
  assert.throws(()=>s.transact({...first,action:'debit'}),/conflict/);
  assert.throws(()=>s.transact({id:'new',expectedSequence:0,action:'credit'}),/stale/);
  assert.throws(()=>s.transact({id:'refused',expectedSequence:count,action:'debit'}),/refused/);
  assert.deepEqual(s.inspect(),saved);
  s.close();s=null;s=AevumStore.open(path,api,'world');
  assert.deepEqual(s.transact(first),{retry:true,result:{sequence:1}});assert.deepEqual(s.inspect(),saved);
 }finally{s?.close();rmSync(dir,{recursive:true,force:true});}
});
