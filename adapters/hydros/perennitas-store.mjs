// PERENNITAS candidate: reuse the existing single-head SQLite engine.
// A store is exclusive to one simulation; never attach a competing native writer.
import {DurableIncarnatioStore} from './incarnatio-store.mjs';
const check=(x,m)=>{if(!x)throw Error('PERENNITAS: '+m);};
function wrap(api,worldKey){
 check(api?.version===1&&typeof api.validate==='function'&&typeof api.prepare==='function'&&typeof worldKey==='string'&&worldKey.length>0&&worldKey.length<=256,'provider/world');
 const validate=c=>{check(c?.format==='synchronia-perennitas-v1'&&c.worldKey===worldKey&&c.sequence===c.synchronia?.sequence,'store identity');return api.validate(c.synchronia);};
 return {version:1,validate,prepare(c,request){
  validate(c);const n=api.prepare(c.synchronia,request);
  check(typeof n.retry==='boolean','prepare result');
  if(n.retry){check(n.checkpoint.sequence===c.sequence,'retry sequence');return {retry:true,checkpoint:c,result:n.result};}
  check(n.checkpoint.sequence===c.sequence+1,'next sequence');
  const checkpoint={format:c.format,worldKey,sequence:n.checkpoint.sequence,synchronia:n.checkpoint};
  validate(checkpoint);return {retry:false,checkpoint,result:n.result};
 }};
}
export class PerennitasStore{
 #store;
 constructor(store){this.#store=store;}
 static create(path,api,worldKey,checkpoint){
  const wrapped=wrap(api,worldKey);
  return new this(DurableIncarnatioStore.create(path,wrapped,{format:'synchronia-perennitas-v1',worldKey,sequence:checkpoint.sequence,synchronia:checkpoint}));
 }
 static open(path,api,worldKey){return new this(DurableIncarnatioStore.open(path,wrap(api,worldKey)));}
 inspect(){const h=this.#store.inspect();return {digest:h.digest,checkpoint:h.checkpoint.synchronia};}
 transact(request){return this.#store.transact(request);}
 close(){this.#store.close();}
}
