import type { Deck, Review, Settings } from '../domain/types';
import { SCHEMA_VERSION } from '../domain/types';
const DB='lexicon-db', VER=1;
export type State={decks:Deck[];reviews:Review[];settings:Settings};
export const defaultSettings:Settings={locale:'en-GB',theme:'system',caseSensitiveSpelling:false,showHints:true};
function open():Promise<IDBDatabase>{ return new Promise((res,rej)=>{ const r=indexedDB.open(DB,VER);
  r.onupgradeneeded=()=>{ const db=r.result; if(!db.objectStoreNames.contains('kv')) db.createObjectStore('kv',{keyPath:'k'}); };
  r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function putAll(db:IDBDatabase, state:State):Promise<void>{ return new Promise((res,rej)=>{ const tx=db.transaction('kv','readwrite'); const s=tx.objectStore('kv');
  s.put({k:'decks',v:state.decks}); s.put({k:'reviews',v:state.reviews}); s.put({k:'settings',v:state.settings}); s.put({k:'schema',v:SCHEMA_VERSION});
  tx.oncomplete=()=>res(); tx.onerror=()=>rej(tx.error); }); }
async function getAll(db:IDBDatabase):Promise<State>{ return new Promise((res,rej)=>{ const tx=db.transaction('kv','readonly'); const s=tx.objectStore('kv');
  const out:Record<string,unknown>={}; const reqs=['decks','reviews','settings','schema'].map(k=>{ const rq=s.get(k); rq.onsuccess=()=>{out[k]=(rq.result as {v:unknown}|undefined)?.v;}; return rq; });
  tx.oncomplete=()=>res({decks:(out.decks as Deck[])??[], reviews:(out.reviews as Review[])??[], settings:{...defaultSettings,...(out.settings as Settings|undefined)}});
  tx.onerror=()=>rej(tx.error); }); }
export async function loadState():Promise<State>{ try{ const db=await open(); try{ return await getAll(db);} finally{db.close();} }catch{ return {decks:[],reviews:[],settings:{...defaultSettings}}; } }
export async function saveState(state:State):Promise<void>{ const db=await open(); try{ await putAll(db,state);} finally{db.close();} }
