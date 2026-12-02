import test from 'node:test';import assert from 'node:assert/strict';import {captureMotus,prepareMotusTick,validateMotusBundle} from '../adapters/zeta/motus-bundle.mjs';
import {CoupledPhysicalObservationWorld} from '../src/physical-observation.mjs';
const id='w:human:1',bindings=[{organismId:id,actorId:'a',bodyId:'b'}],copy=structuredClone;
function zeta(tick=0,revision=-1){
 const representation=()=>({schema:1,worldId:'w',tick,organisms:[{id,kind:'human'}]});
 return {representation,locomotion:()=>({version:1,worldId:tick?'w':null,scope:tick?'s':null,tick:tick-1,revision,intents:[]}),checkpoint:()=>({tick,revision}),stepWithExternalLocomotion(batch){assert.equal(batch.tick,tick);revision=batch.revision;tick++;},biologicalEvents:afterTick=>({afterTick,tick,events:[]}),biologicalChanges:()=>null};
}
function bio(view){return {get cursor(){return view.tick;},checkpoint:()=>({previousRepresentation:copy(view)}),apply({view:v}){view=copy(v);return {tick:v.tick};}};}
const observation=s=>({domain:'physical-world',schemaVersion:5,sourceVersion:5,revision:s.revision,physicalTimeS:s.time,actors:[{id:'a',mechanicalBodyId:'b',workRemainingUJ:100}],bodies:[{id:'b',fixed:false,positionM:[s.x,1,0]}]});
const projection=s=>({scope:'s',revision:s.revision});
const bridge={version:1,observationVersion:5,observeWorld:(_,s)=>({observation:observation(s),projection:projection(s)}),prepareWorld:(_,s,c)=>{const n={...s,revision:s.revision+1,time:s.time+.01,x:s.x+.01};return {expectedRevision:s.revision,state:n,observation:observation(n),transition:{status:'committed',projection:projection(n),receipt:{id:c.id,kind:c.kind,revision:n.revision,result:{}}}};}};
const physicalPort={checkpoint:copy,restore:copy},deps={bridge,physicalPort,restoreZeta:s=>zeta(s.tick,s.revision),biologicalProjection:{restore:s=>bio(s.previousRepresentation)}};
test('isolated prepare consumes one revision; failed prepare leaves caller checkpoint unchanged; replay exact',()=>{
 const z=zeta(),world=new CoupledPhysicalObservationWorld(bridge,{scope:'s',state:{version:5,revision:0,time:0,x:0}}),initial=captureMotus({zeta:z,world,biological:bio(z.representation()),physicalPort,scope:'s',offsetM:[0,0,0],bindings});
 assert.equal(validateMotusBundle(initial,deps),true);const boot=prepareMotusTick(initial,deps);assert.equal(boot.checkpoint.tick,1);assert.equal(boot.checkpoint.revision,0);
 const cp=boot.checkpoint,save=copy(cp);assert.throws(()=>prepareMotusTick(cp,deps,{id:'bad',kind:'advance',expectedRevision:9}));assert.deepEqual(cp,save);
 const cmd={id:'go',kind:'advance',expectedRevision:0},a=prepareMotusTick(cp,deps,cmd),b=prepareMotusTick(copy(cp),deps,cmd);assert.deepEqual(a,b);assert.equal(a.checkpoint.tick,2);assert.equal(a.checkpoint.revision,1);assert.equal(a.mechanical[0].displacementM,.01);assert.deepEqual(cp,save);
 assert.equal(validateMotusBundle(a.checkpoint,deps),true);const bad=copy(a.checkpoint);bad.projection.revision=0;assert.throws(()=>validateMotusBundle(bad,deps));
});

import {DurableMotusStore} from '../adapters/zeta/gubernatio-store.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('SQLite durable MOTUS head: CAS, idempotent retry, rollback and reopen',()=>{
 const directory=mkdtempSync(join(tmpdir(),'motus-')),path=join(directory,'head.sqlite');
 const z=zeta(),world=new CoupledPhysicalObservationWorld(bridge,{scope:'s',state:{version:5,revision:0,time:0,x:0}}),initial=captureMotus({zeta:z,world,biological:bio(z.representation()),physicalPort,scope:'s',offsetM:[0,0,0],bindings});
 let a,b;
 try{
  a=DurableMotusStore.create(path,initial,deps);b=DurableMotusStore.open(path,deps);
  const start=a.inspect(),boot={requestId:'boot',expectedDigest:start.digest},r=a.advance(boot);assert.equal(r.tick,1);assert.deepEqual(b.advance(boot),r);
  assert.throws(()=>b.advance({requestId:'stale',expectedDigest:start.digest}));assert.throws(()=>b.advance({...boot,expectedDigest:r.afterDigest}));
  const saved=b.inspect();assert.throws(()=>b.advance({requestId:'bad',expectedDigest:saved.digest,command:{id:'bad',kind:'advance',expectedRevision:9}}));assert.deepEqual(a.inspect(),saved);
  const request={requestId:'go',expectedDigest:saved.digest,command:{id:'go',kind:'advance',expectedRevision:0}},next=b.advance(request);
  assert.equal(next.tick,2);assert.equal(next.revision,1);assert.equal(next.nativeReceiptId,'go');assert.equal(next.mechanical[0].displacementM,.01);assert.deepEqual(next.navigation,{requests:[],feedback:[]});
  a.close();a=null;b.close();b=null;
  a=DurableMotusStore.open(path,deps);assert.deepEqual(a.advance(request),next);assert.equal(a.inspect().digest,next.afterDigest);
  assert.deepEqual(a.inspect().checkpoint,prepareMotusTick(saved.checkpoint,deps,request.command).checkpoint);
 }finally{a?.close();b?.close();rmSync(directory,{recursive:true,force:true});}
});

