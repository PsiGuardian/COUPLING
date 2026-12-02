// Relay the native representation DTO, not legacy private observations.
const check=b=>{if(!b)throw Error('REPRESENTATION incompatible projection');};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
function validate(v){
 check(v?.schema===1&&typeof v.worldId==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v.worldId)&&nat(v.tick)&&Array.isArray(v.organisms));
 const rows=new Map();
 for(const r of v.organisms){check(r&&['human','animal'].includes(r.kind)&&nat(r.nativeId)&&r.nativeId>0&&r.id===v.worldId+':'+r.kind+':'+r.nativeId&&!rows.has(r.id));rows.set(r.id,r);}
 return rows;
}
export function representationDelta(previous,next){
 const after=validate(next),before=previous?validate(previous):new Map();
 if(previous)check(previous.worldId===next.worldId&&previous.tick<=next.tick);
 const created=[],updated=[],removed=[];
 for(const [id,r] of after){if(!before.has(id))created.push(r);else if(JSON.stringify(r)!==JSON.stringify(before.get(id)))updated.push(r);}
 for(const id of before.keys())if(!after.has(id))removed.push(id);
 return structuredClone({schema:1,worldId:next.worldId,fromTick:previous?.tick??null,tick:next.tick,created,updated,removed});
}
export class RepresentationFeed{
 #client;#previous=null;#queue=Promise.resolve();#projection;
 constructor(client,{projection=null}={}){check(typeof client?.call==='function'&&(projection===null||typeof projection.apply==='function'&&typeof projection.reset==='function'));this.#client=client;this.#projection=projection;}
 #serial(fn){const p=this.#queue.then(fn);this.#queue=p.catch(()=>{});return p;}
 observe({deltaOnly=false}={}){check(typeof deltaOnly==='boolean');return this.#serial(async()=>{const view=await this.#client.call('representation');const delta=representationDelta(this.#previous,view);const packet={view:structuredClone(view),delta};const next=structuredClone(view);const geometry=this.#projection===null?null:this.#projection.apply(structuredClone(packet));this.#previous=next;return this.#projection===null?(deltaOnly?{delta}:packet):deltaOnly?{delta,geometry}:{...packet,geometry};});}
 reset(){return this.#serial(()=>{this.#projection?.reset();this.#previous=null;});}
}

// Read-only observatory sampling; deliberately does not consume the differential feed.
export async function readConvergenceFrame(client,{readPhysicalSnapshot,projectFrame,options}={}){
 check(typeof client?.call==='function'&&typeof readPhysicalSnapshot==='function'&&typeof projectFrame==='function');
 const first=structuredClone(await client.call('representation'));validate(first);
 const stamp={worldId:first.worldId,tick:first.tick},snapshot=structuredClone(await readPhysicalSnapshot(structuredClone(stamp)));
 check(snapshot&&snapshot.worldId===stamp.worldId&&snapshot.tick===stamp.tick);
 const physical=snapshot.physical??null,physiology=snapshot.physiology??[];
 check(Array.isArray(physiology)&&(physical===null||physical.worldId===stamp.worldId&&physical.tick===stamp.tick)&&physiology.every(x=>x.worldId===stamp.worldId&&x.tick===stamp.tick));
 const last=await client.call('representation');validate(last);
 if(JSON.stringify(first)!==JSON.stringify(last))throw Error('CONVERGENCE biological observation changed during sampling');
 return projectFrame({view:first,physical,physiology},structuredClone(options??{}));
}
