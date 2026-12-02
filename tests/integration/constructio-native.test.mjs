import test from 'node:test';import assert from 'node:assert/strict';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {ConstructioCoordinator,configurationTransport} from '../../adapters/zeta/constructio.mjs';
import {normalizeIntentio,intentioEvent} from '../../../ZETA/src/intentio.mjs';
import {normalizeConfigurationOffer,configurationOfferEvent} from '../../../ZETA/src/configuratio-consent.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
const A='w:human:1',B='w:human:2',mc={normalizeIntentio,intentioEvent},gc={normalizeConfigurationOffer,configurationOfferEvent};
const sig=(name,unit,value)=>({name,unit,value,sigma:0}),label=(n,v)=>sig(n+':'+v,'label',1),xyz=(p,u,v)=>v.map((x,i)=>sig(p+'-'+['x','y','z'][i],u,x));
function base({observer,tick}){
 if(![A,B].includes(observer))return [];
 const first=observer===A,other=first?B:A,hand=first?'hand-a':'hand-b',otherHand=first?'hand-b':'hand-a',num=first?2:1;
 const r=(id,kind,subject,signals)=>({id:id+':'+tick,observer,subject,kind,tick,signals});
 const f=(body,face,p,n)=>r(face,'configuratio-surface',body,[label('face',face),...xyz('point','m',p),...xyz('normal','scalar',n)]);
 return [f('object','top',[0,.05,0],[0,1,0]),f('ref','bottom',[0,.15,0],[0,-1,0]),r('pivot','configuratio-pivot','object',xyz('point','m',[0,0,0])),r('self-contact','artifex-grip-contact','object',[label('manipulator',hand),...xyz('point','m',[0,0,0]),...xyz('normal','scalar',[1,0,0])]),r('presence','social-presence',other,[sig('performer-id','native-id',num)]),r('peer-contact','configuratio-peer-contact','object',[sig('performer-id','native-id',num),label('manipulator',otherHand)])];
}
test('native private geometric proposal and consent via shared transport, exclusive reservation and replay',()=>{
 const m=new IntentioTransport(mc),g=configurationTransport(gc),c=new ConstructioCoordinator(m,g),sensor=c.sensor(base),s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),sensor);
 const first=c.round(s,()=>null),e=first.mechanical.changed[0];assert.equal(e.status,'offered');assert.deepEqual(first.reserved,[A,B]);
 s.step(1);const second=c.round(s,()=>null);assert.equal(second.mechanical.changed[0].status,'accepted');
 const u=ConstructioCoordinator.restore(c.checkpoint(),1,mc,gc),z=PerceptioSession.restore(s.checkpoint(),x=>ZetaGameBridge.restore(x),u.sensor(base));
 s.step(1);z.step(1);assert.deepEqual(c.round(s,()=>null),u.round(z,()=>null));assert.deepEqual(c.checkpoint(),u.checkpoint());
 const r=c.review(s,e.offer.id);assert.ok(r);assert.equal(r.hypotheses.length,2);assert.deepEqual(r,u.review(z,e.offer.id));assert.deepEqual(s.checkpoint(),z.checkpoint());
 assert.equal(s.pendingMaterialAgencies().length,0);
});
