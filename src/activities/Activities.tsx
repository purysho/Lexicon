import { useEffect, useMemo, useRef, useState } from 'react';
import type { Attempt, Deck, Entry, Rating } from '../domain/types';
import type { Key, Locale } from '../i18n/index';
import { t } from '../i18n/index';
import { shuffle as fyShuffle, seededRng, cryptoSeed } from '../domain/rng';
import { makeChoiceItems, makeFlashcards, makeMatchingRound, makeSpellingItems, type ChoiceItem, type SpellItem } from '../domain/generators';
import { containsAnswer, spellingMatches } from '../domain/normalize';
import { schedule } from '../domain/review';

export type SessionResult={attempts:Attempt[];onRate:(entryId:string,r:Rating)=>void};
type Tr=(k:Key)=>string;

export function Flashcards({deck,locale,seed,onDone,onRate,onlyIds,direction='term-first'}:{
  deck:Deck;locale:Locale;seed:number;onDone:(a:Attempt[])=>void;onRate:(id:string,r:Rating)=>void;onlyIds?:string[]|null;direction?:'term-first'|'meaning-first'}){
  const tr:Tr=k=>t(locale,k);
  const initial=useMemo(()=>{ const pool=onlyIds? deck.entries.filter(e=>onlyIds.includes(e.id)) : deck.entries;
    return makeFlashcards(pool, seededRng(seed), direction); },[deck,seed,direction]); // eslint-disable-line
  const reversed = direction==='meaning-first';
  const [items,setItems]=useState(initial); const [i,setI]=useState(0); const [revealed,setRevealed]=useState(false);
  const [attempts,setAttempts]=useState<Attempt[]>([]); const [hiddenExSeen]=useState(false); void hiddenExSeen;
  const [seeExample,setSeeExample]=useState(false);
  useEffect(()=>{setItems(initial);setI(0);setRevealed(false);setAttempts([]);setSeeExample(false);},[initial]);
  const cur=items[i];
  if(!cur) return <p>{tr('deck.empty')}</p>;
  const rate=(r:Rating)=>{ onRate(cur.entry.id,r); const a:Attempt={entryId:cur.entry.id,mode:'flashcard',outcome:r,firstAttempt:!attempts.some(x=>x.entryId===cur.entry.id)}; const next=[...attempts,a]; setAttempts(next);
    if(i+1>=items.length) onDone(next); else { setI(i+1); setRevealed(false); setSeeExample(false);} };
  const exampleHidden = !revealed && !seeExample;
  const promptText = reversed ? cur.entry.meaning : cur.entry.term;
  const answerText = reversed ? cur.entry.term : cur.entry.meaning;
  const promptLang = reversed ? 'zh-Hans' : 'en';
  const answerLang = reversed ? 'en' : 'zh-Hans';
  return (<div>
    <p className="pill">{i+1} / {items.length}</p>
    <p className="pill" aria-label={tr('act.direction')}>{reversed?tr('act.dirReverse'):tr('act.dirForward')} · {tr(revealed?'fl.answer':'fl.prompt')}</p>
    <div className="card flashcard" aria-live="polite">
      <div className="big-word" lang={revealed?answerLang:promptLang}>{revealed?answerText:promptText}</div>
      {revealed&&<p style={{textAlign:'center',color:'var(--muted)'}} lang={promptLang}>{promptText}</p>}
      {revealed&&cur.entry.partOfSpeech&&<p style={{textAlign:'center'}}><em>{cur.entry.partOfSpeech}</em></p>}
      {revealed&&!exampleHidden&&cur.entry.example&&<p style={{textAlign:'center'}} lang="en">{cur.entry.example}</p>}
      {revealed&&cur.entry.hint&&!containsAnswer(cur.entry.hint,cur.entry)&&<p style={{textAlign:'center'}}>💡 {cur.entry.hint}</p>}
      {revealed&&cur.entry.hint&&containsAnswer(cur.entry.hint,cur.entry)&&<p style={{textAlign:'center'}} className="note">⚠ Hint hidden — it appears to contain the answer.</p>}
    </div>
    {!revealed?<div className="row"><button className="primary" onClick={()=>setRevealed(true)}>{tr('fl.reveal')}</button>
      <span>{tr('fl.hideExample')}</span></div>
    :<div className="row">
      <button onClick={()=>{setI(Math.max(0,i-1));setRevealed(false);}} disabled={i===0}>{tr('fl.prev')}</button>
      <button className="danger" onClick={()=>rate('again')}>{tr('fl.again')}</button>
      <button onClick={()=>rate('hard')}>{tr('fl.hard')}</button>
      <button className="primary" onClick={()=>rate('good')}>{tr('fl.good')}</button>
      <button onClick={()=>{setItems(fyShuffle(items,seededRng(cryptoSeed())));setI(0);setRevealed(false);}}>{tr('fl.shuffle')}</button>
    </div>}
    <div className="row"><button onClick={()=>{setI((i+1)%items.length);void setRevealed(false);}}>{tr('fl.next')}</button></div>
  </div>);
}

