#!/usr/bin/env python3
import zipfile, os, hashlib, sys
ALLOW_DIRS=['.github','docs','electron','marketing','public','scripts','tests','src']
ALLOW_FILES=['.gitignore','CHANGELOG.md','CONTRIBUTING.md','HANDOFF.md','LICENSE','README.md','SECURITY.md','electron-builder.yml','package.json','package-lock.json','playwright.config.js','release.mjs','tsconfig.json','vite.config.js','vitest.config.js','index.html']
FORBIDDEN=['node_modules','dist/','dist-desktop/','release/','test-results/','playwright-report/','coverage/','.git/','wrangler','freecode','.env']
def main():
    out='Lexicon-source.zip'
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
        for d in ALLOW_DIRS:
            for root,dirs,files in os.walk(d):
                # skip forbidden subdirs/symlinks
                dirs[:]=[x for x in dirs if x not in ('node_modules',)]
                for f in files:
                    p=os.path.join(root,f)
                    if os.path.islink(p): print('SKIP symlink',p); continue
                    if any(x in p for x in FORBIDDEN): continue
                    if p.endswith('.zip'): continue
                    z.write(p,p)
        for f in ALLOW_FILES:
            if os.path.exists(f) and not os.path.islink(f): z.write(f,f)
            elif f=='package-lock.json': print('WARN missing package-lock.json (run npm install first)')
    # assertions on archive itself
    z=zipfile.ZipFile(out); names=z.namelist()
    assert z.testzip() is None, 'integrity fail'
    bad=[n for n in names if any(x in n for x in ['node_modules','dist-desktop','test-results','playwright-report','wrangler','freecode']) or n.endswith('.zip') or '/dist/' in '/'+n]
    must=['tests/e2e.spec.js','tests/domain.test.js','playwright.config.js','scripts/serve-dist.mjs','scripts/capture-screenshots.mjs','tsconfig.json','.github/workflows/ci.yml','.github/workflows/pages.yml','.github/workflows/desktop-release.yml','package.json','README.md','HANDOFF.md','LICENSE','docs/SHIPPING-PLAYBOOK.md','docs/release.md','electron/main.cjs','electron/preload.cjs','electron-builder.yml','src/main.tsx','src/App.tsx']
    missing=[m for m in must if m not in names]
    print('files:',len(names)); print('forbidden:',bad); print('missing:',missing)
    h=hashlib.sha256(open(out,'rb').read()).hexdigest(); print('SHA256',h); print('ZIP',out)
    open('Lexicon-source.zip.sha256','w').write(h+'  Lexicon-source.zip\n')
    if bad or missing: sys.exit(1)
if __name__=='__main__': main()
