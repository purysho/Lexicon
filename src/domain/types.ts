export const SCHEMA_VERSION = 1;
export const LIMITS = { decks:100, entriesPerDeck:500, totalEntries:10000, importBytes:5*1024*1024, term:250, meaning:250, alias:250, example:1000, hint:1000, deckName:100, tags:20, aliases:10 } as const;
export type Entry = { id:string; term:string; meaning:string; example?:string; hint?:string; partOfSpeech?:string; tags:string[]; aliases:string[]; updatedAt:string };
export type Deck = { id:string; name:string; targetLanguage:string; glossLanguage:string; entries:Entry[]; createdAt:string; updatedAt:string };
export type Rating = 'again'|'hard'|'good';
export type Review = { deckId:string; entryId:string; dueAt:string; intervalDays:number; lastRating:Rating; updatedAt:string };
export type Settings = { locale:'en-GB'|'zh-Hans'; theme:'light'|'dark'|'system'; caseSensitiveSpelling:boolean; showHints:boolean };
export type Attempt = { entryId:string; mode:'flashcard'|'matching'|'spelling'|'choice'; outcome:'correct'|'incorrect'|'skipped'|'again'|'hard'|'good'; firstAttempt:boolean };
export type Backup = { schemaVersion:number; exportedAt:string; decks:Deck[]; reviews:Review[]; settings:Settings };
export const uid = () => (typeof crypto!=='undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
export const nowIso = () => new Date().toISOString();
export function makeEntry(partial:Partial<Entry>&{term:string;meaning?:string}):Entry{
  return { id:partial.id??uid(), term:partial.term, meaning:partial.meaning??'', example:partial.example||undefined, hint:partial.hint||undefined, partOfSpeech:partial.partOfSpeech||undefined, tags:partial.tags??[], aliases:partial.aliases??[], updatedAt:partial.updatedAt??nowIso() };
}
export function makeDeck(name:string, entries:Entry[]=[]):Deck{ const t=nowIso(); return { id:uid(), name, targetLanguage:'en', glossLanguage:'zh-Hans', entries, createdAt:t, updatedAt:t }; }
