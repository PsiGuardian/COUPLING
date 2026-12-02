import test from 'node:test';import assert from 'node:assert/strict';import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
import {connectIncarnatio} from '../../adapters/hydros/incarnatio.mjs';import {DurableIncarnatioStore} from '../../adapters/hydros/incarnatio-store.mjs';
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
test('INCARNATIO actual ZC founder and birth packets, funded native anatomy, retries, durable reopen and death retention',async()=>{
 const h=await load(process.env.INC_HYDROS_ROOT,'index.js'),m=await load(process.env.INC_MORPHOS_ROOT,'src/index.js'),{biologicalEvents}=await load(process.env.INC_ZETA_ROOT,'src/biological-events.mjs');
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'solid',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'synthetic'}});
 const points=[['trunk',[0,.5,0]],['limb',[.1,.5,0]]],cfg={matter:{registry:reg.snapshot(),materials:[{ref:{id:'solid',revision:1},latentUJPerG:null}],slots:points.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'donor',positionM:[0,.5,0],reachM:3,forceN:100,gripN:100,gripFriction:.5,torqueNm:10,workUJ:1e8}],heatUJ:1e9,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[],actorBindings:[],actorSegments:[]};
 const pw=h.cinematicaPhysicalWorldPort,state=pw.create(cfg),api=connectIncarnatio(h,m,{providerKey:'inc-test-v1'}),initial=api.initial({worldId:'w',state});
 const founder={id:1,born:0,death:null,parents:[],sex:'female',species:'wolf'},child={id:2,born:1,death:null,parents:[1],sex:'female',species:'wolf'};
 const row=(x,t)=>({id:'w:animal:'+x.id,nativeId:x.id,kind:'animal',species:x.species,sex:x.sex,bornTick:x.born,ageTicks:t-x.born,parents:x.parents.map(i=>'w:animal:'+i),stage:null,growth:.5,gestation:null,physiology:{},inheritedMorphology:null,body:{position:null,positionFrame:null,action:'rest',activity:null,posture:null,manipulation:null,objectRefs:null,targetPosition:null,executionStatus:'unknown'}});
 const packet=(tick,afterTick,lineage,alive)=>({view:{schema:1,worldId:'w',tick,organisms:alive.map(x=>row(x,tick))},lifecycle:biologicalEvents({worldId:'w',tick,humanLineage:[],animalLineage:lineage},afterTick)});
 const dir=mkdtempSync(join(tmpdir(),'incarnatio-')),path=join(dir,'inc.sqlite');let store;
 try{store=DurableIncarnatioStore.create(path,api,initial);let seq=0;const ask=(id,action)=>store.transact({id,expectedSequence:seq++,action});
  ask('founders',{kind:'ingest',packet:packet(0,-1,[founder],[founder])});ask('birth',{kind:'ingest',packet:packet(1,0,[founder,child],[founder,child])});
  const organismId='w:animal:2',newActor={id:'child',positionSlotId:'trunk',reachM:2,forceN:100,gripN:100,gripFriction:.5,torqueNm:10},funding={fromActorId:'donor',workUJ:20000000},authorization={id:'auth1',worldId:'w',organismId,expectedRevision:0,actorId:'child',...funding};
  const action={kind:'admit',organismId,newActor,funding,authorization,primaryRegionId:'body',segments:[['body','trunk'],['leg0','limb']].map(([regionId,stockId])=>({regionId,attachmentId:regionId,stockId,solidVolumeM3:.001,shapeKind:'box',aspect:[1,1,1]})),joints:[{id:'j-child',fromRegionId:'body',toRegionId:'leg0',maxGapM:.01,maxForceN:100,maxTorqueNm:10}]};
  assert.equal(ask('wait',{kind:'defer',organismId,reason:'await stocks'}).result.status,'deferred');
  const bad=structuredClone(action);bad.segments[0].solidVolumeM3=.002;assert.equal(ask('refused',bad).result.status,'not-published');assert.deepEqual(store.inspect().checkpoint.physical,initial.physical);
  const good={...action,authorization:{...authorization,id:'auth2'}},request={id:'admit',expectedSequence:seq++,action:good},r=store.transact(request);
  assert.equal(r.result.status,'incarnated');const saved=store.inspect();assert.equal(api.project(saved.checkpoint).rows[0].anatomy.bodies.length,2);
  assert.deepEqual(store.transact(request),{retry:true,result:r.result});assert.deepEqual(store.inspect(),saved);
  assert.throws(()=>store.transact({...request,action:bad}),/conflict/);assert.throws(()=>store.transact({id:'again',expectedSequence:seq,action:good}),/eligible/);
  store.close();store=DurableIncarnatioStore.open(path,api);assert.deepEqual(store.inspect(),saved);
  ask('death',{kind:'ingest',packet:packet(2,1,[founder,{...child,death:2}],[founder])});
  const end=store.inspect().checkpoint;assert.deepEqual(end.physical,saved.checkpoint.physical);assert.equal(api.observe(end).rows.find(x=>x.organismId===organismId).status,'death-confirmed-body-retained');assert.equal(api.project(end).rows[0].anatomy.bodies.length,2);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