import {initAcquisitionLedger} from '../adapters/zeta/assimilation-ledger.mjs';
function acquisitionFixture(){
 const ref={id:'water',revision:1},z0=zeta(),wrap=z=>Object.assign(z,{capabilities:()=>({externalSubsistence:'acquisition-only-v1'})});
 const initial={version:5,revision:0,time:0,x:0,source:1000,cup:0,work:1000,journal:[],matter:{materials:[{ref}]}};
 const observe=s=>({...observation(s),actors:[{...observation(s).actors[0],positionM:[s.x,1,0],reachM:1,workRemainingUJ:s.work}],slots:[{id:'spring',kind:'vessel',positionM:[.5,1,0],materialStocks:[{ref,solidG:0,liquidG:s.source,vapourG:0}]},{id:'cup',kind:'vessel',positionM:[-.5,1,0],materialStocks:s.cup?[{ref,solidG:0,liquidG:s.cup,vapourG:0}]:[]}],balances:{constituents:[{ref,massG:s.source+s.cup}]}});
 const provider={version:1,observationVersion:5,observeWorld:(_,s)=>({observation:observe(s),projection:projection(s)}),prepareWorld:(_,s,c)=>{
  assert.equal(c.expectedRevision,s.revision);const n=copy(s);n.revision++;let result={};
  if(c.kind==='advance'){n.x+=.01;n.time+=.01;}
  else if(c.kind==='matter'){const {grams,from,to}=c.operation;assert.equal(from,'spring');assert.equal(to,'cup');if(grams>n.source)throw Error('stock');n.source-=grams;n.cup+=grams;n.work-=grams;result={id:c.id,kind:'transfer',from,to,grams,workUJ:grams};}
  else throw Error('command');
  const receipt={id:c.id,kind:c.kind,revision:n.revision,result};n.journal.push({id:c.id,command:JSON.stringify(c),receipt});
  return {expectedRevision:s.revision,state:n,observation:observe(n),transition:{status:'committed',projection:projection(n),receipt}};
 }};
 const custom={...deps,bridge:provider,restoreZeta:s=>wrap(zeta(s.tick,s.revision))};
 const z=wrap(z0),world=new CoupledPhysicalObservationWorld(provider,{scope:'s',state:initial}),checkpoint=captureMotus({zeta:z,world,biological:bio(z.representation()),physicalPort,scope:'s',offsetM:[0,0,0],bindings,acquisitionLedger:initAcquisitionLedger()});
 const request={scope:'s',tick:1,revision:1,operationId:'take-water',binding:bindings[0],site:{id:'water',kind:'water'},association:{scope:'s',revision:1,tick:1,organismId:id,siteId:'water',kind:'water',slotId:'spring',destinationSlotId:'cup',materialRef:ref,phase:'liquid'},grams:100,attested:true};
 return {checkpoint,custom,request,command:{id:'go',kind:'advance',expectedRevision:0}};
}
test('ASSIMILATIO isolated bundle includes acquisition and final biological revision; failure leaves input untouched',()=>{
 const f=acquisitionFixture(),boot=prepareMotusTick(f.checkpoint,f.custom),cp=boot.checkpoint,saved=copy(cp);
 const invalid={...f.request,grams:1001};
 assert.throws(()=>prepareMotusTick(cp,f.custom,f.command,{acquisitions:[invalid]}));assert.deepEqual(cp,saved);
 const options={acquisitions:[f.request]},r=prepareMotusTick(cp,f.custom,f.command,options);
 assert.deepEqual(r,prepareMotusTick(copy(cp),f.custom,f.command,options));assert.equal(r.checkpoint.revision,2);assert.equal(r.checkpoint.zeta.revision,2);assert.equal(r.checkpoint.physical.cup,100);
 assert.equal(r.checkpoint.acquisitionLedger.rows.length,1);assert.equal(r.acquisitions[0].biologicalCreditAuthorized,false);assert.equal(validateMotusBundle(r.checkpoint,f.custom),true);
 assert.deepEqual(cp,saved);
 const bad=copy(r.checkpoint);bad.acquisitionLedger.rows[0].grams++;assert.throws(()=>validateMotusBundle(bad,f.custom));
});
test('ASSIMILATIO durable retry does not acquire a second time; reopen and conflict preserve head',()=>{
 const directory=mkdtempSync(join(tmpdir(),'assimilation-')),path=join(directory,'head.sqlite'),f=acquisitionFixture();let a;
 try{
  a=DurableMotusStore.create(path,f.checkpoint,f.custom);const boot=a.advance({requestId:'boot',expectedDigest:a.inspect().digest}),saved=a.inspect();
  const request={requestId:'take',expectedDigest:boot.afterDigest,command:f.command,acquisitions:[f.request]};
  assert.throws(()=>a.advance({...request,acquisitions:[{...f.request,grams:1001}]}));assert.deepEqual(a.inspect(),saved);
  const r=a.advance(request);assert.equal(r.revision,2);assert.equal(r.acquisitions[0].grams,100);
  a.close();a=null;a=DurableMotusStore.open(path,f.custom);assert.deepEqual(a.advance(request),r);
  assert.throws(()=>a.advance({...request,acquisitions:[{...f.request,grams:99}]}));assert.equal(a.inspect().checkpoint.physical.cup,100);assert.equal(a.inspect().digest,r.afterDigest);
 }finally{a?.close();rmSync(directory,{recursive:true,force:true});}
});
