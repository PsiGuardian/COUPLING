// MEMORIA candidate: independent segment verification, external anchor comparison and detached replay.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
const check=(x,m)=>{if(!x)throw Error('MEMORIA: '+m);};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
export function manifest(segment,providers){
 const s=segment;
 check(s?.version===1&&typeof s.world==='string'&&s.world.length>0&&hex(s.genesis)&&hex(s.predecessor)&&hex(s.tip)&&nat(s.first)&&nat(s.last)&&s.first>=1&&s.last>=s.first&&s.last-s.first<1024&&Array.isArray(s.rows)&&s.rows.length===s.last-s.first+1,'segment shape');
 check(Array.isArray(providers)&&providers.length>0&&providers.every(p=>typeof p?.name==='string'&&p.name.length>0&&/^[a-f0-9]{40,64}$/.test(p.commit))&&new Set(providers.map(p=>p.name)).size===providers.length,'provider pins');
 let prior=s.predecessor,seq=s.first-1;const ids=new Set();
 if(s.first===1)check(prior===s.genesis,'genesis link');
 for(const j of s.rows){const q=JSON.parse(j.request),r=JSON.parse(j.result);check(j.seq===++seq&&j.prior===prior&&q.id===j.request_id&&typeof q.id==='string'&&!ids.has(q.id)&&q.expectedSequence===seq-1&&r.sequence===seq&&hex(j.head_digest)&&j.tip===hash([seq,prior,j.request,j.result,j.head_digest]),'entry integrity');ids.add(q.id);prior=j.tip;}
 check(prior===s.tip,'terminal tip');
 const pins=providers.map(p=>({name:p.name,commit:p.commit})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 return {version:1,world:s.world,genesis:s.genesis,first:s.first,last:s.last,predecessor:s.predecessor,tip:s.tip,checkpointHash:s.rows.at(-1).head_digest,segmentHash:hash(s),providers:pins};
}
export function verifySegment(segment,expected){const actual=manifest(segment,expected.providers);check(isDeepStrictEqual(actual,expected),'manifest mismatch');return hash(actual);}
export function verifyAnchor(expected,anchor){check(anchor?.world===expected.world&&anchor.sequence===expected.last&&anchor.tip===expected.tip&&anchor.manifestHash===hash(expected),'external anchor mismatch');return true;}
export function restoreHistorical({api,genesis,segments,world,target,providers}){
 check(api?.version===1&&api.validateCore(genesis)===true&&genesis.sequence===0&&nat(target)&&Array.isArray(segments),'restore input');
 let core=structuredClone(genesis),tip=hash([world,hash(genesis)]);const ids=new Set();
 for(const entry of segments){
  const s=entry.segment,m=entry.manifest;verifySegment(s,m);
  check(isDeepStrictEqual(m.providers,providers)&&s.world===world&&s.genesis===hash([world,hash(genesis)])&&s.first===core.sequence+1&&s.predecessor===tip,'chain continuity');
  for(const j of s.rows){
   if(core.sequence===target)return {core,tip};
   const q=JSON.parse(j.request);check(!ids.has(q.id),'duplicate historical request');ids.add(q.id);
   const n=api.prepareCore(core,q);
   check(api.validateCore(n.core)===true&&n.core.sequence===j.seq&&isDeepStrictEqual(n.result,JSON.parse(j.result))&&hash(n.core)===j.head_digest,'replay mismatch');
   core=n.core;tip=j.tip;
  }
 }
 check(core.sequence===target,'target unavailable');return {core,tip};
}
