// First-person controller, viewmodel, combat, vaping, grenades, interaction ray.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {S,KEYS,MOUSE,BUS} from './state.js';
import {resolve,groundAt,rayWorld,pointIn} from './phys.js';
import {IT,FX,STRAINS} from './data.js';
import {count,take,hasId,isProduct,itemName,HOT} from './econ.js';
import {pickActor,hurtActor,hazeCloud,setPlayerInfo,insideSafe} from './actors.js';
import {sfx} from './audio.js';
import {SKY} from './sky.js';
import {W} from './world.js';
import * as TX from './tex.js';
import {clamp,lerp,damp,rr,chance,pick} from './util.js';

export const PL={x:0,y:0,z:0,vy:0,yaw:0,pitch:0,vx:0,vz:0,crouch:0,ground:true,stam:100,sprint:false,bob:0,bobAmt:0,land:0,shake:0,recoil:0,
  swing:0,swingDur:.5,swingHit:false,cd:0,light:false,buffs:{},dead:false,hurtT:-9,lastStep:0,reloadT:0,useT:0,useKind:null,eat:0,kick:0,fovKick:0,inside:false,sens:1,thrown:[],high:0};
export const HIGH=[[0,'SOBER','#9aa0a6'],[20,'BUZZED','#6ef2c9'],[45,'LIFTED','#9dff5c'],[75,'BAKED','#c86bff'],[102,'COOKED','#ff5ab4']];
export function highLevel(){let r=HIGH[0];for(const h of HIGH)if(PL.high>=h[0])r=h;return r}
export function highDmg(){return PL.high>=45&&PL.high<102?1.2:1}
export function highPrice(){return PL.high>=102?.85:PL.high>=45?1.1:1}
let cam,vmCam,vmScene,flashlight,muzzle,vm={},smoke,scene;
const _v=new THREE.Vector3(),_d=new THREE.Vector3();

export function initPlayer(sc,camera){
  scene=sc;cam=camera;
  vmScene=new THREE.Scene();vmCam=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.01,10);
  vmScene.add(new THREE.HemisphereLight('#dfe6ff','#3a3026',1.2));const dl=new THREE.DirectionalLight('#fff4e0',1.4);dl.position.set(1,2,1.5);vmScene.add(dl);vm.hemi=vmScene.children[0];vm.dl=dl;
  flashlight=new THREE.SpotLight('#fff2d8',0,38,.42,.55,1.4);flashlight.position.set(0,0,0);cam.add(flashlight);flashlight.target.position.set(0,0,-1);cam.add(flashlight.target);
  muzzle=new THREE.PointLight('#ffb050',0,9,2);cam.add(muzzle);muzzle.position.set(.2,-.1,-.6);
  scene.add(cam);
  smoke=TX.smokeTex();
  buildViewmodel();
  return {vmScene,vmCam};
}
export function setFlashlight(on){PL.light=on;flashlight.intensity=on?26:0;sfx('click')}

