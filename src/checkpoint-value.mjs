// Portable PERSISTENTIA JSON envelope, no Node or browser storage dependency.
const check=b=>{if(!b)throw Error('PERSISTENTIA invalid checkpoint');};
const maxBytes=64*1024*1024;
function json(x,depth=0,seen=new Set()){
 check(depth<=128);
 if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))return;
 check(x&&typeof x==='object'&&!seen.has(x));seen.add(x);
 if(Array.isArray(x)){check(Object.keys(x).length===x.length);for(let i=0;i<x.length;i++){check(Object.hasOwn(x,i));json(x[i],depth+1,seen);}}
 else{check([Object.prototype,null].includes(Object.getPrototypeOf(x)));for(const k of Object.keys(x))json(x[k],depth+1,seen);}
 seen.delete(x);
}
const encoder=new TextEncoder();
export const utf8Length=s=>/^[\x00-\x7f]*$/.test(s)?s.length:encoder.encode(s).byteLength;
export function encodeCheckpointValue(x){json(x);const s=JSON.stringify(x);check(utf8Length(s)<=maxBytes);return s;}
