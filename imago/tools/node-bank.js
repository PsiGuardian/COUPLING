import {readFile} from 'node:fs/promises';import {HistoricalFrameBank} from '../src/frames.js';
export async function nodeBank(options={}){const base=new URL('../assets/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',base),'utf8'));return new HistoricalFrameBank(manifest,{load:async file=>new Uint8Array(await readFile(new URL(file,base))),...options});}
