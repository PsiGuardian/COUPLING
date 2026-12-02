import {DurableWorld} from '../src/store.js';
const [path,phase]=process.argv.slice(2);const w=await DurableWorld.open(path,{fault:p=>{if(p===phase)process.kill(process.pid,'SIGKILL')}});await w.execute({id:'cmd:0',expectedRevision:0,kind:'step',args:{}});w.close();