// ---------- viewmodel ----------
const vstd=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7},o));
function box(w,h,d,m,x=0,y=0,z=0){const g=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);g.position.set(x,y,z);return g}
function cyl(a,b,h,m,x=0,y=0,z=0,s=12){const g=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,s),m);g.position.set(x,y,z);return g}
function woodGrain(){const c=document.createElement('canvas');c.width=128;c.height=512;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'#a8692f');g.addColorStop(.5,'#c98a48');g.addColorStop(1,'#a8692f');x.fillStyle=g;x.fillRect(0,0,128,512);
  for(let i=0;i<70;i++){x.strokeStyle=`rgba(${80+Math.random()*40|0},${40+Math.random()*20|0},10,${.08+Math.random()*.18})`;x.lineWidth=.5+Math.random()*2;x.beginPath();let px=Math.random()*128;x.moveTo(px,0);for(let y=0;y<=512;y+=32){px+=(Math.random()-.5)*4;x.lineTo(px,y)}x.stroke()}
  x.fillStyle='rgba(20,10,0,.5)';x.font='bold 30px sans-serif';x.save();x.translate(70,330);x.rotate(-Math.PI/2);x.fillText('KUSH SLUGGER',0,0);x.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function gripTex(){const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.fillStyle='#17171a';x.fillRect(0,0,64,128);x.strokeStyle='#2c2c31';x.lineWidth=5;for(let y=-64;y<192;y+=12){x.beginPath();x.moveTo(0,y);x.lineTo(64,y+20);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t}
function buildViewmodel(){
  const root=new THREE.Group();vmScene.add(root);vm.root=root;root.scale.setScalar(.86);
  const skin=vstd('#c98d64',{roughness:.6}),sleeve=vstd('#3c4d3a',{roughness:.95}),cuff=vstd('#26302a',{roughness:.95}),glove=vstd('#232326',{roughness:.55});
  const cap=(r,l,m,x,y,z)=>{const q=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,5,12),m);q.position.set(x,y,z);q.rotation.x=Math.PI/2;return q};
  const arm=s=>{const g=new THREE.Group();
    const sl=cap(.05,.42,sleeve,0,-.004,.31);sl.scale.set(1.06,.96,1);g.add(sl);
    const cf=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.05,16),cuff);cf.rotation.x=Math.PI/2;cf.position.set(0,-.004,.08);g.add(cf);
    g.add(cap(.031,.03,skin,0,0,.045));
    const palm=new THREE.Mesh(new RoundedBoxGeometry(.084,.058,.1,3,.022),glove);palm.position.set(0,0,-.012);g.add(palm);
    for(let i=0;i<4;i++){const f=cap(.0105,.03-.004*Math.abs(i-1.5),skin,-.03+i*.02,-.012,-.07);f.rotation.x=Math.PI/2+.55;g.add(f);const k=cap(.0118,.006,glove,-.03+i*.02,-.004,-.058);g.add(k)}
    const th=cap(.012,.032,skin,-s*.044,.01,-.03);th.rotation.set(Math.PI/2,0,-s*.55);g.add(th);
    g.traverse(o=>{if(o.isMesh)o.renderOrder=1});return g};
  vm.R=arm(1);vm.L=arm(-1);root.add(vm.R);root.add(vm.L);
  const wood=vstd('#a8743a',{roughness:.6}),tape=vstd('#1b1b1d'),steel=vstd('#b8bcc0',{metalness:.85,roughness:.3}),dark=vstd('#232427',{metalness:.5,roughness:.45});
  vm.items={};
  const bat=new THREE.Group();{
    const prof=[[0,-.14],[.024,-.14],[.026,-.13],[.016,-.12],[.0135,-.05],[.0135,.08],[.016,.2],[.024,.32],[.031,.43],[.034,.5],[.034,.53],[.03,.545],[0,.55]].map(([r,y])=>new THREE.Vector2(r,y));
    const bw=new THREE.MeshPhysicalMaterial({map:woodGrain(),roughness:.38,clearcoat:.7,clearcoatRoughness:.25});
    bat.add(new THREE.Mesh(new THREE.LatheGeometry(prof,20),bw));
    const grip=new THREE.Mesh(new THREE.CylinderGeometry(.0158,.0158,.17,16,1,true),new THREE.MeshStandardMaterial({map:gripTex(),roughness:.85}));grip.position.y=-.035;bat.add(grip);
    const st=new THREE.Mesh(new THREE.PlaneGeometry(.05,.05),new THREE.MeshStandardMaterial({map:TX.leafTex('#9dff5c',false),transparent:true,alphaTest:.3,roughness:.5,emissive:'#9dff5c',emissiveIntensity:.25,emissiveMap:TX.leafTex('#9dff5c',false)}));
    st.position.set(-.0335,.4,0);st.rotation.y=-Math.PI/2;bat.add(st);}
  vm.items.bat=bat;
  const mac=new THREE.Group();mac.add(box(.03,.13,.03,tape,0,0,0));const bl=box(.008,.5,.06,steel,0,.31,.012);mac.add(bl);mac.add(box(.012,.02,.09,dark,0,.07,0));vm.items.machete=mac;
  const pis=new THREE.Group();pis.add(box(.045,.06,.24,dark,0,.03,-.05));pis.add(box(.04,.13,.06,dark,0,-.05,.04));pis.add(box(.012,.012,.02,steel,0,.07,-.16));pis.rotation.x=.08;vm.items.pistol=pis;
  const vape=new THREE.Group();const glass=new THREE.MeshStandardMaterial({color:'#e8f6ff',transparent:true,opacity:.35,roughness:.05});vm.oil=new THREE.MeshStandardMaterial({color:'#e3b52a',emissive:'#e3b52a',emissiveIntensity:.4,roughness:.2});
  vape.add(cyl(.016,.016,.11,glass,0,.05,0));vape.add(cyl(.013,.013,.08,vm.oil,0,.04,0));vape.add(cyl(.01,.016,.03,tape,0,.12,0));vape.add(cyl(.018,.018,.1,dark,0,-.04,0));const led=box(.006,.006,.006,new THREE.MeshBasicMaterial({color:'#6ef2c9'}),0,-.06,.018);vape.add(led);vm.items.vape=vape;
  const gren=new THREE.Group();vm.band=vstd('#9dff5c',{emissive:'#9dff5c',emissiveIntensity:.5});gren.add(cyl(.04,.04,.12,vstd('#40463a'),0,0,0));gren.add(cyl(.041,.041,.03,vm.band,0,0,0));gren.add(cyl(.012,.012,.03,steel,0,.075,0));vm.items.grenade=gren;
  vm.genMat=vstd('#e8e2d4');const gen=box(.08,.1,.06,vm.genMat);vm.items.gen=gen;
  for(const k in vm.items){vm.items[k].visible=false;vm.R.add(vm.items[k])}
  vm.items.bat.position.set(0,.0,-.035);vm.items.bat.rotation.set(-.2,0,-.55);vm.items.bat.scale.setScalar(.8);
  vm.items.machete.position.set(0,.0,-.03);vm.items.machete.rotation.set(-.2,0,-.35);
  vm.items.pistol.position.set(0,.05,-.06);
  vm.items.vape.position.set(0,.05,-.03);vm.items.vape.rotation.set(-.2,0,0);
  vm.items.grenade.position.set(0,.05,-.04);
  vm.items.gen.position.set(0,.05,-.05);
  root.traverse(o=>{if(o.isMesh)o.renderOrder=1});
}
export function held(){return S.g.inv[S.g.hot]}
function heldKind(){const it=held();if(!it)return 'fists';if(it.id==='bat'||it.id==='machete'||it.id==='pistol')return it.id;if(it.id==='vape')return 'vape';if(it.id==='grenade')return 'grenade';return 'gen'}
let lastKind='';let drawT=0;
function updateViewmodel(dt,moving){
  const k=heldKind();if(k!==lastKind){lastKind=k;drawT=.25;for(const n in vm.items)vm.items[n].visible=n===k;
    const it=held();if(k==='vape'){const c=FX[it.fx[it.fx.length-1]]?.c||'#e3b52a';vm.oil.color.set(c);vm.oil.emissive.set(c)}if(k==='grenade')vm.band.color.set(FX[it.fx[0]].c),vm.band.emissive.set(FX[it.fx[0]].c);
    if(k==='gen'){const it2=held();vm.genMat.color.set(it2.id==='bud'?STRAINS[it2.strain].col:it2.id.startsWith('ing_')?'#f5d547':it2.id.startsWith('seed')?'#6b4a2e':it2.id==='ammo'?'#c9a227':'#e8e2d4')}}
  drawT=Math.max(0,drawT-dt);
  const sway=Math.sin(PL.bob)*PL.bobAmt,sway2=Math.abs(Math.cos(PL.bob))*PL.bobAmt;
  const r=vm.R,l=vm.L;
  // base poses
  let rx=.25,ry=-.24,rz=-.5,rrx=0,rry=0,rrz=0,lx=-.25,ly=-.25,lz=-.52,lrx=0,lry=0,lrz=0,showL=k==='fists'||k==='pistol';
  if(k==='fists'){rx=.2;ry=-.21;rz=-.5;lx=-.2;ly=-.22;lz=-.52;rrx=.1;lrx=.1}
  if(k==='pistol'){rx=.13;ry=-.18;rz=-.46;lx=.05;ly=-.21;lz=-.44;lry=.4;lrx=.1}
  if(k==='bat'||k==='machete'){rx=.27;ry=-.27;rz=-.48;rrz=.1}
  const sw=PL.swingDur>0?PL.swing/PL.swingDur:0; // 1->0
  if(PL.swing>0){const p=1-sw;// 0..1 progress
    if(k==='bat'||k==='machete'){const e=p<.3?p/.3:1-(p-.3)/.7;const s2=p<.3?-1:1;rrx=-.9*e*(s2<0?1:-.2);rry=s2<0?.9*e:-.9*(1-e)+.4;rx+=s2<0?.15*e:-.35*Math.sin(p*Math.PI);rz+=-.12*Math.sin(p*Math.PI);rrz+=-1.2*Math.sin(p*Math.PI)}
    else if(k==='fists'){const e=Math.sin(Math.min(1,p*1.6)*Math.PI);if(PL.punchL){lz-=.28*e;lx+=.1*e;ly+=.05*e}else{rz-=.28*e;rx-=.1*e;ry+=.05*e}}
    else if(k==='gen'||k==='grenade'){const e=Math.sin(p*Math.PI);rz-=.25*e;ry+=.2*e;rrx=-1.2*e}
  }
  if(PL.useT>0&&(PL.useKind==='vape'||PL.useKind==='eat')){const e=Math.sin(clamp(1-PL.useT/1.6,0,1)*Math.PI);rx-=.2*e;ry+=.14*e;rz+=.14*e;rrx=-.5*e}
  if(k==='pistol'&&PL.recoil>0){rz+=PL.recoil*.08;rrx=-PL.recoil*.6;lz+=PL.recoil*.08}
  if(PL.reloadT>0){const e=Math.sin(clamp(1-PL.reloadT/1.2,0,1)*Math.PI);rrx=.9*e;ry-=.08*e;lx=.02;ly=-.28+.06*e;lz=-.32}
  const dip=drawT*1.6;
  r.position.set(rx+sway*.6,ry-sway2*.4-dip+PL.land*.03,rz);r.rotation.set(rrx+.16,rry+.2,rrz);
  l.visible=showL;l.position.set(lx-sway*.6,ly-sway2*.4-dip+PL.land*.03,lz);l.rotation.set(lrx+.16,lry-.2,lrz);
  vm.root.position.set(-MOUSE.sdx*.0004||0,MOUSE.sdy*.0004||0,0);
  // light matching
  const night=SKY.dark;vm.hemi.intensity=lerp(1.25,.32,night)+(PL.light?.5:0);vm.dl.intensity=lerp(1.5,.2,night)+(PL.light?.8:0);
}

