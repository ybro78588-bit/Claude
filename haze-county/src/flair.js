// Landmarks and weed flavour: water tower, billboards, wild weed patches, smoke columns.
import * as THREE from 'three';
import {S} from './state.js';
import {W,BX,roadC} from './world.js';
import {colBox,markCol,cellOf,free} from './phys.js';
import {mergeC,M} from './geo.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './tex.js';
import {mulberry32} from './util.js';

export const FL={patches:[],smoke:[],tower:null,beacon:null,bill:[]};
let scene,smokeTex;
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.8},o));
export function buildFlair(sc){
  scene=sc;const R=mulberry32(4207);smokeTex=TX.smokeTex();
  // ---- water tower (outside the west wall, visible from everywhere)
  {const g=new THREE.Group();const x=-136,z=-26;g.position.set(x,0,z);
    const leg=std({color:'#4a5a52',metalness:.4,roughness:.5});
    for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.28,.36,22,8),leg);l.position.set(a*3.6,11,b*3.6);l.rotation.set(-b*.06,0,a*.06);g.add(l)}
    for(const y of [6,13])for(const r of [0,1,2,3]){const br=new THREE.Mesh(new THREE.BoxGeometry(7.6,.18,.18),leg);const a=r*Math.PI/2;br.position.set(Math.sin(a)*3.6,y,Math.cos(a)*3.6);br.rotation.y=a+Math.PI/2;br.rotation.z=.6*(r%2?1:-1);g.add(br)}
    const tank=new THREE.Mesh(new THREE.CylinderGeometry(6.2,6.2,7,32,1,true),std({map:TX.towerTex(),roughness:.6}));tank.position.y=25.5;g.add(tank);
    const bot=new THREE.Mesh(new THREE.CylinderGeometry(6.2,3,2.4,32),std({color:'#5f9a7a'}));bot.position.y=20.8;g.add(bot);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(6.6,3.4,32),std({color:'#3f6a54'}));roof.position.y=30.7;g.add(roof);
    const rail=new THREE.Mesh(new THREE.TorusGeometry(6.6,.07,4,48),leg);rail.rotation.x=Math.PI/2;rail.position.y=23.2;g.add(rail);
    FL.beacon=new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),std({color:'#300',emissive:'#ff2020',emissiveIntensity:0}));FL.beacon.position.y=32.6;g.add(FL.beacon);
    g.traverse(o=>{if(o.isMesh){o.castShadow=true}});scene.add(g);FL.tower=g;
    S.lights.push({x:x+8,y:20,z,int:260,dist:40,kind:'flood',color:'#cfe8ff'});}
  // ---- billboards on the inner ring (elevated, lit at night)
  const kinds=['kush','lifted','fog','tweed','dead','kush'];
  const spots=[[112,-72,-Math.PI/2],[112,30,-Math.PI/2],[-30,112,Math.PI],[60,112,Math.PI],[20,-112,0],[-112,62,Math.PI/2]];
  spots.forEach(([x,z,ry],i)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;
    const post=std({color:'#3a3d42',metalness:.5,roughness:.5});
    for(const s of [-3.2,3.2]){const p=new THREE.Mesh(new THREE.BoxGeometry(.35,6.5,.35),post);p.position.set(s,3.25,-.3);g.add(p)}
    const back=new THREE.Mesh(new THREE.BoxGeometry(9.4,4,.25),post);back.position.set(0,6.6,-.18);g.add(back);
    const t=TX.billboard(kinds[i]);const m=std({map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:0,roughness:.55});FL.bill.push(m);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(9,3.7),m);face.position.set(0,6.6,0);g.add(face);
    const walk=new THREE.Mesh(new THREE.BoxGeometry(9.4,.08,.8),post);walk.position.set(0,4.55,.3);g.add(walk);
    for(const s of [-3,0,3]){const lm=new THREE.Mesh(new THREE.BoxGeometry(.4,.2,.3),std({color:'#222',emissive:'#fff2d0',emissiveIntensity:1.2}));lm.position.set(s,8.7,.55);lm.rotation.x=.6;g.add(lm)}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);
    const c=Math.cos(ry),sn=Math.sin(ry);for(const s of [-3.2,3.2]){const px=x+c*s+sn*-.3,pz=z-sn*s+c*-.3;markCol(colBox(px,pz,.45,.45,6.5),1)}
    S.lights.push({x:x+sn*2.5,y:8,z:z+c*2.5,int:26,dist:12,kind:'lamp',color:'#fff0d0'});
  });
  // ---- wild weed patches (pickable once a day): fan-leaf cards + stem/bud mesh, two instanced meshes sharing matrices
  const leafG=weedLeafGeo(),stemG=weedStemGeo();
  const leafM=std({map:plantLeafTex(),alphaTest:.45,side:THREE.DoubleSide,roughness:.75});
  const stemM=std({vertexColors:true,roughness:.7});
  const blocks=[[0,0],[1,0],[2,1],[0,2],[2,2],[0,3],[3,3],[3,1],[1,3]];
  const mats=[];const pos=[];
  for(const [bi,bj] of blocks){let made=0;
    for(let k=0;k<40&&made<3;k++){const cx=BX(bi)+3+R()*34,cz=BX(bj)+3+R()*34;const [ci,cj]=cellOf(cx,cz);if(!free(ci,cj)||!free(ci+1,cj)||!free(ci-1,cj)||!free(ci,cj+1)||!free(ci,cj-1))continue;
      if(pos.some(([px,pz])=>Math.hypot(px-cx,pz-cz)<8))continue;pos.push([cx,cz]);made++;
      const n=3+Math.floor(R()*4),idx=[];for(let q=0;q<n;q++){const a=R()*6.28,r=R()*1.4;const s=.95+R()*.6;mats.push(M(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r,(R()-.5)*.12,R()*6.28,(R()-.5)*.12,s,s*(.85+R()*.35),s));idx.push(mats.length-1)}
      FL.patches.push({x:cx,z:cz,idx,day:-1})}}
  FL.ims=[];const col=new THREE.Color();
  for(const [g,m] of [[leafG,leafM],[stemG,stemM]]){const im=new THREE.InstancedMesh(g,m,mats.length);mats.forEach((q,i)=>{im.setMatrixAt(i,q);if(m===leafM){col.setHSL(.27+R()*.06,.5+R()*.2,.42+R()*.16);im.setColorAt(i,col)}});im.castShadow=true;im.receiveShadow=true;scene.add(im);FL.ims.push(im)}
  FL.base=mats;
  // ---- smoke columns over burned houses and campfires
  for(const [x,z] of [...W.smokers,...(W.fires||[])]){const big=W.smokers.some(s=>s[0]===x&&s[1]===z);const n=big?14:6;
    for(let i=0;i<n;i++){const m=new THREE.SpriteMaterial({map:smokeTex,color:big?'#3a3a3a':'#8a8a8a',transparent:true,depthWrite:false,opacity:0});const s=new THREE.Sprite(m);
      s.userData={x,z,big,t:i/n,sp:big?.06:.12,dx:(Math.random()-.5)*.6};scene.add(s);FL.smoke.push(s)}}
}
let _plt=null;export function plantLeafTex(){if(_plt)return _plt;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');TX.drawLeaf(x,128,252,120,'#ffffff','#cfe8c0');
  x.globalCompositeOperation='source-atop';const g=x.createLinearGradient(0,252,0,120);g.addColorStop(0,'#3f8a2c');g.addColorStop(1,'#68b844');x.fillStyle=g;x.fillRect(0,0,256,256);
  x.strokeStyle='rgba(210,255,180,.45)';x.lineWidth=2;for(const [a,l] of [[-80,.42],[-55,.68],[-28,.9],[0,1],[28,.9],[55,.68],[80,.42]]){x.save();x.translate(128,252);x.rotate(a*Math.PI/180);x.beginPath();x.moveTo(0,0);x.lineTo(0,-120*l*.92);x.stroke();x.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return _plt=t}
export function weedLeafGeo(){
  const gs=[];const leaf=(sz,y,ay,tilt)=>{const g=new THREE.PlaneGeometry(sz,sz);g.translate(0,sz/2,0);g.rotateX(tilt);g.rotateY(ay);g.translate(0,y,0);gs.push(g)};
  for(let t=0;t<6;t++){const n=t%2?4:5;for(let f=0;f<n;f++)leaf(.62-.065*t,.16+t*.17,t*.7+f*Math.PI*2/n,1.2-t*.11)}
  for(let f=0;f<3;f++)leaf(.34,1.02,f*Math.PI/3,.25);
  return mergeGeometries(gs);
}
function weedStemGeo(){
  const parts=[[new THREE.CylinderGeometry(.022,.04,1.3,6),'#557a2e',M(0,.65,0)]];
  const bud=new THREE.IcosahedronGeometry(.055,1);
  parts.push([bud.clone(),'#8fbf55',M(0,1.3,0,0,0,0,1.1,2,1.1)]);
  for(let i=0;i<5;i++){const a=i*1.3,y=.72+i*.12;parts.push([bud.clone(),i%2?'#9cc75e':'#86b84c',M(Math.cos(a)*.06,y,Math.sin(a)*.06,0,0,0,.8,1.4,.8)])}
  for(let i=0;i<6;i++){const a=i*1.05;parts.push([new THREE.SphereGeometry(.012,4,3),'#d9813a',M(Math.cos(a)*.05,1.34+i*.015,Math.sin(a)*.05)])}
  return mergeC(parts);
}
export function pickPatch(p,day){p.day=day;const z=new THREE.Matrix4().makeScale(0,0,0);for(const im of FL.ims){for(const i of p.idx)im.setMatrixAt(i,z);im.instanceMatrix.needsUpdate=true}}
export function regrow(day){let ch=false;for(const p of FL.patches)if(p.day>=0&&p.day!==day){p.day=-1;for(const im of FL.ims)for(const i of p.idx)im.setMatrixAt(i,FL.base[i]);ch=true}if(ch)for(const im of FL.ims)im.instanceMatrix.needsUpdate=true}
export function updateFlair(dt,dark,rt){
  if(FL.beacon)FL.beacon.material.emissiveIntensity=(rt%1.6)<.25?6:0;
  for(const m of FL.bill)m.emissiveIntensity=.04+dark*.34;
  for(const s of FL.smoke){const u=s.userData;u.t+=dt*u.sp;if(u.t>1)u.t-=1;const h=u.t*(u.big?22:9);s.position.set(u.x+u.dx*h+Math.sin(rt*.3+u.t*5)*.6*u.t,(u.big?3:1.2)+h,u.z+Math.cos(rt*.2)*.5*u.t);const sc=(u.big?2.5:1)+u.t*(u.big?9:3);s.scale.set(sc,sc,sc);s.material.opacity=(u.big?.38:.22)*Math.sin(Math.PI*u.t)*(1-dark*.4)}
}
