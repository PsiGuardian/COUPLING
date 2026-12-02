import test from 'node:test';import assert from 'node:assert/strict';
import {PerfectioGrips} from '../adapters/zeta/perfectio-grips.mjs';
function fixture(P){
 let tick=2,status='active',attest=true,release=true;
 const A='w:human:1',B='w:human:2',offer={id:'configuratio:0:1:2',requester:A,recipient:B,body:'object',reference:'ref',movingFace:'top',referenceFace:'bottom',requesterHand:'a',recipientHand:'b'};
 const obs={domain:'physical-world',schemaVersion:5,revision:0,grips:[],actors:['a','b'].map(id=>({id:'actor-'+id,mechanicalBodyId:id,segmentBodyIds:[],activeGripIds:[],maxForceN:100,maxGripN:100,maxTorqueNm:10})),bodies:['a','b','object','ref'].map(id=>({id,fixed:false})),contacts:{status:'available',points:['a','b'].map(a=>({a,b:'object',pointM:[0,0,0],normalAtoB:[1,0,0]}))}};
 const commands=[],clone=x=>JSON.parse(JSON.stringify(x));
 const world={observe:()=>({observation:clone(obs)}),step:cmd=>{commands.push(cmd);if(cmd.kind==='constrain'){const g={id:cmd.group+':0',group:cmd.group,a:cmd.manipulatorBody,b:cmd.body,status:'active'};obs.grips.push(g);obs.actors.find(a=>a.id===cmd.actor).activeGripIds.push(g.id);}else for(const g of obs.grips.filter(g=>g.group===cmd.group))g.status='released';obs.revision++;return {status:'committed',receipt:{id:cmd.id,kind:cmd.kind,revision:obs.revision},observation:clone(obs)};}};
 const coordinator={checkpoint:()=>({mechanical:{lastRound:tick,rows:[{offer,status,acknowledgedTick:2}]}}),review:()=>status==='active'?{offer,hypotheses:[A,B].map((observer,i)=>({observer,tick,body:offer.body,reference:offer.reference,movingFace:'top',referenceFace:'bottom',manipulator:['a','b'][i],translationM:[0,0,0],gripPointM:[0,0,0],gripNormal:[1,0,0],evidence:['g']}))}:null};
 const deps={world,bindActor:({observer})=>({humanId:observer,actorId:observer===A?'actor-a':'actor-b',bodyId:observer===A?'a':'b'}),admitRevision:()=>attest,gripPolicy:({phase})=>phase==='release'?release:{preloadN:1,maxForceN:1,maxTorqueNm:1,releaseDistanceM:.01}};
 return {coordinator,deps,s:{publicView:()=>({tick})},commands,obs,next:()=>tick++,state:x=>status=x,attest:x=>attest=x,release:x=>release=x,make:()=>new P(coordinator,deps)};
}
function smoke(P,eq){
 const f=fixture(P),p=f.make();eq(p.step(f.s).status,'acquired');f.next();eq(p.step(f.s).status,'acquired');eq(p.reservations().length,2);
 const u=P.restore(p.checkpoint(),3,f.coordinator,f.deps);eq(u.checkpoint(),p.checkpoint());
 f.next();f.state('withdrawn');f.release(false);eq(u.step(f.s).status,'cleanup-blocked');f.next();f.release(true);eq(u.step(f.s).status,'released');f.next();eq(u.step(f.s).status,'released');eq(u.reservations(),[]);eq(f.commands.length,4);
}
test('acquire exact groups, restore and release only owned groups',()=>smoke(PerfectioGrips,assert.deepEqual));
test('unattested and external grips block; lost group requires another agreement',()=>{
 const f=fixture(PerfectioGrips),p=f.make();f.attest(false);assert.equal(p.step(f.s).status,'unattested-revision');f.next();f.attest(true);
 f.obs.grips.push({id:'foreign:0',group:'foreign',a:'a',b:'object',status:'active'});assert.equal(p.step(f.s).status,'external-grip');assert.equal(f.commands.length,0);
 f.obs.grips[0].status='released';f.next();assert.equal(p.step(f.s).status,'acquired');f.obs.grips.at(-1).status='released';f.next();assert.equal(p.step(f.s).status,'new-agreement-required');assert.equal(f.commands.length,1);
});

test('movement eligibility requires both groups owned and natively active',()=>{
 const f=fixture(PerfectioGrips),p=f.make(),id='configuratio:0:1:2';assert.equal(p.ready(id),false);
 p.step(f.s);assert.equal(p.ready(id),false);f.next();p.step(f.s);assert.equal(p.ready(id),true);
 f.obs.grips[0].status='released';assert.equal(p.ready(id),false);
});
