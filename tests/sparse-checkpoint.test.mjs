import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {SparseCheckpointStore} from '../src/sparse-checkpoint.mjs';
import {loadCapability} from '../plugin.js';
test('atomic persistent local writes; rollback restores all rows, retry is explicit',()=>{
 const dir=mkdtempSync(join(tmpdir(),'sparse-'));const path=join(dir,'test.sqlite');let s=new SparseCheckpointStore(path);try{
 const r=s.transact(t=>{assert.equal(t.get('vehicle'),null);assert.equal(t.get('cell'),null);t.put('vehicle',0,{speed:1});t.put('cell',0,{p:.3});});assert.equal(r.reads,2);assert.equal(r.writes,2);
 assert.throws(()=>s.transact(t=>{t.put('vehicle',t.get('vehicle').revision,{speed:2});t.put('cell',t.get('cell').revision,{p:.2});throw Error('fault');}),/fault/);
 s.close();s=new SparseCheckpointStore(path);const old=s.transact(t=>[t.get('vehicle'),t.get('cell')]);assert.deepEqual(old.value,[{revision:1,value:{speed:1}},{revision:1,value:{p:.3}}]);assert.equal(s.transact(t=>t.put('cell',t.get('cell').revision,{p:.3})).writes,0);assert.throws(()=>s.transact(t=>t.put('cell',t.get('cell').revision-1,{p:.2})),/revision conflict/);
 }finally{s.close();rmSync(dir,{recursive:true,force:true});}
});
test('explicit read, bounded key budget, detached values and expired handles',async()=>{
 const s=new SparseCheckpointStore(':memory:',{maxKeys:2});try{
 let tx; s.transact(t=>{tx=t;t.get('a');t.put('a',0,{a:1});});assert.throws(()=>tx.get('a'),/expired/);assert.throws(()=>s.transact(t=>t.put('a',1,2)),/read required/);assert.throws(()=>s.transact(t=>{t.get('a');t.get('b');t.get('c')}),/key budget/);assert.throws(()=>s.transact(async t=>t.get('a')),/async/);assert.throws(()=>s.transact(t=>{t.get('b');t.put('b',0,{x:NaN});}),/PERSISTENTIA/);s.transact(t=>{const a=t.get('a');a.value.a=3;assert.equal(t.get('a').value.a,1)});assert.equal(await loadCapability('persistentia.SparseCheckpointStore'),SparseCheckpointStore);
 }finally{s.close();}
});
test('ten thousand unrelated rows do not expand local transaction read or write count',()=>{
 const s=new SparseCheckpointStore(':memory:');try{for(let i=0;i<10000;i+=1000)s.transact(t=>{for(let k=i;k<i+1000;k++){const id='far:'+k;t.get(id);t.put(id,0,k);}});const a=s.transact(t=>{t.get('near');t.put('near',0,1)});assert.deepEqual([a.reads,a.writes],[1,1]);for(let i=0;i<1000;i++){const r=s.transact(t=>t.put('near',t.get('near').revision,1));assert.deepEqual([r.reads,r.writes],[1,0]);}}finally{s.close();}
});
test('coalesced writes retain every logical revision and bound bytes; caught failure poisons batch',()=>{
 const s=new SparseCheckpointStore(':memory:',{maxBytes:1024});try{
 const r=s.transact(t=>{t.get('a');for(let i=0;i<20;i++)t.put('a',i,{sequence:i});assert.deepEqual(t.get('a'),{revision:20,value:{sequence:19}});});assert.deepEqual([r.reads,r.writes,r.logicalWrites],[1,1,20]);assert.equal(s.transact(t=>t.get('a')).value.revision,20);
 assert.throws(()=>s.transact(t=>{t.put('a',t.get('a').revision,{sequence:20});t.get('b');try{t.put('b',0,'x'.repeat(1024));}catch{}}),/poisoned/);
 assert.deepEqual(s.transact(t=>[t.get('a'),t.get('b')]).value,[{revision:20,value:{sequence:19}},null]);
 }finally{s.close();}
});
