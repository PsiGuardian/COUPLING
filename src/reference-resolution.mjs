// A resolver is authoritative for its namespace. No local entity allocation.
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const valid=r=>[r?.provider,r?.kind,r?.key].every(token)&&Number.isSafeInteger(r.generation)&&r.generation>=0;
export async function resolveReference(reference, providers){
 if(!valid(reference)||!(providers instanceof Map)) throw new RangeError('invalid reference');
 const {provider,kind,key,generation}=reference;
 const resolver=providers.get(provider);
 if(typeof resolver!=='function')return {status:'refused',reason:'unknown-provider'};
 const row=await resolver({provider,kind,key,generation});
 if(row===null)return {status:'refused',reason:'absent'};
 if(!valid(row)||row.provider!==provider||row.kind!==kind||row.key!==key)throw new RangeError('invalid resolver result');
 if(row.generation!==generation)return {status:'refused',reason:'stale-generation'};
 return {status:'resolved',reference:{provider,kind,key,generation}};
}
