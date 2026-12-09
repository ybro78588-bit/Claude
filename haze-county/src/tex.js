import * as THREE from 'three';
import {mulberry32} from './util.js';

// Procedural canvas textures. Everything is drawn at load, no image files.
let R=mulberry32(99);
const rf=(a,b)=>a+R()*(b-a);
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let ANISO=4;
export function setAniso(n){ANISO=n}
export function tex(c,{rep=true,srgb=true}={}){
  const t=new THREE.CanvasTexture(c);
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=ANISO;t.needsUpdate=true;return t;
}
function noise(ctx,w,h,amp,tint=[1,1,1]){
  const id=ctx.getImageData(0,0,w,h),d=id.data;
  for(let i=0;i<d.length;i+=4){const n=(R()-.5)*amp;d[i]+=n*tint[0];d[i+1]+=n*tint[1];d[i+2]+=n*tint[2]}
  ctx.putImageData(id,0,0);
}
function blotches(ctx,w,h,n,col,rmin,rmax,a){
  for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=rf(rmin,rmax);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col.replace('A',a));g.addColorStop(1,col.replace('A',0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
}
function crack(ctx,x,y,len,col='rgba(15,15,15,.55)',w=1.5){
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);let a=R()*6.28;
  for(let i=0;i<len;i++){a+=rf(-.7,.7);x+=Math.cos(a)*rf(4,10);y+=Math.sin(a)*rf(4,10);ctx.lineTo(x,y)}ctx.stroke();
}
export function shade(hex,f){const c=new THREE.Color(hex);if(f>1)c.lerp(new THREE.Color(1,1,1),f-1);else c.multiplyScalar(f);return '#'+c.getHexString()}

