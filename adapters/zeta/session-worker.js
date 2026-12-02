import {dependencies} from './bootstrap.js';
import {createSessionProtocol} from '../../../ZETA/src/sdk.js';
const handle=createSessionProtocol(dependencies);self.addEventListener('message',e=>self.postMessage(handle(e.data)));