// ---------- buffs ----------
const BUFF={calm:'Calm (stamina regen)',speed:'Speed boost',dreamy:'Dreamy vision',focus:'Focus (head shots +50%)',frost:'Frost fists (hits slow the dead)',giggle:'Giggles',heal:'Munchies (healing)',spicy:'Spicy (hits burn)',euphoric:'Euphoric (-25% damage)',paranoid:'PARANOID',jump:'Floaty (high jumps)',nightvision:'Glow vision',lowgrav:'Low gravity',deadwalk:'Dead Walk (the dead ignore you)'};
export function buffList(){return Object.entries(PL.buffs).filter(([k,v])=>v>0).map(([k,v])=>[k,BUFF[k]||k,v])}
export function hasBuff(k){return (PL.buffs[k]||0)>0}
function vapeHit(it){
  const before=highLevel()[1];PL.high=Math.min(140,PL.high+14+it.q*5+it.fx.length*2.5);const after=highLevel();if(after[1]!==before)BUS.hype(after[1]==='COOKED'?'GREENING OUT':`YOU'RE ${after[1]}`,after[2]);
  const dur=40*(1+.25*it.q);
  for(const f of it.fx){const p=FX[f].p;if(p)PL.buffs[p]=Math.max(PL.buffs[p]||0,dur)}
  if(PL.buffs.heal)S.g.hp=Math.min(100,S.g.hp+8);
  sfx('puff');setTimeout(()=>sfx('exhale'),900);if(chance(.15)||it.fx.includes('paranoid'))setTimeout(()=>sfx('cough'),1500);if(it.fx.includes('giggly'))setTimeout(()=>sfx('laugh'),1900);
  setTimeout(()=>exhaleCloud(it),950);
  BUS.flash(it);
}
const puffs=[];
function exhaleCloud(it){
  const c=FX[it.fx[it.fx.length-1]]?.c||'#ffffff';
  for(let i=0;i<6;i++){const m=new THREE.SpriteMaterial({map:smoke,color:new THREE.Color(c).lerp(new THREE.Color('#ffffff'),.6),transparent:true,depthWrite:false,opacity:.0});const s=new THREE.Sprite(m);
    cam.getWorldDirection(_d);s.position.set(PL.x+_d.x*.6,PL.y+eye()-.12,PL.z+_d.z*.6);s.userData={v:new THREE.Vector3(_d.x*rr(.6,1.4)+rr(-.2,.2),rr(.05,.25),_d.z*rr(.6,1.4)+rr(-.2,.2)),t:0,d:i*.05};scene.add(s);puffs.push(s)}
}
function updatePuffs(dt){for(let i=puffs.length-1;i>=0;i--){const s=puffs[i],u=s.userData;u.t+=dt;if(u.t<u.d)continue;const k=(u.t-u.d)/3.2;s.position.addScaledVector(u.v,dt);u.v.multiplyScalar(Math.exp(-dt*1.2));s.scale.setScalar(.3+k*2.4);s.material.opacity=.5*(1-k);if(k>=1){scene.remove(s);s.material.dispose();puffs.splice(i,1)}}}

