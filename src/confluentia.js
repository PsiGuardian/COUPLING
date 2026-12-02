import {planWave} from './resonance.js';
import {radialBand,sweptRadialContact,segmentBoxLength,frontObstacles} from '../adapters/hydros/front-geometry.js';
export const FRONT_LIMIT=8;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const fail=m=>{throw RangeError('CONFLUENTIA: '+m);};
const exact=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
function directSpec(s,id){return {version:2,components:s.components,target:{mode:'individual',agentId:id,radius:0},duration:s.duration,signal:s.signal,delay:0,period:s.period,propagation:'direct'};}
export function planFront(s,view,psyche,{horizon=Infinity,fronts=[]}={}){
 if(!exact(s,['version','components','target','duration','signal','propagation','delay','period','speed','quota','direction','aperture'])||s.version!==3||s.propagation!=='front'||!int(s.speed,1,10)||!int(s.quota,1,24)||!int(s.direction,0,359)||!int(s.aperture,1,360)||!int(s.delay,0,16)||!exact(s.target,['mode','agentId','radius'])||s.target.mode!=='radius'||!int(s.target.radius,1,40))fail('Invalid front grammar');
 const center=view?.actors?.find(a=>a.agentId===s.target.agentId);if(!center?.natura||![center.x,center.z].every(Number.isFinite))fail('Native NATURA origin required');
 if(fronts.filter(f=>f.status==='active').length>=FRONT_LIMIT)fail('Active front limit (8)');
 const launchTick=view.tick+s.delay,travelTicks=Math.ceil(s.target.radius/s.speed),endTick=launchTick+travelTicks;
 const base=planWave(directSpec(s,center.agentId),{tick:view.tick,actors:[{...center,psiEventId:null}]},{energy:1000,profiles:[{agentId:center.agentId,resistance:0}]},{horizon});
 if(endTick+s.duration>horizon)fail('World horizon exceeded');
 const cost=s.quota*base.cost+Math.ceil(s.target.radius/s.speed);if(cost>psyche.energy)fail('Insufficient energy');
 return {version:3,transportVersion:2,cost,components:base.components,origin:{x:center.x,z:center.z},launchTick,endTick,startTick:launchTick+1,range:s.target.radius,speed:s.speed,direction:s.direction,aperture:s.aperture,quota:s.quota,unitCost:base.cost,targetIds:[],events:[]};
}
export function createFront(id,s,plan){return {...structuredClone(plan),id,spec:structuredClone(s),radius:0,status:'active',hits:[],delivered:0};}
// Fictional transmission coefficients per metre; not physical measurements.
export function frontTransmission(origin,point,obstacles=frontObstacles){
 let depth=0;const media=[];
 for(const o of obstacles){const length=segmentBoxLength(origin,point,o);if(length<=0)continue;
  const coefficient=o.id==='ark'?1:o.id.startsWith('rock:')?.7:o.id.startsWith('tree:')?.2:0;
  if(coefficient){depth+=coefficient*length;media.push({id:o.id,length});}
 }
 return {transmission:Math.exp(-depth),media};
}
export function frontCandidates(front,view,previous=null){
 if(front.status!=='active'||view.tick<=front.launchTick)return {radius:front.radius,candidates:[],done:false};
 const radius=Math.min(front.range,(view.tick-front.launchTick)*front.speed),seen=new Set(front.hits.map(h=>h.agentId));
 const band={origin:front.origin,inner:front.radius,outer:radius,range:front.range,direction:front.direction,aperture:front.aperture};
 const until=Math.min(1,(radius-front.radius)/front.speed),before=new Map((previous?.actors??[]).map(a=>[a.agentId,a]));
 const candidates=[];
 for(const a of view.actors){if(!a.natura||seen.has(a.agentId))continue;
  const p=before.get(a.agentId);let hit;
  if(p?.natura&&until>0)hit=sweptRadialContact(band,p,a,until);
  else if(!previous){const sample=radialBand(band,a);hit={...sample,fraction:1,point:{x:a.x,z:a.z}};}
  else {const sample=radialBand(band,a);hit={...sample,reached:until===1&&sample.reached&&Math.abs(sample.distance-radius)<=1e-10,fraction:1,point:{x:a.x,z:a.z}};}
  if(!hit?.reached)continue;
  const medium=frontTransmission(front.origin,hit.point);
  candidates.push({agentId:a.agentId,...hit,...medium,attenuation:hit.attenuation*medium.transmission});
 }
 candidates.sort((a,b)=>a.fraction-b.fraction||a.distance-b.distance||a.agentId-b.agentId);
 return {radius,candidates,done:radius>=front.range};
}
export function arrivalPlan(front,candidate,view,psyche,occupied,horizon){
 const plan=planWave(directSpec(front.spec,candidate.agentId),view,{...psyche,energy:1000},{occupied,horizon});
 return plan.events.map(e=>({...e,intensity:Math.sign(e.intensity)*Math.round(Math.abs(e.intensity)*candidate.attenuation*100)/100})).filter(e=>e.intensity!==0);
}