export function Matching({deck,locale,onDone,onlyIds}:{
  deck:Deck;locale:Locale;onDone:(a:Attempt[])=>void;onlyIds?:string[]|null}){
  const tr:Tr=k=>t(locale,k); const rngRef=useRef(seededRng(cryptoSeed()));
  const [round,setRound]=useState(()=>makeMatchingRound(onlyIds?deck.entries.filter(e=>onlyIds.includes(e.id)):deck.entries,rngRef.current,6));
  const [selTerm,setSelTerm]=useState<string|null>(null); const [matched,setMatched]=useState<Set<string>>(new Set());
  const [feedback,setFeedback]=useState(''); const [attempts,setAttempts]=useState<Attempt[]>([]);
  useEffect(()=>{ setRound(makeMatchingRound(onlyIds?deck.entries.filter(e=>onlyIds.includes(e.id)):deck.entries,rngRef.current,6)); setMatched(new Set()); setSelTerm(null); setAttempts([]); setFeedback(''); },[deck.id]); // eslint-disable-line
  if(round.error||!round.round) return <div className="note" role="alert">{round.error==='ambiguous-or-insufficient'?tr('act.ambiguous'):tr('act.unavailable')}</div>;
  const pairs=round.round.pairs;
  const terms=useMemo(()=>fyShuffle(pairs,seededRng(42)),[round]);
  const glosses=useMemo(()=>fyShuffle(pairs,seededRng(99)),[round]);
  const chooseGloss=(e:Entry)=>{
    if(!selTerm) return;
    if(selTerm===e.id){ const m=new Set(matched); m.add(e.id); setMatched(m); setFeedback(tr('spell.correct'));
      const a:Attempt={entryId:e.id,mode:'matching',outcome:'correct',firstAttempt:true}; const next=[...attempts,a]; setAttempts(next);
      if(m.size===pairs.length){ setFeedback(tr('match.done')); setTimeout(()=>onDone(next),600); }
    } else { setFeedback(tr('spell.wrong')+' '+pairs.find(p=>p.id===selTerm)?.term);
      const a:Attempt={entryId:selTerm,mode:'matching',outcome:'incorrect',firstAttempt:true}; setAttempts([...attempts,a]); }
    setSelTerm(null);
  };
  return (<div><p>{tr('match.pickTerm')}</p><p className="feedback" aria-live="polite">{feedback}</p>
    <div className="matchgrid">
      <div className="matchcol">{terms.map(e=>(<button key={e.id} disabled={matched.has(e.id)} className={'matchbtn '+(matched.has(e.id)?'matched':selTerm===e.id?'sel':'')}
        aria-pressed={selTerm===e.id} onClick={()=>setSelTerm(e.id)} lang="en">{e.term}</button>))}</div>
      <div className="matchcol">{glosses.map(e=>(<button key={e.id} disabled={matched.has(e.id)} className={'matchbtn '+(matched.has(e.id)?'matched':'')}
        onClick={()=>chooseGloss(e)} lang="zh-Hans">{e.meaning}</button>))}</div>
    </div>
    {matched.size===pairs.length&&<button className="primary" onClick={()=>{setRound(makeMatchingRound(deck.entries,rngRef.current,6));setMatched(new Set());setFeedback('');}}>{tr('match.newRound')}</button>}
  </div>);
}

