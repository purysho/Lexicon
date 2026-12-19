import { describe, it, expect } from 'vitest';
// Domain modules are TS; vitest handles via vite transform of imports in test? Import built-free logic by re-implementing imports from src TS.
// Vitest with esbuild transforms imported TS files automatically.
import { normalizeText, spellingMatches, containsAnswer, foldForCompare } from '../src/domain/normalize.ts';
import { parseCsv, parsePasted, toCsv, csvEscapeCell } from '../src/domain/csv.ts';
import { seededRng, shuffle } from '../src/domain/rng.ts';
import { validateChoice, validateMatching, validateSpelling, makeChoiceItems, makeMatchingRound, makeSpellingItems } from '../src/domain/generators.ts';
import { schedule, isDue } from '../src/domain/review.ts';
import { parseBackup, makeBackup } from '../src/domain/backup.ts';
import { makeDeck, makeEntry } from '../src/domain/types.ts';
import fs from 'node:fs';

const E=(term,meaning,extra={})=>makeEntry({term,meaning,...extra});
const deck8=['help 帮助','stair 楼梯','exit 出口','careful 小心','listen 听','ticket 票','water 水','sit down 坐下'].map(s=>{const [t,m]=s.split(' ');return E(t,m);});

describe('normalize & spelling',()=>{
  it('NFC trim collapse',()=>expect(normalizeText('  sit   down ')).toBe('sit down'));
  it('case-insensitive default, strict when requested',()=>{ expect(spellingMatches('HELP',{term:'help'})).toBe(true); expect(spellingMatches('HELP',{term:'help'},true)).toBe(false); });
  it('aliases accepted, fuzzy rejected',()=>{ expect(spellingMatches('bye',{term:'goodbye',aliases:['bye']})).toBe(true); expect(spellingMatches('hepl',{term:'help'})).toBe(false); });
  it('diacritics preserved',()=>expect(spellingMatches('café',{term:'cafe'})).toBe(false));
  it('containsAnswer detects leak',()=>expect(containsAnswer('The word help means…',{term:'help'})).toBe(true));
});
describe('CSV',()=>{
  it('BOM CRLF quotes embedded newline',()=>{ const r=parseCsv('\uFEFFa,"b,c","d""e"\r\n"x\ny",z,w\r\n'); expect(r[0]).toEqual(['a','b,c','d"e']); expect(r[1][0]).toBe('x\ny'); });
  it('unterminated quote throws',()=>expect(()=>parseCsv('"abc')).toThrow());
  it('pasted TSV',()=>expect(parsePasted('apple\t苹果\nexample only')).toEqual([['apple','苹果'],['example only']]));
  it('formula injection escaped',()=>{ expect(csvEscapeCell('=2+5')).toBe("'=2+5"); expect(csvEscapeCell('  @SUM(1)')).toBe("'  @SUM(1)"); expect(csvEscapeCell('normal')).toBe('normal'); const out=toCsv([['=x']]); expect(out.startsWith("'=")).toBe(true); });
});
describe('rng shuffle deterministic',()=>{
  it('seeded shuffle reproducible & permutation',()=>{ const a=[1,2,3,4,5,6,7,8]; const s1=shuffle(a,seededRng(42)); const s2=shuffle(a,seededRng(42)); expect(s1).toEqual(s2); expect([...s1].sort()).toEqual(a); });
});
describe('generators + validator (with duplicates active)',()=>{
  it('choice 2/3/4 valid',()=>{ for(const n of [2,3,4]){ const {items}=makeChoiceItems(deck8,seededRng(7),n); expect(items.length).toBeGreaterThan(0); items.forEach(it2=>expect(validateChoice(it2)).toEqual([])); } });
  it('choice reduces when duplicates make labels collide',()=>{ const dup=[E('a','x'),E('b','x'),E('c','y')]; const {items}=makeChoiceItems(dup,seededRng(1),4); items.forEach(i=>expect(validateChoice(i)).toEqual([])); });
  it('matching bijection / ambiguous rejected',()=>{ const {round,error}=makeMatchingRound(deck8,seededRng(3),6); expect(error).toBeUndefined(); expect(validateMatching(round.pairs)).toEqual([]); const dup=[E('a','x'),E('b','x'),E('c','y'),E('d','z')]; expect(makeMatchingRound(dup,seededRng(1),4).error).toBeTruthy(); });
  it('matching with 1-entry and empty decks',()=>{ expect(makeMatchingRound([E('a','x')],seededRng(1)).round).toBeUndefined(); expect(makeMatchingRound([],seededRng(1)).round).toBeUndefined(); });
  it('spelling ambiguous cue rejected',()=>{ const pool=[E('a','x'),E('b','x'),E('c','y'),E('d','z')]; const {items}=makeSpellingItems(pool,seededRng(1)); expect(items).toHaveLength(2); items.forEach(i=>expect(validateSpelling(i,pool)).toEqual([])); });
  it('validator catches bad choice',()=>{ const bad={entry:deck8[0],options:[deck8[0],deck8[0]],reverse:false}; expect(validateChoice(bad).length).toBeGreaterThan(0); });
  it('randomized invariant sweep',()=>{ for(let seed=0;seed<40;seed++){ const {items}=makeChoiceItems(deck8,seededRng(seed),4); items.forEach(i=>expect(validateChoice(i)).toEqual([])); const m=makeMatchingRound(deck8,seededRng(seed),6); if(m.round) expect(validateMatching(m.round.pairs)).toEqual([]); } });
});
describe('review scheduling fixed clock',()=>{
  const now=new Date('2026-01-01T12:00:00Z');
  it('again/hard/good new',()=>{ expect(schedule(undefined,'d','e','again',now).intervalDays).toBe(0); expect(schedule(undefined,'d','e','hard',now).intervalDays).toBe(1); expect(schedule(undefined,'d','e','good',now).intervalDays).toBe(2); });
  it('good doubles cap 30',()=>{ const r={deckId:'d',entryId:'e',dueAt:now.toISOString(),intervalDays:20,lastRating:'good',updatedAt:now.toISOString()}; expect(schedule(r,'d','e','good',now).intervalDays).toBe(30); });
  it('due check overdue',()=>{ const r=schedule(undefined,'d','e','again',new Date('2026-01-01T00:00:00Z')); expect(isDue(r,now)).toBe(true); });
});
describe('backup validation',()=>{
  it('roundtrip + future version rejected',()=>{ const d=makeDeck('T',[E('a','x')]); const b=makeBackup([d],[],{locale:'en-GB',theme:'light',caseSensitiveSpelling:false,showHints:true}); expect(parseBackup(JSON.stringify(b)).decks).toHaveLength(1); expect(()=>parseBackup(JSON.stringify({...b,schemaVersion:999}))).toThrow(/newer/); });
  it('prototype pollution rejected',()=>{ expect(()=>parseBackup('{"schemaVersion":1,"decks":[],"reviews":[],"__proto__":{"x":1}}')).toThrow(); });
  it('malformed rejected',()=>{ expect(()=>parseBackup('not json')).toThrow(); expect(()=>parseBackup('{"schemaVersion":1}')).toThrow(); });
});
describe('flashcard direction',()=>{
  it('term-first keeps all, meaning-first requires gloss', async()=>{
    const g=await import('../src/domain/generators.ts');
    const entries=[E('hello','你好'),E('only-term','')];
    expect(g.makeFlashcards(entries,seededRng(1),'term-first')).toHaveLength(2);
    const rev=g.makeFlashcards(entries,seededRng(1),'meaning-first');
    expect(rev).toHaveLength(1); expect(rev[0].entry.meaning).toBe('你好'); expect(rev[0].direction).toBe('meaning-first');
  });
});
describe('artifact contract',()=>{
  it('docs/release.md names match builder + workflow',()=>{ const rel=fs.readFileSync('docs/release.md','utf8'); const wf=fs.readFileSync('.github/workflows/desktop-release.yml','utf8'); const b=fs.readFileSync('electron-builder.yml','utf8');
    for(const f of ['Lexicon-Windows-x64-Setup.exe','Lexicon-macOS-arm64.dmg','Lexicon-macOS-x64.dmg','Lexicon-Linux-x64.AppImage','Lexicon-Linux-x64.deb','SHA256SUMS.txt']){ expect(rel).toContain(f); }
    expect(wf).toContain('Lexicon-Windows-x64-Setup.exe'); expect(b).toContain('Lexicon-Windows-x64-Setup.exe'); });
  it('README images exist',()=>{ const r=fs.readFileSync('README.md','utf8'); for(const m of r.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)){ const u=m[1]; if(!u.startsWith('http')) expect(fs.existsSync(u),u).toBe(true); } });
});
