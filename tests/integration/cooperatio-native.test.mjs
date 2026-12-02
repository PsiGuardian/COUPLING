import test from 'node:test';import assert from 'node:assert/strict';
import {CooperatioTransport} from '../../adapters/zeta/cooperatio-transport.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
const A='w:human:1',B='w:human:2',goal={metric:'mass',unit:'g'},action={operation:'move',from:'soil',to:'cache',amount:10,unit:'g'};
const frame={objective:goal,context:{operations:['move'],sites:[{id:'soil',destination:false,reachable:true,value:100,sigma:0},{id:'cache',destination:true,reachable:true,value:0,sigma:0,capacity:100}]}};
const signal=(name,unit,value)=>({name,unit,value,sigma:0});
function base({observer,tick}){
 if(![A,B].includes(observer))return [];
 const other=observer===A?B:A,rows=[{id:'presence:'+tick,observer,subject:other,kind:'social-presence',tick,signals:[signal('performer-id','native-id',Number(other.split(':').at(-1)))]}];
 if(observer===A)rows.push({id:'aff:'+tick,observer,subject:'soil',kind:'affordance:move',tick,signals:[signal('available-amount','g',40)]});
 if(tick<=3){const phase=tick%2===0?'action':'outcome',episode=Math.floor(tick/2),mode=observer===A?'witness':'self';
  rows.push({id:'lesson:'+episode+':'+phase,observer,subject:'lesson:'+episode,kind:mode+'-'+phase+':move',tick,signals:[signal('mass','g',phase==='action'?0:10),signal('amount','g',10),signal('performer-id','native-id',2)]});
 }return rows;
}
test('native ZETA observation -> complementary request -> native response -> replay, no physical command',()=>{
 const t=new CooperatioTransport(),sensor=t.sensor(base),s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),sensor);
 for(let tick=0;tick<=3;tick++){s.capture();if(tick%2===1){const i=Math.floor(tick/2),binding={action,actionId:'lesson:'+i+':action',outcomeId:'lesson:'+i+':outcome'};s.learnDemonstration(A,goal,binding);s.learnInvention(B,goal,binding);}if(tick<3)s.step(1);}
 assert.equal(s.socialSkills(A).find(x=>x.actor===B).status,'practiced');assert.equal(s.socialSkills(B).find(x=>x.actor===B).status,'practiced');
 // Controlled observations, not spontaneous social discovery. The native policy may refuse on vital grounds.
 const read=({observer})=>observer===A?[frame]:null;
 const first=t.round(s,read);assert.equal(first.changed.length,1);assert.equal(first.changed[0].status,'offered');
 const saved=s.checkpoint(),transport=t.checkpoint(),u=CooperatioTransport.restore(transport,3),r=PerceptioSession.restore(saved,x=>ZetaGameBridge.restore(x),u.sensor(base));
 s.step(1);r.step(1);const a=t.round(s,read),b=u.round(r,read);assert.deepEqual(a,b);assert.deepEqual(t.checkpoint(),u.checkpoint());assert.deepEqual(s.checkpoint(),r.checkpoint());
 assert.ok(a.changed.some(x=>['accepted','declined'].includes(x.status)));
 assert.equal(s.pendingMaterialAgencies().length,0);assert.equal(s.inventionKnowledge(A,goal)[0].self,0);
});
