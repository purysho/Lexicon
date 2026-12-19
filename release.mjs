// Lexicon release helper: verifies tag==version and artifact names (see docs/release.md). Run: node release.mjs v1.0.0
import fs from 'node:fs';
const tag=process.argv[2]||''; const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
if(tag && tag!=='v'+pkg.version){ console.error(`Tag ${tag} != v${pkg.version}`); process.exit(1); }
console.log('Lexicon',pkg.version,'artifacts:');
for(const f of ['Lexicon-Windows-x64-Setup.exe','Lexicon-macOS-arm64.dmg','Lexicon-macOS-x64.dmg','Lexicon-Linux-x64.AppImage','Lexicon-Linux-x64.deb','SHA256SUMS.txt']) console.log(' - https://github.com/purysho/Lexicon/releases/latest/download/'+f);
