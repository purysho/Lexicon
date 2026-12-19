import { LIMITS, SCHEMA_VERSION, type Backup, type Deck, type Review, type Settings } from './types';
const DANGEROUS=new Set(['__proto__','constructor','prototype']);
function clean(obj:unknown,depth=0):unknown{
  if(depth>12) throw new Error('Backup too deeply nested.');
  if(Array.isArray(obj)) return obj.map(v=>clean(v,depth+1));
  if(obj&&typeof obj==='object'){ const o:Record<string,unknown>={}; for(const k of Object.keys(obj as Record<string,unknown>)){ if(DANGEROUS.has(k)) throw new Error(`Forbidden key in backup: ${k}`); o[k]=clean((obj as Record<string,unknown>)[k],depth+1);} return o; }
  return obj;
}
const isStr=(v:unknown):v is string=>typeof v==='string';
function validateEntry(e:unknown):void{
  const x=e as Record<string,unknown>;
  if(!isStr(x.id)||!isStr(x.term)||!isStr(x.meaning)) throw new Error('Entry missing id/term/meaning.');
  if(x.term.length>LIMITS.term||x.meaning.length>LIMITS.meaning) throw new Error('Entry exceeds length limits.');
  if(x.example!==undefined&&(!isStr(x.example)||x.example.length>LIMITS.example)) throw new Error('Invalid example.');
  if(x.hint!==undefined&&(!isStr(x.hint)||x.hint.length>LIMITS.hint)) throw new Error('Invalid hint.');
  if(!Array.isArray(x.tags)||x.tags.length>LIMITS.tags||!x.tags.every(isStr)) throw new Error('Invalid tags.');
  if(!Array.isArray(x.aliases)||x.aliases.length>LIMITS.aliases||!x.aliases.every(isStr)) throw new Error('Invalid aliases.');
}
export function parseBackup(text:string):Backup{
  if(new TextEncoder().encode(text).length>LIMITS.importBytes) throw new Error('Backup exceeds 5 MiB limit.');
  let raw:unknown; try{ raw=JSON.parse(text); }catch{ throw new Error('Not valid JSON.'); }
  const data=clean(raw) as Record<string,unknown>;
  if(typeof data.schemaVersion!=='number') throw new Error('Backup missing schemaVersion.');
  if(data.schemaVersion>SCHEMA_VERSION) throw new Error(`Backup schema ${data.schemaVersion} is newer than this app supports (${SCHEMA_VERSION}). Please update Lexicon.`);
  if(data.schemaVersion<1) throw new Error('Unsupported backup schema version.');
  if(!Array.isArray(data.decks)||data.decks.length>LIMITS.decks) throw new Error('Invalid decks list.');
  if(!Array.isArray(data.reviews)) throw new Error('Invalid reviews list.');
  const deckIds=new Set<string>(); let total=0;
  for(const d of data.decks as Deck[]){
    const x=d as unknown as Record<string,unknown>;
    if(!isStr(x.id)||!isStr(x.name)||x.name.length>LIMITS.deckName||!Array.isArray(x.entries)) throw new Error('Invalid deck.');
    if(deckIds.has(x.id)) throw new Error(`Duplicate deck id ${x.id}.`); deckIds.add(x.id);
    if((x.entries as unknown[]).length>LIMITS.entriesPerDeck) throw new Error('Deck exceeds entry limit.');
    total+=(x.entries as unknown[]).length; (x.entries as unknown[]).forEach(validateEntry);
  }
  if(total>LIMITS.totalEntries) throw new Error('Backup exceeds total entry limit.');
  for(const r of data.reviews as Review[]){ const x=r as unknown as Record<string,unknown>; if(!isStr(x.deckId)||!isStr(x.entryId)||!isStr(x.dueAt)) throw new Error('Invalid review record.'); }
  const settings=(data.settings??{locale:'en-GB',theme:'system',caseSensitiveSpelling:false,showHints:true}) as Settings;
  if(!['en-GB','zh-Hans'].includes(settings.locale)) settings.locale='en-GB';
  if(!['light','dark','system'].includes(settings.theme)) settings.theme='system';
  return { schemaVersion:SCHEMA_VERSION, exportedAt:isStr(data.exportedAt)?data.exportedAt:new Date().toISOString(), decks:data.decks as Deck[], reviews:data.reviews as Review[], settings };
}
export function makeBackup(decks:Deck[],reviews:Review[],settings:Settings):Backup{ return { schemaVersion:SCHEMA_VERSION, exportedAt:new Date().toISOString(), decks, reviews, settings }; }
