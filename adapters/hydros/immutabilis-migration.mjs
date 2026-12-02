// Offline migration by deterministic replay from the original genesis.
// The source must be quiescent; destination is not active until verified.
// No native physical writer or publication outside the destination transaction.
import {AevumStore} from './aevum-store.mjs';
import {isDeepStrictEqual} from 'node:util';
const check=(x,m)=>{if(!x)throw Error('IMMUTABILIS: '+m);};
export function migratePerennitas({source,api,worldKey,genesis,destination}){
 const before=source.inspect(),legacy=before.checkpoint;
 check(api.validate(legacy)===true&&api.validateCore(genesis)===true&&genesis.sequence===0,'source/genesis');
 const {history,...expected}=legacy;
 check(Array.isArray(history)&&history.length===legacy.sequence,'history coverage');
 // Verify all operations in memory before creating a destination file.
 let core=structuredClone(genesis);
 for(const e of history){
  const n=api.prepareCore(core,e.request);
  check(isDeepStrictEqual(n.result,e.result),'historical result mismatch');
  core=n.core;
 }
 check(isDeepStrictEqual(core,expected),'final native state mismatch');
 let store;
 try{
  store=AevumStore.create(destination,api,worldKey,genesis);
  for(const e of history){
   const n=store.transact(e.request);
   check(!n.retry&&isDeepStrictEqual(n.result,e.result),'destination replay mismatch');
  }
  const end=store.inspect(),audit=store.audit();
  check(isDeepStrictEqual(end.core,expected)&&audit.sequence===legacy.sequence,'destination audit');
  check(isDeepStrictEqual(source.inspect(),before),'source changed; discard candidate');
  return {sequence:audit.sequence,tip:audit.tip,digest:end.digest,sourceDigest:before.digest,status:'verified-offline-candidate'};
 }finally{store?.close();}
}
