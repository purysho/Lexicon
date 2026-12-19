import { useEffect, useMemo, useRef, useState } from 'react';
import type { Attempt, Deck, Entry, Rating, Review, Settings } from './domain/types';
import { LIMITS, SCHEMA_VERSION, makeDeck, makeEntry, uid } from './domain/types';
import { loadState, saveState, defaultSettings, type State } from './storage/db';
import { t, ARTIFACTS, downloadUrl, type Locale, type Key } from './i18n/index';
import { parseCsv, parsePasted, detectHeader, mapColumns, toCsv } from './domain/csv';
import { parseBackup, makeBackup } from './domain/backup';
import { normalizeText, foldForCompare } from './domain/normalize';
import { schedule, dueEntryIds } from './domain/review';
import { sampleDeck } from './domain/sample';
import { Flashcards, Matching, Spelling, Choice } from './activities/Activities';
import Logo from './components/Logo';

const __LEXICON_VERSION__: string = (typeof globalThis !== 'undefined' && (globalThis as unknown as Record<string, unknown>).__LEXICON_VERSION__ as string) || '1.0.0';
type View={kind:'library'}|{kind:'deck',id:string}|{kind:'activity',deckId:string,mode:string,onlyIds:string[]|null,opts:Record<string,unknown>}|{kind:'summary',deckId:string,attempts:Attempt[]}|{kind:'settings'};

function download(filename:string, content:string, mime:string){ const b=new Blob([content],{type:mime}); const u=URL.createObjectURL(b); const a=document.createElement('a'); a.href=u; a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(u),500); }