export function asphalt(){
  const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#3b3c3f';x.fillRect(0,0,s,s);noise(x,s,s,34);
  blotches(x,s,s,30,'rgba(20,20,22,A)',20,70,.35);blotches(x,s,s,14,'rgba(90,88,84,A)',20,60,.18);
  for(let i=0;i<2500;i++){x.fillStyle=R()<.5?'rgba(160,160,160,.35)':'rgba(10,10,10,.4)';x.fillRect(R()*s,R()*s,1.5,1.5)}
  for(let i=0;i<5;i++)crack(x,R()*s,R()*s,14);
  x.fillStyle='rgba(25,25,27,.6)';x.fillRect(rf(0,300),rf(0,300),rf(60,160),rf(40,100));
  return tex(c);
}
export function sidewalk(){
  const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#9d9a92';x.fillRect(0,0,s,s);noise(x,s,s,22);
  blotches(x,s,s,18,'rgba(60,58,50,A)',10,50,.25);
  x.strokeStyle='rgba(55,52,48,.75)';x.lineWidth=3;
  for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*128,0);x.lineTo(i*128,s);x.stroke();x.beginPath();x.moveTo(0,i*128);x.lineTo(s,i*128);x.stroke()}
  for(let i=0;i<4;i++)crack(x,R()*s,R()*s,8,'rgba(40,40,40,.5)',1.2);
  blotches(x,s,s,4,'rgba(20,20,20,A)',6,16,.5);
  return tex(c);
}
export function grass(){
  const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#4f6a30';x.fillRect(0,0,s,s);noise(x,s,s,30,[.6,1,.4]);
  blotches(x,s,s,24,'rgba(120,110,55,A)',30,90,.35);blotches(x,s,s,20,'rgba(30,55,20,A)',20,70,.35);
  for(let i=0;i<9000;i++){const px=R()*s,py=R()*s,l=rf(3,8);const g=R();x.strokeStyle=g<.33?'rgba(110,140,60,.55)':g<.66?'rgba(40,70,25,.55)':'rgba(150,140,80,.4)';x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.lineTo(px+rf(-2,2),py-l);x.stroke()}
  return tex(c);
}
export function dirt(){
  const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#6a5438';x.fillRect(0,0,s,s);noise(x,s,s,36);
  blotches(x,s,s,30,'rgba(40,30,20,A)',10,60,.35);blotches(x,s,s,20,'rgba(140,120,90,A)',10,40,.3);
  for(let i=0;i<600;i++){x.fillStyle=`rgba(${R()<.5?'160,150,130':'40,30,20'},.6)`;x.beginPath();x.arc(R()*s,R()*s,rf(1,3),0,7);x.fill()}
  return tex(c);
}
export function gravelRoof(){
  const s=256,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#5b5a57';x.fillRect(0,0,s,s);noise(x,s,s,50);
  blotches(x,s,s,10,'rgba(30,30,30,A)',10,40,.3);return tex(c);
}
// --- wall painters (draw into an existing ctx area) ---
function paintBrick(x,w,h,base,ppm){
  const bh=Math.max(6,.075*ppm),bw=bh*3.1;x.fillStyle='#8f877b';x.fillRect(0,0,w,h);
  const bc=new THREE.Color(base);
  for(let r=0;r*bh<h+bh;r++){const off=(r%2)*bw/2;for(let k=-1;k*bw<w+bw;k++){const f=rf(.78,1.12);x.fillStyle=`rgb(${bc.r*255*f|0},${bc.g*255*f|0},${bc.b*255*f|0})`;x.fillRect(k*bw+off+1,r*bh+1,bw-2,bh-2)}}
  noise(x,w,h,26);blotches(x,w,h,Math.floor(w*h/9000),'rgba(20,20,20,A)',10,60,.18);
}
function paintSiding(x,w,h,base,ppm){
  const bh=Math.max(5,.2*ppm);x.fillStyle=base;x.fillRect(0,0,w,h);noise(x,w,h,16);
  for(let y=0;y<h;y+=bh){const g=x.createLinearGradient(0,y,0,y+bh);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(.85,'rgba(0,0,0,.06)');g.addColorStop(1,'rgba(0,0,0,.38)');x.fillStyle=g;x.fillRect(0,y,w,bh)}
  blotches(x,w,h,Math.floor(w*h/12000),'rgba(40,40,30,A)',10,50,.15);
}
function paintStucco(x,w,h,base){x.fillStyle=base;x.fillRect(0,0,w,h);noise(x,w,h,22);blotches(x,w,h,Math.floor(w*h/7000),'rgba(0,0,0,A)',10,70,.1);blotches(x,w,h,Math.floor(w*h/9000),'rgba(255,255,255,A)',10,50,.08)}
function paintConcrete(x,w,h,base,ppm){paintStucco(x,w,h,base);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=2;const p=1.2*ppm;for(let i=0;i<w;i+=p*2){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}for(let j=0;j<h;j+=p){x.beginPath();x.moveTo(0,j);x.lineTo(w,j);x.stroke()}}
function paintMetal(x,w,h,base,ppm){
  x.fillStyle=base;x.fillRect(0,0,w,h);const p=Math.max(6,.15*ppm);
  for(let i=0;i<w;i+=p){const g=x.createLinearGradient(i,0,i+p,0);g.addColorStop(0,'rgba(0,0,0,.25)');g.addColorStop(.5,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(0,0,0,.25)');x.fillStyle=g;x.fillRect(i,0,p,h)}
  noise(x,w,h,18);blotches(x,w,h,Math.floor(w*h/5000),'rgba(120,60,20,A)',6,40,.35);
}
const WALLS={brick:paintBrick,siding:paintSiding,stucco:paintStucco,concrete:paintConcrete,metal:paintMetal};
export function wallTex(kind,base,meters=3){
  R=mulberry32(base.length*977+kind.length*13+meters);
  const s=512,c=cv(s,s),x=c.getContext('2d');WALLS[kind](x,s,s,base,s/meters);return tex(c);
}
// window drawing
function drawWindow(x,wx,wy,ww,wh,style,ex){
  x.fillStyle='#2b2a27';x.fillRect(wx-5,wy-5,ww+10,wh+10);
  x.fillStyle='#d8d4c8';x.fillRect(wx-3,wy-3,ww+6,wh+6);
  if(style==='board'){
    x.fillStyle='#14171a';x.fillRect(wx,wy,ww,wh);
    const n=4;for(let i=0;i<n;i++){x.save();x.translate(wx+ww/2,wy+wh*(i+.5)/n);x.rotate(rf(-.18,.18));const g=x.createLinearGradient(0,-wh/10,0,wh/10);g.addColorStop(0,'#a4835a');g.addColorStop(1,'#7d6040');x.fillStyle=g;x.fillRect(-ww*.62,-wh/(n*2.4),ww*1.24,wh/(n*1.2));x.fillStyle='rgba(40,30,20,.7)';x.fillRect(-ww*.5,-1,3,3);x.fillRect(ww*.45,-1,3,3);x.restore()}
    return;
  }
  const g=x.createLinearGradient(wx,wy,wx+ww,wy+wh);g.addColorStop(0,'#3d5266');g.addColorStop(.45,'#1b2633');g.addColorStop(1,'#0e141c');x.fillStyle=g;x.fillRect(wx,wy,ww,wh);
  x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(wx+ww*.15,wy);x.lineTo(wx+ww*.4,wy);x.lineTo(wx+ww*.1,wy+wh);x.lineTo(wx,wy+wh*.85);x.fill();
  if(style==='curtain'){const cc=['#8a3b3b','#3b5c8a','#8a7a3b','#5a8a3b','#6b4a7a'][Math.floor(R()*5)];x.fillStyle=cc;x.fillRect(wx,wy,ww*.32,wh);x.fillRect(wx+ww*.68,wy,ww*.32,wh)}
  if(style==='blinds'){x.fillStyle='rgba(220,210,190,.85)';for(let y=wy;y<wy+wh*rf(.3,.9);y+=5)x.fillRect(wx,y,ww,3)}
  if(style==='broken'){x.strokeStyle='rgba(220,230,240,.5)';x.lineWidth=1;const cx=wx+rf(.2,.8)*ww,cy=wy+rf(.2,.8)*wh;for(let i=0;i<9;i++){x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+rf(-ww,ww),cy+rf(-wh,wh));x.stroke()}}
  x.fillStyle='#d8d4c8';x.fillRect(wx+ww/2-2,wy,4,wh);x.fillRect(wx,wy+wh*.45,ww,4);
  x.fillStyle='#bdb8aa';x.fillRect(wx-8,wy+wh+3,ww+16,7);
  if(ex&&style!=='broken'&&R()<.42){const lc=R()<.75?['#ffd59a','#ffc070','#ffe7b8']:['#a8d0ff','#c8f0ff','#ffb0d0'];const gg=ex.createLinearGradient(wx,wy,wx,wy+wh);gg.addColorStop(0,lc[0]);gg.addColorStop(1,lc[1]);ex.fillStyle=gg;ex.fillRect(wx,wy,ww,wh);if(style==='curtain'){ex.fillStyle='rgba(0,0,0,.55)';ex.fillRect(wx,wy,ww*.32,wh);ex.fillRect(wx+ww*.68,wy,ww*.32,wh)}if(style==='blinds'){ex.fillStyle='rgba(0,0,0,.5)';for(let y=wy;y<wy+wh*.6;y+=5)ex.fillRect(wx,y,ww,2)}ex.fillStyle='#000';ex.fillRect(wx+ww/2-2,wy,4,wh);ex.fillRect(wx,wy+wh*.45,ww,4)}
}
// Facade: 4 bays x 4 floors (12m x 12.8m), with emissive map of lit windows.
export function facade(kind,base,seed=1,boardRate=.25){
  R=mulberry32(seed*7919+kind.length);
  const W=1024,H=1024,ppm=W/12;const c=cv(W,H),x=c.getContext('2d');WALLS[kind](x,W,H,base,ppm);
  const e=cv(W,H),ex=e.getContext('2d');ex.fillStyle='#000';ex.fillRect(0,0,W,H);
  for(let f=0;f<4;f++)for(let b=0;b<4;b++){
    const ww=1.25*ppm,wh=1.55*ppm,wx=b*3*ppm+(3*ppm-ww)/2,wy=H-(f*3.2*ppm)-1.0*ppm-wh;
    const r=R();const st=r<boardRate?'board':r<boardRate+.08?'broken':r<.6?'plain':r<.8?'curtain':'blinds';
    drawWindow(x,wx,wy,ww,wh,st,ex);
  }
  // floor bands
  x.fillStyle='rgba(0,0,0,.18)';for(let f=1;f<4;f++)x.fillRect(0,H-f*3.2*ppm-6,W,8);
  // grime streaks
  for(let i=0;i<22;i++){const gx=R()*W,gy=R()*H*.8;const g=x.createLinearGradient(0,gy,0,gy+rf(60,200));g.addColorStop(0,'rgba(20,18,15,.25)');g.addColorStop(1,'rgba(20,18,15,0)');x.fillStyle=g;x.fillRect(gx,gy,rf(4,14),200)}
  return {map:tex(c),emissive:tex(e)};
}
// Storefront: 6m x 3.2m, glass with mullions, emissive interior glow.
export function storefront(frame='#2a2d30',seed=3){
  R=mulberry32(seed);
  const W=512,H=272,c=cv(W,H),x=c.getContext('2d');x.fillStyle=frame;x.fillRect(0,0,W,H);
  const e=cv(W,H),ex=e.getContext('2d');ex.fillStyle='#000';ex.fillRect(0,0,W,H);
  const p=W/6;
  for(let i=0;i<3;i++){const gx=i*2*p+10,gy=40,gw=2*p-20,gh=H-70;
    const g=x.createLinearGradient(gx,gy,gx+gw,gy+gh);g.addColorStop(0,'#4a6070');g.addColorStop(.5,'#1c2a34');g.addColorStop(1,'#101820');x.fillStyle=g;x.fillRect(gx,gy,gw,gh);
    x.fillStyle='rgba(255,255,255,.12)';x.fillRect(gx+gw*.1,gy,gw*.12,gh);
    const lit=R()<.85;if(lit){const eg=ex.createLinearGradient(0,gy,0,gy+gh);eg.addColorStop(0,'#fff1cf');eg.addColorStop(1,'#d9b276');ex.fillStyle=eg;ex.fillRect(gx,gy,gw,gh);ex.globalAlpha=.6;for(let k=0;k<6;k++){ex.fillStyle=['#e94','#4ae','#e4a','#ae4'][k%4];ex.fillRect(gx+rf(0,gw-30),gy+gh*.55+rf(-10,20),rf(10,30),rf(10,30))}ex.globalAlpha=1}
    if(R()<.3){x.fillStyle='rgba(160,130,90,.95)';x.fillRect(gx,gy+gh*.2,gw,gh*.25);x.fillRect(gx,gy+gh*.6,gw,gh*.25);ex.fillStyle='#000';ex.fillRect(gx,gy+gh*.2,gw,gh*.25);ex.fillRect(gx,gy+gh*.6,gw,gh*.25)}
  }
  x.fillStyle='rgba(255,255,255,.08)';x.fillRect(0,0,W,30);
  return {map:tex(c),emissive:tex(e)};
}
export function shingles(base){
  R=mulberry32(base.length*31);
  const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,s,s);const bc=new THREE.Color(base);
  const rh=26,tw=40;for(let r=0;r*rh<s;r++){const off=(r%2)*tw/2;for(let k=-1;k*tw<s+tw;k++){const f=rf(.7,1.15);x.fillStyle=`rgb(${bc.r*255*f|0},${bc.g*255*f|0},${bc.b*255*f|0})`;x.fillRect(k*tw+off+1,r*rh,tw-2,rh-3);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(k*tw+off,r*rh+rh-4,tw,4)}}
  noise(x,s,s,24);blotches(x,s,s,12,'rgba(40,60,30,A)',20,60,.25);return tex(c);
}
export function woodFloor(){
  R=mulberry32(4);const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#7a5636';x.fillRect(0,0,s,s);
  const pw=64;for(let i=0;i<s/pw;i++){const f=rf(.8,1.15);x.fillStyle=`rgb(${122*f|0},${86*f|0},${54*f|0})`;x.fillRect(i*pw,0,pw-2,s);for(let k=0;k<14;k++){x.strokeStyle='rgba(50,30,15,.25)';x.beginPath();const yy=R()*s;x.moveTo(i*pw+2,yy);x.bezierCurveTo(i*pw+20,yy+rf(-20,20),i*pw+40,yy+rf(-20,20),i*pw+pw-3,yy+rf(-10,10));x.stroke()}const cy=R()*s;x.fillStyle='rgba(20,10,5,.6)';x.fillRect(i*pw,cy,pw,2)}
  noise(x,s,s,14);return tex(c);
}
export function tileFloor(a='#d9d6cc',b='#b8b4a8'){
  R=mulberry32(8);const s=512,c=cv(s,s),x=c.getContext('2d');const t=64;
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?a:b;x.fillRect(i*t,j*t,t,t)}
  x.strokeStyle='rgba(80,80,70,.5)';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*t,0);x.lineTo(i*t,s);x.stroke();x.beginPath();x.moveTo(0,i*t);x.lineTo(s,i*t);x.stroke()}
  noise(x,s,s,16);blotches(x,s,s,10,'rgba(60,50,30,A)',10,40,.2);return tex(c);
}
export function wallpaper(base='#6d7a5c',stripe='#5f6b50'){
  R=mulberry32(11);const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,s,s);
  for(let i=0;i<s;i+=64){x.fillStyle=stripe;x.fillRect(i,0,22,s)}
  for(let i=0;i<s;i+=64)for(let j=0;j<s;j+=64){x.fillStyle='rgba(255,240,200,.12)';x.beginPath();x.arc(i+43,j+32,6,0,7);x.fill()}
  noise(x,s,s,12);blotches(x,s,s,8,'rgba(60,50,30,A)',20,90,.2);
  x.fillStyle='rgba(30,25,20,.55)';x.fillRect(0,s-26,s,26);return tex(c);
}
export function hazard(){const c=cv(256,64),x=c.getContext('2d');x.fillStyle='#f2c230';x.fillRect(0,0,256,64);x.fillStyle='#1a1a1a';for(let i=-64;i<256;i+=48){x.beginPath();x.moveTo(i,64);x.lineTo(i+24,64);x.lineTo(i+64+24,0);x.lineTo(i+64,0);x.fill()}R=mulberry32(5);noise(x,256,64,30);return tex(c)}
export function chainlink(){
  const s=128,c=cv(s,s),x=c.getContext('2d');x.clearRect(0,0,s,s);x.strokeStyle='rgba(190,195,200,1)';x.lineWidth=2;
  for(let i=-s;i<s*2;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+s,s);x.stroke();x.beginPath();x.moveTo(i,s);x.lineTo(i+s,0);x.stroke()}
  return tex(c);
}
export function sign(text,{bg='#1b1d20',fg='#f2c230',font='Saira Stencil One',size=96,pad=36,border=null,neon=false,w=null}={}){
  const m=cv(10,10).getContext('2d');m.font=`${size}px "${font}", Impact, sans-serif`;const tw=m.measureText(text).width;
  const W=w||Math.ceil(tw+pad*2),H=Math.ceil(size*1.45);const c=cv(W,H),x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,W,H);if(border){x.strokeStyle=border;x.lineWidth=10;x.strokeRect(5,5,W-10,H-10)}
  x.font=`${size}px "${font}", Impact, sans-serif`;x.textAlign='center';x.textBaseline='middle';
  if(neon){x.shadowColor=fg;x.shadowBlur=24}x.fillStyle=fg;x.fillText(text,W/2,H/2+size*.04);
  const t=tex(c,{rep:false});return {tex:t,aspect:W/H};
}
export function face(skin,{zombie=false,beard=null,variant=0}={}){
  R=mulberry32(variant*31+(zombie?7:1));
  const s=128,c=cv(s,s),x=c.getContext('2d');x.fillStyle=skin;x.fillRect(0,0,s,s);noise(x,s,s,zombie?30:10);
  const sc=new THREE.Color(skin);const dk=`rgba(${sc.r*120|0},${sc.g*90|0},${sc.b*80|0},.55)`;
  x.fillStyle=dk;x.fillRect(58,62,12,18);// nose shade
  const ey=52+(variant%3)*2,sp=22+(variant%2)*3;
  for(const sx of [64-sp,64+sp]){
    x.fillStyle=zombie?'#e8e4c8':'#f4f1ea';x.beginPath();x.ellipse(sx,ey,10,6,0,0,7);x.fill();
    x.fillStyle=zombie?'#b8361f':['#3b2a1a','#2d4a6b','#3e5a2b','#1d1d1d'][variant%4];x.beginPath();x.arc(sx+(zombie?0:1),ey,zombie?2.5:4.5,0,7);x.fill();
    if(!zombie){x.fillStyle='#000';x.beginPath();x.arc(sx+1,ey,2,0,7);x.fill()}
    x.strokeStyle=zombie?'rgba(60,20,20,.9)':'rgba(40,25,15,.9)';x.lineWidth=4;x.beginPath();x.moveTo(sx-11,ey-12+(variant%2));x.lineTo(sx+11,ey-13);x.stroke();
  }
  if(zombie){
    x.fillStyle='#2a0d0d';x.beginPath();x.ellipse(64,96,18,10,0,0,7);x.fill();x.fillStyle='#d8cfa8';for(let i=0;i<6;i++)x.fillRect(50+i*5,88,3,5);
    x.fillStyle='rgba(120,20,15,.75)';for(let i=0;i<4;i++){x.beginPath();x.arc(rf(20,110),rf(20,110),rf(4,10),0,7);x.fill()}
    x.fillStyle='rgba(60,10,10,.6)';x.fillRect(40,100,4,24);x.fillRect(80,104,3,20);
  }else{
    x.strokeStyle='rgba(90,40,35,.9)';x.lineWidth=4;x.beginPath();const smile=(variant%3)-1;x.moveTo(50,96);x.quadraticCurveTo(64,96+smile*5,78,96);x.stroke();
    if(beard){x.fillStyle=beard;x.globalAlpha=.9;x.beginPath();x.moveTo(20,78);x.quadraticCurveTo(64,140,108,78);x.lineTo(108,128);x.lineTo(20,128);x.fill();x.globalAlpha=1;x.strokeStyle='rgba(90,40,35,.9)';x.beginPath();x.moveTo(52,98);x.lineTo(76,98);x.stroke()}
  }
  return tex(c,{rep:false});
}
export function plaid(base){
  R=mulberry32(base.length);const s=128,c=cv(s,s),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,s,s);
  x.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<s;i+=32){x.fillRect(i,0,12,s);x.fillRect(0,i,s,12)}
  x.fillStyle='rgba(255,255,255,.18)';for(let i=16;i<s;i+=32){x.fillRect(i,0,3,s);x.fillRect(0,i,s,3)}
  return tex(c);
}
export function graffiti(seed){
  R=mulberry32(seed*13+1);const W=512,H=256,c=cv(W,H),x=c.getContext('2d');
  const words=['HAZE','DEAD AIR','NO EXIT','RUN','STAY INSIDE','GOD HELP US','KUSH CLUB','BITTEN?','LUX','ZK','EAST SIDE','FOG KINGS'];
  const w=words[Math.floor(R()*words.length)];const col=['#e0434a','#46c3ff','#f2c230','#6ef2c9','#ff7ad1','#ffffff'][Math.floor(R()*6)];
  x.font=`${rf(70,110)|0}px "Saira Stencil One", Impact, sans-serif`;x.textAlign='center';x.textBaseline='middle';
  x.save();x.translate(W/2,H/2);x.rotate(rf(-.15,.15));x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(w,0,0);x.fillStyle=col;x.fillText(w,0,0);
  for(let i=0;i<30;i++){x.fillStyle=col;x.globalAlpha=.6;x.fillRect(rf(-W/2,W/2),rf(10,60),2,rf(6,30))}x.restore();
  return tex(c,{rep:false});
}
export function bloodSplat(seed){
  R=mulberry32(seed);const s=128,c=cv(s,s),x=c.getContext('2d');
  for(let i=0;i<14;i++){x.fillStyle=`rgba(${rf(70,110)|0},8,8,${rf(.5,.85)})`;x.beginPath();x.arc(64+rf(-30,30),64+rf(-30,30),rf(4,20),0,7);x.fill()}
  return tex(c,{rep:false});
}
export function radial(inner='rgba(255,255,255,1)',outer='rgba(255,255,255,0)',s=128){
  const c=cv(s,s),x=c.getContext('2d');const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,inner);g.addColorStop(1,outer);x.fillStyle=g;x.fillRect(0,0,s,s);return tex(c,{rep:false});
}
export function smokeTex(){
  R=mulberry32(77);const s=128,c=cv(s,s),x=c.getContext('2d');
  for(let i=0;i<26;i++){const px=64+rf(-28,28),py=64+rf(-28,28),r=rf(14,34);const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)}
  return tex(c,{rep:false});
}
export function poster(seed){
  R=mulberry32(seed*5+3);const W=256,H=360,c=cv(W,H),x=c.getContext('2d');
  const bg=['#d9cfb2','#c9302c','#22313f','#e8b83a'][seed%4];x.fillStyle=bg;x.fillRect(0,0,W,H);noise(x,W,H,20);
  const t=[['QUARANTINE','ZONE 7','STAY INDOORS','AFTER 10PM'],['MISSING','HAVE YOU SEEN','LUCY M.','AGE 9'],['MILITIA','REPORT','ALL BITES','IMMEDIATELY'],['CURFEW','22:00 - 05:00','VIOLATORS','DETAINED']][seed%4];
  x.fillStyle=seed%4===0?'#1a1a1a':'#f4f1e8';x.textAlign='center';
  x.font='bold 44px "Saira Stencil One", Impact, sans-serif';x.fillText(t[0],W/2,70);
  x.font='bold 28px sans-serif';x.fillText(t[1],W/2,130);
  x.fillStyle='rgba(0,0,0,.25)';x.fillRect(48,150,160,110);
  x.fillStyle=seed%4===0?'#1a1a1a':'#f4f1e8';x.font='bold 30px sans-serif';x.fillText(t[2],W/2,300);x.font='22px sans-serif';x.fillText(t[3],W/2,334);
  return tex(c,{rep:false});
}
export function screenTex(){const c=cv(256,160),x=c.getContext('2d');return {c,x,t:tex(c,{rep:false})}}
export function winTex(style,lit){
  R=mulberry32((style.length*31)+(lit?7:3));
  const W=128,H=160,c=cv(W,H),x=c.getContext('2d');x.fillStyle='#d8d4c8';x.fillRect(0,0,W,H);
  const e=cv(W,H),ex=e.getContext('2d');ex.fillStyle='#000';ex.fillRect(0,0,W,H);
  drawWindow(x,10,10,W-20,H-26,style,null);
  if(lit&&style!=='board'){const g=ex.createLinearGradient(0,10,0,H-16);g.addColorStop(0,'#ffd8a0');g.addColorStop(1,'#e9a85a');ex.fillStyle=g;ex.fillRect(10,10,W-20,H-26);ex.fillStyle='#000';ex.fillRect(W/2-2,10,4,H-26);ex.fillRect(10,10+(H-26)*.45,W-20,4);if(style==='curtain'){ex.fillStyle='rgba(0,0,0,.6)';ex.fillRect(10,10,(W-20)*.32,H-26);ex.fillRect(10+(W-20)*.68,10,(W-20)*.32,H-26)}}
  return {map:tex(c,{rep:false}),emissive:tex(e,{rep:false})};
}
export function stainedGlass(seed){
  R=mulberry32(seed);const W=128,H=256,c=cv(W,H),x=c.getContext('2d');x.fillStyle='#111';x.fillRect(0,0,W,H);
  const cols=['#c0392b','#2e62c4','#e3b52a','#2f8f44','#7144b8','#dd6a26'];
  for(let i=0;i<40;i++){x.fillStyle=cols[Math.floor(R()*cols.length)];x.beginPath();const px=R()*W,py=R()*H;x.moveTo(px,py);for(let k=0;k<4;k++)x.lineTo(px+rf(-40,40),py+rf(-40,40));x.fill()}
  x.strokeStyle='#111';x.lineWidth=5;for(let i=0;i<12;i++){x.beginPath();x.moveTo(R()*W,R()*H);x.lineTo(R()*W,R()*H);x.stroke()}
  x.globalCompositeOperation='destination-in';x.beginPath();x.moveTo(0,H);x.lineTo(0,W/2);x.arc(W/2,W/2,W/2,Math.PI,0);x.lineTo(W,H);x.fill();
  return tex(c,{rep:false});
}
export function helipad(){const s=512,c=cv(s,s),x=c.getContext('2d');x.fillStyle='#7c7d78';x.fillRect(0,0,s,s);noise(x,s,s,24);x.strokeStyle='#e3b52a';x.lineWidth=18;x.beginPath();x.arc(s/2,s/2,s*.4,0,7);x.stroke();x.fillStyle='#f4f1e8';x.font='bold 300px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('H',s/2,s/2+14);return tex(c,{rep:false})}
export function courtTex(){const W=512,H=320,c=cv(W,H),x=c.getContext('2d');x.fillStyle='#4f6f8a';x.fillRect(0,0,W,H);x.fillStyle='#b8573a';x.fillRect(20,20,W-40,H-40);noise(x,W,H,20);x.strokeStyle='#f4f1e8';x.lineWidth=5;x.strokeRect(20,20,W-40,H-40);x.beginPath();x.moveTo(W/2,20);x.lineTo(W/2,H-20);x.stroke();x.beginPath();x.arc(W/2,H/2,40,0,7);x.stroke();x.beginPath();x.arc(20,H/2,90,-1.57,1.57);x.stroke();x.beginPath();x.arc(W-20,H/2,90,1.57,4.71);x.stroke();blotches(x,W,H,10,'rgba(20,20,20,A)',10,40,.25);return tex(c,{rep:false})}
export function fieldTex(){const W=512,H=320,c=cv(W,H),x=c.getContext('2d');x.fillStyle='#5a7232';x.fillRect(0,0,W,H);noise(x,W,H,30,[.6,1,.4]);for(let i=0;i<W;i+=64){x.fillStyle='rgba(255,255,255,.04)';x.fillRect(i,0,32,H)}x.strokeStyle='rgba(240,240,230,.8)';x.lineWidth=4;x.strokeRect(16,16,W-32,H-32);x.beginPath();x.moveTo(W/2,16);x.lineTo(W/2,H-16);x.stroke();x.beginPath();x.arc(W/2,H/2,40,0,7);x.stroke();x.strokeRect(16,H/2-60,60,120);x.strokeRect(W-76,H/2-60,60,120);blotches(x,W,H,12,'rgba(110,90,50,A)',10,50,.4);return tex(c,{rep:false})}
export function doorTex(kind){R=mulberry32(kind.length);const W=128,H=256,c=cv(W,H),x=c.getContext('2d');
  if(kind==='glass'){x.fillStyle='#2a2d30';x.fillRect(0,0,W,H);const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#5a7080');g.addColorStop(1,'#152029');x.fillStyle=g;x.fillRect(12,12,W-24,H-24);x.fillStyle='#ccc';x.fillRect(W-30,H/2,10,40);x.fillStyle='#e9e7e1';x.font='bold 18px sans-serif';x.textAlign='center';x.fillText('OPEN',W/2,60)}
  else{const base=kind==='red'?'#7a2a22':kind==='green'?'#2f5a3a':'#6b4a2e';x.fillStyle=base;x.fillRect(0,0,W,H);noise(x,W,H,18);x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=4;x.strokeRect(16,16,W-32,H*.42);x.strokeRect(16,H*.5,W-32,H*.44);x.fillStyle='#c9a227';x.beginPath();x.arc(W-22,H*.52,6,0,7);x.fill()}
  return tex(c,{rep:false})}
export function rollDoor(){const W=256,H=256,c=cv(W,H),x=c.getContext('2d');x.fillStyle='#8a8d90';x.fillRect(0,0,W,H);for(let y=0;y<H;y+=12){x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,y+9,W,3)}noise(x,W,H,20);blotches(x,W,H,6,'rgba(120,60,20,A)',10,40,.35);return tex(c)}
export function plaster(base='#cfc8b8'){R=mulberry32(base.length*3);const s=256,c=cv(s,s),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,s,s);noise(x,s,s,12);blotches(x,s,s,6,'rgba(60,50,30,A)',20,60,.15);return tex(c)}
// ---------- weed flair ----------
export function drawLeaf(x,cx,cy,s,fill,stroke){
  x.save();x.translate(cx,cy);x.fillStyle=fill;if(stroke){x.strokeStyle=stroke;x.lineWidth=s*.035}
  const L=[[-80,.42],[-55,.68],[-28,.9],[0,1],[28,.9],[55,.68],[80,.42]];
  for(const [a,l] of L){x.save();x.rotate(a*Math.PI/180);const h=s*l,w=s*.13*l+s*.02;x.beginPath();x.moveTo(0,0);
    for(let i=0;i<=10;i++){const t=i/10,yy=-h*t,ww=w*Math.sin(Math.PI*Math.pow(t,.8))*(i%2?1.12:.92);x.lineTo(ww,yy)}
    for(let i=10;i>=0;i--){const t=i/10,yy=-h*t,ww=w*Math.sin(Math.PI*Math.pow(t,.8))*(i%2?1.12:.92);x.lineTo(-ww,yy)}
    x.closePath();x.fill();if(stroke)x.stroke();x.restore()}
  x.fillRect(-s*.02,0,s*.04,s*.25);x.restore();
}
export function leafTex(color='#9dff5c',glow=true){const c=cv(256,256),x=c.getContext('2d');if(glow){x.shadowColor=color;x.shadowBlur=26}drawLeaf(x,128,170,120,color);return tex(c,{rep:false})}
export function billboard(kind){
  const W=1024,H=420,c=cv(W,H),x=c.getContext('2d');const st='"Saira Stencil One", Impact, sans-serif';
  const bgs={kush:['#0d2a14','#1f6b2c'],lifted:['#2a0d3a','#7a2ab8'],fog:['#0f1e28','#2a6a7a'],tweed:['#3a1a0a','#c96a1a'],dead:['#1a1a1a','#5a1a1a']};
  const [a,b]=bgs[kind];const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let i=0;i<14;i++){x.globalAlpha=.08;drawLeaf(x,Math.random()*W,Math.random()*H+60,40+Math.random()*90,'#ffffff');}x.globalAlpha=1;
  x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=12;
  const T=(t,y,sz,col,al='left',xx=60)=>{x.font=`${sz}px ${st}`;x.fillStyle=col;x.textAlign=al;x.fillText(t,xx,y)};
  if(kind==='kush'){drawLeaf(x,850,330,210,'#9dff5c');T('KUSH KORNER',120,110,'#9dff5c');T('OPEN THROUGH THE APOCALYPSE',190,46,'#ffffff');T('Fog Kush · Sour Static · Ghost OG',260,38,'#e3ffd0');T('EXIT 4 · DOWNTOWN',360,40,'#f2c230')}
  if(kind==='lifted'){T('STAY LIFTED.',140,120,'#ff8fd6');T('STAY ALIVE.',260,120,'#ffffff');T('The dead can’t catch what they can’t see.',340,34,'#e8d0ff');drawLeaf(x,900,300,160,'#c86bff')}
  if(kind==='fog'){T('FOG KUSH',130,130,'#bff4ff');T('ZOMBIE-APPROVED*',210,56,'#ffffff');T('*not approved by zombies',380,26,'#9ab');drawLeaf(x,860,320,190,'#7fd1ff')}
  if(kind==='tweed'){T('QUARANTINE?',130,100,'#ffe0a0');T('MORE LIKE',220,70,'#ffffff');T('QUARANTWEED',330,118,'#9dff5c')}
  if(kind==='dead'){T('THE DEAD',130,120,'#ff6a5a');T('DON’T SMOKE.',250,120,'#ffffff');T('BE BETTER THAN THE DEAD.',340,38,'#ddd');drawLeaf(x,880,300,150,'#9dff5c')}
  x.shadowBlur=0;x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=10;x.strokeRect(5,5,W-10,H-10);
  return tex(c,{rep:false});
}
export function towerTex(){const W=1024,H=256,c=cv(W,H),x=c.getContext('2d');x.fillStyle='#5f9a7a';x.fillRect(0,0,W,H);
  for(let i=0;i<W;i+=64){x.fillStyle='rgba(0,0,0,.08)';x.fillRect(i,0,3,H)}
  x.fillStyle='rgba(60,40,20,.25)';for(let i=0;i<30;i++)x.fillRect(Math.random()*W,Math.random()*H*.3+H*.55,2+Math.random()*3,20+Math.random()*60);
  x.font='92px "Saira Stencil One", Impact, sans-serif';x.textAlign='center';x.fillStyle='#f4f1e8';x.fillText('HAZE COUNTY',W*.25,150);x.fillText('HAZE COUNTY',W*.75,150);
  drawLeaf(x,W*.5,190,90,'#1f3a28');drawLeaf(x,0,190,90,'#1f3a28');drawLeaf(x,W,190,90,'#1f3a28');
  x.font='40px "Saira Stencil One", Impact, sans-serif';x.fillStyle='#1f3a28';x.fillText('EST. 1971 · HIGHEST TOWN IN THE STATE',W*.25,215);x.fillText('EST. 1971 · HIGHEST TOWN IN THE STATE',W*.75,215);
  return tex(c,{rep:false})}
