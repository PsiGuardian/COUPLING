import test from 'node:test';import assert from 'node:assert/strict';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {HydrosThermos} from '../../../HYDROS/thermos.js';
import {Temporis,temporalObservation} from '../../src/temporis.mjs';
import {nativeTickPort,nativeDurationPort} from '../../adapters/temporis/native-clock.mjs';
const world=()=>new ZetaGameBridge({worldId:'temporis',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}});
const thermal=()=>new HydrosThermos({nx:2,ny:2,temperature:293,power:.01});
const ports=(z,h)=>[nativeDurationPort({id:'hydros',period:1,order:0,readSeconds:()=>h.snapshot().state.time,step:dt=>h.step(dt)}),nativeTickPort({id:'zeta',period:4,order:1,readTick:()=>z.observe().tick,step:()=>z.step(1)})];
test('native thermal substeps and ZETA ticks stay aligned; composed restore matches uninterrupted run',async()=>{
 const z=world(),h=thermal(),t=new Temporis({quantumNs:125000000,ports:ports(z,h)});
 await t.advanceTo(5);const s=t.snapshot(),zr=ZetaGameBridge.restore(z.checkpoint()),hr=HydrosThermos.restore(h.snapshot()),tr=Temporis.restore(s,ports(zr,hr));
 await t.advanceTo(16);await tr.advanceTo(16);
 assert.equal(z.observe().tick,4);assert.equal(h.snapshot().state.time,2);assert.deepEqual(z.checkpoint(),zr.checkpoint());assert.deepEqual(h.snapshot(),hr.snapshot());assert.deepEqual(t.snapshot(),tr.snapshot());
 assert.equal(temporalObservation(t.snapshot(),{provider:'zeta',tick:4,timeQuanta:16},0).status,'accepted');
});
test('native clock divergence is rejected instead of acknowledged',async()=>{const z=world(),h=thermal(),t=new Temporis({quantumNs:125000000,ports:ports(z,h)});z.step();await assert.rejects(t.advanceTo(4),/native clock mismatch/);assert.equal(t.failed,true);assert.throws(()=>t.snapshot());});