export default function App(){
  const [state,setState]=useState<State|null>(null); const [view,setView]=useState<View>({kind:'library'});
  const [query,setQuery]=useState(''); const [sort,setSort]=useState<'name'|'recent'>('recent');
  const [saveError,setSaveError]=useState(false); const [notice,setNotice]=useState('');
  const [editing,setEditing]=useState<Entry|null>(null);
  const locale:Settings['locale']=state?.settings.locale??'en-GB'; const tr=(k:Key)=>t(locale,k);
  const saveTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const snapshotRef=useRef<State|null>(null);

  useEffect(()=>{ let alive=true; (async()=>{ const s=await loadState(); if(!alive) return;
    if(s.decks.length===0){ const sd=sampleDeck(); s.decks=[sd]; }
    setState(s); snapshotRef.current=s; window.__lexiconReady=true;
  })(); return ()=>{alive=false;}; },[]);
  useEffect(()=>{ document.documentElement.lang=locale==='zh-Hans'?'zh-Hans':'en-GB';
    const theme=state?.settings.theme??'system'; const dark=theme==='dark'||(theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme=dark?'dark':'light'; },[locale,state?.settings.theme]);
  useEffect(()=>{ if(!state) return; if(saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(()=>{ saveState(state).then(()=>setSaveError(false)).catch(()=>setSaveError(true)); },250); },[state]);

  const patch=(fn:(s:State)=>State)=>setState(prev=>prev?fn(structuredClone(prev)):prev);
  const rate=(deckId:string,entryId:string,r:Rating)=>patch(s=>{ const rev=s.reviews.filter(x=>!(x.deckId===deckId&&x.entryId===entryId)); rev.push(schedule(s.reviews.find(x=>x.deckId===deckId&&x.entryId===entryId),deckId,entryId,r,new Date())); return {...s,reviews:rev}; });
  if(!state) return <main style={{padding:2+'rem'}}>{tr('common.loading')}</main>;
  const decksFiltered=state.decks.filter(d=>d.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):b.updatedAt.localeCompare(a.updatedAt));

  const createDeck=()=>{ const d=makeDeck(locale==='zh-Hans'?'新词卡组':'New deck'); patch(s=>({...s,decks:[...s.decks,d]})); setView({kind:'deck',id:d.id}); };
  const deleteDeck=(id:string)=>{ if(!confirm(tr('lib.confirmDelete'))) return; patch(s=>({...s,decks:s.decks.filter(d=>d.id!==id),reviews:s.reviews.filter(r=>r.deckId!==id)})); setView({kind:'library'}); };
  const duplicateDeck=(d:Deck)=>{ const c=structuredClone(d); c.id=uid(); c.name=d.name+' (copy)'; c.entries=c.entries.map(e=>({...e,id:uid()})); patch(s=>({...s,decks:[...s.decks,c]})); };
  const renameDeck=(d:Deck)=>{ const n=prompt(tr('lib.rename'),d.name); if(!n?.trim()) return; patch(s=>({...s,decks:s.decks.map(x=>x.id===d.id?{...x,name:n.trim().slice(0,LIMITS.deckName),updatedAt:new Date().toISOString()}:x)})); };

  const currentDeck='deckId' in view? state.decks.find(d=>d.id===(view as Extract<View,{deckId:string}>).deckId):undefined;
  const deckViewDeck=view.kind==='deck'? state.decks.find(d=>d.id===view.id):undefined;

  return (<div>
    <header className="topbar">
      <a className="logo" href="#" onClick={e=>{e.preventDefault();setView({kind:'library'});}}>
        <Logo/><span><h1 style={{display:'inline'}}>Lexicon</h1> <span className="tag">{tr('app.tagline')}</span></span>
      </a>
      <span className="spacer"/>
      <nav className="topnav" aria-label={tr('nav.decks')}>
        <button onClick={()=>setView({kind:'library'})}>{tr('nav.decks')}</button>
        <button onClick={()=>setView({kind:'settings'})}>{tr('nav.settings')}</button>
      </nav>
      <select aria-label={tr('set.locale')} value={locale} onChange={e=>patch(s=>({...s,settings:{...s.settings,locale:e.target.value as Locale}}))} style={{width:'auto'}}>
        <option value="en-GB">English</option><option value="zh-Hans">简体中文</option></select>
    </header>
    {saveError&&<div className="note" role="alert" style={{margin:'1rem'}}>{tr('common.saveFailed')}</div>}
    {notice&&<div className="note" style={{margin:'1rem'}} aria-live="polite">{notice} <button onClick={()=>setNotice('')}>OK</button></div>}
    <div className="layout">
      <aside className="sidebar" aria-label={tr('nav.decks')}>
        <div className="row between"><strong>{tr('lib.title')}</strong><button className="primary" onClick={createDeck}>+ {tr('lib.new')}</button></div>
        <label className="sr-only" htmlFor="q">{tr('lib.search')}</label>
        <input id="q" placeholder={tr('lib.search')} value={query} onChange={e=>setQuery(e.target.value)} style={{margin:'0.6rem 0'}}/>
        <label>{tr('lib.sort')} <select value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="recent">{locale==='zh-Hans'?'最近':'Recent'}</option><option value="name">{locale==='zh-Hans'?'名称':'Name'}</option></select></label>
        {decksFiltered.map(d=>(<div key={d.id} className="card" style={{marginTop:'.6rem'}}>
          <button style={{border:'none',background:'none',fontWeight:700,textAlign:'left',padding:0}} onClick={()=>setView({kind:'deck',id:d.id})}>{d.name}</button>
          <div style={{fontSize:'.85rem',color:'var(--muted)'}}>{d.entries.length} {tr('lib.entries')}</div>
          <div className="row"><button onClick={()=>renameDeck(d)}>{tr('lib.rename')}</button><button onClick={()=>duplicateDeck(d)}>{tr('lib.duplicate')}</button><button className="danger" onClick={()=>deleteDeck(d.id)}>{tr('lib.delete')}</button></div>
        </div>))}
        {state.decks.length===0&&<p>{tr('lib.empty')}</p>}
        <DownloadPanel locale={locale}/>
      </aside>
      <main className="main">
        {view.kind==='library'&&(<>
          <h2>{tr('lib.title')}</h2>
          <p>{tr('app.tagline')} · v{__LEXICON_VERSION__}</p>
          <div className="card"><h3>{tr('lib.sample')}</h3><p>{decksFiltered[0]?.name??''}</p>
            <button className="amber" onClick={()=>{ const sd=state.decks[0]; if(sd) setView({kind:'deck',id:sd.id}); }}>{tr('lib.openSample')}</button></div>
          <h3>{tr('act.title')}</h3>
          <div className="note">{tr('common.offline')} · {tr('set.downloadNote')}</div>
        </>)}
        {view.kind==='deck'&&deckViewDeck&&<DeckView deck={deckViewDeck} state={state} locale={locale} patch={patch} rate={rate}
          setEditing={setEditing} setNotice={setNotice} onActivity={(mode,onlyIds,opts)=>setView({kind:'activity',deckId:deckViewDeck.id,mode,onlyIds,opts})}
          onBack={()=>setView({kind:'library'})} editing={editing}/>}
        {view.kind==='activity'&&currentDeck&&<ActivityView deck={currentDeck} view={view} locale={locale} state={state}
          onRateEntry={(id,r)=>rate(currentDeck.id,id,r)}
          onDone={a=>setView({kind:'summary',deckId:currentDeck.id,attempts:a})} onExit={()=>setView({kind:'deck',id:currentDeck.id})}/>}
        {view.kind==='summary'&&(<Summary attempts={view.attempts} deck={state.decks.find(d=>d.id===view.deckId)} locale={locale}
          onRestart={(ids)=>{ const d=state.decks.find(x=>x.id===view.deckId); if(d) setView({kind:'activity',deckId:d.id,mode:'flashcard',onlyIds:ids,opts:{}}); }}
          onBack={()=>setView({kind:'deck',id:view.deckId})}/>)}
        {view.kind==='settings'&&<SettingsView state={state} patch={patch} locale={locale} setNotice={setNotice}/>}
      </main>
    </div>
  </div>);
}

function DownloadPanel({locale}:{locale:Locale}){
  const tr=(k:Key)=>t(locale,k);
  return (<section aria-label={tr('dl.title')} style={{marginTop:'1rem'}}>
    <h3>{tr('dl.title')}</h3>
    {ARTIFACTS.map(a=>(<p key={a.file}><a className={a.cls+' pill'} style={{display:'block',textAlign:'center',padding:'.55rem'}} href={downloadUrl(a.file)} rel="noopener">{a.name}</a></p>))}
    <p style={{fontSize:'.82rem'}}>{tr('set.downloadNote')}</p>
  </section>);
}

function DeckView({deck,state,locale,patch,rate,setEditing,setNotice,onActivity,onBack,editing}:{
  deck:Deck;state:State;locale:Locale;patch:(f:(s:State)=>State)=>void;rate:(d:string,e:string,r:Rating)=>void;
  setEditing:(e:Entry|null)=>void;setNotice:(s:string)=>void;onActivity:(m:string,ids:string[]|null,o:Record<string,unknown>)=>void;onBack:()=>void;editing:Entry|null}){
  const tr=(k:Key)=>t(locale,k); const [showImport,setShowImport]=useState(false);
  const dueIds=useMemo(()=>dueEntryIds(state.reviews,deck.id,deck.entries.filter(e=>!state.reviews.some(r=>r.deckId===deck.id&&r.entryId===e.id)).map(e=>e.id),new Date()),[state,deck.id]);
  const dueCount=deck.entries.filter(e=>dueIds.has(e.id)).length;
  const [optCount,setOptCount]=useState(4); const [batch,setBatch]=useState(6); const [reverse,setReverse]=useState(false); const [useHint,setUseHint]=useState(false);
  const saveEntry=(e:Entry)=>{ patch(s=>({...s,decks:s.decks.map(d=>{ if(d.id!==deck.id) return d; const exists=d.entries.some(x=>x.id===e.id); return {...d,updatedAt:new Date().toISOString(),entries: exists? d.entries.map(x=>x.id===e.id?e:x) : [...d.entries,e]}; })})); setEditing(null); };
  const modeCards:[string,Key,Key,string][]=[['flashcard','act.flash','act.flash.d','🃏'],['matching','act.match','act.match.d','🧩'],['spelling','act.spell','act.spell.d','✏️'],['choice','act.choice','act.choice.d','🎯']];
  return (<div>
    <button onClick={onBack}>{tr('deck.back')}</button>
    <h2>{deck.name}</h2>
    <p><span className="pill">{deck.entries.length} {tr('lib.entries')}</span> <span className="pill">{dueCount} {tr('deck.due')}</span></p>
    <div className="row">
      <button className="primary" onClick={()=>setEditing(makeEntry({term:'',meaning:''}) as Entry)}>{tr('deck.addEntry')}</button>
      <button onClick={()=>setShowImport(v=>!v)}>{tr('deck.import')}</button>
      <button onClick={()=>{ const rows=[['term','meaning','example','hint','partOfSpeech','tags'],...deck.entries.map(e=>[e.term,e.meaning,e.example??'',e.hint??'',e.partOfSpeech??'',e.tags.join(';')])]; download(deck.name.replace(/[^\w-]+/g,'-')+'.csv',toCsv(rows),'text/csv'); }}>{tr('deck.exportCsv')}</button>
      <button onClick={()=>download('lexicon-backup.json',JSON.stringify(makeBackup(state.decks,state.reviews,state.settings),null,2),'application/json')}>{tr('deck.exportJson')}</button>
      <button className="danger" onClick={()=>{ if(confirm(tr('deck.confirmReset'))) patch(s=>({...s,reviews:s.reviews.filter(r=>r.deckId!==deck.id)})); }}>{tr('deck.reset')}</button>
    </div>
    {editing&&<EntryEditor entry={editing} locale={locale} onSave={saveEntry} onCancel={()=>setEditing(null)}
      onDelete={editing.id&&deck.entries.some(e=>e.id===editing.id)?()=>{ if(confirm(tr('edit.delete'))) { patch(s=>({...s,decks:s.decks.map(d=>d.id!==deck.id?d:{...d,entries:d.entries.filter(x=>x.id!==editing.id)}),reviews:s.reviews.filter(r=>!(r.deckId===deck.id&&r.entryId===editing.id))})); setEditing(null);} }:undefined}/>}
    {showImport&&<ImportPanel deck={deck} locale={locale} onCommit={(rows)=>{ patch(s=>({...s,decks:s.decks.map(d=>d.id!==deck.id?d:{...d,entries:[...d.entries,...rows]}),})); setShowImport(false); setNotice(locale==='zh-Hans'?'导入完成。':'Import complete.'); }}/>}
    <h3>{tr('act.title')}</h3>
    <section className="card" aria-label={tr('act.setup')}><h4>{tr('act.setup')}</h4>
      <div className="row">
        <label>{tr('act.options')} <select value={optCount} onChange={e=>setOptCount(+e.target.value)} style={{width:'auto'}}><option>2</option><option>3</option><option>4</option></select></label>
        <label>{tr('act.batch')} <select value={batch} onChange={e=>setBatch(+e.target.value)} style={{width:'auto'}}><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option></select></label>
        <label><input type="checkbox" checked={reverse} onChange={e=>setReverse(e.target.checked)} style={{width:'auto'}}/> {tr('act.reverse')} ({tr('act.dirReverse')})</label>
        <label>{tr('act.direction')} <select aria-label={tr('act.direction')} value={reverse?'meaning-first':'term-first'} onChange={e=>setReverse(e.target.value==='meaning-first')} style={{width:'auto'}}>
          <option value="term-first">{tr('act.dirForward')}</option><option value="meaning-first">{tr('act.dirReverse')}</option></select></label>
        <label><input type="checkbox" checked={useHint} onChange={e=>setUseHint(e.target.checked)} style={{width:'auto'}}/> {tr('act.hintCue')}</label>
        <label><input type="checkbox" checked={state.settings.caseSensitiveSpelling} onChange={e=>patch(s=>({...s,settings:{...s.settings,caseSensitiveSpelling:e.target.checked}}))} style={{width:'auto'}}/> {tr('act.sensitive')}</label>
      </div></section>
    <div className="grid">{modeCards.map(([mode,title,desc,icon])=>(
      <div className="card" key={mode}><h4>{icon} {tr(title)}</h4><p>{tr(desc)}</p>
        <button className="primary" onClick={()=>onActivity(mode,null,{optCount,batch,reverse,useHint})}>{tr('act.start')}</button></div>))}
      <div className="card"><h4>📅 {tr('act.due')}</h4><p>{dueCount} {tr('deck.due')}</p>
        <button className="primary" disabled={dueCount===0} onClick={()=>onActivity('flashcard',[...dueIds],{})}>{tr('act.start')}</button></div>
    </div>
    <h3>{tr('lib.entries')} ({deck.entries.length})</h3>
    {deck.entries.length===0&&<p>{tr('deck.empty')}</p>}
    <div style={{overflowX:'auto'}}><table><thead><tr><th>{tr('edit.term')}</th><th>{tr('edit.meaning')}</th><th>{tr('edit.example')}</th><th></th></tr></thead>
    <tbody>{deck.entries.slice(0,120).map(e=>(<tr key={e.id}><td lang="en">{e.term}</td><td lang="zh-Hans">{e.meaning}</td><td lang="en">{e.example??''}</td>
      <td><button onClick={()=>setEditing({...e})}>{tr('edit.save')}</button></td></tr>))}</tbody></table></div>
    {deck.entries.length>120&&<p>… {deck.entries.length-120}+ ({locale==='zh-Hans'?'已分页显示前 120 条':'showing first 120'})</p>}
  </div>);
}

function EntryEditor({entry,locale,onSave,onCancel,onDelete}:{entry:Entry;locale:Locale;onSave:(e:Entry)=>void;onCancel:()=>void;onDelete?:()=>void}){
  const tr=(k:Key)=>t(locale,k); const [f,setF]=useState(entry);
  const set=(k:keyof Entry,v:string)=>setF({...f,[k]:v,updatedAt:new Date().toISOString()} as Entry);
  return (<form className="card" onSubmit={e=>{e.preventDefault(); if(!f.term.trim()) return; onSave({...f,term:normalizeText(f.term),meaning:normalizeText(f.meaning),tags:f.tags.filter(Boolean),aliases:f.aliases.filter(Boolean)});}}>
    <h4>{tr('edit.term')}</h4>
    <label>{tr('edit.term')}<input required maxLength={LIMITS.term} value={f.term} onChange={e=>set('term',e.target.value)}/></label>
    <label>{tr('edit.meaning')}<input maxLength={LIMITS.meaning} value={f.meaning} onChange={e=>set('meaning',e.target.value)}/></label>
    <label>{tr('edit.example')}<input maxLength={LIMITS.example} value={f.example??''} onChange={e=>set('example',e.target.value)}/></label>
    <label>{tr('edit.hint')}<input maxLength={LIMITS.hint} value={f.hint??''} onChange={e=>set('hint',e.target.value)}/></label>
    <label>{tr('edit.pos')}<input value={f.partOfSpeech??''} onChange={e=>set('partOfSpeech',e.target.value)}/></label>
    <label>{tr('edit.tags')}<input value={f.tags.join(', ')} onChange={e=>setF({...f,tags:e.target.value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,LIMITS.tags)})}/></label>
    <label>{tr('edit.aliases')}<input value={f.aliases.join(', ')} onChange={e=>setF({...f,aliases:e.target.value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,LIMITS.aliases)})}/></label>
    <div className="row"><button type="submit" className="primary">{tr('edit.save')}</button><button type="button" onClick={onCancel}>{tr('edit.cancel')}</button>
    {onDelete&&<button type="button" className="danger" onClick={onDelete}>{tr('edit.delete')}</button>}</div>
  </form>);
}

