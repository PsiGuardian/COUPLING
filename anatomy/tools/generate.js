import {readFileSync,writeFileSync} from 'node:fs';
const d=JSON.parse(readFileSync(new URL('../results/reference.json',import.meta.url)));const {rig,manifest,spec,sources}=d;
// Store only the input pose samples, not the numerical oracle, in runtime data.
const frames=Object.fromEntries(Object.keys(spec).map(a=>[a,d.frames.filter(f=>f.action===a).map(({time,pose})=>({time,pose}))]));
writeFileSync(new URL('../src/historical-data.js',import.meta.url),'// Generated from ARKHÉ original rig and atlas bake specification.\nexport const historicalData = '+JSON.stringify({rig,manifest,spec,sources,frames})+';\n');
