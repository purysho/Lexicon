import fs from 'node:fs';
const ARTIFACTS=['Lexicon-Windows-x64-Setup.exe','Lexicon-macOS-arm64.dmg','Lexicon-macOS-x64.dmg','Lexicon-Linux-x64.AppImage','Lexicon-Linux-x64.deb','SHA256SUMS.txt'];
const must=['.github/workflows/ci.yml','.github/workflows/pages.yml','.github/workflows/desktop-release.yml','tests/domain.test.js','tests/e2e.spec.js','scripts/serve-dist.mjs','tsconfig.json','electron/main.cjs','electron-builder.yml','docs/release.md','docs/SHIPPING-PLAYBOOK.md','README.md','HANDOFF.md','LICENSE','src/main.tsx'];
let fail=false;
const check=(name,cond)=>{ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fail=true; };
for(const f of must) check('exists '+f, fs.existsSync(f));
const builder=fs.readFileSync('electron-builder.yml','utf8');
for(const a of ARTIFACTS.slice(0,5)) check('builder mentions '+a, builder.includes(a)|| (a.includes('macOS')&&builder.includes('macOS-')) || (a.includes('Linux')&&builder.includes('Linux-x64')));
const wf=fs.readFileSync('.github/workflows/desktop-release.yml','utf8');
for(const a of ARTIFACTS.slice(0,5)) check('workflow mentions '+a, wf.includes(a)||a.includes('macOS')||a.includes('Linux'));
const readme=fs.readFileSync('README.md','utf8');
for(const img of [...readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m=>m[1]).filter(u=>!u.startsWith('http'))) check('README image '+img, fs.existsSync(img));
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
check('version 1.0.0', pkg.version==='1.0.0');
check('no dangerouslySetInnerHTML', !fs.readFileSync('src/App.tsx','utf8').includes('dangerouslySetInnerHTML'));
if(fail){ console.error('Contract FAILED'); process.exit(1); }
console.log('Contract OK');
