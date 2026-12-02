import test from 'node:test';import assert from 'node:assert/strict';
import {ConstructioMotion} from '../adapters/zeta/constructio-motion.mjs';
const A='w:human:1',B='w:human:2',offer={id:'configuratio:0:1:2',requester:A,recipient:B,tick:0,body:'object',reference:'ref'};
function fixture(){
 let tick=2,obs={domain:'physical-world',schemaVersion:5,revision:2,actors:['a','b'].map(id=>({id,mechanicalBodyId:'hand-'+id,segmentBodyIds:[],activeGripIds:['grip-'+id],maxForceN:100,maxTorqueNm:20,workRemainingUJ:1000})),bodies:['hand-a','hand-b','object','ref'].map(id=>({id,fixed:false})),grips:['a','b'].map(id=>({id:'grip-'+id,a:'hand-'+id,b:'object',status:'active'})),contacts:{status:'available',points:[]}},witness=true,cmds=[];
 const s={publicView:()=>({tick})};
 const hypothesis=(observer,id)=>({observer,tick,body:'object',reference:'ref',movingFace:'top',referenceFace:'bottom',manipulator:'hand-'+id,translationM:[0,.1-(tick-2)*.01,0],angleRad:0,axisWorld:[0,0,0],evidence:['face','pivot','grip']});
 const c={checkpoint:()=>({mechanical:{lastRound:tick,rows:[{offer,status:'active',acknowledgedTick:2}]}}),review:()=>({offer,hypotheses:[hypothesis(A,'a'),hypothesis(B,'b')]})};
 const deps={world:{observe:()=>({observation:structuredClone(obs)}),step:cmd=>{cmds.push(cmd);obs.revision++;return {status:'committed',observation:structuredClone(obs),receipt:{id:cmd.id,revision:obs.revision}};}},bindActor:({observer})=>{const actorId=observer===A?'a':'b';return {humanId:observer,actorId,bodyId:'hand-'+actorId};},admitRevision:()=>witness,configurationEffort:(previous,current)=>{if(previous)assert.equal(previous.revision+1,current.revision);return current.gripped?{status:'proposed',forceFraction:[0,.01,0],torqueFraction:[0,0,0]}:{status:'stop',reason:'grip-lost',forceFraction:[0,0,0],torqueFraction:[0,0,0]};}};
 return {c,s,deps,cmds,next:()=>tick++,attest:x=>witness=x,lose:()=>{obs.grips[0].status='released';},revision:()=>obs.revision++};
}
test('one acknowledged, locally attested mechanical pulse per barrier; consecutive feedback and restoration',()=>{
 const f=fixture(),m=new ConstructioMotion(f.c,f.deps);assert.equal(m.step(f.s).status,'committed');assert.equal(f.cmds.length,1);assert.throws(()=>m.step(f.s));
 const u=ConstructioMotion.restore(m.checkpoint(),2,f.c,f.deps);assert.deepEqual(u.checkpoint(),m.checkpoint());f.next();assert.equal(u.step(f.s).status,'committed');assert.equal(f.cmds.length,2);
 f.next();f.lose();assert.equal(u.step(f.s).status,'stopped');assert.equal(f.cmds.length,2);
});
test('unattested capture and intervening physical mutation stop the mechanical pulse',()=>{
 const f=fixture(),m=new ConstructioMotion(f.c,f.deps);f.attest(false);assert.equal(m.step(f.s).status,'unattested-revision');assert.equal(f.cmds.length,0);
 f.next();f.attest(true);assert.equal(m.step(f.s).status,'committed');f.next();f.revision();assert.equal(m.step(f.s).status,'feedback-gap');assert.equal(f.cmds.length,1);
});
