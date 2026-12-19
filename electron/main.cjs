const { app, BrowserWindow, protocol, session } = require('electron');
const path = require('path'); const fs = require('fs');
// Use a custom secure protocol so IndexedDB origin is stable (file:// origins are unreliable)
const SCHEME='lexicon';
try{ protocol.registerSchemesAsPrivileged([{scheme:SCHEME, privileges:{standard:true, secure:true, supportFetchAPI:true, corsEnabled:true}}]); }catch{}
function mime(p){ return {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webmanifest':'application/json'}[path.extname(p)]||'application/octet-stream'; }
const root = path.join(__dirname,'..','dist-desktop');
function serve(reqPath){
  let rel = reqPath.replace(/^lexicon:\/\//,'').split('?')[0];
  if(!rel||rel==='/') rel='index.html';
  let file = path.join(root, decodeURIComponent(rel));
  if(!file.startsWith(root)) file = path.join(root,'index.html');
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory()) file = path.join(root,'index.html');
  return { file };
}
let win;
async function createWindow(){
  win = new BrowserWindow({ width:1280, height:860, show:false, autoHideMenuBar:true,
    webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, sandbox:true, nodeIntegration:false }});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(e,url)=>{ if(!url.startsWith(SCHEME+'://')) e.preventDefault(); });
  session.defaultSession.setPermissionRequestHandler((_wc,_perm,cb)=>cb(false));
  await win.loadURL('lexicon://app/index.html');
  win.once('ready-to-show',()=>{ if(process.argv.includes('--smoke')) runSmoke(); else win.show(); });
}
async function runSmoke(){
  const timeout=setTimeout(()=>{ console.error('SMOKE_FAIL timeout'); app.exit(1); },20000);
  try{
    await win.webContents.executeJavaScript(`new Promise((res,rej)=>{ const t=setTimeout(()=>rej(new Error('ready timeout')),15000); const chk=()=>{ if(window.__lexiconReady){ clearTimeout(t); res(true);} else setTimeout(chk,200); }; chk(); })`);
    const h = await win.webContents.executeJavaScript(`document.querySelector('h1')?.textContent`);
    if(!h || !h.includes('Lexicon')) throw new Error('heading missing: '+h);
    // storage readiness: IndexedDB open probe
    await win.webContents.executeJavaScript(`new Promise((res,rej)=>{ const r=indexedDB.open('lexicon-db',1); r.onsuccess=()=>{r.result.close();res(true);}; r.onerror=()=>rej(r.error); setTimeout(()=>rej(new Error('idb timeout')),8000); })`);
    clearTimeout(timeout); console.log('SMOKE_OK'); app.exit(0);
  }catch(e){ clearTimeout(timeout); console.error('SMOKE_FAIL',e.message); app.quit(); app.exit(1); }
}
app.whenReady().then(()=>{
  protocol.handle(SCHEME,(req)=>{ const {file}=serve(req.url); const data=fs.readFileSync(file); return new Response(data,{headers:{'Content-Type':mime(file)}}); });
  createWindow();
});
app.on('window-all-closed',()=>{ if(process.platform!=='darwin') app.quit(); });
app.on('activate',()=>{ if(BrowserWindow.getAllWindows().length===0) createWindow(); });
