import {mm,dot,cross,attachRigid,matrix,rigidInverse} from '../../../MORPHOS/src/index.js';
import {composeDepthFrame} from './depth-compositor.js';
import {nativePartShape} from '../../adapters/morphos/dominium-visual.js';
import {inflateGzip} from './gzip.js';
const check=(v,m)=>{if(!v)throw Error('CORPUS frame: '+m);};
export const CORPUS_STYLE='arkhe-corpus-depth-256-v1';
export function corpusProject(p,direction,elevationIndex,m){const a=direction*2*Math.PI/m.directions,e=m.elevations[elevationIndex],v=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)],r=[Math.cos(a),0,-Math.sin(a)],u=cross(v,r);return [(dot(p,r)/m.worldSize+.5)*m.frameSize,(.5-(dot(p,u)-m.centerAbovePivot)/m.worldSize)*m.frameSize,dot(p,v)];}
export function extractCorpusDepth(raw,view,m){const f=m.actions[view.action];check(f&&Number.isInteger(view.frame)&&view.frame>=0&&view.frame<f.frames&&Number.isInteger(view.direction)&&view.direction>=0&&view.direction<m.directions,'frame index');const px=m.frameSize**2;check(raw instanceof Uint8Array&&raw.length===f.frames*m.directions*px*2,'depth length');const offset=(view.frame*m.directions+view.direction)*px*2,dv=new DataView(raw.buffer,raw.byteOffset+offset,px*2),depth=new Int16Array(px);for(let i=0;i<px;i++)depth[i]=dv.getInt16(i*2,true);return depth;}
export function composeCorpusEquipment({rgba,depth,view,manifest,sockets,equipment}){
 check(manifest.frameSize===256&&sockets&&Array.isArray(equipment)&&equipment.length<=32,'equipment input');
 const scene={parts:equipment.flatMap(e=>{const s=sockets[e.socket];check(Array.isArray(s)&&s.length===16&&s.every(Number.isFinite)&&Array.isArray(e.shape?.parts),'socket or shape');rigidInverse(s);const offset=e.offset?matrix(e.offset):null;if(offset)rigidInverse(offset);const m=e.objectSocket?attachRigid(e.shape,e.objectSocket,s,offset):offset?mm(s,offset):s;return e.shape.parts.map(q=>({...q,matrix:mm(m,q.matrix)}));})};
 return composeDepthFrame({original:rgba,paired:rgba,depth,matches:true},scene,view,manifest,(p,d,e)=>corpusProject(p,d,e,manifest),CORPUS_STYLE);
}
export function composeCorpusFrame({rgba,depth,view,manifest,socket,parts,bodyScale=1}){
 check(manifest.frameSize===256&&socket?.length===16&&socket.every(Number.isFinite)&&Array.isArray(parts)&&parts.length<=32&&Number.isFinite(bodyScale)&&bodyScale>=.5&&bodyScale<=2,'composition input');
 return composeCorpusEquipment({rgba,depth,view,manifest,sockets:{'hand.R':socket},equipment:parts.map(p=>({shape:nativePartShape({...p,shape:{...p.shape,sizeMm:p.shape.sizeMm.map(n=>n/bodyScale)}},{held:true}),socket:'hand.R'}))});
}
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export class CorpusDepthBank{
 #manifest;#spec;#load;#cache=new Map();#pending=new Map();#bytes=0;
 constructor(manifest,spec,load){check(spec.schemaVersion===1&&spec.frameSize===manifest.frameSize&&spec.directions===manifest.directions&&typeof load==='function','manifest');this.#manifest=manifest;this.#spec=spec;this.#load=load;for(const e of spec.assets){check(e.file===`corpus-${e.action}-${e.elevationIndex}.bin.gz`&&e.rawBytes===manifest.actions[e.action].frames*manifest.directions*manifest.frameSize**2*2&&e.rawBytes<=32*1024*1024&&e.bytes>0&&e.bytes<=8*1024*1024&&/^[a-f0-9]{64}$/.test(e.sha256),'asset manifest');}}
 sockets(v){return this.#spec.sockets[v.action]?.[v.frame]??null;}
 socket(v){return this.sockets(v)?.['hand.R']??null;}
 async depth(v){const e=this.#spec.assets.find(x=>x.action===v.action&&x.elevationIndex===v.elevationIndex);check(e,'missing depth asset');let raw=this.#cache.get(e.file);if(raw){this.#cache.delete(e.file);this.#cache.set(e.file,raw);}else{let p=this.#pending.get(e.file);if(!p){check(this.#pending.size<2,'depth queue full');p=(async()=>{const bytes=await this.#load(e.file);check(bytes.length===e.bytes&&hex(await crypto.subtle.digest('SHA-256',bytes))===e.sha256,'depth hash mismatch');const out=await inflateGzip(bytes,e.rawBytes);while(this.#bytes+out.length>32*1024*1024&&this.#cache.size){const k=this.#cache.keys().next().value;this.#bytes-=this.#cache.get(k).length;this.#cache.delete(k);}this.#cache.set(e.file,out);this.#bytes+=out.length;return out;})();this.#pending.set(e.file,p);p.then(()=>this.#pending.delete(e.file),()=>this.#pending.delete(e.file));}raw=await p;}return extractCorpusDepth(raw,v,this.#manifest);}
 get stats(){return {bytes:this.#bytes,pending:this.#pending.size,entries:this.#cache.size};}
}
