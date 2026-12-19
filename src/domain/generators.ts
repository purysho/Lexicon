import type { Entry } from './types';
import { foldForCompare, normalizeText } from './normalize';
import { shuffle } from './rng';
export type Mode='flashcard'|'matching'|'spelling'|'choice';
export type FlashItem={entry:Entry}; export type ChoiceItem={entry:Entry;options:Entry[];reverse:boolean};
export type SpellItem={entry:Entry;cue:string;cueIsHint:boolean};
export type MatchRound={pairs:Entry[]};
const norm=(s:string)=>foldForCompare(s,false);
export const hasGloss=(e:Entry)=>normalizeText(e.meaning).length>0;

/** Independent validator — separate from generators (playbook §5). Returns errors; empty = valid. */
export function validateChoice(item:ChoiceItem):string[]{
  const errs:string[]=[]; const ids=item.options.map(o=>o.id);
  if(new Set(ids).size!==ids.length) errs.push('duplicate option ids');
  if(!ids.includes(item.entry.id)) errs.push('correct answer missing');
  if(item.options.length<2||item.options.length>4) errs.push('option count out of range');
  const labels=item.options.map(o=>norm(item.reverse?o.term:o.meaning));
  if(new Set(labels).size!==labels.length) errs.push('duplicate normalised labels');
  if(item.options.some(o=>!hasGloss(o)&&!item.reverse)) errs.push('option without gloss');
  return errs;
}
export function validateMatching(pairs:Entry[]):string[]{
  const errs:string[]=[]; if(pairs.length<2) errs.push('too few pairs');
  if(new Set(pairs.map(p=>p.id)).size!==pairs.length) errs.push('duplicate ids');
  const terms=pairs.map(p=>norm(p.term)), glosses=pairs.map(p=>norm(p.meaning));
  if(new Set(terms).size!==terms.length) errs.push('duplicate terms');
  if(new Set(glosses).size!==glosses.length) errs.push('duplicate glosses');
  if(pairs.some(p=>!hasGloss(p))) errs.push('pair without gloss');
  return errs;
}
export function validateSpelling(item:SpellItem, pool:Entry[]):string[]{
  const errs:string[]=[]; const accepted=new Set([norm(item.entry.term),...(item.entry.aliases??[]).map(norm)]);
  // Cue must not uniquely belong to another entry with a different accepted set unless disambiguated.
  const cueN=norm(item.cue);
  for(const e of pool){ if(e.id===item.entry.id) continue; if(norm(e.meaning)===cueN||norm(e.hint??'')===cueN){
    const other=new Set([norm(e.term),...(e.aliases??[]).map(norm)]);
    if(![...other].every(a=>accepted.has(a))) errs.push('ambiguous cue');
  }}
  return errs;
}

export function eligible(entries:Entry[],mode:Mode):Entry[]{
  if(mode==='flashcard') return entries.filter(e=>normalizeText(e.term).length>0);
  return entries.filter(e=>hasGloss(e)&&normalizeText(e.term).length>0);
}
/** Direction: 'term-first' shows term→meaning; 'meaning-first' shows meaning→term (Chinese→English for EN/ZH decks). Eligible pool differs: meaning-first needs a gloss. */
export function makeFlashcards(entries:Entry[],rng:()=>number,direction:'term-first'|'meaning-first'='term-first'){
  const pool = direction==='meaning-first' ? eligible(entries,'choice') : eligible(entries,'flashcard');
  return shuffle(pool,rng).map(entry=>({entry,direction}));
}
export type FlashItemDirection='term-first'|'meaning-first';

export function makeChoiceItems(entries:Entry[],rng:()=>number,optionCount=4,reverse=false):{items:ChoiceItem[];unavailable?:string}{
  const pool=eligible(entries,'choice');
  // Distinct-label pool per direction: drop entries whose display label collides.
  const labelOf=(e:Entry)=>norm(reverse?e.term:e.meaning);
  const byLabel=new Map<string,Entry[]>(); pool.forEach(e=>{ const l=labelOf(e); byLabel.set(l,[...(byLabel.get(l)??[]),e]); });
  const usable=pool.filter(e=>byLabel.get(labelOf(e))!.length===1);
  if(usable.length<2) return {items:[],unavailable:'not-enough-distinct'};
  const n=Math.min(optionCount,usable.length);
  const items:ChoiceItem[]=[];
  for(const target of shuffle(usable,rng)){
    const distractors=shuffle(usable.filter(e=>e.id!==target.id),rng).slice(0,n-1);
    const item:ChoiceItem={entry:target,options:shuffle([target,...distractors],rng),reverse};
    if(validateChoice(item).length===0) items.push(item);
  }
  return {items:shuffle(items,rng)};
}
export function makeMatchingRound(entries:Entry[],rng:()=>number,size=6):{round?:MatchRound;error?:string}{
  const pool=eligible(entries,'matching');
  const termSeen=new Map<string,number>(), glossSeen=new Map<string,number>();
  pool.forEach(e=>{ termSeen.set(norm(e.term),(termSeen.get(norm(e.term))??0)+1); glossSeen.set(norm(e.meaning),(glossSeen.get(norm(e.meaning))??0)+1); });
  const usable=pool.filter(e=>termSeen.get(norm(e.term))===1&&glossSeen.get(norm(e.meaning))===1);
  const n=Math.min(size,usable.length);
  if(n<4) return {error: usable.length<2?'not-enough':'ambiguous-or-insufficient'};
  const pairs=shuffle(usable,rng).slice(0,n);
  if(validateMatching(pairs).length) return {error:'ambiguous-or-insufficient'};
  return {round:{pairs}};
}
export function makeSpellingItems(entries:Entry[],rng:()=>number,{useHint=false}={}):{items:SpellItem[];unavailable?:string}{
  const pool=eligible(entries,'spelling');
  const items:SpellItem[]=[];
  for(const e of shuffle(pool,rng)){
    const cue=useHint&&e.hint?e.hint:e.meaning;
    const item:SpellItem={entry:e,cue,cueIsHint:useHint&&!!e.hint};
    if(validateSpelling(item,pool).length===0) items.push(item);
  }
  if(!items.length) return {items:[],unavailable:'ambiguous-or-insufficient'};
  return {items};
}
export function sampleDeckEntries():Array<{term:string;meaning:string;example:string;partOfSpeech:string;tags:string[]}>{
  return [
    {term:'help',meaning:'帮助',example:'Please help me carry these books.',partOfSpeech:'verb',tags:['classroom']},
    {term:'stair',meaning:'楼梯',example:'Be careful on the stair.',partOfSpeech:'noun',tags:['school']},
    {term:'exit',meaning:'出口',example:'Walk quietly to the exit.',partOfSpeech:'noun',tags:['school']},
    {term:'careful',meaning:'小心',example:'Be careful with the scissors.',partOfSpeech:'adjective',tags:['classroom']},
    {term:'listen',meaning:'听',example:'Listen to your teacher.',partOfSpeech:'verb',tags:['classroom']},
    {term:'ticket',meaning:'票',example:'Keep your ticket safe.',partOfSpeech:'noun',tags:['travel']},
    {term:'water',meaning:'水',example:'May I have some water, please?',partOfSpeech:'noun',tags:['everyday']},
    {term:'sit down',meaning:'坐下',example:'Please sit down and open your book.',partOfSpeech:'phrase',tags:['classroom']},
  ];
}
