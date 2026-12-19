import { LIMITS } from './types';
/** Full RFC4180(-ish) CSV parser: BOM, CRLF, quoted commas/quotes, embedded newlines. */
export function parseCsv(text:string):string[][]{
  if(new TextEncoder().encode(text).length > LIMITS.importBytes) throw new Error('Import exceeds 5 MiB limit.');
  let s=text; if(s.charCodeAt(0)===0xFEFF) s=s.slice(1);
  const rows:string[][]=[]; let row:string[]=[]; let field=''; let inQ=false;
  const pushField=()=>{row.push(field);field='';}; const pushRow=()=>{pushField(); if(!(row.length===1&&row[0]==='')) rows.push(row); row=[];};
  for(let i=0;i<s.length;i++){ const c=s[i]!;
    if(inQ){ if(c==='"'){ if(s[i+1]==='"'){field+='"';i++;} else inQ=false; } else field+=c; }
    else if(c==='"'&&field==='') inQ=true;
    else if(c===',') pushField();
    else if(c==='\r'){ if(s[i+1]==='\n') i++; pushRow(); }
    else if(c==='\n') pushRow();
    else field+=c;
  }
  if(inQ) throw new Error('Malformed CSV: unterminated quoted field.');
  if(field.length||row.length) pushRow();
  return rows;
}
export function parsePasted(text:string):string[][]{
  if(new TextEncoder().encode(text).length > LIMITS.importBytes) throw new Error('Import exceeds 5 MiB limit.');
  return text.split(/\r\n|\r|\n/).filter(l=>l.trim().length).map(l=> l.includes('\t')? l.split('\t') : [l]);
}
/** Spreadsheet formula-injection guard for CSV export. */
export function csvEscapeCell(v:string):string{
  let out=v;
  if(/^\s*[=+@-]/.test(out) || /^[\t\r\n]/.test(out)) out="'"+out;
  return /[",\r\n]/.test(out)? '"'+out.replace(/"/g,'""')+'"' : out;
}
export function toCsv(rows:string[][]):string{ return rows.map(r=>r.map(csvEscapeCell).join(',')).join('\r\n')+'\r\n'; }
export function detectHeader(rows:string[][]):number{
  if(!rows.length) return -1; const h=rows[0]!.map(x=>x.trim().toLowerCase().replace(/\s+/g,''));
  const keys=['term','word','meaning','gloss','example','hint','partofspeech','pos','tags'];
  return h.filter(x=>keys.includes(x)).length>=1 && h.some(x=>keys.includes(x)) ? 0 : -1;
}
export function mapColumns(header:string[]|null):Record<string,number>{
  const m:Record<string,number>={term:0,meaning:1};
  if(header){ header.forEach((h,i)=>{ const k=h.trim().toLowerCase().replace(/\s+/g,'');
    if(['term','word','headword','target'].includes(k)) m.term=i;
    else if(['meaning','gloss','translation','definition'].includes(k)) m.meaning=i;
    else if(['example','sentence'].includes(k)) m.example=i;
    else if(k==='hint') m.hint=i;
    else if(['partofspeech','pos'].includes(k)) m.partOfSpeech=i;
    else if(k==='tags') m.tags=i;
  });}
  return m;
}
