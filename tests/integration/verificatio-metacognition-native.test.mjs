import test from 'node:test';import assert from 'node:assert/strict';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {SubjectiveFeed} from '../../src/causalitas.mjs';
import {auditRepresentation,auditSubjectiveBatch,assertExact} from '../../src/verificatio.mjs';
import {captureBundle,restoreBundle} from '../../src/persistentia.mjs';
const world=seed=>new ZetaGameBridge({worldId:'verify-meta',config:{biology:'vita-v1',seed,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}});
const policy=m=>m.visible?{subject:'local:demo',kind:m.kind,signals:m.signals}:null;
function sensorFor(feeds,secret){return ({observer,tick})=>{
 if(!feeds.has(observer))feeds.set(observer,new SubjectiveFeed(observer,policy));const f=feeds.get(observer),previousSequence=f.snapshot().sequence;
 const visible=tick<=1?[{visible:true,kind:tick?'witness-outcome:rest':'witness-action:rest',signals:[{name:'energy',unit:'native-vital-point',value:tick?60:50,sigma:0}],origin:secret?'psi':'ordinary'}]:[];
 const rows=f.sample(tick,secret?[{visible:false,secret:'psi-private-origin'},...visible]:visible);auditSubjectiveBatch(rows,{observer,tick,previousSequence});return rows;
};}
const flags={metacognitive:true};
test('metacognitive native decisions and archive replay are invariant under hidden provenance',()=>{for(const seed of [27,91]){
 const fa=new Map(),fb=new Map(),a=new PerceptioSession(world(seed),sensorFor(fa,false)),b=new PerceptioSession(world(seed),sensorFor(fb,true));
 for(let i=0;i<6;i++){a.stepExperimental(flags);b.stepExperimental(flags);assertExact(a.checkpoint(),b.checkpoint());}
 const saved=b.checkpoint();assert.ok(saved.forecasts?.length);assert.ok(saved.concepts?.length);
 assert.equal(JSON.stringify(saved).includes('psi-private-origin'),false);
 const ports=[{id:'feeds',version:'1.0.0',capture:()=>[...fb.values()].map(f=>f.snapshot()),validate:(s,t)=>Array.isArray(s)&&s.every(x=>x.tick<=t),restore:s=>new Map(s.map(x=>[x.observer,SubjectiveFeed.restore(x,policy)]))},
 {id:'zeta',version:'1.25.0',capture:()=>b.checkpoint(),validate:(s,t)=>s.tick===t,restore:(s,prior)=>PerceptioSession.restore(s,x=>ZetaGameBridge.restore(x),sensorFor(prior.get('feeds'),true))}];
 const options={scope:'verify-meta',ports,readBarrier:()=>b.publicView().tick},bundle=captureBundle(options),restored=restoreBundle(bundle,options).instances.get('zeta');
 assertExact(restored.checkpoint(),saved);const bad=structuredClone(bundle);bad.payload.components[1].state.tick++;assert.throws(()=>restoreBundle(bad,options));
 const corrupt=structuredClone(saved);corrupt.forecasts[0].rows[0].modelHalfLife=999;assert.throws(()=>PerceptioSession.restore(corrupt,x=>ZetaGameBridge.restore(x),()=>[]));
 for(let i=0;i<3;i++){a.stepExperimental(flags);b.stepExperimental(flags);restored.stepExperimental(flags);assertExact(a.checkpoint(),b.checkpoint());assertExact(restored.checkpoint(),b.checkpoint());}
 const bridge=ZetaGameBridge.restore(b.checkpoint().bridge);assert.equal(auditRepresentation(bridge.representation(),bridge.observe()).status,'verified');
 }});
