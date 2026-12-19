import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve('dist'); const port=4173;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  let rel=u.pathname.replace(/^\/Lexicon\/?/,'');
  if(!rel||rel==='/') rel='index.html';
  let file=path.join(root, decodeURIComponent(rel));
  if(!file.startsWith(root)){res.writeHead(403);return res.end('Forbidden');}
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory()) file=path.join(root,'index.html');
  if(!fs.existsSync(file)){res.writeHead(404);return res.end('Not found — run npm run build first');}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
  fs.createReadStream(file).pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log(`Serving dist/ at http://127.0.0.1:${port}/Lexicon/`));
