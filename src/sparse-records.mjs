import {encodeCheckpointValue,utf8Length} from './checkpoint-value.mjs';
const check=(v,m)=>{if(!v)throw new Error('SPARSE CHECKPOINT: '+m);};
const keyOf=k=>{check(typeof k==='string'&&k.length>0&&k.length<=256,'key');return k;};
const MAX_RECORD_BYTES=262144;
const encode=value=>{const s=encodeCheckpointValue(value);check(utf8Length(s)<=MAX_RECORD_BYTES,'record size');return s;};
export function createSparseRecords({load,maxKeys,maxBytes}){
 let open=true,failed=false,reads=0,logicalWrites=0,retainedBytes=0;
 const seen=new Map(),dirty=new Set();
 const guarded=fn=>(...args)=>{check(open,'expired transaction');try{return fn(...args);}catch(e){failed=true;throw e;}};
 const get=guarded(key=>{key=keyOf(key);if(!seen.has(key)){check(seen.size<maxKeys,'key budget');const row=load(key);reads++;
  if(row)check(Number.isSafeInteger(row.revision)&&row.revision>0&&typeof row.value==='string','stored record');
  const bytes=row?utf8Length(row.value):0;check(bytes<=MAX_RECORD_BYTES&&retainedBytes+bytes<=maxBytes,'byte budget');retainedBytes+=bytes;
  seen.set(key,{baseRevision:row?.revision??0,current:row??null,bytes});}
  const row=seen.get(key).current;return row?{revision:row.revision,value:JSON.parse(row.value)}:null;});
 const put=guarded((key,expectedRevision,value)=>{key=keyOf(key);check(seen.has(key),'read required');const entry=seen.get(key),prior=entry.current?.revision??0;check(Number.isSafeInteger(expectedRevision)&&expectedRevision===prior&&prior<Number.MAX_SAFE_INTEGER,'revision conflict');const raw=encode(value);
  if(entry.current?.value===raw)return prior;
  const bytes=utf8Length(raw);check(retainedBytes-entry.bytes+bytes<=maxBytes,'byte budget');retainedBytes+=bytes-entry.bytes;entry.bytes=bytes;entry.current={revision:prior+1,value:raw};dirty.add(key);logicalWrites++;return prior+1;});
 return {tx:Object.freeze({get,put}),abort:()=>{open=false;},finish(){check(open&&!failed,'transaction poisoned');open=false;return {rows:Array.from(dirty,key=>({key,...seen.get(key)})),reads,writes:dirty.size,logicalWrites};}};
}
export function sparseLimits(maxKeys,maxBytes){check(Number.isSafeInteger(maxKeys)&&maxKeys>=1&&maxKeys<=65536&&Number.isSafeInteger(maxBytes)&&maxBytes>=1024&&maxBytes<=67108864,'options');}
export function syncResult(value){if(value&&typeof value.then==='function'){Promise.resolve(value).catch(()=>{});throw Error('SPARSE CHECKPOINT: async transaction unsupported');}return value;}
