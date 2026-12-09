import * as THREE from 'three';
import {S} from './state.js';
import * as TX from './tex.js';
import {uvBox,uvPlane,gableRoof,Batch,M,std} from './geo.js';
import * as P from './props.js';
import {addCol,colBox,colRot,buildNav} from './phys.js';
import {mulberry32} from './util.js';

const H=Math.PI/2;
export const roadC=k=>-104+k*52;
export const BX=i=>-98+52*i;
export const MAT={};
export const W={lamps:[],winMats:[],neon:[],signs:[],loot:[],homes:[],hangs:[],hot:[],doors:[],pots:[],traffic:null,safe:null,shops:{},helipad:null,dyn:[],smokers:[],fires:[]};
let batch,scene,R=mulberry32(2024);
const rf=(a,b)=>a+R()*(b-a),rp=a=>a[Math.floor(R()*a.length)],rc=p=>R()<p;

// local->world helpers for a frame at (x,z) rotated ry
const frame=(x,z,ry)=>{const base=M(x,0,z,0,ry,0);const c=Math.cos(ry),s=Math.sin(ry);
  return {m:(lx,ly,lz,rx=0,lry=0,rz=0,sx=1,sy=1,sz=1)=>base.clone().multiply(M(lx,ly,lz,rx,lry,rz,sx,sy,sz)),
    w:(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c],ry,
    col:(lx,lz,w,d,h=3,y0=0)=>{const [wx,wz]=[x+lx*c+lz*s,z-lx*s+lz*c];return colRot(wx,wz,w,d,ry,h,y0)}}};
const add=(g,m,mat,cast=true)=>batch.add(g,m,mat,cast);
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);

