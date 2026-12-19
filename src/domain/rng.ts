/** Mulberry32 seeded PRNG + Fisher–Yates (never Array.sort shuffle). */
export function seededRng(seed:number){ let a=seed>>>0; return function(){ a|=0; a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
export function cryptoSeed():number{ const a=new Uint32Array(1); (globalThis.crypto??undefined)?.getRandomValues(a); return (a[0]??Math.floor(Math.random()*4294967296))>>>0; }
export function shuffle<T>(items:readonly T[], rng:()=>number):T[]{ const out=[...items]; for(let i=out.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); const tmp=out[i]!; out[i]=out[j]!; out[j]=tmp; } return out; }
export function pick<T>(items:readonly T[], rng:()=>number):T|undefined{ if(!items.length) return undefined; return items[Math.floor(rng()*items.length)]; }
