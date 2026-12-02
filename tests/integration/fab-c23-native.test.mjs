import test from 'node:test';import assert from 'node:assert/strict';
import * as provider from '../../../HYDROS-FAB/index.js';
import * as obsProvider from '../../../HYDROS-OBS/index.js';
import * as morphos from '../../../MORPHOS/src/index.js';
import {MaterialRegistry} from '../../../MORPHOS/src/index.js';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {FabC23Trials} from '../../adapters/zeta/fab-c23-trials.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {UniversalRuntime} from '../../src/universalis.mjs';
test('FAB-C23 driver: pinned native resource replay, provenance, private ZETA learning and refusals',async()=>{
 const {HydrosMaterials,cinematicaPhysicalWorldPort:pw,physicalObservationPortV5:obs}=obsProvider;
 const z=[0,0,0],shape={kind:'box',halfM:[.125,.125,.125]};
function fixture({moving=false,reserved=false}={}){
 const reg=new HydrosMaterials();reg.registerSubstance({id:'matrix',revision:1,properties:{density:{value:2000,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
 const rows=[['a',[0,.5,0]],['b',[.25,.5,0]],['c',[.5,.5,0]]];
 return pw.create({materialModel:'condensed-rigid-v1',...(reserved?{vascularPolicy:[{id:'ring',actorId:'agent',constituent:0,compartments:['b','c'].map(bodyId=>({bodyId,role:'tissue',referenceG:0,referencePressurePa:0,stiffnessPaPerG:10,minG:0,maxG:200})),edges:[{id:'bc',a:'b',b:'c',conductanceGPerPaS:.1,maxRateGps:100}]}]}:{}),matter:{registry:reg.snapshot(),materials:[{ref:{id:'matrix',revision:1},latentUJPerG:null}],slots:rows.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[31250,0,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'agent',positionM:[0,.5,0],reachM:1,forceN:100,gripN:100,gripFriction:0,torqueNm:10,workUJ:1000000}],heatUJ:1e9,gravityMps2:10,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:rows.map(([id])=>({id,shape,velocityMps:moving&&id==='b'?[.01,0,0]:z,angularMomentum:z,orientation:[1,0,0,0],friction:0,restitution:0})),supports:[],actorBindings:[{actorId:'agent',bodyId:'a'}],actorSegments:rows.slice(1).map(([bodyId])=>({actorId:'agent',bodyId}))});
}
const cmd=(s,id,kind,p)=>({id,kind,expectedRevision:s.revision,...p});
function joints(s){for(const [a,b] of [['a','b'],['b','c']])s=pw.step(s,cmd(s,'joint-'+a,'attach-joint',{actor:'agent',a,b,jointId:'joint-'+a,jointKind:'hinge',contactIndex:'centroid',axisWorld:[1,0,0],min:-.2,max:.2,limitTolerance:.005,maxAxisErrorRad:.1,maxGapM:.01,maxForceN:100,maxTorqueNm:10,maxMotorEffort:1})).state;return s;}
const split=(s,i=1,axis=0)=>cmd(s,'split-'+i,'split-anatomical-body',{actor:'agent',bodyId:'b',newBodyId:'child-'+i,seamJointId:'seam-'+i,axis});
const merge=(s,i=1)=>cmd(s,'merge-'+i,'merge-anatomical-bodies',{actor:'agent',bodyId:'b',otherBodyId:'child-'+i,seamJointId:'seam-'+i});

 
 
 
 
 
 
 const cfg=structuredClone(fixture().genesis);cfg.matter.gravityMps2=0;
 const sourceState=joints(pw.create(cfg)),sourceBase=pw.checkpoint(sourceState);
 const source={worldId:'source',observation:obs.world(sourceState,{includeContacts:false}),rootRole:'root',bindings:[{role:'root',bodyId:'a'},{role:'middle',bodyId:'b'},{role:'tip',bodyId:'c'}]};
 const registry=new MaterialRegistry(),materialRef={id:'visual',revision:1},physicalRef={id:'matrix',revision:1};registry.register({schemaVersion:1,...materialRef,physicalRef,provenance:{kind:'test',source:'synthetic'}});
 const pieces=['main','side'].map((id,i)=>({id,sourceIndex:0,role:i?'tip':'root',materialRef,scale:1,rotation:[0,0,0,1]}));
 const design={designId:'invented',pieces,connections:[{parent:'main',child:'side',parentAnchorM:[.125,0,0],childAnchorM:[-.125,0,0]}]};
 const item=(id,sizeMm,massG)=>({id,owner:'maker',kind:'piece',parts:[{ref:physicalRef,massG,shape:{kind:'cuboid',sizeMm},waste:false}]});
 const config={materials:cfg.matter.registry,owners:[{id:'maker',energyUJ:1000000,capabilities:['cut','assemble']}],items:[item('block',[500,250,250],62500),item('exact',[250,250,250],31250)],policy:{splitUJ:100,assembleUJ:200,disassembleUJ:100,cutUJPerMm2:5,source:'test cost model'}};
 const inventory=new provider.HydrosTransformation(config),baseline=inventory.snapshot(),options={actor:'maker',namespace:'fab',stockIds:['block','exact']};

 const A='w:human:1',B='w:human:2',s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);
 s.capture();const tick=()=>s.publicView().tick;
 let journal={version:1,entries:[]},history={version:1,records:[]},current=baseline,allowed=true;
 const runtime=await UniversalRuntime.open({scope:'w',readBarrier:tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const fab=new FabC23Trials({hydros:provider,morphos,pins:{hydros:'366e9520ba862db1d4c94b06583601a16db6242d',observation:'1cd6b74a5fe7f5598cc466dcab57b8a0204eb752',morphos:'5e67d8bf93a8d74fe6b47b775f317f3f540d7ef4'},readInventory:()=>({scope:'inventory',tick:tick(),baseline:current}),readDesign:()=>({scope:'source',tick:tick(),sources:[source],assemblyPlan:design,registryRecords:registry.snapshot()}),bindActor:()=> 'maker',authorize:()=>allowed,store:{load:()=>structuredClone(history),commit:x=>{history=structuredClone(x);}}});
 const driver=new FabricatioDriver(runtime,s,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,fabC23:fab});
 const q={id:'try-1',observer:A,tick:tick(),designId:'invented',stockIds:['block','exact']};
 const a=await driver.trialFabC23(q);assert.equal(a.status,'native-inventory-realized-in-sandbox');assert.equal(a.feedback.workSpentUJ,'312700');assert.equal(a.liveAdmission,null);
 assert.deepEqual(await driver.trialFabC23(q),a);assert.equal(history.records.length,1);assert.equal(s.fabricationLearningReport(A)[0].realized,1);
 const short=await driver.trialFabC23({...q,id:'try-2',stockIds:['block']});assert.equal(short.status,'insufficient-compatible-stock');assert.equal(short.feedback.committed,0);
 const low=structuredClone(config);low.owners[0].energyUJ=312500;current=new provider.HydrosTransformation(low).snapshot();
 const refused=await driver.trialFabC23({...q,id:'try-3'});assert.equal(refused.status,'native-refused-partial-sandbox');assert.equal(refused.feedback.committed,1);assert.equal(refused.feedback.workSpentUJ,'312500');assert.match(refused.feedback.refusal.reason,/insufficient-energy/);
 assert.equal(s.fabricationLearningReport(A).length,3);assert.deepEqual(s.fabricationLearningReport(B),[]);assert.equal(history.records.length,3);assert.deepEqual(inventory.snapshot(),baseline);assert.deepEqual(pw.checkpoint(sourceState),sourceBase);assert.equal(journal.entries.length,0);
 assert.deepEqual(await fab.history(),history);await assert.rejects(driver.trialFabC23({...q,id:'try-4',stockIds:['unknown']}));await assert.rejects(driver.trialFabC23({...q,id:'try-5',tick:tick()+1}));
 allowed=false;await assert.rejects(driver.trialFabC23({...q,id:'try-6'}));assert.equal(history.records.length,3);
 const cp=s.checkpoint(),u=PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),()=>[]);assert.deepEqual(u.fabricationLearningReport(A),s.fabricationLearningReport(A));
 history.records[0].evidence.trial.workSpentUJ='0';await assert.rejects(fab.history(),/provenance mismatch/);
});
