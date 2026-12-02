import {dependencies} from './bootstrap.js';
import {createGameProtocol} from '../../../ZETA/src/game-bridge.js';
const handle=createGameProtocol(dependencies);self.addEventListener('message',e=>self.postMessage(handle(e.data)));
