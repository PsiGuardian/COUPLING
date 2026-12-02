// Durable single-world file authority, on a local filesystem with atomic rename.
import {open,readFile,rename,unlink,realpath} from 'node:fs/promises';
import {dirname,basename,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {nativeFabricationAuthorityDigest as digest} from './native-fabrication-transaction.mjs';
const check=(x,m)=>{if(!x)throw Error('FABRICATIO file authority: '+m);};
const validate=x=>{check(x?.version===1&&typeof x.scope==='string'&&x.checkpoint&&Array.isArray(x.records),'state envelope');return x;};
export class FabricationFileAuthority{
 #path;constructor(path){this.#path=path;}
 static async open(path,initial){
  const dir=await realpath(dirname(path)),a=new FabricationFileAuthority(join(dir,basename(path)));
  try{await a.load();}catch(e){if(e.code!=='ENOENT')throw e;check(initial!==undefined,'initial state required');const ok=await a.#lock(async()=>{try{await a.load();return true;}catch(err){if(err.code!=='ENOENT')throw err;}await a.#publish(validate(initial));return true;});check(ok,'initialization busy');}
  return a;
 }
 async load(){
  const raw=JSON.parse(await readFile(this.#path,'utf8'));check(raw?.version===1&&raw.digest===digest(raw.state),'checksum');return structuredClone(validate(raw.state));
 }
 async #lock(fn){
  let lock;const path=this.#path+'.lock';
  try{lock=await open(path,'wx',0o600);}catch(e){if(e.code==='EEXIST')return false;throw e;}
  try{return await fn();}finally{await lock.close();await unlink(path);}
 }
 async #publish(state){
  const temp=this.#path+'.tmp-'+randomUUID();let renamed=false;
  try{
   const fd=await open(temp,'wx',0o600);try{await fd.writeFile(JSON.stringify({version:1,digest:digest(state),state}));await fd.sync();}finally{await fd.close();}
   await rename(temp,this.#path);renamed=true;const dir=await open(dirname(this.#path),'r');try{await dir.sync();}finally{await dir.close();}
  }finally{if(!renamed)try{await unlink(temp);}catch(e){if(e.code!=='ENOENT')throw e;}}
 }
 async compareAndSwap(expected,next){
  return this.#lock(async()=>{const old=await this.load();if(digest(old)!==expected)return false;validate(next);check(next.scope===old.scope,'scope mismatch');await this.#publish(next);return true;});
 }
}