export function Spelling({deck,locale,caseSensitive,onDone,onlyIds,showHints}:{
  deck:Deck;locale:Locale;caseSensitive:boolean;onDone:(a:Attempt[])=>void;onlyIds?:string[]|null;showHints:boolean}){
  const tr:Tr=k=>t(locale,k); const rng=useMemo(()=>seededRng(cryptoSeed()),[]);
  const data=useMemo(()=>makeSpellingItems(onlyIds?deck.entries.filter(e=>onlyIds.includes(e.id)):deck.entries,rng),[deck.id]); // eslint-disable-line
  const [idx,setIdx]=useState(0); const [value,setValue]=useState(''); const [state,setState]=useState<'ask'|'correct'|'wrong'>('ask');
  const [attempts,setAttempts]=useState<Attempt[]>([]); const composing=useRef(false);
  const item:SpellItem|undefined=data.items[idx];
  if(data.unavailable||!item) return <div className="note" role="alert">{tr('act.ambiguous')}</div>;
  const submit=()=>{
    if(composing.current) return;
    const ok=spellingMatches(value,item.entry,caseSensitive);
    const a:Attempt={entryId:item.entry.id,mode:'spelling',outcome:ok?'correct':'incorrect',firstAttempt:true};
    setAttempts([...attempts,a]); setState(ok?'correct':'wrong');
  };
  const next=()=>{ if(idx+1>=data.items.length) onDone(attempts); else { setIdx(idx+1); setValue(''); setState('ask'); } };
  const hintText=item.entry.hint&&!containsAnswer(item.entry.hint,item.entry)?item.entry.hint:null;
  return (<div>
    <p className="pill">{idx+1} / {data.items.length}</p>
    <div className="card"><p style={{fontSize:'1.4rem'}} lang="zh-Hans">{item.cue}</p>
    {showHints&&hintText&&<p>💡 {hintText}</p>}
    {item.entry.partOfSpeech&&<p><em>{item.entry.partOfSpeech}</em></p>}</div>
    <label>{tr('spell.placeholder')}<input value={value} disabled={state!=='ask'} autoFocus
      onChange={e=>setValue(e.target.value)}
      onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}}
      onKeyDown={e=>{ if(e.key==='Enter'&&!composing.current){ e.preventDefault(); submit(); } }} /></label>
    <p className="feedback" aria-live="polite">{state==='correct'&&<span className="ok">{tr('spell.correct')} {item.entry.term}</span>}
      {state==='wrong'&&<span className="no">{tr('spell.wrong')} {item.entry.term}</span>}</p>
    <div className="row">{state==='ask'?<button className="primary" onClick={submit}>{tr('spell.check')}</button>
      :<><button className="primary" onClick={next}>{tr('fl.next')}</button>{state==='wrong'&&<button onClick={()=>{setState('ask');}}>{tr('spell.retry')}</button>}</>}</div>
  </div>);
}

export function Choice({deck,locale,onDone,onlyIds,optionCount=4,reverse=false}:{
  deck:Deck;locale:Locale;onDone:(a:Attempt[])=>void;onlyIds?:string[]|null;optionCount?:number;reverse?:boolean}){
  const tr:Tr=k=>t(locale,k);
  const data=useMemo(()=>makeChoiceItems(onlyIds?deck.entries.filter(e=>onlyIds.includes(e.id)):deck.entries,seededRng(cryptoSeed()),optionCount,reverse),[deck.id]); // eslint-disable-line
  const [idx,setIdx]=useState(0); const [picked,setPicked]=useState<string|null>(null); const [attempts,setAttempts]=useState<Attempt[]>([]);
  const item:ChoiceItem|undefined=data.items[idx];
  if(!item) return <div className="note" role="alert">{data.unavailable==='ambiguous-or-insufficient'?tr('act.ambiguous'):tr('act.unavailable')}</div>;
  const choose=(id:string)=>{ if(picked) return; setPicked(id);
    const a:Attempt={entryId:item.entry.id,mode:'choice',outcome:id===item.entry.id?'correct':'incorrect',firstAttempt:true}; setAttempts([...attempts,a]); };
  const next=()=>{ if(idx+1>=data.items.length) onDone(attempts); else { setIdx(idx+1); setPicked(null);} };
  return (<div><p className="pill">{idx+1} / {data.items.length}</p><p>{tr('choice.pick')}</p>
    <div className="card" style={{fontSize:'1.5rem',textAlign:'center'}} lang={reverse?'zh-Hans':'en'}>{reverse?item.entry.meaning:item.entry.term}</div>
    {item.options.map(o=>{ const cls=!picked?'':o.id===item.entry.id?'correct':o.id===picked?'wrong':'';
      return <button key={o.id} className={'opt '+cls} disabled={!!picked} onClick={()=>choose(o.id)} lang={reverse?'en':'zh-Hans'}>{reverse?o.term:o.meaning}</button>; })}
    <p className="feedback" aria-live="polite">{picked?(picked===item.entry.id?<span className="ok">{tr('spell.correct')}</span>:<span className="no">{tr('spell.wrong')} {reverse?item.entry.term:item.entry.meaning}</span>):''}</p>
    {picked&&<button className="primary" onClick={next}>{tr('fl.next')}</button>}
  </div>);
}
export { schedule };
