import {validSubjectiveKind} from './causalitas.mjs';
// VERIFICATIO: independent diagnostics over supplied native witnesses, not a simulator.
const check=(b,m)=>{if(!b)throw Error('VERIFICATIO '+m);};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const text=x=>typeof x==='string'&&x.length>0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const allowed=(x,keys)=>obj(x)&&Object.keys(x).every(k=>keys.includes(k));
const pointer=(p,k)=>p+'/'+String(k).replace(/~/g,'~0').split('/').join('~1');
// Exact JSON comparison; no values in diagnostics. Historical MATTER tolerance stays separate.
export function firstDivergence(a,b,{maxNodes=2000000,maxDepth=128}={}){
 check(nat(maxNodes)&&maxNodes>0&&nat(maxDepth)&&maxDepth>0,'comparison budget');
 let visited=0;const stack=[{a,b,path:'',depth:0}];
 while(stack.length){const r=stack.pop();check(++visited<=maxNodes&&r.depth<=maxDepth,'comparison budget exceeded');
  const x=r.a,y=r.b,valid=v=>v===null||typeof v==='string'||typeof v==='boolean'||finite(v)||Array.isArray(v)||obj(v);
  check(valid(x)&&valid(y),'non-JSON value');
  if(x===null||y===null||typeof x!=='object'||typeof y!=='object'){
   if(x!==y)return {path:r.path,reason:typeof x===typeof y?'value':'type'};continue;
  }
  if(Array.isArray(x)!==Array.isArray(y))return {path:r.path,reason:'type'};
  if(Array.isArray(x)){check(Object.keys(x).length===x.length&&Object.keys(y).length===y.length,'non-dense array');if(x.length!==y.length)return {path:r.path,reason:'length'};check(x.length<=maxNodes-visited-stack.length,'comparison budget exceeded');for(let i=x.length-1;i>=0;i--){check(Object.hasOwn(x,i)&&Object.hasOwn(y,i),'non-dense array');stack.push({a:x[i],b:y[i],path:pointer(r.path,i),depth:r.depth+1});}}
  else{const keys=[...new Set([...Object.keys(x),...Object.keys(y)])].sort();check(keys.length<=maxNodes-visited-stack.length,'comparison budget exceeded');for(const k of keys)if(!Object.hasOwn(x,k)||!Object.hasOwn(y,k))return {path:pointer(r.path,k),reason:'missing-field'};for(let i=keys.length-1;i>=0;i--){const k=keys[i];stack.push({a:x[k],b:y[k],path:pointer(r.path,k),depth:r.depth+1});}}
 }
 return null;
}
export function assertExact(actual,expected){const d=firstDivergence(actual,expected);check(d===null,d?'divergence '+d.reason+' at '+(d.path||'/'):'');return true;}
// Closed native matter inventory: conservation per constituent, not just total mass.
export function closedMatterBalance(before,after){
 const inventory=s=>{
  const m=s?.matter;check(Array.isArray(m?.materials)&&Array.isArray(m.slots),'matter inventory');
  const ids=new Set(),keys=Array.from(m.materials,r=>{const ref=r?.ref;check(text(ref?.id)&&nat(ref.revision),'material identity');return JSON.stringify([ref.id,ref.revision]);});
  check(new Set(keys).size===keys.length,'duplicate constituent');
  const totals=keys.map(()=>0n);
  for(const slot of m.slots){check(text(slot?.id)&&!ids.has(slot.id)&&Array.isArray(slot.grams)&&slot.grams.length===keys.length,'slot identity/shape');ids.add(slot.id);
   for(let i=0;i<keys.length;i++){const phases=slot.grams[i];check(Array.isArray(phases)&&phases.length===3&&Array.from(phases).every(nat),'invalid phase stock');for(const grams of phases)totals[i]+=BigInt(grams);}
  }
  return new Map(keys.map((k,i)=>[k,totals[i]]));
 };
 const a=inventory(before),b=inventory(after);check(a.size===b.size&&[...a.keys()].every(k=>b.has(k)),'constituent inventory changed');
 const rows=[...a].sort(([x],[y])=>x<y?-1:x>y?1:0).map(([k,v])=>({material:JSON.parse(k),beforeGrams:String(v),afterGrams:String(b.get(k)),conserved:v===b.get(k)}));
 return {conserved:rows.every(r=>r.conserved),constituents:rows};
}
const rootKeys=['schema','worldId','tick','capabilities','organisms'];
const caps=['nativeBiology','nativeFauna','objectAcquisition','materialManipulation','gesturalDemonstration'];
const organism=['id','nativeId','kind','ageTicks','body','species','sex','bornTick','parents','stage','growth','gestation','physiology','inheritedMorphology','medium'];
const body=['action','activity','cell','position','positionFrame','goalSite','locomotionMedium','posture','manipulation','objectRefs','targetPosition','executionStatus','intakeReceipt'];
const phys=['health','hydration','rest','satiety','energy','respiratoryReserve','thermalComfort','hygiene','illness','injury'];
const pregnancy=['active','father','conceivedTick','dueTick','elapsedTicks','totalTicks','progress'];
// A v1 public-boundary audit, not an authority to infer absent properties.
export function auditRepresentation(view,native){
 check(allowed(view,rootKeys)&&view.schema===1&&view.worldId===native?.worldId&&view.tick===native.tick&&nat(view.tick)&&allowed(view.capabilities,caps)&&caps.every(k=>typeof view.capabilities[k]==='boolean')&&Array.isArray(view.organisms),'representation envelope');
 check(view.capabilities.nativeBiology===!!native.biology&&view.capabilities.nativeFauna===!!native.fauna&&['objectAcquisition','materialManipulation','gesturalDemonstration'].every(k=>view.capabilities[k]===false),'unsupported authority');
 const expected=new Map();for(const [kind,rows] of [['human',native.agents],['animal',native.fauna?.animals??[]]]){check(Array.isArray(rows),'native population');for(const a of rows){const key=view.worldId+':'+kind+':'+a.id;check(nat(a.id)&&a.id>0&&!expected.has(key),'native identity');expected.set(key,{a,kind});}}
 check(expected.size===view.organisms.length,'population size');
 const lineage=new Map((native.biology?.lineage??[]).map(r=>[r.id,r]));
 const seen=new Set();
 for(const r of view.organisms){
  check(allowed(r,organism)&&expected.has(r.id)&&!seen.has(r.id)&&allowed(r.body,body)&&allowed(r.physiology,phys),'public fields/identity');seen.add(r.id);
  const {a,kind}=expected.get(r.id),v=kind==='human'?a.vita:a,l=kind==='human'?lineage.get(a.id):a;
  check(r.kind===kind&&r.nativeId===a.id&&r.ageTicks===a.age&&r.body.cell===a.cell&&r.species===(kind==='human'?'human':a.species),'native identity/state mismatch');
  check(r.sex===(['female','male'].includes(v?.sex)?v.sex:null)&&r.bornTick===(l?.born??null)&&r.growth===(finite(v?.growth)?v.growth:null)&&r.stage===(kind==='human'&&typeof v?.stage==='string'?v.stage:null)&&r.inheritedMorphology===null,'native biology mismatch');
  if(kind==='animal')check(r.medium===(typeof a.medium==='string'?a.medium:null),'animal medium');else check(!Object.hasOwn(r,'medium'),'unexpected human medium');
  assertExact(r.parents,l?l.parents.map(n=>view.worldId+':'+kind+':'+n):null);
  const nativePhys={};for(const k of phys){const value=kind==='human'&&['respiratoryReserve','thermalComfort','hygiene','illness','injury'].includes(k)?v?.physiology?.[k]:v?.[k];if(finite(value)&&(kind==='human'||['health','hydration','rest','energy'].includes(k)))nativePhys[k]=value;}
  assertExact(r.physiology,nativePhys);
  check(r.body.action===(typeof a.action==='string'?a.action:null)&&r.body.executionStatus==='unknown'&&['posture','manipulation','objectRefs','targetPosition'].every(k=>r.body[k]===null),'unsupported execution claim');
  const n=a.natura,p=n?.position,receipt=n?.lastReceipt;
  const position=p&&finite(p.x)&&finite(p.z)?Object.fromEntries(['x','y','z'].filter(k=>finite(p[k])).map(k=>[k,p[k]])):null;
  assertExact(r.body.position,position);check(r.body.positionFrame===(position?'natura-world':null)&&r.body.activity===(typeof n?.activity==='string'?n.activity:null)&&r.body.goalSite===(typeof n?.goal==='string'?n.goal:null)&&r.body.locomotionMedium===(typeof a.locomotionMedium==='string'?a.locomotionMedium:null),'native movement mismatch');
  const intake=receipt&&nat(receipt.tick)&&receipt.tick<=view.tick&&nat(receipt.grams)&&receipt.grams>0&&['food','water','meat'].includes(receipt.kind)&&(typeof receipt.site==='string'||nat(receipt.site)&&receipt.site>0)?{tick:receipt.tick,site:receipt.site,kind:receipt.kind,...Object.fromEntries(['grams','foodG','drinkG','washG'].filter(k=>finite(receipt[k])).map(k=>[k,receipt[k]]))}:null;
  assertExact(r.body.intakeReceipt,intake);
  const g=v?.gestation;
  if(g===undefined)check(r.gestation===null,'unknown pregnancy');
  else if(g===null)assertExact(r.gestation,{active:false});
  else{const q=r.gestation;check(allowed(q,pregnancy)&&q.active===true&&q.father===view.worldId+':'+kind+':'+g.father&&q.dueTick===g.due&&g.due>view.tick,'pregnancy identity');
   if(g.conceived!==undefined&&g.conceived!==null)check(q.conceivedTick===g.conceived,'pregnancy start');
   if(q.conceivedTick===null)check(q.elapsedTicks===null&&q.totalTicks===null&&q.progress===null,'unknown pregnancy timing');
   else check(nat(q.conceivedTick)&&q.conceivedTick<=view.tick&&q.elapsedTicks===view.tick-q.conceivedTick&&q.totalTicks===g.due-q.conceivedTick&&q.progress===q.elapsedTicks/q.totalTicks,'pregnancy timing');
  }
 }
 return {status:'verified',organisms:seen.size,tick:view.tick};
}
export function auditSubjectiveBatch(rows,{observer,tick,previousSequence=0,version=1}={}){
 check(text(observer)&&nat(tick)&&nat(previousSequence)&&Array.isArray(rows)&&[1,2].includes(version),'subjective envelope');
 let sequence=previousSequence;
 for(const r of rows){check(allowed(r,['id','observer','subject','kind','tick','signals'])&&r.observer===observer&&r.tick===tick&&nat(++sequence)&&r.id==='sense:'+sequence&&text(r.subject)&&!r.subject.startsWith('native-vital:')&&!r.subject.startsWith('agency:')&&Array.isArray(r.signals)&&r.signals.length<=16&&validSubjectiveKind(r.kind,r.signals,version),'subjective identity/fields');const names=new Set();for(const s of r.signals){check(allowed(s,['name','unit','value','sigma'])&&text(s.name)&&text(s.unit)&&finite(s.value)&&finite(s.sigma)&&s.sigma>=0&&!names.has(s.name),'subjective signal');names.add(s.name);}}
 return {status:'verified',sequence,count:rows.length};
}
