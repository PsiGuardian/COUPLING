import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceHM} from '../adapters/zeta/subsistentia-hm.mjs';
import {prepareResourceAcquisition} from '../adapters/zeta/subsistentia-resource.mjs';
const id='w:human:1',binding={organismId:id,actorId:'a',bodyId:'b'},z=[0,0,0];
const ref={id:'water',revision:1};
function fixture(){
 let o={schemaVersion:5,sourceVersion:5,domain:'physical-world',revision:0,physicalTimeS:0,actors:[{id:'a',mechanicalBodyId:'b',positionM:[0,1,0],reachM:1,workRemainingUJ:1000,locomotion:{tick:0,mode:'gait',phase:'support',completedSteps:0}}],bodies:[{id:'b',fixed:false,positionM:[0,1,0],materialSlotId:'b'}],balances:{constituents:[{ref,massG:1000}],workRemainingUJ:1000},slots:[{id:'spring',kind:'vessel',positionM:[.5,1,0],materialStocks:[{ref,solidG:0,liquidG:1000,vapourG:0}]},{id:'cup',kind:'vessel',positionM:[-.5,1,0],materialStocks:[]}]};
 const copy=structuredClone,history=[],journal=[];
 let corrupt=false;
 const world={observe:()=>({observation:copy(o),projection:{scope:'w',revision:o.revision}}),nativeState:()=>({version:5,revision:o.revision,matter:{materials:[{ref}]},journal:copy(journal)}),step(c){
  assert.equal(c.expectedRevision,o.revision);history.push(copy(c));let r;
  const a=o.actors[0];
  if(c.kind==='set-locomotion-intent'){
   const i={intentId:c.id,kind:c.intent.kind,directionXYZ:c.intent.directionXYZ??null,limited:false};a.locomotion.intention=i;a.locomotion.progress=null;r={...i,actorId:'a',controllerReset:false,status:'accepted'};
  }else if(c.kind==='advance'){
   o.physicalTimeS+=.01;a.locomotion.tick++;const i=a.locomotion.intention,move=i.kind==='move';
   if(move){o.bodies[0].positionM[0]+=.01;a.positionM[0]+=.01;}
   a.workRemainingUJ-=3;o.balances.workRemainingUJ-=3;
   const p={intentId:corrupt?'wrong':i.intentId,status:move?'moving':'holding',locomotorWorkUJ:3};
   a.locomotion.progress=p;r={locomotion:[{actorId:'a',intentId:i.intentId,progress:p,workUJ:3,mode:a.locomotion.mode,phase:a.locomotion.phase,completedSteps:a.locomotion.completedSteps}]};
  }else if(c.kind==='matter'){
   const x=c.operation,src=o.slots[0],dst=o.slots[1],g=x.grams;src.materialStocks[0].liquidG-=g;dst.materialStocks=[{ref,solidG:0,liquidG:g,vapourG:0}];a.workRemainingUJ-=g;o.balances.workRemainingUJ-=g;r={id:c.id,kind:'transfer',from:x.from,to:x.to,grams:corrupt?g+1:g,workUJ:g};
  }else throw Error('unsupported');
  o.revision++;const receipt={id:c.id,kind:c.kind,revision:o.revision,result:copy(r)};journal.push({id:c.id,command:JSON.stringify(c),receipt:copy(receipt)});return {status:'committed',observation:copy(o),projection:{scope:'w',revision:o.revision},receipt};
 }};
 return {world,history,corrupt:()=>corrupt=true};
}
const opts={representation:{schema:1,worldId:'w',tick:1,organisms:[{id,kind:'human'}]},locomotion:{version:1,worldId:'w',scope:'w',tick:0,revision:0,intents:[{id:id+':locomotion:1',organismId:id,tick:1,kind:'human',frame:'natura-world',from:{x:0,z:0},target:{x:1,z:0}}]},bindings:[binding],scope:'w',offsetM:z,command:{id:'advance-1',kind:'advance',expectedRevision:0}};
test('HM staged revisions and exact intent correlation, then stop',()=>{
 const f=fixture(),r=advanceHM(f.world,opts);
 assert.deepEqual(f.history.map(x=>x.kind),['set-locomotion-intent','advance']);assert.deepEqual(f.history.map(x=>x.expectedRevision),[0,1]);
 assert.equal(r.data.batch.revision,2);assert.equal(r.data.batch.rows[0].command.commandId,'hm:1:0');assert.equal(r.data.batch.rows[0].command.status,'realized');assert.equal(r.navigation.feedback[0].physicalStopConfirmed,false);
 const pos=r.data.batch.rows[0].position,q=advanceHM(f.world,{...opts,representation:{...opts.representation,tick:2},locomotion:{...opts.locomotion,tick:1,revision:2,intents:[{...opts.locomotion.intents[0],id:id+':locomotion:2',tick:2,from:pos,target:pos}]},command:{...opts.command,id:'advance-2',expectedRevision:2}});
 assert.equal(q.data.batch.rows[0].command.status,'stationary');assert.equal(q.navigation.feedback[0].physicalStopConfirmed,true);
 const g=fixture();g.corrupt();assert.throws(()=>advanceHM(g.world,opts)); // discard the entire isolated candidate
});
const site={id:'water',kind:'water'},association={scope:'w',revision:0,tick:1,organismId:id,siteId:'water',kind:'water',slotId:'spring',destinationSlotId:'cup',materialRef:ref,phase:'liquid'},input={scope:'w',tick:1,revision:0,operationId:'take',binding,site,association,grams:100,attested:true};
test('resource acquisition observes stock transfer, never metabolic credit; invalid receipt fails closed',()=>{
 const f=fixture();assert.throws(()=>prepareResourceAcquisition(f.world,{...input,grams:1001}));assert.throws(()=>prepareResourceAcquisition(f.world,{...input,association:{...association,organismId:'foreign'}}));assert.equal(f.history.length,0);
 const r=prepareResourceAcquisition(f.world,input);assert.equal(r.grams,100);assert.equal(r.ingestionConfirmed,false);assert.equal(r.biologicalCreditAuthorized,false);
 assert.throws(()=>prepareResourceAcquisition(f.world,input));assert.equal(f.history.length,1);
 const g=fixture();g.corrupt();assert.throws(()=>prepareResourceAcquisition(g.world,input));
});

