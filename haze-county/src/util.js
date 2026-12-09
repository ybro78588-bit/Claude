export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const rr=(a,b)=>a+Math.random()*(b-a);
export const ri=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const chance=p=>Math.random()<p;
export function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export const wrapA=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a};
export const money=n=>(n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US');
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
export function fmtClock(m){m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mi=Math.floor(m%60);const hh=h%12||12;return `${hh}:${String(mi).padStart(2,'0')} ${h<12?'AM':'PM'}`}
export const dist2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
export const $=s=>document.querySelector(s);
export const $$=s=>[...document.querySelectorAll(s)];
