export function normalizeText(s:string):string{ return s.normalize('NFC').trim().replace(/\s+/g,' '); }
export function foldForCompare(s:string, caseSensitive=false):string{ const n=normalizeText(s); return caseSensitive? n : n.toLowerCase(); }
export function spellingMatches(input:string, entry:{term:string;aliases?:string[]}, caseSensitive=false):boolean{
  const v=foldForCompare(input, caseSensitive); if(!v) return false;
  const accepted=[entry.term,...(entry.aliases??[])];
  return accepted.some(a=>foldForCompare(a, caseSensitive)===v);
}
/** Detect (crude, non-semantic) that a hint/example contains the answer text. */
export function containsAnswer(text:string|undefined, entry:{term:string;aliases?:string[];meaning?:string}, caseSensitive=false):boolean{
  if(!text) return false; const hay=foldForCompare(text,caseSensitive);
  const needles=[entry.term,...(entry.aliases??[])];
  return needles.some(n=>{ const f=foldForCompare(n,caseSensitive); return f.length>1 && hay.includes(f); });
}
export function distinctLabels(items:{id:string;label:string}[], caseSensitive=false):boolean{
  const seen=new Set<string>(); for(const i of items){ const k=foldForCompare(i.label,caseSensitive); if(seen.has(k)) return false; seen.add(k);} return true;
}
