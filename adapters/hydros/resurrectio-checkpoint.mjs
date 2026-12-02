// RESURRECTIO candidate: trust anchor must be acquired independently by host.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {verifySegment} from './memoria-archive.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const check=(x,m)=>{if(!x)throw Error('RESURRECTIO: '+m);};
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
function pins(p){check(Array.isArray(p)&&p.length>0&&p.every(x=>typeof x?.name==='string'&&x.name.length>0&&/^[a-f0-9]{40,64}$/.test(x.commit))&&new Set(p.map(x=>x.name)).size===p.length,'provider pins');return p.map(x=>({name:x.name,commit:x.commit})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);}
export function checkpointManifest(snapshot,providers){
 const s=snapshot;
 check(s?.version===1&&typeof s.world==='string'&&s.world.length>0&&nat(s.sequence)&&s.core?.sequence===s.sequence&&!Object.hasOwn(s.core,'history')&&hex(s.genesis)&&hex(s.tip)&&hex(s.digest)&&hash(s.core)===s.digest,'checkpoint integrity');
 if(s.sequence===0)check(s.genesis===hash([s.world,s.digest])&&s.tip===s.genesis,'genesis integrity');
 return {version:1,world:s.world,genesis:s.genesis,sequence:s.sequence,tip:s.tip,digest:s.digest,providers:pins(providers)};
}
export function restoreFromCheckpoint({api,snapshot,providers,anchor,segments,target}){
 const m=checkpointManifest(snapshot,providers);
 check(api?.version===1&&api.validateCore(snapshot.core)===true&&nat(target)&&target>=m.sequence&&Array.isArray(segments),'restore input');
 check(anchor?.world===m.world&&anchor.sequence===m.sequence&&anchor.manifestHash===hash(m),'trusted checkpoint anchor');
 let core=structuredClone(snapshot.core),tip=m.tip;const ids=new Set();
 if(core.sequence===target)return {core,tip};
 for(const entry of segments){
  const s=entry.segment;verifySegment(s,entry.manifest);
  check(isDeepStrictEqual(entry.manifest.providers,m.providers)&&s.world===m.world&&s.genesis===m.genesis&&s.first===core.sequence+1&&s.predecessor===tip,'suffix continuity');
  for(const j of s.rows){
   const q=JSON.parse(j.request);check(!ids.has(q.id),'duplicate suffix request');ids.add(q.id);
   const n=api.prepareCore(core,q);
   check(api.validateCore(n.core)===true&&n.core.sequence===j.seq&&isDeepStrictEqual(n.result,JSON.parse(j.result))&&hash(n.core)===j.head_digest,'replay mismatch');
   core=n.core;tip=j.tip;if(core.sequence===target)return {core,tip};
  }
 }
 check(false,'target unavailable');
}
