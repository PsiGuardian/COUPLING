// Exact capability negotiation. No implicit unit conversion or provider execution.
const token = x => typeof x === 'string' && x.length > 0 && x.length <= 128;
const version = x => token(x) && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(x);
function descriptor(input, providerRequired) {
  const {capability, contractVersion, unit, frame, provider} = input ?? {};
  if (![capability,unit,frame].every(token) || !version(contractVersion) || (providerRequired && !token(provider))) throw new RangeError('CONTRACTUS descriptor');
  return {capability,contractVersion,unit,frame,...(providerRequired ? {provider} : {})};
}
export function negotiateCapability(request, offers) {
  const wanted = descriptor(request,false);
  if (!Array.isArray(offers)) throw new TypeError('CONTRACTUS offers');
  const rows = Array.from(offers, x=>descriptor(x,true));
  const matches = rows.filter(r=>Object.keys(wanted).every(k=>r[k]===wanted[k]));
  if (!matches.length) return {status:'refused',reason:'no-compatible-provider'};
  if (matches.length!==1) return {status:'refused',reason:'ambiguous-provider'};
  return {status:'accepted',descriptor:matches[0]};
}
