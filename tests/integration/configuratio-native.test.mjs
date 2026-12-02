import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {discoverConfigurations,configurationEffort} from '../../../ZETA/src/configuratio.mjs';
import {configurationAdvance,configurationContact} from '../../adapters/zeta/configuratio-mechanics.mjs';
import {artifexGripCommand,artifexProgress} from '../../adapters/zeta/artifex-mechanics.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {closedMatterBalance} from '../../src/verificatio.mjs';
const zero=[0,0,0],sig=(name,unit,value)=>({name,unit,value,sigma:0});
const xyz=(prefix,unit,v)=>v.map((x,i)=>sig(prefix+'-'+['x','y','z'][i],unit,x));
test('CONFIGURATIO native feedback pilot: face hypotheses and work-funded dual-grip advance',()=>{
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:zero,angularMomentum:zero,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=(id,positionM)=>({id,positionM,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const port=h.cinematicaPhysicalWorldPort,initial=port.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a',[-.1,0,0]),slot('b',[.1,0,0]),slot('object',zero),slot('reference',[0,.15,0])],actors:[actor('aa',[-.1,0,0]),actor('bb',[.1,0,0])],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','object','reference'].map(body),supports:[],actorBindings:[{actorId:'aa',bodyId:'a'},{actorId:'bb',bodyId:'b'}]});
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'w',state:initial});
 const tick=1,phys={energy:90,hydration:90,rest:90,satiety:90};
 // Transform local face geometry with observed native quaternions, without moving the world.
 const rotate=(q,v)=>{const [w,x,y,z]=q,[a,b,c]=v;const t=[2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)];return [a+w*t[0]+y*t[2]-z*t[1],b+w*t[1]+z*t[0]-x*t[2],c+w*t[2]+x*t[1]-y*t[0]];};
 const face=(b,n)=>({normal:rotate(b.orientationWXYZ,n),point:b.positionM.map((x,i)=>x+rotate(b.orientationWXYZ,n.map((v,j)=>v*b.shape.halfM[j]))[i])});
 function local(obs,i){
  const hand=i===0?'a':'b',observer='w:human:'+(i+1),actorId=i===0?'aa':'bb',contact=obs.contacts.points.find(p=>p.a===hand&&p.b==='object');
  if(!contact)return null;
  const a=obs.bodies.find(b=>b.id==='object'),b=obs.bodies.find(b=>b.id==='reference'),f=face(a,[0,1,0]),g=face(b,[0,-1,0]);
  const row=(id,kind,subject,signals)=>({id,kind,subject,tick,observer,signals});
  const surface=(id,body,f)=>row(id,'configuratio-surface',body,[sig('face:'+id,'label',1),...xyz('point','m',f.point),...xyz('normal','scalar',f.normal)]);
  const rows=[surface('top','object',f),surface('bottom','reference',g),row('pivot','configuratio-pivot','object',xyz('point','m',a.positionM)),row('grip','artifex-grip-contact','object',[sig('manipulator:'+hand,'label',1),...xyz('point','m',contact.pointM),...xyz('normal','scalar',contact.normalAtoB)])];
  const hypothesis=discoverConfigurations({observer,rows},tick,phys)[0];if(!hypothesis)return null;
  return {hypothesis,binding:{humanId:observer,actorId,bodyId:hand},admitted:true,physicalRevision:obs.revision};
 }
 let obs=world.observe().observation;
 for(let i=0;i<2;i++){const p=local(obs,i);assert.ok(p);const h=p.hypothesis,command=artifexGripCommand(obs,{...p,hypothesis:{...h,displacementM:h.translationM}},{tick,id:'grip-'+i,group:'g'+i,preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02});assert.ok(command);obs=world.step(command).observation;}
 const sample=p=>({...p.hypothesis,revision:p.physicalRevision,gripped:true});
 const ps=[local(obs,0),local(obs,1)];assert.ok(ps.every(Boolean));const prior=ps.map(sample);
 const prepared=ps.map((p,i)=>({...p,effort:configurationEffort(null,prior[i],{maxFraction:.01})}));
 const options={tick,id:'move',durationS:.01,substeps:4,iterations:48,maxFraction:.01};
 assert.equal(configurationContact(obs,'object','reference').status,'insufficient-contact');
 const cmd=configurationAdvance(obs,prepared,options);assert.ok(cmd);
 const after=world.step(cmd),report=artifexProgress(obs,after,'object',ps[0].hypothesis.translationM);
 assert.ok(report.progressM>0);assert.ok(report.activeGripIds.length===2);
 assert.ok(after.receipt.result.actuationReceipts.reduce((s,x)=>s+x.workUJ,0)>0);
 const next=[local(after.observation,0),local(after.observation,1)];
 // A missing contact observation stops the loop instead of inventing new geometry.
 let feedback='unobserved';
 if(next.every(Boolean)){const revised=next.map((p,i)=>({...p,effort:configurationEffort(prior[i],sample(p),{maxFraction:.01})}));feedback=revised[0].effort.status;const step=configurationAdvance(after.observation,revised,{...options,id:'feedback'});if(step)world.step(step);}
 const final=world.nativeState();assert.equal(closedMatterBalance(initial,final).conserved,true);assert.deepEqual(port.restore(port.checkpoint(final)),final);
 console.log('CONFIGURATIO_NATIVE '+JSON.stringify({progressM:report.progressM,feedback,physicalRevision:final.revision,grips:report.activeGripIds}));
});
