import { chromium } from '@playwright/test';
import fs from 'node:fs';
const base='http://127.0.0.1:4173/Lexicon/';
fs.mkdirSync('docs/screenshots',{recursive:true});
const browser=await chromium.launch();
// server must be running (started manually by caller or via serve script); if not, warn
let ok=true; try{ await fetch(base); }catch{ console.error('Serve dist first: node scripts/serve-dist.mjs (in another terminal) then run capture.'); ok=false; }
if(ok){
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.goto(base); await page.waitForTimeout(1500);
  await page.screenshot({path:'docs/screenshots/library.jpg',type:'jpeg',quality:82});
  const heading=page.getByRole('heading',{name:'Lexicon',exact:true}); await heading.first().click().catch(()=>{});
  // open sample deck if present
  await page.getByText(/Classroom sample|课堂示例/).first().click().catch(()=>{});
  await page.waitForTimeout(800);
  await page.screenshot({path:'docs/screenshots/deck.jpg',type:'jpeg',quality:82});
  await page.getByText(/Flashcards|闪卡/).first().click().catch(()=>{});
  await page.waitForTimeout(800);
  await page.screenshot({path:'docs/screenshots/flashcards.jpg',type:'jpeg',quality:82});
  await page.close();
}
await browser.close();
console.log(ok?'Screenshots captured to docs/screenshots/':'Capture skipped — server not reachable.');
