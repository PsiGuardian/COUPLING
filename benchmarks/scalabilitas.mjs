import {performance} from 'node:perf_hooks';import {SpatialIndex,eventRangeIndex} from '../src/scalabilitas.mjs';import {ProvenanceGraph} from '../src/causalitas.mjs';
const n=Number(process.argv[2]??10000);if(!Number.isSafeInteger(n)||n<1||n>100000)throw Error('size');
const rows=Array.from({length:n},(_,i)=>({id:'p'+i,position:[i%257,Math.floor(i/257),i%13]}));
const run=(name,fn)=>{const before=performance.now(),heap=process.memoryUsage().heapUsed,result=fn();console.log(JSON.stringify({name,n,ms:performance.now()-before,heapDelta:process.memoryUsage().heapUsed-heap,result}));};
let index;run('index-build',()=>{index=new SpatialIndex(rows);return n;});let count=0;run('indexed-queries',()=>{for(let i=0;i<100;i++)count+=index.within([i,0,0],5).length;return count;});
run('brute-queries',()=>{let sum=0;for(let i=0;i<100;i++)sum+=rows.filter(r=>Math.hypot(r.position[0]-i,r.position[1],r.position[2])<=5).length;if(sum!==count)throw Error('query divergence');return sum;});
const events=rows.map((r,i)=>({id:r.id,provider:'p',timeQuanta:i,kind:'physical',parents:i?['p'+(i-1)]:[]}));let g=new ProvenanceGraph('bench',{limit:n});
run('graph-append',()=>g.appendBatch(events).length);const saved=g.snapshot();run('graph-restore',()=>ProvenanceGraph.restore(saved).snapshot().rows.length);run('event-index',()=>eventRangeIndex(saved.rows).between(0,Math.floor(n/2)).length);
