// Native clock adapters: trusted provider callbacks; no simulation logic here.
const check=b=>{if(!b)throw Error('TEMPORIS native clock mismatch');};
export function nativeTickPort({id,period,order,readTick,step}){
 check(typeof readTick==='function'&&typeof step==='function');
 return {id,period,order,phase:0,async step(c){check(readTick()===c.tick-1);await step();check(readTick()===c.tick);return {status:'confirmed',provider:id,tick:c.tick,timeQuanta:c.timeQuanta};}};
}
export function nativeDurationPort({id,period,order,phase=0,readSeconds,step,toleranceSeconds=0}){
 check(typeof readSeconds==='function'&&typeof step==='function'&&Number.isFinite(toleranceSeconds)&&toleranceSeconds>=0);
 const close=(actual,expected)=>Number.isFinite(actual)&&Math.abs(actual-expected)<=toleranceSeconds;
 return {id,period,order,phase,async step(c){check(close(readSeconds(),(c.timeNs-c.elapsedNs)/1e9));await step(c.elapsedNs/1e9);check(close(readSeconds(),c.timeNs/1e9));return {status:'confirmed',provider:id,tick:c.tick,timeQuanta:c.timeQuanta};}};
}
