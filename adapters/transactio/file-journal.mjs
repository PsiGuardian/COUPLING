// Node-only, single writer. Stale lock recovery requires an operator.
import {openSync,closeSync,readFileSync,writeFileSync,fsyncSync,renameSync,unlinkSync,existsSync,statSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
const MAX=64*1024*1024;
export function openFileJournal(filename){
 const path=resolve(filename),lock=path+'.lock',temp=path+'.tmp',dir=dirname(path);
 const fd=openSync(lock,'wx',0o600);let closed=false;
 const requireOpen=()=>{if(closed)throw Error('TRANSACTIO closed journal');};
 const syncDir=()=>{const d=openSync(dir,'r');try{fsyncSync(d);}finally{closeSync(d);}};
 try{if(existsSync(temp))throw Error('TRANSACTIO orphan temporary file; inspect before recovery');syncDir();}catch(e){closeSync(fd);unlinkSync(lock);throw e;}
 return {
  load(){requireOpen();if(!existsSync(path))return {version:1,entries:[]};if(statSync(path).size>MAX)throw Error('TRANSACTIO journal size');return JSON.parse(readFileSync(path,'utf8'));},
  commit(snapshot){requireOpen();const bytes=Buffer.from(JSON.stringify(snapshot)+'\n');if(bytes.length>MAX)throw Error('TRANSACTIO journal size');const t=openSync(temp,'wx',0o600);try{writeFileSync(t,bytes);fsyncSync(t);}finally{closeSync(t);}renameSync(temp,path);syncDir();},
  close(){if(closed)return;closed=true;closeSync(fd);unlinkSync(lock);syncDir();}
 };
}
