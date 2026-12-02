import test from 'node:test';import assert from 'node:assert/strict';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {normalizeIntentio,intentioEvent} from '../../../ZETA/src/intentio.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
const A='w:human:1',B='w:human:2',goal={metric:'mass',unit:'g'};
const first={operation:'extract',from:'soil',to:'cache',unit:'g',amount:20},second={operation:'transfer',from:'cache',to:'store',unit:'g',amount:10};
const frame={objective:goal,context:{operations:['extract','transfer'],sites:['soil','cache','store'].map(id=>({id,reachable:false,value:id==='soil'?100:0,sigma:0,destination:id==='store',capacity:100}))}};
const signal=(name,unit,value)=>({name,unit,value,sigma:0});
function base({observer,tick}){
 if(![A,B].includes(observer))return [];
 const other=observer===A?B:A,rows=[{id:'presence:'+tick,observer,subject:other,kind:'social-presence',tick,signals:[signal('performer-id','native-id',observer===A?2:1)]},...['soil','cache','store'].map((subject,i)=>({id:'pos:'+tick+':'+i,observer,subject,kind:'site-position:natura-world',tick,signals:[signal('x','m',i),signal('z','m',0)]})),{id:'aff:'+tick,observer,subject:'soil',kind:'affordance:extract',tick,signals:[signal('available-amount','g',30)]}];
 if(tick<=3){const phase=tick%2===0?'action':'outcome',i=Math.floor(tick/2);
  for(const [a,mode,teacher] of observer===A?[[first,'self',1],[second,'witness',2]]:[[second,'self',2]]){
   const subject='lesson:'+a.operation+':'+i;rows.push({id:subject+':'+phase,observer,subject,kind:mode+'-'+phase+':'+a.operation,tick,signals:[signal('mass','g',phase==='action'?0:a.amount),signal('amount','g',a.amount),signal('performer-id','native-id',teacher)]});
  }
 }return rows;
}
test('native private practices compose an offer, exact transported reply and deterministic continuation',()=>{
 const codec={normalizeIntentio,intentioEvent},t=new IntentioTransport(codec),sensor=t.sensor(base),s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),sensor);
 for(let tick=0;tick<=3;tick++){s.capture();if(tick%2===1){const i=Math.floor(tick/2),bind=action=>({action,actionId:'lesson:'+action.operation+':'+i+':action',outcomeId:'lesson:'+action.operation+':'+i+':outcome'});s.learnInvention(A,goal,bind(first));s.learnDemonstration(A,goal,bind(second));s.learnInvention(B,goal,bind(second));}if(tick<3)s.step(1);}
 const read=({observer})=>[A,B].includes(observer)?[frame]:null;
 const r=t.round(s,read);assert.equal(r.changed.length,1);assert.equal(r.changed[0].status,'offered');assert.deepEqual(r.changed[0].offer.second,second);
 const u=IntentioTransport.restore(t.checkpoint(),3,codec),z=PerceptioSession.restore(s.checkpoint(),x=>ZetaGameBridge.restore(x),u.sensor(base));
 for(let tick=4;tick<=5;tick++){s.step(1);z.step(1);const a=t.round(s,read),b=u.round(z,read);assert.deepEqual(a,b);assert.deepEqual(t.checkpoint(),u.checkpoint());assert.deepEqual(s.checkpoint(),z.checkpoint());if(tick===4)assert.ok(a.changed.some(x=>['accepted','declined'].includes(x.status)));}
 assert.equal(s.pendingMaterialAgencies().length,0);assert.equal(s.inventionKnowledge(A,goal).find(x=>x.action.operation==='transfer').self,0);
});