import {initAcquisitionLedger,validateAcquisitionLedger,stageAcquisitions} from '../adapters/zeta/assimilation-ledger.mjs';
test('acquisition ledger checks native journal, reserves stock, rejects replay and invented receipt',()=>{
 const f=fixture(),ctx={scope:'w',tick:1,bindings:[binding]},empty=initAcquisitionLedger();
 const r=stageAcquisitions(f.world,empty,[input],ctx);assert.equal(r.ledger.rows.length,1);assert.equal(r.acquisitions[0].grams,100);assert.deepEqual(empty,{version:1,rows:[]});
 assert.equal(validateAcquisitionLedger(r.ledger,f.world,{...ctx,tick:2}),true);
 assert.throws(()=>stageAcquisitions(f.world,r.ledger,[input],{...ctx,tick:2}));assert.equal(f.history.length,1);
 for(const mutate of [x=>x.rows[0].grams++,x=>x.rows[0].nativeReceiptId='invented',x=>x.rows[0].biologicalCreditAuthorized=true,x=>x.rows.push(structuredClone(x.rows[0]))]){
  const bad=structuredClone(r.ledger);mutate(bad);assert.throws(()=>validateAcquisitionLedger(bad,f.world,{...ctx,tick:2}));
 }
 const g=fixture();assert.deepEqual(stageAcquisitions(g.world,empty,[input],ctx),r);
 assert.throws(()=>validateAcquisitionLedger(r.ledger,fixture().world,{...ctx,tick:2}));
});
