import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {HydrosThermos} from '../../../HYDROS/thermos.js';
import {Temporis} from '../../src/temporis.mjs';
import {SubjectiveFeed,ProvenanceGraph} from '../../src/causalitas.mjs';
import {nativeTickPort,nativeDurationPort} from '../../adapters/temporis/native-clock.mjs';
import {captureBundle,restoreBundle,saveBundle,CheckpointCoordinator} from '../../src/persistentia.mjs';
import {openFileJournal} from '../../adapters/transactio/file-journal.mjs';
const sensor=m=>m;
function makeSensors(feeds){return ({observer,tick})=>{if(!feeds.has(observer))feeds.set(observer,new SubjectiveFeed(observer,sensor));return feeds.get(observer).sample(tick,[]);};}
const clockPorts=(z,h)=>[nativeDurationPort({id:'hydros',period:1,order:0,readSeconds:()=>h.snapshot().state.time,step:dt=>h.step(dt)}),nativeTickPort({id:'zeta',period:4,order:1,readTick:()=>z.publicView().tick,step:()=>z.stepExperimental({predictive:true,strategic:true})})];
function ports(z,h,t,g,f){return [
 {id:'feeds',version:'1.0.0',capture:()=>[...f.values()].map(x=>x.snapshot()),validate:(s,b)=>Array.isArray(s)&&s.every(x=>x.tick<=Math.floor(b/4)),restore:s=>new Map(s.map(x=>[x.observer,SubjectiveFeed.restore(x,sensor)]))},
 {id:'zeta',version:'1.22.0',capture:()=>z.checkpoint(),validate:(s,b)=>s.tick===Math.floor(b/4),restore:(s,p)=>PerceptioSession.restore(s,x=>ZetaGameBridge.restore(x),makeSensors(p.get('feeds')))},
 {id:'hydros',version:'1.0.14',capture:()=>h.snapshot(),validate:(s,b)=>s.state.time===b/8,restore:s=>HydrosThermos.restore(s)},
 {id:'temporis',version:'1.0.0',capture:()=>t.snapshot(),validate:(s,b)=>s.now===b,restore:(s,p)=>Temporis.restore(s,clockPorts(p.get('zeta'),p.get('hydros')))},
 {id:'causalitas',version:'1.0.0',capture:()=>g.snapshot(),validate:(s,b)=>s.scope==='persistentia'&&s.rows.every(x=>x.timeQuanta<=b),restore:s=>ProvenanceGraph.restore(s)}
 ];}
test('native biological identities, subjective histories, thermal state, calendar and provenance replay from a single disk envelope',async tcase=>{
 const f=new Map(),z=new PerceptioSession(new ZetaGameBridge({worldId:'persistentia',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),makeSensors(f)),h=new HydrosThermos({nx:2,ny:2,temperature:293,power:.01}),t=new Temporis({quantumNs:125000000,ports:clockPorts(z,h)}),g=new ProvenanceGraph('persistentia');
 const options={scope:'persistentia',ports:ports(z,h,t,g,f),readBarrier:()=>t.now},gate=new CheckpointCoordinator(options);
 await gate.run(async()=>{await t.advanceTo(8);g.appendConfirmedBatch(t.snapshot(),[{id:'tick2',provider:'zeta',nativeTick:2,timeQuanta:8,kind:'observation',parents:[]}]);});
 const bundle=await gate.capture(),dir=mkdtempSync(join(tmpdir(),'persistentia-'));let store=openFileJournal(join(dir,'bundle.json'));tcase.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});saveBundle(store,bundle,options);store.close();store=openFileJournal(join(dir,'bundle.json'));
 const r=restoreBundle(store.load(),options).instances,zr=r.get('zeta'),hr=r.get('hydros'),tr=r.get('temporis'),gr=r.get('causalitas'),fr=r.get('feeds');
 assert.deepEqual(zr.publicView(),z.publicView());assert.deepEqual(gr.snapshot(),g.snapshot());
 await t.advanceTo(16);await tr.advanceTo(16);
 assert.deepEqual(zr.checkpoint(),z.checkpoint());assert.deepEqual(hr.snapshot(),h.snapshot());assert.deepEqual(tr.snapshot(),t.snapshot());assert.deepEqual([...fr.values()].map(x=>x.snapshot()),[...f.values()].map(x=>x.snapshot()));
});