function makeMats(){
  const em=(o,list)=>{const m=std(o);if(list)list.push(m);return m};
  MAT.asphalt=std({map:TX.asphalt(),roughness:.95});
  MAT.sidewalk=std({map:TX.sidewalk()});
  MAT.grass=std({map:TX.grass()});
  MAT.dirt=std({map:TX.dirt()});
  MAT.gravel=std({map:TX.gravelRoof()});
  MAT.paintY=std({color:'#c9a23a',roughness:.7});MAT.paintW=std({color:'#cfccc2',roughness:.7});
  MAT.vc=std({vertexColors:true,roughness:.85});
  MAT.car=std({vertexColors:true,roughness:.38,metalness:.15});
  MAT.glass=std({color:'#16202a',roughness:.12,metalness:.75});
  MAT.water=std({color:'#1a3433',roughness:.05,metalness:.6});
  MAT.concrete=std({map:TX.wallTex('concrete','#9a978f',4)});
  MAT.metalDark=std({color:'#2b2e33',roughness:.5,metalness:.6});
  const F=(k,c,seed,b)=>{const t=TX.facade(k,c,seed,b);return em({map:t.map,emissive:'#ffffff',emissiveMap:t.emissive,emissiveIntensity:0},W.winMats)};
  MAT.fBrickRed=F('brick','#8a3b2c',1);MAT.fBrickBrown=F('brick','#6e4a36',2);MAT.fConcrete=F('concrete','#a19c90',3);
  MAT.fTeal=F('stucco','#5f8a86',4);MAT.fBeige=F('stucco','#c4b28e',5);MAT.fWhite=F('concrete','#cfccc4',6,.55);MAT.fSiding=F('siding','#7d8a8e',7);
  MAT.wBrickRed=std({map:TX.wallTex('brick','#8a3b2c',3)});MAT.wBrickBrown=std({map:TX.wallTex('brick','#6e4a36',3)});
  MAT.wConcrete=std({map:TX.wallTex('concrete','#a19c90',4)});MAT.wTeal=std({map:TX.wallTex('stucco','#5f8a86',3)});
  MAT.wBeige=std({map:TX.wallTex('stucco','#c4b28e',3)});MAT.wWhite=std({map:TX.wallTex('concrete','#cfccc4',4)});MAT.wSiding=std({map:TX.wallTex('siding','#7d8a8e',3)});
  MAT.stone=std({map:TX.wallTex('stucco','#8e8b84',3)});
  MAT.metal=std({map:TX.wallTex('metal','#7a8088',4),roughness:.6,metalness:.3});MAT.rust=std({map:TX.wallTex('metal','#8a6a50',4),roughness:.7,metalness:.2});
  MAT.charred=std({map:TX.wallTex('siding','#2a2522',3)});
  MAT.sid=['#c9c2a8','#8aa0a8','#a88a6a','#7a8a6a','#b0a08a','#9aa8b8','#c8b088','#a86a5a'].map(c=>std({map:TX.wallTex('siding',c,3)}));
  MAT.sh=['#46464c','#6a3a2a','#3a4a3a','#5a5048','#2e3440'].map(c=>std({map:TX.shingles(c)}));
  MAT.shBurnt=std({map:TX.shingles('#1e1b19')});
  const st=TX.storefront('#2a2d30',3);MAT.store=em({map:st.map,emissive:'#ffffff',emissiveMap:st.emissive,emissiveIntensity:0,roughness:.3,metalness:.2},W.winMats);
  const st2=TX.storefront('#5a2a22',9);MAT.store2=em({map:st2.map,emissive:'#ffffff',emissiveMap:st2.emissive,emissiveIntensity:0,roughness:.3,metalness:.2},W.winMats);
  for(const [k,s,l] of [['winLit','plain',1],['winLit2','curtain',1],['winDark','plain',0],['winBlind','blinds',0],['winBoard','board',0]]){const t=TX.winTex(s,l);MAT[k]=em({map:t.map,emissive:'#ffffff',emissiveMap:t.emissive,emissiveIntensity:0},l?W.winMats:null)}
  MAT.doorWood=std({map:TX.doorTex('wood')});MAT.doorRed=std({map:TX.doorTex('red')});MAT.doorGreen=std({map:TX.doorTex('green')});MAT.doorGlass=std({map:TX.doorTex('glass'),roughness:.3,metalness:.3});
  MAT.roll=std({map:TX.rollDoor(),roughness:.6,metalness:.3});
  MAT.woodFloor=std({map:TX.woodFloor()});MAT.tile=std({map:TX.tileFloor()});MAT.tileGreen=std({map:TX.tileFloor('#c8d4c8','#8aa08a')});
  MAT.paper=std({map:TX.wallpaper()});MAT.plaster=std({map:TX.plaster()});MAT.plasterBlue=std({map:TX.plaster('#a8b4b8')});
  MAT.bulb=em({color:'#fff6e0',emissive:'#ffcf8a',emissiveIntensity:0},null);
  MAT.bulbOn=std({color:'#fff6e0',emissive:'#ffe2b0',emissiveIntensity:3});
  MAT.led=std({color:'#c060ff',emissive:'#d070ff',emissiveIntensity:3});
  MAT.fridgeGlow=std({color:'#dff0ff',emissive:'#bfe4ff',emissiveIntensity:1.6});
  MAT.traffic=std({color:'#553',emissive:'#ffaa00',emissiveIntensity:0});
  MAT.redLamp=std({color:'#511',emissive:'#ff2020',emissiveIntensity:2});
  MAT.flood=std({color:'#fff',emissive:'#e8f0ff',emissiveIntensity:0});
  MAT.chain=std({map:TX.chainlink(),alphaTest:.5,side:THREE.DoubleSide,roughness:.4,metalness:.6});
  MAT.hazard=std({map:TX.hazard()});
  MAT.court=std({map:TX.courtTex()});MAT.field=std({map:TX.fieldTex()});MAT.heli=std({map:TX.helipad()});
  MAT.canopy=std({color:'#e9e7e1',emissive:'#fff4dc',emissiveIntensity:0});W.winMats.push(MAT.canopy);
  MAT.olive=std({color:'#4d5536'});MAT.white=std({color:'#e6e1d3'});MAT.red=std({color:'#a8231f'});
  MAT.blood=[0,1,2].map(i=>std({map:TX.bloodSplat(i+3),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.4}));
  MAT.graf=[...Array(8)].map((_,i)=>std({map:TX.graffiti(i),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  MAT.poster=[0,1,2,3].map(i=>std({map:TX.poster(i),polygonOffset:true,polygonOffsetFactor:-1}));
  MAT.stained=[0,1,2].map(i=>em({map:TX.stainedGlass(i+1),emissive:'#ffffff',emissiveMap:TX.stainedGlass(i+1),emissiveIntensity:.4,alphaTest:.5},W.winMats));
}
// ---------- signs ----------
function signAt(text,mtx,width,o={}){
  const s=TX.sign(text,o);const h=width/s.aspect;
  const mat=std({map:s.tex,emissive:'#ffffff',emissiveMap:s.tex,emissiveIntensity:o.neon?0:0,roughness:.6});
  if(o.neon)W.neon.push(mat);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(width,h),mat);m.applyMatrix4(mtx);scene.add(m);
  if(o.back){const b=new THREE.Mesh(new THREE.BoxGeometry(width+.2,h+.2,.12),MAT.metalDark);b.applyMatrix4(mtx.clone().multiply(M(0,0,-.08)));scene.add(b)}
  return m;
}
function decal(mat,x,y,z,w,h,ry=0,flat=false){add(new THREE.PlaneGeometry(w,h),mat,flat?M(x,y,z,-H,0,ry):M(x,y,z,0,ry,0),false)}
function lightSrc(x,y,z,o){const s=Object.assign({x,y,z,color:'#ffd49a',int:30,dist:16,kind:'lamp'},o);S.lights.push(s);return s}

// ---------- roads ----------
function roads(){
  add(uvPlane(1400,1400,6,6),MAT.grass,M(0,-.03,0,-H,0,0),false);
  add(uvPlane(232,232,8,8),MAT.asphalt,M(0,0,0,-H,0,0),false);
  for(let k=0;k<5;k++){const c=roadC(k);
    for(let t=-110;t<110;t+=6){let skip=false;for(let j=0;j<5;j++)if(Math.abs(t+1.5-roadC(j))<8)skip=true;if(skip)continue;
      add(new THREE.PlaneGeometry(.16,3),MAT.paintY,M(c,.012,t+1.5,-H,0,0),false);add(new THREE.PlaneGeometry(.16,3),MAT.paintY,M(t+1.5,.012,c,-H,0,H),false)}
    for(let j=0;j<5;j++){const cz=roadC(j);
      for(const s of [-1,1]){for(let q=-5;q<=5;q+=1.1){add(new THREE.PlaneGeometry(.55,2.8),MAT.paintW,M(c+q,.013,cz+s*7.8,-H,0,0),false);add(new THREE.PlaneGeometry(2.8,.55),MAT.paintW,M(c+s*7.8,.013,cz+q,-H,0,0),false)}
        add(new THREE.PlaneGeometry(5.6,.3),MAT.paintW,M(c+s*2.9*-1,.013,cz+s*9.6,-H,0,0),false);}
    }
  }
  // manholes
  for(let i=0;i<30;i++){const k=Math.floor(R()*5),t=rf(-100,100);add(new THREE.CylinderGeometry(.45,.45,.02,14),MAT.metalDark,M(roadC(k)+rf(-3,3),.01,t),false)}
}
function blockBase(i,j,lot){
  const x0=BX(i),z0=BX(j),x1=x0+40,z1=z0+40;
  const sw=(cx,cz,w,d)=>{add(uvBox(w,.15,d,4,4),MAT.sidewalk,M(cx,.075,cz),false);addCol(cx-w/2,cz-d/2,cx+w/2,cz+d/2,.15)};
  sw(x0+20,z0+1.5,40,3);sw(x0+20,z1-1.5,40,3);sw(x0+1.5,z0+20,3,34);sw(x1-1.5,z0+20,3,34);
  if(lot)add(uvPlane(34,34,lot===MAT.grass?6:4,lot===MAT.grass?6:4),lot,M(x0+20,.15,z0+20,-H,0,0),false);
  return {x0,z0,x1,z1,cx:x0+20,cz:z0+20,X0:x0+3,X1:x1-3,Z0:z0+3,Z1:z1-3};
}
// street furniture along roads
function streetLamps(){
  const place=(x,z,ry)=>{
    add(P.lampPost(),MAT.vc,M(x,0,z,0,ry,0));colBox(x,z,.3,.3,6);
    const c=Math.cos(ry),s=Math.sin(ry);const bx=x+1.6*c,bz=z-1.6*s;
    const st=R()<.12?2:R()<.12?1:0;
    if(st!==2)add(box(.5,.06,.26),MAT.bulb,M(bx,5.76,bz,0,ry,0),false);
    if(st!==2)W.lamps.push(lightSrc(bx,5.4,bz,{int:55,dist:20,kind:'lamp',flick:st===1,color:'#ffc985'}));
  };
  for(let k=0;k<5;k++){const c=roadC(k);
    for(let t=-96;t<=96;t+=26){let near=false;for(let j=0;j<5;j++)if(Math.abs(t-roadC(j))<11)near=true;if(near)continue;
      const side=((k+Math.round(t/26))%2)?1:-1;
      place(c+side*6.8,t,side>0?Math.PI:0);
      place(t+3,c+side*6.8,side>0?H:-H);
    }
  }
}
function trafficLights(){
  for(let i=1;i<4;i++)for(let j=1;j<4;j++){const x=roadC(i)+7,z=roadC(j)-7;add(P.trafficPole(),MAT.vc,M(x,0,z,0,Math.PI,0));colBox(x,z,.3,.3,5);
    add(new THREE.SphereGeometry(.1,8,6),MAT.traffic,M(x,4.95,z-3.58),false);
    if((i+j)%2)add(P.stopSign(),MAT.vc,M(roadC(i)-7.2,0,roadC(j)+7.2,0,0,0));}
}
function powerLines(){
  const pts=[];const pos=[];
  for(const k of [0,2,4]){const x=roadC(k)+8.6*(k===4?-1:1);let prev=null;for(let z=-100;z<=100;z+=32){add(P.powerPole(),MAT.vc,M(x,0,z,0,H,0));colBox(x,z,.4,.4,9);if(prev){for(const o of [-1,0,1]){const a=[x,8.6,prev+o*0],b=[x,8.6,z];const n=8;for(let s=0;s<n;s++){const t0=s/n,t1=(s+1)/n;const y0=8.6-Math.sin(t0*Math.PI)*.9,y1=8.6-Math.sin(t1*Math.PI)*.9;pos.push(x+o,y0,prev+(z-prev)*t0,x+o,y1,prev+(z-prev)*t1)}}}prev=z}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#151515'})));
}
function parkedCars(){
  const cols=['#8a1f1f','#1f3a8a','#d9d6cc','#2a2a2a','#5a6b4a','#b08a3a','#6a6f75','#3a6b70','#7a4a8a','#c9a227'];
  const styles=['sedan','sedan','hatch','pickup','van'];
  for(let k=0;k<5;k++){const c=roadC(k);
    for(let t=-100;t<=100;t+=7.5){let near=false;for(let j=0;j<5;j++)if(Math.abs(t-roadC(j))<12)near=true;if(near)continue;
      for(const side of [-1,1]){if(R()>.22)continue;const burnt=R()<.15;const st=rp(styles);const g=P.car(st,rp(cols),burnt);
        const vert=R()<.5;const off=side*4.4;const a=(R()<.08?rf(-.6,.6):0);
        if(vert){add(g,MAT.car,M(c+off,0,t,0,H+a+(side<0?Math.PI:0),0));colRot(c+off,t,4.6,2,H+a,1.6)}
        else{add(g,MAT.car,M(t,0,c+off,0,a+(side<0?0:Math.PI),0));colRot(t,c+off,4.6,2,a,1.6)}
        if(R()<.4)W.loot.push({x:vert?c+off:t,z:vert?t:c+off,y:.9,kind:'car',r:2.3,last:-99});
      }}}
  // crashes in intersections
  for(const [x,z,a] of [[0,-52,.6],[52,52,-.9],[-52,52,2.2],[0,104,.3],[104,0,1.2]]){add(P.car('sedan','#5a5a5a',true),MAT.car,M(x+1.5,0,z,0,a,0));colRot(x+1.5,z,4.6,2,a,1.6);add(P.car('pickup','#3a4a6a',R()<.5),MAT.car,M(x-2.2,0,z+2.4,0,a+1.9,0));colRot(x-2.2,z+2.4,5,2,a+1.9,1.8);add(P.tires(1),MAT.vc,M(x+4,0,z-2,0,0,.4))}
}
function perimeter(){
  const E=116;
  for(let t=-116;t<116;t+=2.45){for(const [x,z,ry] of [[t,-E,0],[t,E,0],[-E,t,H],[E,t,H]])add(P.jersey(),MAT.vc,M(x,0,z,0,ry,0))}
  for(const [x,z,w,d] of [[0,-E,236,1.2],[0,E,236,1.2],[-E,0,1.2,236],[E,0,1.2,236]])addCol(x-w/2,z-d/2,x+w/2,z+d/2,5);
  for(const s of [-1,1]){add(uvPlane(236,4,3,4),MAT.chain,M(0,2,s*(E+1.4),0,0,0),false);add(uvPlane(236,4,3,4),MAT.chain,M(s*(E+1.4),2,0,0,H,0),false)}
  for(let t=-118;t<=118;t+=4){for(const [x,z] of [[t,-E-1.4],[t,E+1.4],[-E-1.4,t],[E+1.4,t]])add(new THREE.CylinderGeometry(.05,.05,4.2,6),MAT.metalDark,M(x,2.1,z),true)}
  for(let t=-90;t<=90;t+=60)for(const [x,z,ry] of [[t,-E-3,0],[t,E+3,Math.PI],[-E-3,t,H],[E+3,t,-H]]){add(P.floodTower(),MAT.vc,M(x,0,z,0,ry,0));add(box(1.2,.3,.05),MAT.flood,M(x+Math.sin(ry)*.2,7.25,z+Math.cos(ry)*.2,0,ry,0),false);lightSrc(x+Math.sin(ry)*2,7,z+Math.cos(ry)*2,{int:120,dist:34,kind:'flood',color:'#dfe8ff'})}
  for(let t=-100;t<=100;t+=40)for(const [x,z,ry] of [[t+12,-E+.4,0],[t+12,E-.4,Math.PI],[-E+.4,t+12,H],[E-.4,t+12,-H]])signAt('QUARANTINE ZONE 7',M(x,1.6,z,0,ry,0),3.2,{bg:'#e9e7e1',fg:'#a8231f',size:60,border:'#a8231f'});
  // tree line
  for(let n=0;n<420;n++){const a=R()*6.283,d=rf(126,200);const x=Math.cos(a)*d*(1+R()*.1),z=Math.sin(a)*d;if(Math.abs(x)<122&&Math.abs(z)<122)continue;const s=rf(1.1,2.2);add(P.pine(n%3),MAT.vc,M(x,0,z,0,R()*6,0,s,s*rf(.9,1.3),s),false)}
}
// ---------- building helpers ----------
function fbld(o){
  const {x,z,ry=0,w,d,fl=2,mat='fBrickRed',plain='wBrickRed',sign,signO={},store=true,storeMat='store',awning,roof=true,door='doorGlass'}=o;
  const f=frame(x,z,ry),h=fl*3.2,pm=MAT[plain];
  add(uvBox(w,h,d,12,12.8,Math.floor(R()*4)*.25,0),MAT[mat],f.m(0,h/2,0));
  for(const [lx,lz,ww,dd] of [[0,d/2,w+.3,.3],[0,-d/2,w+.3,.3],[w/2,0,.3,d],[-w/2,0,.3,d]])add(uvBox(ww,.7,dd,3,3),pm,f.m(lx,h+.35,lz));
  add(uvPlane(w,d,4,4),MAT.gravel,f.m(0,h+.06,0,-H,0,0),false);
  if(roof){for(let i=0;i<1+Math.floor(R()*3);i++)add(box(1.4,.9,1.1),MAT.metalDark,f.m(rf(-w/2+1.5,w/2-1.5),h+.5,rf(-d/2+1.5,d/2-1.5)));if(rc(.5))add(new THREE.CylinderGeometry(.15,.15,1.2,8),MAT.metalDark,f.m(rf(-w/3,w/3),h+.6,rf(-d/3,d/3)))}
  if(store){add(uvBox(w-.6,3.05,.14,6,3.2),MAT[storeMat],f.m(0,1.6,d/2+.07));add(uvBox(w+.1,.38,.45,3,3),pm,f.m(0,3.3,d/2+.2))}
  if(door)add(box(1.4,2.3,.1),MAT[door],f.m(o.doorX||0,1.15+.15,d/2+.16));
  if(awning)add(box(w*.9,.1,1.7),awning,f.m(0,3.05,d/2+.95,.28,0,0));
  if(sign)signAt(sign,f.m(0,store?3.95:h-1.1,d/2+.32),signO.w||Math.min(w*.7,9),Object.assign({},signO,{w:null}));
  f.col(0,0,w,d,h);
  if(rc(.35)){const [gx,gz]=f.w(rf(-w/3,w/3),d/2+.03);decal(rp(MAT.graf),gx,store?4.6:1.6,gz,2.6,1.3,ry)}
  return f;
}
function windowsOn(f,w,d,h0,h,lz,ry2,count){for(let i=0;i<count;i++){const lx=-w/2+(i+.5)*w/count;const r=R();const m=r<.22?MAT.winBoard:r<.42?MAT.winLit:r<.55?MAT.winLit2:r<.75?MAT.winBlind:MAT.winDark;add(box(1.1,1.35,.06),m,f.m(lx,h0,lz,0,ry2,0),false)}}
function house(o){
  const {x,z,ry=0,w=9,d=8,col=Math.floor(R()*8),roof=Math.floor(R()*5),burnt=false}=o;
  const f=frame(x,z,ry),h=3.1,wm=burnt?MAT.charred:MAT.sid[col];
  add(uvBox(w+.2,.35,d+.2,3,3),MAT.concrete,f.m(0,.17,0));
  add(uvBox(w,h,d,3,3),wm,f.m(0,.35+h/2,0));
  const gr=gableRoof(w,d,2.1,.5);
  if(!burnt){add(gr.roof,MAT.sh[roof],f.m(0,h+.35,0));add(gr.gables,wm,f.m(0,h+.35,0));add(box(.7,1.6,.7),MAT.wBrickRed,f.m(w/3,h+1.7,-d/5))}
  else{add(gr.gables,MAT.charred,f.m(0,h+.35,0));add(uvBox(w*.6,.15,d*.6,3,3),MAT.shBurnt,f.m(-w*.15,h+.6,.6,.35,0,.2));for(let i=0;i<4;i++)add(box(.15,.15,d*.8),MAT.vc,f.m(-w/2+1+i*2.2,h+.5,0,rf(-.3,.3),0,rf(-.2,.2)));W.smokers.push(f.w(0,0))}
  if(!burnt){windowsOn(f,w,d,1.9,0,d/2+.03,0,2);windowsOn(f,w,d,1.9,0,-d/2-.03,Math.PI,2);
    for(const s of [-1,1]){const r=R();add(box(1.1,1.35,.06),r<.3?MAT.winBoard:r<.5?MAT.winLit:MAT.winDark,f.m(s*(w/2+.03),1.9,0,0,s*H,0),false)}}
  else for(let i=0;i<3;i++)add(box(1.1,1.35,.08),MAT.winBoard,f.m(-w/3+i*w/3,1.9,d/2+.03),false);
  add(box(1,2.1,.08),burnt?MAT.charred:rp([MAT.doorWood,MAT.doorRed,MAT.doorGreen]),f.m(0,1.4,d/2+.05),false);
  // porch
  add(uvBox(w*.5,.3,1.8,3,3),MAT.woodFloor,f.m(0,.15,d/2+.9));add(box(.14,2.5,.14),MAT.white,f.m(-w*.24,1.55,d/2+1.7));add(box(.14,2.5,.14),MAT.white,f.m(w*.24,1.55,d/2+1.7));
  add(box(w*.56,.12,2),burnt?MAT.charred:MAT.sh[roof],f.m(0,2.85,d/2+.95,.18,0,0));
  add(box(1.2,.15,.5),MAT.concrete,f.m(0,.08,d/2+2.05));
  f.col(0,0,w,d,h+2);f.col(-w*.24,d/2+1.7,.2,.2,2.6);f.col(w*.24,d/2+1.7,.2,.2,2.6);
  f.col(0,d/2+.9,w*.5,1.8,.3);
  W.homes.push(f.w(0,d/2+3));
  // yard
  const [mx,mz]=f.w(w/2-.5,d/2+5.2);add(P.mailbox(),MAT.vc,M(mx,0,mz,0,ry,0));
  if(rc(.6)){const [tx,tz]=f.w(rf(-w/2,w/2),-d/2-3.5);add(P.tree(Math.floor(R()*4)),MAT.vc,M(tx,0,tz,0,R()*6,0));colBox(tx,tz,.5,.5,3)}
  if(rc(.7)){const [bx,bz]=f.w(-w/2-.8,d/2-1);add(P.bush(0),MAT.vc,M(bx,0,bz))}
  if(rc(.5)){const [tx,tz]=f.w(w/2+1,-d/2+1);add(P.trashcan(),MAT.vc,M(tx,0,tz));colBox(tx,tz,.6,.6,1);W.loot.push({x:tx,z:tz,y:.8,kind:'can',r:1.1,last:-99})}
  return f;
}
// enterable room: walls with door gaps, interior faces, floor & ceiling.
function room(o){
  const {x,z,ry=0,w,d,h=3.2,ext,int,floor,doors=[],roofMat=MAT.gravel,gable=null}=o;
  const f=frame(x,z,ry),t=.22;
  add(uvBox(w,.16,d,3,3),floor,f.m(0,.08,0),false);
  add(uvPlane(w,d,3,3),int,f.m(0,h-.01,0,H,0,0),false);
  if(gable){const gr=gableRoof(w,d,2.2,.5);add(gr.roof,gable,f.m(0,h,0));add(gr.gables,ext,f.m(0,h,0));add(uvBox(w,.2,d,3,3),ext,f.m(0,h+.1,0))}
  else{add(uvBox(w+.3,.4,d+.3,3,3),ext,f.m(0,h+.2,0));add(uvPlane(w,d,4,4),roofMat,f.m(0,h+.41,0,-H,0,0),false)}
  const defs={f:[w,u=>[u,d/2-t/2],true,Math.PI,-1],b:[w,u=>[u,-d/2+t/2],true,0,1],l:[d,u=>[-w/2+t/2,u],false,H,1],r:[d,u=>[w/2-t/2,u],false,-H,-1]};
  for(const [k,[len,at,isX,faceRot,inward]] of Object.entries(defs)){
    const ops=doors.filter(q=>q.side===k).sort((a,b)=>a.off-b.off);let cur=-len/2;const segs=[];
    for(const q of ops){segs.push([cur,q.off-q.w/2,0,h]);segs.push([q.off-q.w/2,q.off+q.w/2,q.h||2.3,h]);cur=q.off+q.w/2}segs.push([cur,len/2,0,h]);
    for(const [a,b,y0,y1] of segs){if(b-a<.01||y1-y0<.01)continue;const u=(a+b)/2,L=b-a,hh=y1-y0;const [cx,cz]=at(u);
      add(uvBox(isX?L:t,hh,isX?t:L,3,3),ext,f.m(cx,y0+hh/2,cz));
      const ox=isX?0:inward*(t/2+.01),oz=isX?inward*(t/2+.01):0;
      add(uvPlane(L,hh,3,3),int,f.m(cx+ox,y0+hh/2,cz+oz,0,faceRot,0),false);
      if(y0<1)f.col(cx,cz,isX?L:t,isX?t:L,h);
    }
  }
  return f;
}
function makeDoor(f,lx,lz,ry2,w,mat,label='door'){
  const [wx,wz]=f.w(lx,lz);const piv=new THREE.Group();const a0=f.ry+ry2;
  piv.position.set(wx-Math.cos(a0)*w/2,.16,wz+Math.sin(a0)*w/2);piv.rotation.y=a0;
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,2.2,.07),mat);m.position.set(w/2,1.1,0);m.castShadow=true;piv.add(m);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),MAT.metalDark);knob.position.set(w-.12,1.05,.06);piv.add(knob);scene.add(piv);
  const col=colRot(wx,wz,w,.25,a0,2.3);
  const dr={piv,open:false,ang:0,a0,col,x:wx,z:wz,label};W.doors.push(dr);return dr;
}

