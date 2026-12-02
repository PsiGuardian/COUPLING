import test from 'node:test';
import assert from 'node:assert/strict';
import {negotiateCapability} from '../src/contractus.js';
const request={capability:'measure.length',contractVersion:'1.0.0',unit:'m',frame:'world'};
const offer={...request,provider:'physical'};
test('exact match returns descriptor, not physical success',()=>{
  assert.deepEqual(negotiateCapability(request,[{...offer,secret:1}]),{status:'accepted',descriptor:offer});
});
test('refuses version, unit and frame mismatches',()=>{
  for(const patch of [{contractVersion:'1.1.0'},{unit:'cm'},{frame:'body'}]) assert.deepEqual(negotiateCapability(request,[{...offer,...patch}]),{status:'refused',reason:'no-compatible-provider'});
});
test('refuses ambiguity and malformed offers',()=>{
  assert.equal(negotiateCapability(request,[offer,{...offer,provider:'other'}]).reason,'ambiguous-provider');
  assert.throws(()=>negotiateCapability(request,[{...offer,provider:''}]));
  assert.throws(()=>negotiateCapability(request,Array(1)));
});
