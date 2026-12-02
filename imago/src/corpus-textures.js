// Browser presentation only. All parts originate in the inventory view; no ownership changes.
import {CorpusDepthBank,composeCorpusFrame} from './corpus-frame.js';
const BASE='/Coupling/imago/assets/';
export async function createCorpusTextures(T,manifest){
 const spec=await fetch(BASE+'corpus-depth.json').then(r=>{if(!r.ok)throw Error('CORPUS manifest');return r.json();});
 const bank=new CorpusDepthBank(manifest,spec,async file=>{const r=await fetch(BASE+file);if(!r.ok)throw Error('CORPUS depth');return new Uint8Array(await r.arrayBuffer());});
 const cache=new Map(),pending=new Map(),failed=new Set(),used=new Set();let serial=0,disposed=false;
 const limit=96;
 function beginFrame(){used.clear();serial++;}
 function endFrame(){while(cache.size>limit){const e=[...cache].filter(([key])=>!used.has(key)).sort((a,b)=>a[1].last-b[1].last)[0];if(!e)break;e[1].texture.dispose();cache.delete(e[0]);}}
 function get(frame,atlas,parts,bodyScale=1){if(disposed||!parts?.length||!atlas?.image)return null;
  const action=Object.keys(manifest.actions).find(a=>manifest.actions[a].paths.includes(frame.path));if(!action)return null;const view={action,frame:frame.frame,direction:frame.direction,elevationIndex:manifest.actions[action].paths.indexOf(frame.path)},socket=bank.socket(view);if(!socket)return null;
  const key=JSON.stringify([view,parts,bodyScale]);const cached=cache.get(key);if(cached){cached.last=serial;used.add(key);return cached.texture;}
  if(pending.has(key)||pending.size>=2||failed.has(key))return null;
  const p=(async()=>{const depth=await bank.depth(view);if(disposed)return;const size=manifest.frameSize,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(atlas.image,view.direction*size,view.frame*size,size,size,0,0,size,size);const rgba=new Uint8Array(ctx.getImageData(0,0,size,size).data);const rendered=composeCorpusFrame({rgba,depth,view,manifest,socket,parts,bodyScale});ctx.putImageData(new ImageData(new Uint8ClampedArray(rendered.pixels),size,size),0,0);if(disposed)return;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;cache.set(key,{texture,last:serial});})();
  pending.set(key,p);p.then(()=>pending.delete(key),e=>{pending.delete(key);if(!String(e.message).includes('queue full')){if(failed.size>=96)failed.clear();failed.add(key);console.error('CORPUS composition unavailable',e);}});return null;
 }
 return {get,beginFrame,endFrame,dispose(){disposed=true;for(const x of cache.values())x.texture.dispose();cache.clear();},stats:()=>({textures:cache.size,depth:bank.stats,pending:pending.size})};
}
