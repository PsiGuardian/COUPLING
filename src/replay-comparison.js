// R6.2: only derived, non-integer MATTER rigidity/insulation scores may differ
// by at most four binary64 representable steps. All other fields stay exact.
const buffer=new DataView(new ArrayBuffer(8));
function bits(v){buffer.setFloat64(0,v);return buffer.getBigUint64(0);}
export function scoreEquivalent(a,b){
 if(a===b)return true;
 if(typeof a!=='number'||typeof b!=='number'||!Number.isFinite(a)||!Number.isFinite(b)||a<=0||b<=0||Number.isInteger(a)||Number.isInteger(b))return false;
 const x=bits(a),y=bits(b);return (x>y?x-y:y-x)<=4n;
}
function compare(a,b,path,scoreRoot){
 if(a===b)return true;
 if(typeof a!==typeof b||a===null||b===null)return false;
 if(typeof a==='number')return path.length===scoreRoot.length+3&&scoreRoot.every((k,i)=>path[i]===k)&&path.at(-2)==='scores'&&['rigidity','insulation'].includes(path.at(-1))&&scoreEquivalent(a,b);
 if(typeof a!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);if(keys.length!==Object.keys(b).length)return false;
 return keys.every(k=>Object.hasOwn(b,k)&&compare(a[k],b[k],[...path,k],scoreRoot));
}
export const checkpointEquivalent=(actual,expected)=>compare(actual,expected,[],['engine','matter','catalog']);
export const dominiumEquivalent=(actual,expected)=>compare(actual,expected,[],['psyche','zetaCheckpoint','engine','matter','catalog']);
