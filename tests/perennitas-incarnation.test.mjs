import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PerennitasStore} from '../adapters/hydros/perennitas-store.mjs';
const api={version:1,validate:c=>c?.version===1&&Number.isSafeInteger(c.sequence)&&c.sequence>=0&&c.history?.length===c.sequence,prepare(c,r){
 const old=c.history.find(x=>x.id===r.id);
 if(old){if(old.expectedSequence!==r.expectedSequence||old.amount!==r.amount)throw Error('conflict');return {retry:true,checkpoint:c,result:old.result};}
 if(r.expectedSequence!==c.sequence)throw Error('stale');
 if(r.amount<0)throw Error('refused');
 const result={sequence:c.sequence+1};
 return {retry:false,checkpoint:{version:1,sequence:result.sequence,history:[...c.history,{...r,result}]},result};
}};
test('durable envelope, retry, stale rejection, wrong world and rollback',()=>{
 const dir=mkdtempSync(join(tmpdir(),'perennitas-')),path=join(dir,'head.sqlite');let s;
 try{
  s=PerennitasStore.create(path,api,'world-1',{version:1,sequence:0,history:[]});
  const initial=s.inspect(),r={id:'a',expectedSequence:0,amount:1};
  assert.throws(()=>s.transact({...r,amount:-1}),/refused/);assert.deepEqual(s.inspect(),initial);
  const out=s.transact(r),saved=s.inspect();assert.equal(out.retry,false);assert.equal(saved.checkpoint.sequence,1);
  assert.throws(()=>s.transact({...r,amount:2}),/conflict/);
  assert.throws(()=>s.transact({...r,id:'b'}),/stale/);assert.deepEqual(s.inspect(),saved);
  s.close();s=null;assert.throws(()=>PerennitasStore.open(path,api,'world-2'),/store identity/);
  s=PerennitasStore.open(path,api,'world-1');assert.deepEqual(s.inspect(),saved);
  assert.deepEqual(s.transact(r),{retry:true,result:out.result});assert.deepEqual(s.inspect(),saved);
 }finally{s?.close();rmSync(dir,{recursive:true,force:true});}
});