// ---------- combat ----------
function camDir(){cam.getWorldDirection(_d);return _d}
const eye=()=>lerp(1.62,1.05,PL.crouch);
function melee(){
  const k=heldKind();const w=IT[k==='bat'||k==='machete'?k:'fists'];
  if(PL.stam<6){sfx('bad');return}
  PL.stam=Math.max(0,PL.stam-(k==='fists'?4:9));PL.swing=PL.swingDur=w.cd;PL.swingHit=false;PL.punchL=!PL.punchL;PL.cd=w.cd;sfx('swing');
  setTimeout(()=>doMeleeHit(w),w.cd*1000*.32);
}
function doMeleeHit(w){
  if(PL.dead)return;const d=camDir(),ox=PL.x,oy=PL.y+eye(),oz=PL.z;
  const wall=rayWorld(ox,oy,oz,d.x,d.y,d.z,w.range+.3);
  let hit=pickActor(ox,oy,oz,d.x,d.y,d.z,Math.min(w.range+.35,wall));
  if(!hit){// forgiving cone
    let best=null,bd=1e9;for(const a of S.actors){if(!a.alive||a.kind==='shop')continue;const dx=a.x-ox,dz=a.z-oz,dist=Math.hypot(dx,dz);if(dist>w.range+.4)continue;const dot=(dx*d.x+dz*d.z)/(dist*Math.hypot(d.x,d.z)||1);if(dot<.72)continue;if(dist<bd){bd=dist;best=a}}if(best)hit={a:best,d:bd,head:false}}
  if(hit){const a=hit.a;if(a.kind==='shop'){return}
    let dmg=w.dmg*rr(.9,1.12)*(hit.head?1.35:1)*highDmg();const crit=hit.head||(a.fx.sleep||a.fx.dance||a.fx.freeze);if(a.fx.sleep||a.fx.freeze)dmg*=2;
    const hx=a.x-PL.x,hz=a.z-PL.z,l=Math.hypot(hx,hz)||1;
    const killed=hurtActor(a,dmg,hx/l,hz/l,{head:hit.head,kb:w.kb});
    if(hasBuff('frost')&&a.alive)a.fx.slow=Math.max(a.fx.slow||0,4);if(hasBuff('spicy')&&a.alive&&a.kind==='zombie')a.fx.burn=Math.max(a.fx.burn||0,3);
    sfx(crit?'crit':'hit',.9);PL.kick=.12;BUS.hitmark(killed);BUS.noise(PL.x,PL.z,9);
  }else if(wall<w.range+.3){sfx('hit',.35);PL.kick=.05}
}
function shoot(){
  const g=S.g;if(PL.reloadT>0)return;
  if(g.mag<=0){sfx('click');PL.cd=.25;if(count(g.inv,hasId('ammo')))reload();return}
  g.mag--;PL.cd=IT.pistol.cd;PL.recoil=1;PL.shake=Math.max(PL.shake,.12);muzzle.intensity=14;PL.pitch+=.025;PL.yaw+=rr(-.008,.008);sfx('gun');BUS.noise(PL.x,PL.z,60);
  const d=camDir(),ox=PL.x,oy=PL.y+eye(),oz=PL.z;const spread=PL.vx*PL.vx+PL.vz*PL.vz>4?.025:.008;d.x+=rr(-spread,spread);d.y+=rr(-spread,spread);d.z+=rr(-spread,spread);d.normalize();
  const wall=rayWorld(ox,oy,oz,d.x,d.y,d.z,80);const hit=pickActor(ox,oy,oz,d.x,d.y,d.z,wall);
  let end=wall;
  if(hit){end=hit.d;const a=hit.a;if(a.kind!=='shop'){let dmg=IT.pistol.dmg*rr(.9,1.1)*(hit.head?(hasBuff('focus')?3.75:2.5):1);const killed=hurtActor(a,dmg,d.x,d.z,{head:hit.head,kb:2.5});sfx(hit.head?'crit':'hit',.7);BUS.hitmark(killed,hit.head)}}
  else if(wall<80)BUS.spark(ox+d.x*wall,oy+d.y*wall,oz+d.z*wall);
  BUS.tracer(ox+d.x*.8,oy+d.y*.8-.1,oz+d.z*.8,ox+d.x*end,oy+d.y*end,oz+d.z*end);
}
export function reload(){const g=S.g;if(PL.reloadT>0||g.mag>=IT.pistol.mag)return;const have=count(g.inv,hasId('ammo'));if(!have){BUS.toast('No 9mm rounds. Buy them at Rocco’s.','bad');return}PL.reloadT=1.2;sfx('reload')}
function finishReload(){const g=S.g;const need=IT.pistol.mag-g.mag;const have=count(g.inv,hasId('ammo'));const n=Math.min(need,have);take(g.inv,hasId('ammo'),n);g.mag+=n}
function throwGrenade(){
  const g=S.g,it=held();if(!take(g.inv,s=>s===it,1)){return}
  const d=camDir();const m=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.16,10),new THREE.MeshStandardMaterial({color:FX[it.fx[0]].c,emissive:FX[it.fx[0]].c,emissiveIntensity:.8}));
  m.position.set(PL.x+d.x*.5,PL.y+eye()-.1,PL.z+d.z*.5);scene.add(m);
  PL.thrown.push({m,vx:d.x*15+PL.vx*.5,vy:d.y*15+3.4,vz:d.z*15+PL.vz*.5,t:0,it:Object.assign({},it,{fx:[...it.fx]}),bounced:0});sfx('throw');PL.swing=PL.swingDur=.4;PL.cd=.6;
}
function updateThrown(dt){
  for(let i=PL.thrown.length-1;i>=0;i--){const t=PL.thrown[i];t.t+=dt;t.vy-=16*dt;const p=t.m.position;const nx=p.x+t.vx*dt,ny=p.y+t.vy*dt,nz=p.z+t.vz*dt;
    if(pointIn(nx,nz,ny)){t.vx*=-.35;t.vz*=-.35;t.bounced++}else{p.x=nx;p.z=nz}p.y=ny;
    if(p.y<.08){p.y=.08;t.vy=-t.vy*.3;t.vx*=.6;t.vz*=.6;t.bounced++}
    t.m.rotation.x+=dt*9;t.m.rotation.z+=dt*5;
    let hitA=false;for(const a of S.actors)if(a.alive&&Math.hypot(a.x-p.x,a.z-p.z)<.5&&p.y<2){hitA=true;break}
    if(t.t>1.7||hitA||(t.bounced>2)){scene.remove(t.m);t.m.geometry.dispose();t.m.material.dispose();PL.thrown.splice(i,1);sfx('pop');hazeCloud(p.x,p.z,t.it);BUS.toast(`${itemName(t.it)} popped!`)}
  }
}
function useItem(){
  const g=S.g,it=held();if(!it)return;const def=IT[it.id]||{};
  if(it.id==='vape'){if(PL.useT>0)return;PL.useT=1.6;PL.useKind='vape';PL.cd=1.7;const copy=Object.assign({},it,{fx:[...it.fx]});take(g.inv,s=>s===it,1);setTimeout(()=>vapeHit(copy),700);return}
  if(def.cat==='food'||def.cat==='med'){if(PL.useT>0)return;if(def.heal&&g.hp>=100&&!def.stam){BUS.toast('You’re already at full health.');return}PL.useT=1.4;PL.useKind='eat';PL.cd=1.5;take(g.inv,s=>s===it,1);sfx(def.cat==='food'?'eat':'zip');
    setTimeout(()=>{if(def.heal)g.hp=Math.min(100,g.hp+def.heal);if(def.stam){PL.buffs.energy=60;BUS.toast('Volt Energy! Unlimited sprint for a minute.')}},900);return}
  return 'melee';
}
export function primary(){
  if(PL.cd>0||PL.dead)return;const k=heldKind();
  if(k==='pistol')return shoot();
  if(k==='grenade')return throwGrenade();
  if(k==='vape'||k==='gen'){const r=useItem();if(r!=='melee')return}
  melee();
}