// ---------- blocks ----------
function blkResidential(i,j,burnt=false){
  const b=blockBase(i,j,burnt?MAT.dirt:MAT.grass);
  const spots=[[b.cx-9.5,b.cz-9.5,Math.PI],[b.cx+9.5,b.cz-9.5,Math.PI],[b.cx-9.5,b.cz+9.5,0],[b.cx+9.5,b.cz+9.5,0]];
  for(const [x,z,ry] of spots){house({x,z,ry,burnt:burnt||(R()<.12)});}
  for(let n=0;n<3;n++){const x=b.cx+rf(-3,3),z=b.cz+rf(-14,14);add(P.tree(n%4),MAT.vc,M(x,0,z,0,R()*6,0,rf(.9,1.2),rf(.9,1.2),rf(.9,1.2)));colBox(x,z,.5,.5,4)}
  // picket fences between yards
  for(const z of [b.cz-1,b.cz+1]){for(let x=b.X0;x<b.X1;x+=.4)add(box(.08,.9,.06),burnt?MAT.charred:MAT.white,M(x,.6,z),false);add(box(34,.08,.05),burnt?MAT.charred:MAT.white,M(b.cx,.85,z),false);addCol(b.X0,z-.1,b.X1,z+.1,1)}
  if(burnt){for(let n=0;n<4;n++){const x=b.cx+rf(-15,15),z=b.cz+rf(-3,3);add(P.deadTree(),MAT.vc,M(x,0,z,0,R()*6,0))}W.hot.push([b.cx,b.cz,16]);
    add(P.car('sedan','#333',true),MAT.car,M(b.cx+4,0,b.cz,0,.4,0));colRot(b.cx+4,b.cz,4.6,2,.4,1.6)}
  return b;
}
function blkChurch(){
  const b=blockBase(1,0,MAT.grass);const f=frame(b.cx-5,b.cz-2,0);const w=12,d=20,h=7;
  add(uvBox(w,h,d,3,3),MAT.stone,f.m(0,h/2,0));const gr=gableRoof(d,w,4,.6);add(gr.roof,MAT.sh[4],f.m(0,h,0,0,H,0));add(gr.gables,MAT.stone,f.m(0,h,0,0,H,0));
  add(uvBox(4.4,15,4.4,3,3),MAT.stone,f.m(0,7.5,d/2+1.5));add(new THREE.ConeGeometry(3.3,6,4),MAT.sh[4],f.m(0,18,d/2+1.5,0,Math.PI/4,0));
  add(box(.25,2.2,.25),MAT.white,f.m(0,22,d/2+1.5));add(box(1.2,.25,.25),MAT.white,f.m(0,22.4,d/2+1.5));
  for(const s of [-1,1])for(let k=0;k<4;k++)add(new THREE.PlaneGeometry(1.3,2.6),rp(MAT.stained),f.m(s*(w/2+.02),3.6,-d/2+3+k*4.4,0,s*H,0),false);
  add(new THREE.PlaneGeometry(2,3.4),MAT.stained[0],f.m(0,10.5,d/2+3.72),false);
  add(box(2.4,3,.12),MAT.doorRed,f.m(0,1.6,d/2+3.75),false);
  for(let k=0;k<3;k++)add(box(4.4-k*.4,.22,1.2-k*.3),MAT.concrete,f.m(0,.11+k*.22,d/2+4.3-k*.15));
  f.col(0,0,w,d,h+2);f.col(0,d/2+1.5,4.4,4.4,15);
  signAt('ST. JUDE · SHELTER CLOSED',f.m(4.6,1.7,d/2+3.8),3.2,{bg:'#e9e7e1',fg:'#1a1a1a',size:50,back:true});
  for(let gx=0;gx<4;gx++)for(let gz=0;gz<6;gz++){const x=b.cx+9+gx*2.3,z=b.cz-12+gz*3.6+rf(-.3,.3);add(P.headstone(Math.floor(R()*2)),MAT.vc,M(x,0,z,rf(-.1,.1),rf(-.2,.2),rf(-.1,.1)))}
  for(let n=0;n<3;n++)add(P.deadTree(),MAT.vc,M(b.cx+rf(8,16),0,b.cz+rf(-14,10),0,R()*6,0));
  for(let x=b.cx+7;x<b.X1;x+=.25)add(box(.04,1.3,.04),MAT.metalDark,M(x,.8,b.cz-14),false);
  S.spots.push({name:'Church Steps',x:b.cx-5,z:b.cz+15.5});W.hangs.push([b.cx-5,b.cz+15]);
  W.hot.push([b.cx+12,b.cz,10]);
}
function blkMotel(){
  const b=blockBase(2,0,MAT.concrete);const fl=2;
  const f=fbld({x:b.cx,z:b.Z0+5,ry:0,w:32,d:9,fl,mat:'fBeige',plain:'wBeige',store:false,door:null});
  for(let k=0;k<8;k++){for(let l=0;l<2;l++){add(box(1,2.1,.08),rp([MAT.doorRed,MAT.doorGreen,MAT.doorWood]),f.m(-14+k*4,1.2+l*3.2,4.55),false)}}
  add(box(32,.2,1.6),MAT.concrete,f.m(0,3.2,5.3));for(let k=0;k<=8;k++)add(box(.08,1,.08),MAT.metalDark,f.m(-16+k*4,3.8,6.05));add(box(32,.06,.06),MAT.metalDark,f.m(0,4.3,6.05));
  for(let k=0;k<=8;k+=4)add(box(.2,3.2,.2),MAT.metalDark,f.m(-16+k*4,1.6,6),false);
  add(box(1.2,.15,4.2),MAT.concrete,f.m(16.8,1.6,6.5,-.65,0,0));
  // pool
  const px=b.cx,pz=b.cz+4;add(uvBox(14,.6,8,3,3),MAT.concrete,M(px,.3,pz));add(new THREE.PlaneGeometry(12.6,6.6),MAT.water,M(px,.62,pz,-H,0,0),false);addCol(px-7,pz-4,px+7,pz+4,.6);
  for(let k=0;k<4;k++)add(P.chair('#e9e7e1'),MAT.vc,M(px-6+k*4,0,pz+5.5,0,Math.PI,0));
  // sign pole
  const sx=b.X1-2,sz=b.Z1-2;add(new THREE.CylinderGeometry(.18,.22,8,8),MAT.metalDark,M(sx,4,sz));colBox(sx,sz,.4,.4,8);
  signAt('STARLITE MOTEL',M(sx,7.6,sz,0,-.5,0),5,{bg:'#14202a',fg:'#ff5ab4',neon:true,size:80,back:true});signAt('VACANCY',M(sx,6.4,sz,0,-.5,0),2.8,{bg:'#14202a',fg:'#6ef2c9',neon:true,size:70,back:true});
  for(let k=0;k<5;k++)if(R()<.6){const x=b.X0+3+k*6.5;add(P.car(rp(['sedan','hatch','pickup']),rp(['#8a1f1f','#1f3a8a','#d9d6cc','#2a2a2a']),R()<.2),MAT.car,M(x,0,b.Z1-4,0,H,0));colRot(x,b.Z1-4,4.6,2,H,1.6)}
  S.spots.push({name:'Motel Pool',x:px,z:pz-5.5});W.hangs.push([px+6,pz-5]);
  W.loot.push({x:b.X1-3,z:b.Z0+12,y:.8,kind:'dump',r:1.5,last:-99});add(P.dumpster(),MAT.vc,M(b.X1-3,0,b.Z0+12,0,H,0));colBox(b.X1-3,b.Z0+12,1.2,2.1,1.4);
}
function blkMilitia(){
  const b=blockBase(3,0,MAT.dirt);
  const hx=b.cx+2,hz=b.cz-2;add(uvBox(16,.12,16,16,16),MAT.heli,M(hx,.21,hz),false);W.helipad=[hx,hz];
  for(let k=0;k<12;k++){const a=k/12*6.283;add(box(.3,.08,.3),MAT.redLamp,M(hx+Math.cos(a)*8.6,.3,hz+Math.sin(a)*8.6),false)}
  for(const [x,z,ry] of [[b.X0+2,b.cz-8,H],[b.X0+2,b.cz+8,H],[b.cx-6,b.Z1-1,0],[b.cx+6,b.Z1-1,0]]){add(P.sandbags(),MAT.vc,M(x,0,z,0,ry,0));colRot(x,z,2.8,.8,ry,1)}
  for(const [x,z] of [[b.X0+6,b.Z0+4],[b.X0+12,b.Z0+4],[b.X1-5,b.Z1-6]]){add(P.tent('#4d5536'),MAT.vc,M(x,0,z,0,H,0));colBox(x,z,3,2.6,1.4)}
  add(P.car('pickup','#4d5536'),MAT.car,M(b.X1-5,0,b.Z0+6,0,.3,0));colRot(b.X1-5,b.Z0+6,5,2,.3,2);
  add(P.car('van','#4d5536'),MAT.car,M(b.X0+8,0,b.Z1-6,0,H,0));colRot(b.X0+8,b.Z1-6,5,2,H,2.2);
  add(P.floodTower(),MAT.vc,M(b.X0+3,0,b.Z0+3,0,-.8,0));lightSrc(b.X0+5,6.8,b.Z0+5,{int:140,dist:36,kind:'flood',color:'#e8f0ff'});
  for(let n=0;n<6;n++)add(P.crate(),MAT.vc,M(b.X1-3,0,b.cz-6+n*1.1,0,rf(-.2,.2),0));addCol(b.X1-3.6,b.cz-6.6,b.X1-2.4,b.cz,1);
  add(new THREE.CylinderGeometry(.06,.08,10,6),MAT.metalDark,M(b.X1-2,5,b.Z0+2));
  signAt('MILITIA CHECKPOINT · NO ENTRY AFTER CURFEW',M(b.X0+.3,2,b.cz,0,-H,0),6,{bg:'#4d5536',fg:'#f2c230',size:56});
  W.militia=[b.cx-8,b.cz+8];
}
function blkSafehouse(){
  const b=blockBase(0,1,MAT.grass);
  house({x:b.X0+8,z:b.cz-9,ry:-H});house({x:b.X0+8,z:b.cz+9,ry:-H});
  const sx=b.cx+8,sz=b.cz,ry=H,w=12,d=10;
  add(uvBox(w+.3,.18,d+.3,3,3),MAT.concrete,frame(sx,sz,ry).m(0,.09,0),false);
  const f=room({x:sx,z:sz,ry,w,d,h:3,ext:MAT.sid[1],int:MAT.paper,floor:MAT.woodFloor,doors:[{side:'f',off:2.2,w:1.1}],gable:MAT.sh[0]});
  // partition with doorway
  const pw=(a,b2)=>{const len=b2-a;add(uvBox(.14,3,len,3,3),MAT.plaster,f.m(-1.6,1.5,(a+b2)/2));f.col(-1.6,(a+b2)/2,.14,len,3)};pw(-5,-.6);pw(.6,5);add(box(.14,.7,1.2),MAT.plaster,f.m(-1.6,2.65,0));
  const door=makeDoor(f,2.2,d/2-.11,0,1.05,MAT.doorWood,'Front door');door.safe=true;
  // porch & steps
  add(uvBox(4,.3,2,3,3),MAT.woodFloor,f.m(2.2,.15,d/2+1));f.col(2.2,d/2+1,4,2,.3);add(box(4.4,.1,2.4),MAT.sh[0],f.m(2.2,2.7,d/2+1.1,.15,0,0));
  for(const s of [-1,1]){add(box(.14,2.6,.14),MAT.white,f.m(2.2+s*1.9,1.4,d/2+1.9));f.col(2.2+s*1.9,d/2+1.9,.2,.2,2.6)}
  signAt('HOME',f.m(2.2,2.55,d/2+.16),1.1,{bg:'#1b1d20',fg:'#6ef2c9',size:60});
  // windows (boarded from outside)
  for(const [lx,lz,r] of [[-4,d/2+.03,0],[4.6,d/2+.03,0],[-4,-d/2-.03,Math.PI],[3,-d/2-.03,Math.PI]])add(box(1.1,1.35,.06),MAT.winBoard,f.m(lx,1.6,lz,0,r,0),false);
  // interior: grow room (lx<-1.6)
  const potSlots=[];for(const lx of [-5.1,-2.7])for(const lz of [-3.7,-1.5,.9,3.2])potSlots.push(f.w(lx,lz));
  for(const lx of [-5.1,-2.7])for(const lz of [-2.6,2.05]){add(P.growLight(),MAT.vc,f.m(lx,2.4,lz));add(box(1,.02,.5),MAT.led,f.m(lx,2.36,lz),false)}
  add(uvPlane(4.2,9.6,3,3),MAT.plasterBlue,f.m(-3.85,.17,0,-H,0,0),false);
  lightSrc(...f.w(-3.9,0).flatMap((v,k)=>k?[2.2,v]:[v]),{int:22,dist:9,kind:'int',color:'#d070ff'});
  // main room
  const put=(g,lx,lz,r=0,c=[.8,.8],h=1)=>{add(g,MAT.vc,f.m(lx,.16,lz,0,r,0));f.col(lx,lz,...c,h)};
  put(P.mixStation(),.4,-4.35,0,[1.9,.8]);put(P.pressStation(),2.9,-4.4,0,[1.5,.75]);put(P.fridge(),5.3,-4.4,0,[.85,.72],1.9);
  put(P.bed(),4.95,1.6,0,[1.5,2.1],.7);put(P.table(.5,.5,'#4a3626'),5.3,3.4,0,[.5,.5]);add(P.radio(),MAT.vc,f.m(5.3,.94,3.4,0,-H,0));add(P.lampTable(),MAT.vc,f.m(5.1,.94,3.55));
  put(P.couch('#4a5a6a'),.6,1.3,H,[.9,2.1],.9);put(P.tvStand(),-1.15,1.3,H,[.45,1.4],1.2);
  add(box(1.06,.62,.02),MAT.bulbOn,f.m(-.9,1.04,1.3,0,H,0),false);
  put(P.table(1.1,.7,'#6b4a2e'),2.4,-1.6,0,[1.1,.7]);add(P.chair('#6b4a2e'),MAT.vc,f.m(2.4,.16,-.9,0,Math.PI,0));
  add(new THREE.PlaneGeometry(2.6,1.8),std({color:'#6a2a2a'}),f.m(2.6,.175,1,-H,0,0),false);
  for(const [lx,lz,r,k] of [[.4,-4.88,0,0],[-1.52,-3,H,2],[5.89,-1.2,-H,3]])add(new THREE.PlaneGeometry(.7,.98),MAT.poster[k],f.m(lx,1.8,lz,0,r,0),false);
  add(box(.5,.05,.5),MAT.bulbOn,f.m(2.2,2.96,-1),false);
  lightSrc(...(()=>{const [a,c]=f.w(2.2,-1);return [a,2.6,c]})(),{int:18,dist:11,kind:'int',color:'#ffd9a8'});
  W.safe={f,door,potSlots,mix:f.w(.4,-3.6),press:f.w(2.9,-3.7),stash:f.w(5.3,-3.7),bed:f.w(4.95,1.6),tv:f.w(-1,1.3),radio:f.w(5.3,3.4),spawn:f.w(3.2,0),inside:{x:sx,z:sz,w:10,d:12},front:f.w(2.2,d/2+3)};
  // yard
  add(P.dumpster(),MAT.vc,M(b.cx-2,0,b.Z1-2.5));colBox(b.cx-2,b.Z1-2.5,2.1,1.2,1.4);W.loot.push({x:b.cx-2,z:b.Z1-2.5,y:.9,kind:'dump',r:1.5,last:-99});
  add(P.car('hatch','#3a6b70'),MAT.car,M(b.X1-2.5,0,b.cz-7.5,0,0,0));colRot(b.X1-2.5,b.cz-7.5,4,2,0,1.6);
  for(let n=0;n<4;n++){const x=b.cx+rf(-6,14),z=b.Z0+rf(1,4);add(P.tree(n%4),MAT.vc,M(x,0,z,0,R()*6,0));colBox(x,z,.5,.5,4)}
}
function blkDowntownN(){
  const b=blockBase(1,1,MAT.concrete);
  fbld({x:b.X0+7,z:b.Z1-6.5,ry:0,w:13,d:12,fl:2,mat:'fTeal',plain:'wTeal',sign:'SUDS LAUNDRY',signO:{bg:'#e9e7e1',fg:'#1d6aa5',size:80},awning:std({color:'#1d6aa5'})});
  S.spots.push({name:'Laundromat',x:b.X0+7,z:b.Z1+1.2});W.hangs.push([b.X0+8,b.Z1+1]);
  const fd=fbld({x:b.X1-8,z:b.Z1-6,ry:0,w:15,d:11,fl:1,mat:'fWhite',plain:'wWhite',storeMat:'store2',sign:'DINER',signO:{bg:'#1b1d20',fg:'#ff4a4a',neon:true,size:110,w:5},awning:std({color:'#a8231f'})});
  add(new THREE.CylinderGeometry(.12,.12,4,8),MAT.metalDark,M(b.X1-1.5,2,b.Z1-13));signAt('EAT',M(b.X1-1.5,4.6,b.Z1-13,0,-H,0),2.2,{bg:'#1b1d20',fg:'#f2c230',neon:true,size:90,back:true});
  fbld({x:b.cx,z:b.Z0+6.5,ry:Math.PI,w:34,d:13,fl:4,mat:'fBrickRed',plain:'wBrickRed',sign:'KHZE 88.3 · STILL ON AIR',signO:{bg:'#14202a',fg:'#6ef2c9',neon:true,size:64,w:8},storeMat:'store'});
  S.spots.push({name:'Diner Lot',x:b.X1-4,z:b.cz-1});W.hangs.push([b.X1-6,b.cz]);
  for(let k=0;k<3;k++){add(P.car(rp(['sedan','hatch']),rp(['#8a1f1f','#d9d6cc','#2a2a2a']),R()<.3),MAT.car,M(b.X0+6+k*6,0,b.cz-1,0,H,0));colRot(b.X0+6+k*6,b.cz-1,4.6,2,H,1.6)}
  add(P.dumpster(),MAT.vc,M(b.X1-2,0,b.cz-6));colBox(b.X1-2,b.cz-6,2.1,1.2,1.4);W.loot.push({x:b.X1-2,z:b.cz-6,y:.9,kind:'dump',r:1.5,last:-99});
  add(P.trashbags(),MAT.vc,M(b.X1-2,0,b.cz-3.6));
  for(let n=0;n<4;n++){const x=b.X0+rf(2,30),z=b.cz+rf(-3,3);decal(rp(MAT.blood),x,.16,z,rf(.8,1.6),rf(.8,1.6),R()*6,true)}
}
function blkPark(){
  const b=blockBase(2,1,MAT.grass);
  for(const [x,z,w,d] of [[b.cx,b.cz,3,34],[b.cx,b.cz,34,3]])add(uvPlane(w,d,4,4),MAT.dirt,M(x,.16,z,-H,0,0),false);
  add(P.gazebo(),MAT.vc,M(b.cx,.15,b.cz));for(let k=0;k<8;k++){const a=k/8*6.283+Math.PI/8;if(k===2)continue;colBox(b.cx+Math.cos(a)*3.6,b.cz+Math.sin(a)*3.6,.3,.3,3)}
  S.spots.push({name:'Park Gazebo',x:b.cx,z:b.cz+1});W.hangs.push([b.cx+1,b.cz]);
  // pond
  const px=b.X1-8,pz=b.Z0+8;add(new THREE.CylinderGeometry(6,6,.1,28),MAT.water,M(px,.12,pz),false);
  for(let k=0;k<26;k++){const a=k/26*6.283;add(new THREE.DodecahedronGeometry(rf(.35,.6)),MAT.concrete,M(px+Math.cos(a)*6.3,.2,pz+Math.sin(a)*6.3,R(),R(),R()))}addCol(px-5.5,pz-5.5,px+5.5,pz+5.5,.4);
  // court
  const cx=b.X0+8,cz=b.Z1-7;add(new THREE.PlaneGeometry(14,9),MAT.court,M(cx,.17,cz,-H,0,0),false);
  add(P.hoop(),MAT.vc,M(cx-7.4,0,cz,0,H,0));add(P.hoop(),MAT.vc,M(cx+7.4,0,cz,0,-H,0));colBox(cx-7.4,cz,.3,.3,3.5);colBox(cx+7.4,cz,.3,.3,3.5);
  for(let x=cx-7;x<=cx+7;x+=.25)add(box(.04,2.5,.04),MAT.metalDark,M(x,1.3,cz-4.8),false);add(uvPlane(14,2.5,3,4),MAT.chain,M(cx,1.3,cz-4.8),false);
  S.spots.push({name:'Basketball Court',x:cx,z:cz+2});W.hangs.push([cx+2,cz+1]);
  // survivor camp
  const kx=b.X0+7,kz=b.Z0+7;W.fires.push([kx,kz]);
  add(new THREE.CylinderGeometry(.7,.8,.2,10),MAT.concrete,M(kx,.25,kz));for(let k=0;k<5;k++)add(new THREE.CylinderGeometry(.06,.06,1,5),MAT.vc,M(kx,.45,kz,0,k*1.2,1.2));
  lightSrc(kx,1.2,kz,{int:26,dist:13,kind:'fire',color:'#ff9a3c'});colBox(kx,kz,1.4,1.4,1);
  for(const [dx,dz,c] of [[-4,-2,'#3a5a8a'],[3.5,-3,'#8a5a2a'],[-3,3.5,'#5a7a3a']]){add(P.tent(c),MAT.vc,M(kx+dx,0,kz+dz,0,Math.atan2(dx,dz),0));colBox(kx+dx,kz+dz,2.4,2.4,1.4)}
  add(P.picnic(),MAT.vc,M(kx+3,0,kz+3));colBox(kx+3,kz+3,1.8,1.6,.8);add(P.crate(),MAT.vc,M(kx-1,0,kz-4));colBox(kx-1,kz-4,1,1,1);
  S.spots.push({name:'Survivor Camp',x:kx+2,z:kz+1.5});W.camp=[kx,kz];W.hangs.push([kx+1.5,kz-1.5]);
  // trees & benches
  for(let n=0;n<22;n++){const x=b.X0+rf(1,33),z=b.Z0+rf(1,33);if(Math.abs(x-b.cx)<3||Math.abs(z-b.cz)<3)continue;if(Math.hypot(x-px,z-pz)<8||Math.hypot(x-cx,z-cz)<9||Math.hypot(x-kx,z-kz)<7||Math.hypot(x-b.cx,z-b.cz)<6)continue;add(P.tree(n%4),MAT.vc,M(x,0,z,0,R()*6,0,rf(.8,1.3),rf(.8,1.3),rf(.8,1.3)));colBox(x,z,.5,.5,4)}
  for(const [x,z,ry] of [[b.cx+2.2,b.cz-9,-H],[b.cx-2.2,b.cz+9,H],[b.cx+9,b.cz+2.2,Math.PI],[b.cx-9,b.cz-2.2,0]]){add(P.bench(),MAT.vc,M(x,.15,z,0,ry,0));colRot(x,z,1.8,.6,ry,.9)}
  add(P.swing(),MAT.vc,M(b.cx+10,.15,b.cz+11,0,.3,0));
  for(const [x,z] of [[b.cx+2.5,b.cz+14],[b.cx-14,b.cz-2.5]]){add(P.trashcan(),MAT.vc,M(x,.15,z));colBox(x,z,.6,.6,1);W.loot.push({x,z,y:.9,kind:'can',r:1.1,last:-99})}
}
function blkGarage(){
  const b=blockBase(3,1,MAT.concrete);const gx=b.cx+5,gz=b.cz,ry=-H,w=18,d=14,h=5;
  const f=room({x:gx,z:gz,ry,w,d,h,ext:MAT.metal,int:MAT.metal,floor:MAT.concrete,doors:[{side:'f',off:-2,w:7,h:4.2},{side:'f',off:6,w:1.2}]});
  add(box(7,.9,.3),MAT.roll,f.m(-2,4.6,d/2+.1),false);add(box(1.2,2.3,.08),MAT.doorGreen,f.m(6,1.3,d/2-.02),false);
  signAt("ROCCO'S AUTO & SUPPLY",f.m(0,5.9,d/2+.2),9,{bg:'#1b1d20',fg:'#f2c230',size:84,back:true});
  signAt('OPEN',f.m(5.5,3.6,d/2+.13),1.4,{bg:'#100',fg:'#ff3b3b',neon:true,size:80});
  add(P.carLift(),MAT.vc,f.m(-4,.16,-1.5,0,H,0));add(P.car('sedan','#6a6f75'),MAT.car,f.m(-4,1.4,-1.5,0,H,0));f.col(-4,-1.5,4,5,3);
  add(P.workbench(),MAT.vc,f.m(4,.16,-d/2+.8));f.col(4,-d/2+.8,2.2,.8,1);add(P.pegboard(),MAT.vc,f.m(4,1.9,-d/2+.13));
  add(P.workbench(),MAT.vc,f.m(-w/2+.8,.16,3,0,H,0));f.col(-w/2+.8,3,.8,2.2,1);
  add(P.tires(4),MAT.vc,f.m(w/2-1,.16,-d/2+1));f.col(w/2-1,-d/2+1,.9,.9,1.2);add(P.tires(3),MAT.vc,f.m(w/2-2,.16,-d/2+1));
  for(let k=0;k<3;k++){add(P.barrel(rp(['#2e62c4','#b8322c','#5d6b2c'])),MAT.vc,f.m(w/2-1,.16,-2+k*.7));}f.col(w/2-1,-1.3,.8,2.2,1);
  add(P.desk(),MAT.vc,f.m(4.5,.16,1.5,0,Math.PI,0));f.col(4.5,1.5,1.5,.8,1);add(P.chair('#333'),MAT.vc,f.m(4.5,.16,-.2));
  add(P.lampTable(),MAT.vc,f.m(4,.94,1.5));
  for(const lx of [-4,4])add(box(1.6,.06,.3),MAT.bulbOn,f.m(lx,h-.05,0),false);
  lightSrc(...(()=>{const [a,c]=f.w(0,0);return [a,4,c]})(),{int:40,dist:16,kind:'int',color:'#fff0d0'});
  W.shops.rocco={stand:f.w(4.5,.5),face:ry,counter:f.w(4.5,1.5),f};
  // junkyard
  for(let n=0;n<5;n++){const x=b.X1-3.5,z=b.Z0+3+n*7;add(P.car(rp(['sedan','pickup','van']),rp(['#6a3a2a','#3a3a3a','#4a5a6a']),true),MAT.car,M(x,0,z,0,rf(1.2,1.9),0));colRot(x,z,4.8,2.2,1.5,1.8)}
  for(let n=0;n<4;n++){add(P.tires(2+n%3),MAT.vc,M(b.X0+3+n*1.2,0,b.Z0+3))}addCol(b.X0+2,b.Z0+2,b.X0+8,b.Z0+4,1);
  W.loot.push({x:b.X1-3.5,z:b.Z0+10,y:1,kind:'car',r:2.5,last:-99});
}
function blkTrailers(){
  const b=blockBase(0,2,MAT.dirt);const cols=['#2e62c4','#2f8f44','#b8322c','#dd6a26','#7144b8','#1d9a95'];
  let n=0;for(const z of [b.Z0+5,b.Z1-5])for(const x of [b.X0+7,b.cx,b.X1-7]){add(P.trailer(cols[n%6]),MAT.vc,M(x,0,z,0,0,0));colBox(x,z,10,3,3.2);
    windowsOn(frame(x,z,0),8,3,2,0,(z<b.cz?1.53:-1.53),z<b.cz?0:Math.PI,3);W.homes.push([x,z+(z<b.cz?3:-3)]);n++}
  const kx=b.cx,kz=b.cz;W.fires.push([kx,kz]);add(new THREE.CylinderGeometry(.7,.8,.2,10),MAT.concrete,M(kx,.25,kz));lightSrc(kx,1.2,kz,{int:24,dist:12,kind:'fire',color:'#ff9a3c'});colBox(kx,kz,1.4,1.4,1);
  for(let k=0;k<5;k++){const a=k/5*6.283;add(P.chair(rp(['#2e62c4','#2f8f44','#b8322c'])),MAT.vc,M(kx+Math.cos(a)*2.6,.15,kz+Math.sin(a)*2.6,0,-a-H,0))}
  add(P.grill(),MAT.vc,M(kx+5,.15,kz-1));add(P.picnic(),MAT.vc,M(kx-6,.15,kz));colBox(kx-6,kz,1.8,1.6,.8);
  // string lights
  const pos=[];for(let x=b.X0+3;x<b.X1-3;x+=.5){const t=(x-b.X0-3)/28;pos.push([x,3-Math.sin(t*Math.PI)*.6,kz-4])}
  for(const [x,y,z] of pos){if(Math.round(x*2)%2)continue;add(new THREE.SphereGeometry(.07,6,4),MAT.bulb,M(x,y-.1,z),false)}
  S.spots.push({name:'Trailer Park',x:kx,z:kz+4});W.hangs.push([kx+3,kz+2]);
  add(P.dumpster(),MAT.vc,M(b.X1-2,0,b.cz+2,0,H,0));colBox(b.X1-2,b.cz+2,1.2,2.1,1.4);W.loot.push({x:b.X1-2,z:b.cz+2,y:.9,kind:'dump',r:1.5,last:-99});
}
function blkDowntownS(){
  const b=blockBase(1,2,MAT.concrete);
  fbld({x:b.X0+8,z:b.Z0+7,ry:Math.PI,w:16,d:13,fl:2,mat:'fWhite',plain:'wWhite',sign:'PHARMACY',signO:{bg:'#1b1d20',fg:'#5aff7a',neon:true,size:90,w:6},awning:std({color:'#2f8f44'})});
  add(box(1.4,.4,1.4),std({color:'#183',emissive:'#5aff7a',emissiveIntensity:.8}),M(b.X0+15.5,4.5,b.Z0-.2),false);
  S.spots.push({name:'Pharmacy',x:b.X0+8,z:b.Z0-1.2});W.hangs.push([b.X0+9,b.Z0-1]);
  fbld({x:b.X1-7,z:b.Z0+6.5,ry:Math.PI,w:14,d:12,fl:3,mat:'fBrickBrown',plain:'wBrickBrown',sign:'PAWN · GOLD · GUNS',signO:{bg:'#e3b52a',fg:'#1a1a1a',size:70,w:6}});
  fbld({x:b.X0+8,z:b.Z1-6.5,ry:0,w:16,d:12,fl:1,mat:'fBrickRed',plain:'wBrickRed',storeMat:'store2',sign:'THE RUSTY NAIL',signO:{bg:'#14202a',fg:'#ffb020',neon:true,size:80,w:7},door:'doorRed'});
  S.spots.push({name:'Rusty Nail',x:b.X0+8,z:b.Z1+1.2});W.hangs.push([b.X0+10,b.Z1+1]);
  for(let k=0;k<4;k++){const x=b.X1-14+k*3.4;if(R()<.7){add(P.car(rp(['sedan','pickup','hatch']),rp(['#8a1f1f','#1f3a8a','#2a2a2a','#5a6b4a']),R()<.25),MAT.car,M(x,0,b.Z1-4,0,H,0));colRot(x,b.Z1-4,4.6,2,H,1.6)}}
  for(let k=0;k<6;k++)add(box(.12,.01,4.8),MAT.paintW,M(b.X1-15.7+k*3.4,.16,b.Z1-4),false);
  add(P.dumpster(),MAT.vc,M(b.cx+2,0,b.cz+1));colBox(b.cx+2,b.cz+1,2.1,1.2,1.4);W.loot.push({x:b.cx+2,z:b.cz+1,y:.9,kind:'dump',r:1.5,last:-99});
}
function blkSchool(){
  const b=blockBase(2,2,MAT.grass);
  fbld({x:b.cx,z:b.Z0+6.5,ry:Math.PI,w:34,d:13,fl:2,mat:'fBrickBrown',plain:'wBrickBrown',store:false,sign:'HAZE COUNTY HIGH',signO:{bg:'#e9e7e1',fg:'#6a1f2b',size:80,w:10},door:'doorGreen'});
  add(new THREE.PlaneGeometry(30,17),MAT.field,M(b.cx,.17,b.Z1-12,-H,0,0),false);
  for(const s of [-1,1]){const x=b.cx+s*14;add(box(.1,2,.1),MAT.white,M(x,1,b.Z1-13.5),false);add(box(.1,2,.1),MAT.white,M(x,1,b.Z1-8.5),false);add(box(.1,.1,5),MAT.white,M(x,2,b.Z1-11),false)}
  for(let k=0;k<4;k++)add(box(10,.4,.6),MAT.metalDark,M(b.cx,.3+k*.4,b.Z1-2.4+k*.55),true);addCol(b.cx-5,b.Z1-2.8,b.cx+5,b.Z1-.4,1.6);
  add(new THREE.CylinderGeometry(.06,.08,9,6),MAT.metalDark,M(b.X0+2,4.5,b.Z0+14));add(new THREE.PlaneGeometry(1.8,1.1),std({color:'#8a2a2a',side:THREE.DoubleSide}),M(b.X0+2.95,8.2,b.Z0+14,0,0,.05),false);
  S.spots.push({name:'School Field',x:b.cx,z:b.Z1-11});W.hangs.push([b.cx-6,b.Z1-10]);
  for(let x=b.X0;x<b.X1;x+=.3)add(box(.04,2,.04),MAT.metalDark,M(x,1,b.Z1-.4),false);
}
function blkWarehouse(){
  const b=blockBase(3,2,MAT.concrete);const f=frame(b.cx,b.Z0+9,0);const w=32,d=15,h=8;
  add(uvBox(w,h,d,4,4),MAT.metal,f.m(0,h/2,0));add(uvBox(w+.4,.4,d+.4,4,4),MAT.metalDark,f.m(0,h+.2,0));f.col(0,0,w,d,h);
  for(let k=0;k<4;k++){add(box(4,4.4,.12),MAT.roll,f.m(-12+k*8,2.3,d/2+.07),false);add(box(4.6,1.2,2),MAT.concrete,f.m(-12+k*8,.6,d/2+1));f.col(-12+k*8,d/2+1,4.6,2,1.2)}
  signAt('COUNTY COLD STORAGE',f.m(0,6.6,d/2+.1),10,{bg:'#e9e7e1',fg:'#22305c',size:70});
  for(const [x,z,c,s] of [[b.X0+4,b.Z1-5,'#b8322c',0],[b.X0+4,b.Z1-5,'#2e62c4',2.6],[b.X0+12,b.Z1-4,'#5d6b2c',0],[b.X1-6,b.Z1-6,'#2e62c4',0]]){add(P.container(c),MAT.vc,M(x,s,z,0,0,0));if(!s)colBox(x,z,6,2.4,5.2)}
  for(let n=0;n<8;n++){const x=b.cx+rf(-6,8),z=b.cz+rf(2,10);add(R()<.5?P.pallet():P.crate(),MAT.vc,M(x,0,z,0,R()*3,0));colBox(x,z,1.1,1.1,1)}
  for(let n=0;n<5;n++)add(P.barrel(rp(['#2e62c4','#b8322c'])),MAT.vc,M(b.X1-3,0,b.cz+n*.7));
  S.spots.push({name:'Warehouse Docks',x:b.cx-8,z:b.Z0+20});W.hangs.push([b.cx-4,b.Z0+21]);
  add(P.dumpster(),MAT.vc,M(b.X1-3,0,b.cz-4));colBox(b.X1-3,b.cz-4,2.1,1.2,1.4);W.loot.push({x:b.X1-3,z:b.cz-4,y:.9,kind:'dump',r:1.5,last:-99});
  W.hot.push([b.cx,b.cz+8,12]);
}
function blkGas(){
  const b=blockBase(1,3,MAT.concrete);const sx=b.cx,sz=b.Z1-6,ry=Math.PI,w=16,d=10;
  const f=room({x:sx,z:sz,ry,w,d,h:3.6,ext:MAT.wBeige,int:MAT.plaster,floor:MAT.tile,doors:[{side:'f',off:-3,w:1.6}]});
  // glass front panels
  for(const lx of [-6,0,5])add(box(lx===0?4:3.2,2.2,.06),MAT.store,f.m(lx,1.5,d/2+.02),false);
  signAt('GAS-N-GO',f.m(0,3.15,d/2+.14),5,{bg:'#b8231f',fg:'#ffffff',size:96});
  // canopy
  const cz=b.Z0+12,cx=b.cx;add(box(20,.6,11),MAT.white,M(cx,5.3,cz));add(box(19,.05,10),MAT.canopy,M(cx,4.98,cz),false);
  signAt('GAS-N-GO',M(cx,5.3,cz-5.56,0,Math.PI,0),5,{bg:'#b8231f',fg:'#fff',size:96});signAt('GAS-N-GO',M(cx,5.3,cz+5.56),5,{bg:'#b8231f',fg:'#fff',size:96});
  for(const [x,z] of [[-8,-3],[8,-3],[-8,3],[8,3]]){add(box(.4,5,.4),MAT.white,M(cx+x,2.5,cz+z));colBox(cx+x,cz+z,.4,.4,5)}
  for(const x of [-4,4]){add(uvBox(1.2,.25,6,3,3),MAT.concrete,M(cx+x,.12,cz));for(const z of [-1.8,1.8]){add(P.pump(),MAT.vc,M(cx+x,.25,cz+z,0,H,0))}colBox(cx+x,cz,1.2,6,1.8)}
  lightSrc(cx,4.6,cz,{int:60,dist:18,kind:'canopy',color:'#f4fbff'});
  S.spots.push({name:'Gas-N-Go Pumps',x:cx,z:cz+.5});W.hangs.push([cx+1,cz-2]);
  // interior
  for(let k=0;k<3;k++){add(P.shelf(k+1),MAT.vc,f.m(-4+k*3.4,.16,-.6,0,H,0));f.col(-4+k*3.4,-.6,.6,2.4,2)}
  for(let k=0;k<4;k++){add(P.fridge(),MAT.vc,f.m(-6+k*1,.16,-d/2+.55));add(box(.8,1.5,.02),MAT.fridgeGlow,f.m(-6+k*1,1.15,-d/2+.92),false)}f.col(-4.5,-d/2+.55,4,.75,2);
  add(P.counter(),MAT.vc,f.m(4.8,.16,2.2,0,Math.PI,0));f.col(4.8,2.2,2.6,.8,1.1);
  for(const lx of [-4,2])add(box(2,.05,.4),MAT.bulbOn,f.m(lx,3.55,0),false);
  lightSrc(...(()=>{const [a,c]=f.w(0,0);return [a,3.2,c]})(),{int:30,dist:14,kind:'int',color:'#f4fbff'});
  W.shops.gas={stand:f.w(4.8,1.3),face:ry,counter:f.w(4.8,2.2),f};
  add(P.dumpster(),MAT.vc,M(b.X0+3,0,b.Z1-3));colBox(b.X0+3,b.Z1-3,2.1,1.2,1.4);W.loot.push({x:b.X0+3,z:b.Z1-3,y:.9,kind:'dump',r:1.5,last:-99});
  add(box(1.4,1.8,.9),MAT.white,M(b.X1-4,.9,b.Z1-12));colBox(b.X1-4,b.Z1-12,1.4,.9,1.8);signAt('ICE',M(b.X1-4,1.3,b.Z1-11.54),1,{bg:'#1d6aa5',fg:'#fff',size:60});
}
function blkHospital(){
  const b=blockBase(2,3,MAT.concrete);
  fbld({x:b.cx,z:b.Z1-8,ry:Math.PI,w:34,d:15,fl:3,mat:'fWhite',plain:'wWhite',store:false,sign:'COUNTY GENERAL',signO:{bg:'#e9e7e1',fg:'#a8231f',size:80,w:10},door:'doorGlass'});
  add(box(1.2,3.6,.2),MAT.red,M(b.cx+12,7,b.Z1-15.6),false);add(box(3.6,1.2,.2),MAT.red,M(b.cx+12,7,b.Z1-15.6),false);
  add(P.car('van','#e9e7e1'),MAT.car,M(b.cx-8,0,b.Z0+8,0,.4,0));colRot(b.cx-8,b.Z0+8,5,2.1,.4,2.2);add(box(4.9,.3,2),MAT.red,M(b.cx-8,1.4,b.Z0+8,0,.4,0),false);
  for(const [x,z] of [[b.cx+6,b.Z0+6],[b.cx+12,b.Z0+9]]){add(P.tent('#d8d4c8'),MAT.vc,M(x,0,z,0,H,0));colBox(x,z,3,2.6,1.4)}
  for(let n=0;n<7;n++)add(P.bodybag(),MAT.vc,M(b.cx+rf(-10,10),0,b.Z0+rf(10,16),0,R()*3,0));
  for(let x=b.X0;x<b.X1;x+=2.6)if(Math.abs(x-b.cx)>4){add(P.sawhorse(),MAT.vc,M(x,0,b.Z0+1,0,0,0));}addCol(b.X0,b.Z0+.8,b.cx-4,b.Z0+1.2,1);addCol(b.cx+4,b.Z0+.8,b.X1,b.Z0+1.2,1);
  for(let n=0;n<8;n++){decal(rp(MAT.blood),b.cx+rf(-14,14),.16,b.Z0+rf(3,18),rf(.8,1.8),rf(.8,1.8),R()*6,true)}
  S.spots.push({name:'Hospital Gate',x:b.cx,z:b.Z0-1.2});
  W.hot.push([b.cx,b.cz,16]);
  for(const [x,z] of [[b.X0+3,b.Z1-3],[b.X1-3,b.Z1-3]]){add(P.dumpster(),MAT.vc,M(x,0,z));colBox(x,z,2.1,1.2,1.4);W.loot.push({x,z,y:.9,kind:'med',r:1.5,last:-99})}
}
export function buildWorld(sc){
  scene=sc;batch=new Batch(52);R=mulberry32(2024);
  makeMats();roads();streetLamps();trafficLights();powerLines();parkedCars();perimeter();
  blkResidential(0,0);blkChurch();blkMotel();blkMilitia();
  blkSafehouse();blkDowntownN();blkPark();blkGarage();
  blkTrailers();blkDowntownS();blkSchool();blkWarehouse();
  blkResidential(0,3);blkGas();blkHospital();blkResidential(3,3,true);
  // scattered trash and blood on roads
  for(let n=0;n<40;n++){const k=Math.floor(R()*5),t=rf(-100,100),o=rf(-5,5);const vert=R()<.5;const x=vert?roadC(k)+o:t,z=vert?t:roadC(k)+o;
    if(R()<.4)decal(rp(MAT.blood),x,.015,z,rf(.6,1.6),rf(.6,1.6),R()*6,true);else add(new THREE.PlaneGeometry(rf(.2,.4),rf(.3,.5)),MAT.white,M(x,.014,z,-H,0,R()*6),false)}
  const n=batch.build(scene);
  // lights pool
  W.pool=[];for(let i=0;i<7;i++){const l=new THREE.PointLight('#fff',0,10,2);l.position.set(0,-50,0);scene.add(l);W.pool.push(l)}
  buildNav(-122,-122,122,122);
  return n;
}
// ---------- per-frame ----------
let poolT=0;const _list=[];
export function updateWorld(dt,dark,cam){
  for(const m of W.winMats)m.emissiveIntensity=.06+dark*1.05;
  for(const m of W.neon)m.emissiveIntensity=.35+dark*2.2+(Math.random()<.004?-1:0);
  MAT.bulb.emissiveIntensity=dark>.25?5:0;MAT.flood.emissiveIntensity=dark>.25?5:0;
  MAT.traffic.emissiveIntensity=(S.rt%1.2)<.6?3:0;
  for(const d of W.doors){const tgt=d.open?-1.6:0;d.ang+=(tgt-d.ang)*Math.min(1,dt*8);d.piv.rotation.y=d.a0+d.ang}
  poolT-=dt;
  if(poolT<=0){poolT=.25;_list.length=0;
    for(const s of S.lights){const on=s.kind==='int'||s.kind==='canopy'||s.kind==='fire'||dark>.25;if(!on)continue;if(s.kind==='canopy'&&dark<.25)continue;const d=Math.hypot(s.x-cam.position.x,s.z-cam.position.z);if(d>75)continue;_list.push([d-(s.kind==='int'?20:0),s])}
    _list.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<W.pool.length;i++){const l=W.pool[i],e=_list[i];if(!e){l.intensity=0;l.userData.s=null;continue}const s=e[1];l.userData.s=s;l.position.set(s.x,s.y,s.z);l.color.set(s.color);l.distance=s.dist;l.intensity=s.int}
  }
  for(const l of W.pool){const s=l.userData.s;if(!s)continue;if(s.kind==='fire')l.intensity=s.int*(.8+Math.random()*.4);else if(s.flick)l.intensity=Math.random()<.1?0:s.int}
}