function ImportPanel({deck,locale,onCommit}:{deck:Deck;locale:Locale;onCommit:(es:Entry[])=>void}){
  const tr=(k:Key)=>t(locale,k); const [text,setText]=useState(''); const [rows,setRows]=useState<string[][]|null>(null); const [map,setMap]=useState<Record<string,number>>({term:0,meaning:1}); const [err,setErr]=useState('');
  const preview=()=>{
    try{ const src=text; const parsed = src.trim().startsWith('{')? null : (/[",\r\n]/.test(src)&&src.includes(','))? parseCsv(src) : parsePasted(src);
      if(!parsed){ setErr(locale==='zh-Hans'?'此面板用于表格导入；JSON 备份请在设置中导入。':'Use Settings to import JSON backups.'); return; }
      const hi=detectHeader(parsed); const cols=mapColumns(hi===0?parsed[0]!:null); setMap(cols); setRows(hi===0?parsed.slice(1):parsed); setErr('');
    }catch(e){ setErr(e instanceof Error?e.message:tr('err.generic')); }
  };
  const onFile=async(file:File)=>{ if(file.size>LIMITS.importBytes){ setErr(locale==='zh-Hans'?'文件超过 5 MiB。':'File exceeds 5 MiB.'); return; } const txt=await file.text(); setText(txt); };
  const ti=map.term??0, mi=map.meaning??1, ei=map.example;
  const entries:Entry[]=(rows??[]).map(r=>makeEntry({term:(r[ti]??'').trim(),meaning:(r[mi]??'').trim(),example:ei!==undefined?(r[ei]??'').trim()||undefined:undefined}));
  const existing=new Set(deck.entries.map(e=>foldForCompare(e.term)));
  return (<section className="card"><h4>{tr('deck.import')}</h4>
    <label>{tr('imp.paste')}<textarea rows={5} value={text} onChange={e=>setText(e.target.value)} placeholder={'apple\t苹果\nwindow\t窗户'}/></label>
    <label>{tr('imp.file')}<input type="file" accept=".csv,.txt,.tsv,text/csv" onChange={e=>{const f=e.target.files?.[0]; if(f) void onFile(f);}}/></label>
    <div className="row"><button onClick={preview}>{tr('imp.preview')}</button></div>
    {err&&<p className="no" role="alert">{err}</p>}
    {rows&&(<div><p>{locale==='zh-Hans'?'将添加':'Adding'} {entries.length} · {locale==='zh-Hans'?'上限':'Limits'}: {deck.entries.length}/{LIMITS.entriesPerDeck}</p>
      <table><thead><tr><th>{tr('edit.term')}</th><th>{tr('edit.meaning')}</th><th>{tr('imp.duplicate')}/{tr('imp.blankGloss')}</th></tr></thead>
      <tbody>{entries.slice(0,30).map((e,i)=>(<tr key={i}><td>{e.term}</td><td>{e.meaning}</td><td>{existing.has(foldForCompare(e.term))?tr('imp.duplicate'):''} {!e.meaning?tr('imp.blankGloss'):''}</td></tr>))}</tbody></table>
      <button className="primary" disabled={entries.length===0||deck.entries.length+entries.length>LIMITS.entriesPerDeck} onClick={()=>onCommit(entries)}>{tr('imp.commit')}</button></div>)}
  </section>);
}

function ActivityView({deck,view,locale,state,onDone,onExit,onRateEntry}:{deck:Deck;view:Extract<View,{kind:'activity'}>;locale:Locale;state:State;onDone:(a:Attempt[])=>void;onExit:()=>void;onRateEntry:(id:string,r:Rating)=>void}){
  const tr=(k:Key)=>t(locale,k); const [projector,setProjector]=useState(false); const [revealed,setRevealed]=useState(false);
  const [projIdx,setProjIdx]=useState(0); const [projReversed,setProjReversed]=useState(false);
  const frozen=useMemo(()=>structuredClone(deck),[deck.id]); // eslint-disable-line
  useEffect(()=>{ const h=(e:KeyboardEvent)=>{ if(projector&&e.key==='Escape') setProjector(false); if(projector&&e.key===' '){e.preventDefault();setRevealed(true);} };
    window.addEventListener('keydown',h); return ()=>window.removeEventListener('keydown',h); },[projector]);
  const opts=view.opts as {optCount?:number;batch?:number;reverse?:boolean;useHint?:boolean};
  const rate=(id:string,r:Rating)=>{ onRateEntry(id,r); };
  const content=(<div>
    <div className="row between"><h2>{deck.name}</h2><div className="row">
      <button onClick={()=>{setProjector(true);setRevealed(false);}}>🖥 Projector</button>
      <button onClick={onExit}>{tr('deck.back')}</button></div></div>
    {projector?(<ProjectorView deck={frozen} reversed={(opts.reverse??false)?true:projReversed} startReversed={!!opts.reverse} onToggleDir={()=>setProjReversed(v=>!v)} revealed={revealed} setRevealed={setRevealed} onExit={()=>setProjector(false)} locale={locale}/>)
    : view.mode==='flashcard'?<FlashcardWrap deck={frozen} locale={locale} onlyIds={view.onlyIds} direction={(opts.reverse??false)?'meaning-first':'term-first'} onDone={onDone} onRateEntry={(id,r)=>{ const rev=state.reviews.find(x=>x.deckId===deck.id&&x.entryId===id); void rev; rate(id,r); }}/>
    : view.mode==='matching'?<Matching deck={frozen} locale={locale} onDone={onDone} onlyIds={view.onlyIds}/>
    : view.mode==='spelling'?<Spelling deck={frozen} locale={locale} caseSensitive={state.settings.caseSensitiveSpelling} onDone={onDone} onlyIds={view.onlyIds} showHints={state.settings.showHints}/>
    : <Choice deck={frozen} locale={locale} onDone={onDone} onlyIds={view.onlyIds} optionCount={opts.optCount??4} reverse={opts.reverse??false}/>}
  </div>);
  return content;
}
function FlashcardWrap({deck,locale,onlyIds,onDone,onRateEntry,direction='term-first'}:{deck:Deck;locale:Locale;onlyIds:string[]|null;direction?:'term-first'|'meaning-first';onDone:(a:Attempt[])=>void;onRateEntry?:(id:string,r:Rating)=>void}){
  const [pending,setPending]=useState<Array<[string,Rating]>>([]);
  useEffect(()=>()=>{ pending.forEach(([id,r])=>onRateEntry?.(id,r)); },[pending]); // eslint-disable-line
  return <Flashcards deck={deck} locale={locale} seed={12345} onlyIds={onlyIds} direction={direction} onDone={onDone} onRate={(id,r)=>{ setPending(p=>[...p,[id,r]]); onRateEntry?.(id,r); }}/>;
}
function ProjectorView({deck,reversed,startReversed,onToggleDir,revealed,setRevealed,onExit,locale}:{
  deck:Deck;reversed:boolean;startReversed?:boolean;onToggleDir:()=>void;revealed:boolean;setRevealed:(v:boolean)=>void;onExit:()=>void;locale:Locale}){
  const tr=(k:Key)=>t(locale,k); const [idx,setIdx]=useState(0); const [localRev,setLocalRev]=useState<boolean|null>(null);
  const effectiveReversed = localRev ?? reversed;
  const entries=deck.entries.filter(e=>e.term&&e.meaning); const cur=entries[idx%Math.max(1,entries.length)];
  if(!cur) return <div className="projector card"><p>{tr('deck.empty')}</p><button onClick={onExit}>{tr('proj.exit')}</button></div>;
  const rev=effectiveReversed; const prompt=rev?cur.meaning:cur.term, answer=rev?cur.term:cur.meaning;
  return (<div className="projector card" role="region" aria-label="Projector">
    <p className="pill">{idx+1} / {entries.length} · {rev?tr('act.dirReverse'):tr('act.dirForward')}</p>
    <div className="big-word" lang={rev?'zh-Hans':'en'}>{prompt}</div>
    {revealed&&<div className="big-meaning" lang={rev?'en':'zh-Hans'}>{answer}</div>}
    <p>{tr('proj.hint')}</p>
    <div className="row">
      <button onClick={()=>{setIdx(Math.max(0,idx-1));setRevealed(false);}}>{tr('proj.prev')}</button>
      {!revealed&&<button className="amber" onClick={()=>setRevealed(true)}>{tr('proj.reveal')}</button>}
      <button onClick={()=>{setIdx(idx+1);setRevealed(false);}}>{tr('proj.next')}</button>
      <button onClick={()=>{setLocalRev(!rev);onToggleDir();setRevealed(false);}} aria-label={tr('act.direction')}>⇄ {rev?tr('act.dirForward'):tr('act.dirReverse')}</button>
      <button onClick={onExit}>{tr('proj.exit')}</button>
    </div></div>);
}

function Summary({attempts,deck,locale,onRestart,onBack}:{attempts:Attempt[];deck?:Deck;locale:Locale;onRestart:(ids:string[])=>void;onBack:()=>void}){
  const tr=(k:Key)=>t(locale,k);
  const first=attempts.filter(a=>a.firstAttempt);
  const correct=first.filter(a=>a.outcome==='correct').length;
  const skipped=attempts.filter(a=>a.outcome==='skipped').length;
  const ratings={again:attempts.filter(a=>a.outcome==='again').length,hard:attempts.filter(a=>a.outcome==='hard').length,good:attempts.filter(a=>a.outcome==='good').length};
  const retryIds=[...new Set(attempts.filter(a=>a.outcome==='incorrect'||a.outcome==='again').map(a=>a.entryId))];
  const name=(id:string)=>deck?.entries.find(e=>e.id===id)?.term??id;
  return (<div><h2>{tr('sum.title')}</h2>
    <div className="grid">
      <div className="card"><h3>{tr('sum.attempted')}</h3><p style={{fontSize:'2rem'}}>{attempts.length}</p></div>
      <div className="card"><h3>{tr('sum.correctFirst')}</h3><p style={{fontSize:'2rem'}}>{correct}</p></div>
      <div className="card"><h3>{tr('sum.skipped')}</h3><p style={{fontSize:'2rem'}}>{skipped}</p></div>
      <div className="card"><h3>{tr('sum.ratings')}</h3><p>{tr('fl.again')}: {ratings.again} · {tr('fl.hard')}: {ratings.hard} · {tr('fl.good')}: {ratings.good}</p></div>
    </div>
    <h3>{tr('sum.retryList')}</h3>
    {retryIds.length?retryIds.map(id=><p key={id}>• {name(id)}</p>):<p>{tr('sum.none')}</p>}
    <div className="row">{retryIds.length>0&&<button className="primary" onClick={()=>onRestart(retryIds)}>{tr('sum.restartMissed')}</button>}
      <button onClick={onBack}>{tr('sum.backDeck')}</button></div>
  </div>);
}

function SettingsView({state,patch,locale,setNotice}:{state:State;patch:(f:(s:State)=>State)=>void;locale:Locale;setNotice:(s:string)=>void}){
  const tr=(k:Key)=>t(locale,k); const fileRef=useRef<HTMLInputElement>(null);
  const importBackup=async(file:File)=>{
    try{ const txt=await file.text(); const b=parseBackup(txt);
      const mode=confirm(locale==='zh-Hans'?'确定=合并备份；取消=替换全部数据。':'OK = Merge backup · Cancel = Replace everything');
      if(mode){ const idMap=new Map<string,string>(); const remap=(old:string)=>{ if(!idMap.has(old)) idMap.set(old,uid()); return idMap.get(old)!; };
        const decks=b.decks.map(d=>{ const nd={...structuredClone(d),id:remap(d.id),entries:d.entries.map(e=>({...e,id:remap(e.id)}))}; return nd; });
        const reviews=b.reviews.map(r=>({...r,deckId:remap(r.deckId),entryId:remap(r.entryId)}));
        patch(s=>({...s,decks:[...s.decks,...decks],reviews:[...s.reviews,...reviews]}));
      } else { if(!confirm(locale==='zh-Hans'?'替换会删除当前所有数据，确定吗？':'Replace will remove current data. Continue?')) return; patch(s=>({...s,decks:b.decks,reviews:b.reviews,settings:b.settings})); }
      setNotice(locale==='zh-Hans'?'备份导入完成。':'Backup imported.');
    }catch(e){ setNotice(e instanceof Error?e.message:tr('err.generic')); }
  };
  return (<div><h2>{tr('set.title')}</h2>
    <section className="card">
      <label>{tr('set.locale')} <select value={state.settings.locale} onChange={e=>patch(s=>({...s,settings:{...s.settings,locale:e.target.value as Locale}}))}><option value="en-GB">English (en-GB)</option><option value="zh-Hans">简体中文 (zh-Hans)</option></select></label>
      <label style={{display:'block',marginTop:'.7rem'}}>{tr('set.theme')} <select value={state.settings.theme} onChange={e=>patch(s=>({...s,settings:{...s.settings,theme:e.target.value as Settings['theme']}}))}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
      <label style={{display:'block',marginTop:'.7rem'}}><input type="checkbox" style={{width:'auto'}} checked={state.settings.caseSensitiveSpelling} onChange={e=>patch(s=>({...s,settings:{...s.settings,caseSensitiveSpelling:e.target.checked}}))}/> {tr('set.case')}</label>
      <label style={{display:'block',marginTop:'.7rem'}}><input type="checkbox" style={{width:'auto'}} checked={state.settings.showHints} onChange={e=>patch(s=>({...s,settings:{...s.settings,showHints:e.target.checked}}))}/> {tr('set.showHints')}</label>
    </section>
    <section className="card"><h3>{tr('set.storage')}</h3>
      <p>{locale==='zh-Hans'?'本地存储不加密，清除浏览器数据会丢失。请定期导出备份。 Schema v'+SCHEMA_VERSION:'Local storage is not encrypted; clearing browser data loses it. Export backups regularly. Schema v'+SCHEMA_VERSION}</p>
      <div className="row">
        <button onClick={()=>download('lexicon-backup.json',JSON.stringify(makeBackup(state.decks,state.reviews,state.settings),null,2),'application/json')}>{tr('set.exportAll')}</button>
        <button onClick={()=>fileRef.current?.click()}>{tr('set.importAll')}</button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e=>{const f=e.target.files?.[0]; if(f) void importBackup(f);}}/>
        <button className="danger" onClick={()=>{ if(confirm(tr('deck.confirmReset'))) patch(s=>({...s,reviews:[]})); }}>{tr('set.resetDue')}</button>
      </div></section>
    <DownloadPanel locale={locale}/>
    <section className="card"><h3>{tr('set.about')}</h3><p>{tr('set.aboutText')}</p><p>Lexicon v{__LEXICON_VERSION__} · Schema {SCHEMA_VERSION}</p></section>
  </div>);
}
declare global{ interface Window{__lexiconReady?:boolean} }
export { SCHEMA_VERSION };