// ---------- damage ----------
export function hurtPlayer(dmg,sx,sz){
  const g=S.g;if(PL.dead||S.mode!=='play')return;
  if(hasBuff('euphoric'))dmg*=.75;
  g.hp-=dmg;PL.hurtT=S.rt;PL.shake=Math.max(PL.shake,.25);sfx('hurt');
  if(sx!=null){const dx=PL.x-sx,dz=PL.z-sz,l=Math.hypot(dx,dz)||1;PL.vx+=dx/l*3;PL.vz+=dz/l*3}
  if(g.hp<=0){g.hp=0;PL.dead=true;BUS.die()}
}

// ---------- update ----------
export function updatePlayer(dt,locked){
  const g=S.g;
  if(PL.dead){PL.pitch=damp(PL.pitch,.3,3,dt);PL.crouch=damp(PL.crouch,1.3,2,dt);applyCam(dt);return}
  // look
  if(locked){const zs=PL.zoom?.45:1;PL.yaw-=MOUSE.dx*.0022*PL.sens*zs;PL.pitch-=MOUSE.dy*.0022*PL.sens*zs;MOUSE.sdx=damp(MOUSE.sdx||0,MOUSE.dx,12,dt);MOUSE.sdy=damp(MOUSE.sdy||0,MOUSE.dy,12,dt)}
  MOUSE.dx=MOUSE.dy=0;PL.pitch=clamp(PL.pitch,-1.5,1.5);
  // move input
  const canMove=!S.ui&&!S.phone&&S.mode==='play';
  let ix=0,iz=0;if(canMove){if(KEYS.KeyW||KEYS.ArrowUp)iz-=1;if(KEYS.KeyS||KEYS.ArrowDown)iz+=1;if(KEYS.KeyA||KEYS.ArrowLeft)ix-=1;if(KEYS.KeyD||KEYS.ArrowRight)ix+=1;ix+=S.touch?.mx||0;iz+=S.touch?.mz||0}
  const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const wantCrouch=canMove&&(KEYS.KeyC||KEYS.ControlLeft||S.touch?.crouch);PL.crouch=damp(PL.crouch,wantCrouch?1:0,10,dt);
  const energy=hasBuff('energy');
  PL.sprint=canMove&&(KEYS.ShiftLeft||KEYS.ShiftRight||S.touch?.sprint)&&iz<0&&PL.stam>1&&PL.crouch<.5;
  let spd=PL.sprint?6.6:3.7;spd*=lerp(1,.45,PL.crouch);if(hasBuff('speed'))spd*=1.22;if(g.hp<25)spd*=.85;if(PL.high>=102)spd*=.8;if(PL.useT>0)spd*=.6;
  const s=Math.sin(PL.yaw),c=Math.cos(PL.yaw);
  const wx=(ix*c+iz*s)*spd,wz=(-ix*s+iz*c)*spd;
  const acc=PL.ground?14:3;PL.vx=damp(PL.vx,wx,acc,dt);PL.vz=damp(PL.vz,wz,acc,dt);
  if(PL.sprint&&il>.1&&!energy)PL.stam=Math.max(0,PL.stam-dt*16);else PL.stam=Math.min(100,PL.stam+dt*(hasBuff('calm')?24:13));
  // jump/gravity
  const grav=hasBuff('lowgrav')?9:22;
  if(canMove&&(KEYS.Space||S.touch?.jump)&&PL.ground&&PL.crouch<.5){PL.vy=hasBuff('jump')?11:hasBuff('lowgrav')?7.5:6.8;PL.ground=false;if(S.touch)S.touch.jump=false}
  PL.vy-=grav*dt;
  PL.x+=PL.vx*dt;PL.z+=PL.vz*dt;PL.y+=PL.vy*dt;
  const o={x:PL.x,z:PL.z};resolve(o,.33,PL.y,1.75-PL.crouch*.6);PL.x=o.x;PL.z=o.z;
  // actor push
  for(const a of S.actors){if(!a.alive)continue;const dx=PL.x-a.x,dz=PL.z-a.z,dd=dx*dx+dz*dz;if(dd<.42&&dd>1e-6&&Math.abs(PL.y-a.y)<1.5){const q=Math.sqrt(dd);PL.x+=dx/q*(.65-q)*.6;PL.z+=dz/q*(.65-q)*.6}}
  PL.x=clamp(PL.x,-114.5,114.5);PL.z=clamp(PL.z,-114.5,114.5);
  const gnd=groundAt(PL.x,PL.z,PL.y);
  if(PL.y<=gnd){if(!PL.ground&&PL.vy<-4){PL.land=Math.min(1,-PL.vy/12);sfx('stepg',1.4)}if(PL.vy<-15)hurtPlayer((-PL.vy-15)*4);PL.y=gnd;PL.vy=0;PL.ground=true}else if(PL.y>gnd+.05)PL.ground=false;
  if(PL.ground&&PL.y>gnd)PL.y=damp(PL.y,gnd,20,dt);
  // footsteps + noise
  const hs=Math.hypot(PL.vx,PL.vz);
  PL.bobAmt=damp(PL.bobAmt,PL.ground?clamp(hs/6,0,1)*(PL.sprint?1.25:1):0,8,dt);PL.bob+=dt*hs*(PL.sprint?1.55:1.9);
  if(PL.ground&&hs>.8){const step=Math.floor(PL.bob/Math.PI);if(step!==PL.lastStep){PL.lastStep=step;const indoor=insideSafe(PL.x,PL.z);sfx(indoor?'step':'stepg',PL.crouch>.5?.3:PL.sprint?1.2:.75);if(!PL.crouch||PL.crouch<.5)BUS.noise(PL.x,PL.z,PL.sprint?11:4)}}
  PL.land=damp(PL.land,0,6,dt);
  // timers
  PL.cd=Math.max(0,PL.cd-dt);PL.swing=Math.max(0,PL.swing-dt);PL.recoil=damp(PL.recoil,0,12,dt);PL.kick=damp(PL.kick,0,14,dt);muzzle.intensity=damp(muzzle.intensity,0,40,dt);
  if(PL.reloadT>0){PL.reloadT-=dt;if(PL.reloadT<=0){PL.reloadT=0;finishReload()}}
  if(PL.useT>0)PL.useT=Math.max(0,PL.useT-dt);
  for(const k in PL.buffs)if(PL.buffs[k]>0)PL.buffs[k]=Math.max(0,PL.buffs[k]-dt);
  PL.high=Math.max(0,PL.high-dt*(PL.high>100?1.3:.6));if(PL.high>=102&&Math.random()<dt*.15)sfx('cough');
  if(hasBuff('heal')&&g.hp<100)g.hp=Math.min(100,g.hp+dt*1.2);
  if(S.rt-PL.hurtT>12&&g.hp<40)g.hp=Math.min(40,g.hp+dt*.35);
  // actions
  if(canMove&&MOUSE.l&&!S.blockFire)primary();
  if(canMove&&KEYS.KeyR){KEYS.KeyR=false;if(heldKind()==='pistol')reload()}
  updateThrown(dt);updatePuffs(dt);
  PL.inside=insideSafe(PL.x,PL.z);
  S.px=PL.x;S.pz=PL.z;
  setPlayerInfo({x:PL.x,z:PL.z,y:PL.y,yaw:PL.yaw,crouch:PL.crouch>.5,light:PL.light,inside:PL.inside,dead:PL.dead,hidden:hasBuff('deadwalk')});
  applyCam(dt);
  updateViewmodel(dt,hs>.5);
}
function applyCam(dt){
  PL.shake=damp(PL.shake,0,6,dt);
  const bobY=Math.sin(PL.bob*2)*.045*PL.bobAmt,bobX=Math.cos(PL.bob)*.03*PL.bobAmt;
  const sh=PL.shake;
  cam.position.set(PL.x+Math.cos(PL.yaw)*bobX,PL.y+eye()+bobY-PL.land*.12,PL.z-Math.sin(PL.yaw)*bobX);
  let roll=Math.cos(PL.bob)*.006*PL.bobAmt+rr(-sh,sh)*.05;if(hasBuff('dreamy'))roll+=Math.sin(S.rt*.8)*.035;roll+=Math.sin(S.rt*.9)*.05*clamp((PL.high-60)/60,0,1);if(PL.dead)roll=.35;
  cam.rotation.set(PL.pitch+PL.kick*.3+rr(-sh,sh)*.04,PL.yaw+rr(-sh,sh)*.04,roll,'YXZ');
  const fov=PL.zoom?34:72+(PL.sprint?6:0)+(hasBuff('speed')?4:0)+(hasBuff('dreamy')?Math.sin(S.rt*1.1)*3:0)+Math.sin(S.rt*.7)*4*clamp((PL.high-45)/80,0,1);
  if(Math.abs(cam.fov-fov)>.05){cam.fov=damp(cam.fov,fov,6,dt);cam.updateProjectionMatrix()}
}
export function spawnAt(x,z,yaw=0){PL.x=x;PL.z=z;PL.y=0;PL.vx=PL.vz=PL.vy=0;PL.yaw=yaw;PL.pitch=0;PL.dead=false;PL.crouch=0;PL.buffs={};PL.high=0;S.px=x;S.pz=z}
export function vmResize(){vmCam.aspect=innerWidth/innerHeight;vmCam.updateProjectionMatrix()}
export {eye};
