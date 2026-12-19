import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{font-family:system-ui,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif}
.wrap{width:1600px;height:900px;position:relative;overflow:hidden;background:#102334;color:#F8F5ED;padding:84px 96px}
.blob{position:absolute;border-radius:50%;opacity:.55}
.b1{width:520px;height:520px;background:#237C78;right:-140px;top:-180px}
.b2{width:420px;height:420px;background:#705B88;left:-120px;bottom:-200px}
.b3{width:200px;height:200px;background:#E8B85D;right:380px;bottom:-90px;opacity:.9}
.eyebrow{position:relative;letter-spacing:.34em;font-size:25px;color:#E8B85D;font-weight:800}
h1{position:relative;font-size:112px;line-height:1.02;margin:20px 0 16px;font-weight:900}
h1 .amber{color:#E8B85D} h1 .teal{color:#5FD3CC}
.tag{position:relative;font-size:35px;color:#CFE0EA;max-width:740px;line-height:1.35}
.modes{position:relative;display:flex;gap:14px;margin-top:34px;flex-wrap:wrap}
.mode{background:rgba(255,255,255,.10);border:2px solid rgba(255,255,255,.22);padding:13px 22px;border-radius:999px;font-size:24px;font-weight:800}
.card{position:absolute;background:#F8F5ED;color:#172C40;border-radius:28px;box-shadow:0 30px 60px rgba(0,0,0,.45);padding:34px 30px;text-align:center;border:6px solid #172C40}
.c1{right:100px;top:110px;width:430px;transform:rotate(5deg)}
.c2{right:200px;top:380px;width:430px;transform:rotate(-4deg);background:#E8B85D}
.w{font-size:66px;font-weight:900} .m{font-size:64px;font-weight:900;color:#17635F}
.small{font-size:19px;letter-spacing:.22em;color:#705B88;font-weight:800;margin-top:12px}
.arrow{position:absolute;right:335px;top:325px;font-size:56px;color:#5FD3CC;font-weight:900;text-shadow:0 4px 0 #172C40}
.foot{position:absolute;left:96px;bottom:58px;font-size:24px;color:#9FB6C6;font-weight:700}
.spark{color:#E8B85D}
</style></head><body><div class="wrap">
<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
<div class="eyebrow">PURYSCHO &middot; VOCABULARY STUDIO ✦</div>
<h1>LEARN IT.<br><span class="amber">RECALL IT.</span><br><span class="teal">KEEP IT.</span></h1>
<p class="tag">One word bank &rarr; flashcards, matching, spelling &amp; quizzes.<br>English &#8646; &#20013;&#25991; &middot; offline &middot; no accounts.</p>
<div class="modes"><span class="mode">&#127183; Flashcards</span><span class="mode">&#129513; Matching</span><span class="mode">&#9999;&#65039; Spelling</span><span class="mode">&#127919; Quiz</span></div>
<div class="card c1"><div class="w" lang="en">careful</div><div class="small">ENGLISH &rarr; &#20013;&#25991;</div></div>
<div class="arrow">&#8646;</div>
<div class="card c2"><div class="m" lang="zh-Hans">&#23567;&#24515;</div><div class="small" style="color:#172C40">&#20013;&#25991; &rarr; ENGLISH &middot; CLICK TO REVEAL</div></div>
<div class="foot">Lexicon <span class="spark">&#10022;</span> Local-first &middot; Bilingual &middot; Projector-ready</div>
</div></body></html>`;
await page.setContent(html);
await page.waitForTimeout(700);
await page.screenshot({ path: 'public/icons/social-preview.png' });
await browser.close();
console.log('banner ok', fs.statSync('public/icons/social-preview.png').size);
