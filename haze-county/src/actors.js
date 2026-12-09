// NPCs: civilians, named customers, meet buyers and decoys, thieves, narcs, zombies, militia, shopkeepers.
import * as THREE from 'three';
import {S,BUS} from './state.js';
import {W,roadC} from './world.js';
import {makePerson,disposePerson,animate,randomLook,decoyLook,zombieLook,soldierLook,describe} from './people.js';
import {resolve,los,findPath,buildFlow,flowDir,randomFreeNear,cellOf,free,NAV} from './phys.js';
import {CUST,CUST_LINES,RUMORS,FX,MALE,FEMALE,STRAINS} from './data.js';
import {isCurfew,hourOf} from './econ.js';
import {SKY} from './sky.js';
import {sfxAt} from './audio.js';
import * as TX from './tex.js';
import {clamp,pick,rr,ri,chance,wrapA} from './util.js';

let scene;
const A=S.actors;
export const DROPS=[];
const CLOUDS=[];
let shadowT=0,pathBudget=0,spawnT=0,flowT=0,hordeDay=-1,hordeHour=-1,bangT=0;
const P={x:0,z:0,y:0,yaw:0,crouch:false,light:false,inside:false,dead:false,hidden:false};
export function setPlayerInfo(o){Object.assign(P,o)}

// ---------- shared visuals ----------
let coneMat,coneGeo,glowTex,smoke,dropGeo;const dropMats={};
function initVis(){
  coneMat=new THREE.MeshBasicMaterial({color:'#fff3c8',transparent:true,opacity:.06,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
  coneGeo=new THREE.ConeGeometry(3.2,14,16,1,true);coneGeo.translate(0,-7,0);coneGeo.rotateX(-Math.PI/2);
  glowTex=TX.radial();smoke=TX.smokeTex();dropGeo=new THREE.BoxGeometry(.28,.18,.2);
}
function glowSprite(color,s=1.6){const m=new THREE.SpriteMaterial({map:glowTex,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9});const sp=new THREE.Sprite(m);sp.scale.set(s,s,s);return sp}

// ---------- spawning ----------
function addActor(kind,L,x,z,o={}){
  const p=makePerson(L,o.scale||1);scene.add(p.root);
  const a=Object.assign({kind,p,L,x,z,y:0,ry:rr(-3,3),vx:0,vz:0,hp:100,maxHp:100,st:'idle',t:0,path:null,pi:0,speed:0,r:.32,alive:true,st2:0,fx:{},say:null,sayT:0,lastSeen:-99,seeT:0,seen:false,ox:x,oz:z,stuck:0,deadT:0,id:Math.random()},o);
  p.root.position.set(x,0,z);p.root.rotation.y=a.ry;A.push(a);return a;
}
export function removeActor(a){const i=A.indexOf(a);if(i>=0)A.splice(i,1);scene.remove(a.p.root);disposePerson(a.p);if(a.cone)a.cone=null;for(const k in a.spr)a.spr[k]=null}
function say(a,text,dur=3.2){a.say=text;a.sayT=S.rt+dur;BUS.say(a,text)}
function farFromPlayer(x,z,min){return Math.hypot(x-P.x,z-P.z)>min}
function inView(x,z){const dx=x-P.x,dz=z-P.z;const ang=Math.atan2(-dx,-dz);return Math.abs(wrapA(ang-P.yaw))<1.1&&Math.hypot(dx,dz)<70}
function spawnPoint(min,max,{hidden=true,from=null}={}){
  for(let k=0;k<30;k++){let x,z;
    if(from&&from.length&&chance(.6)){const h=pick(from);x=h[0]+rr(-4,4);z=h[1]+rr(-4,4)}
    else{const a=Math.random()*6.283,d=rr(min,max);x=P.x+Math.cos(a)*d;z=P.z+Math.sin(a)*d}
    const d=Math.hypot(x-P.x,z-P.z);if(d<min||d>max)continue;if(Math.abs(x)>112||Math.abs(z)>112)continue;
    const [i,j]=cellOf(x,z);if(!free(i,j))continue;
    if(W.safe&&insideSafe(x,z))continue;
    if(hidden&&inView(x,z)&&los(P.x,P.z,x,z))continue;
    return [x,z];
  }
  return null;
}
export function insideSafe(x,z){const s=W.safe.inside;return Math.abs(x-s.x)<s.w/2+.6&&Math.abs(z-s.z)<s.d/2+.6}
function nameFor(L){return pick(chance(.5)?MALE:FEMALE)}

// civilians (some are named customers)
function spawnCiv(){
  const pt=spawnPoint(30,75,{from:W.homes.concat(W.hangs)});if(!pt)return;
  const g=S.g;const busy=new Set(A.filter(a=>a.cid).map(a=>a.cid));
  const active=new Set(g.orders.filter(o=>o.status==='active'||o.status==='pending').map(o=>o.cid));
  let cid=null;
  if(chance(.4)){const ids=Object.keys(g.cust).filter(id=>!busy.has(id)&&!active.has(id));if(ids.length)cid=pick(ids)}
  const L=cid?JSON.parse(JSON.stringify(g.cust[cid].look)):randomLook();
  const a=addActor('civ',L,pt[0],pt[1],{cid,name:cid?CUST[cid].n:nameFor(L),hp:60,maxHp:60,walk:rr(1.2,1.55)});
  a.st='pick';
}
function spawnZombie(at=null,forceChase=false){
  const night=SKY.dark>.5;
  const pt=at||spawnPoint(38,72,{from:W.hot.filter(h=>Math.hypot(h[0]-P.x,h[1]-P.z)<90).map(h=>[h[0]+rr(-h[2],h[2]),h[1]+rr(-h[2],h[2])])});if(!pt)return null;
  const r=Math.random();const type=r<.1+S.g.rep*.015?'brute':r<(night?.32:.14)?'runner':'walker';
  const L=zombieLook();
  const a=addActor('zombie',L,pt[0],pt[1],{type,scale:type==='brute'?1.22:rr(.94,1.04)});
  a.hp=a.maxHp=type==='brute'?240:type==='runner'?55:80;
  a.walk=rr(.7,1.05);a.run=type==='runner'?rr(4.5,5.1):type==='brute'?2.5:rr(2.6,3.2);a.dmg=type==='brute'?24:type==='runner'?8:10;
  a.st='wander';a.groanT=rr(2,12);
  if(forceChase){a.st='chase';a.lastSeen=S.rt;a.lx=P.x;a.lz=P.z}
  return a;
}
export function spawnHorde(x,z,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,d=rr(16,34);const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;const [ci,cj]=cellOf(px,pz);if(!free(ci,cj))continue;const zz=spawnZombie([px,pz]);if(zz){zz.st='hunt';zz.lx=x+rr(-3,3);zz.lz=z+rr(-3,3)}}}
function spawnSoldier(x,z,hunt=false){
  const L=soldierLook();const a=addActor('soldier',L,x,z,{hp:150,maxHp:150,walk:1.6,run:4.25});
  a.st=hunt?'chase':'patrol';if(hunt){a.lx=P.x;a.lz=P.z;a.lastSeen=S.rt}
  a.cone=new THREE.Mesh(coneGeo,coneMat);a.cone.position.set(.25,1.25,.3);a.p.root.add(a.cone);a.fireT=0;
  return a;
}
function spawnPatrol(){const k=ri(0,4),m=ri(0,4);const x=roadC(k),z=roadC(m);if(!farFromPlayer(x,z,40))return;const a=spawnSoldier(x+rr(-2,2),z+rr(-2,2));if(chance(.6)){const b=spawnSoldier(x+rr(-2,2),z+rr(-2,2));b.buddy=a}}

// shopkeepers + camp people + militia gate guards
export function initActors(sc){
  scene=sc;initVis();
  const mk=(sh,name,L)=>{const s=W.shops[sh];if(!s)return;const [x,z]=s.stand,[cx,cz]=s.counter;const a=addActor('shop',L,x,z,{shop:sh,name,hp:1e9,maxHp:1e9,fixed:true});a.ry=Math.atan2(cx-x,cz-z);a.p.root.rotation.y=a.ry;return a};
  mk('gas','Dot (Gas-N-Go)',randomLook({top:'Vest',topN:'Red',hat:'Cap',hatN:'Red',acc:null,hairStyle:'long',hair:'#a8743a'}));
  mk('rocco','Rocco',randomLook({top:'Flannel',topN:'Grey',hat:'Beanie',hatN:'Black',acc:'Gold chain',beard:'#3b2618',skin:'#c68c5a'}));
  if(W.camp){const [cx,cz]=W.camp;for(let i=0;i<3;i++){const ang=i*2.1+.4;const x=cx+Math.cos(ang)*2.2,z=cz+Math.sin(ang)*2.2;const a=addActor('camp',randomLook(),x,z,{fixed:true,name:nameFor(),hp:60,maxHp:60});a.ry=Math.atan2(cx-x,cz-z);a.p.root.rotation.y=a.ry;a.sit=true}}
  if(W.militia){const [mx,mz]=W.militia;for(let i=0;i<2;i++){const a=spawnSoldier(mx+i*3,mz);a.st='guard';a.fixed=true;a.gx=a.x;a.gz=a.z}}
}
export function clearDynamic(){for(const a of [...A])if(!a.fixed||a.kind==='soldier')removeActor(a);for(const d of [...DROPS])killDrop(d);initGuards()}
function initGuards(){if(W.militia&&!A.some(a=>a.st==='guard')){const [mx,mz]=W.militia;for(let i=0;i<2;i++){const a=spawnSoldier(mx+i*3,mz);a.st='guard';a.fixed=true;a.gx=a.x;a.gz=a.z}}}

// ---------- meets ----------
export function meetActors(o){return A.filter(a=>a.oid===o.id)}
function spawnMeet(o){
  const g=S.g;const spot={x:o.sx,z:o.sz};
  const place=()=>randomFreeNear(spot.x,spot.z,4.5)||[spot.x+rr(-2,2),spot.z+rr(-2,2)];
  for(const w of A.filter(a=>a.cid===o.cid&&!a.oid))removeActor(w);
  const [bx,bz]=place();
  const buyer=addActor('civ',JSON.parse(JSON.stringify(o.look)),bx,bz,{role:'buyer',oid:o.id,cid:o.cid,name:CUST[o.cid].n,hp:60,maxHp:60,walk:1.3});buyer.st='wait';
  const nd=clamp(1+Math.floor(g.rep/2)+(g.stats.deals>2?1:0),1,4);
  for(let i=0;i<nd;i++){
    let role='decoy';if(g.rep>=1&&chance(.25))role='thief';if(g.rep>=2&&i===0&&chance(.35))role='narc';
    const L=role==='narc'?Object.assign(JSON.parse(JSON.stringify(o.look)),{ear:true,beard:null,variant:ri(0,5),skin:pick(['#f1c9a5','#c68c5a','#7d4a2a'])}):decoyLook(o.look);
    const [x,z]=place();const a=addActor('civ',L,x,z,{role,oid:o.id,name:nameFor(),hp:60,maxHp:60,walk:1.3});a.st='wait';
  }
  o.spawned=true;
}
function despawnMeet(o){for(const a of meetActors(o))if(a.alive&&a.st!=='flee'&&a.st!=='run'){a.oid=null;a.role=null;a.st='pick'}o.spawned=false}

// ---------- damage ----------
export function hurtActor(a,dmg,dx,dz,{head=false,src='player',kb=4}={}){
  if(!a.alive||a.kind==='shop')return false;
  if(a.fx.glow)dmg*=1.5;if(a.fx.freeze)dmg*=1.3;
  a.hp-=dmg;a.hitT=S.rt;a.vx+=dx*kb;a.vz+=dz*kb;a.flinch=.25;
  BUS.blood(a.x,1.3*(a.p.root.scale.y)+a.y,a.z,head);
  if(a.kind==='zombie'){a.fx.sleep=0;if(a.st!=='chase'&&src==='player'){a.st='chase';a.lx=P.x;a.lz=P.z;a.lastSeen=S.rt}if(a.fx.dance&&src==='player')a.fx.dance=Math.min(a.fx.dance,.6)}
  else if(a.kind==='soldier'&&src==='player'){a.st='chase';a.lastSeen=S.rt;a.lx=P.x;a.lz=P.z;a.hostile=true;S.g.heat=Math.min(100,S.g.heat+20)}
  else if(a.kind==='civ'||a.kind==='camp'){if(a.role==='thief'){a.st='run'}else{a.st='flee';a.fleeT=10;say(a,pick(['AAAH!','Are you crazy?!','HELP!','Stop!']));a.fixed=false;a.sit=false}
    if(src==='player')witness(a.x,a.z,8)}
  if(a.hp<=0){die(a,dx,dz,src);return true}
  sfxAt(a.kind==='zombie'?'zhit':'hit',a.x,a.z,P.x,P.z,P.yaw,.8,30);
  return false;
}
function witness(x,z,heat){const g=S.g;let n=0;for(const b of A)if((b.kind==='civ'||b.kind==='soldier')&&b.alive&&Math.hypot(b.x-x,b.z-z)<20)n++;if(n)g.heat=Math.min(100,g.heat+heat)}
function die(a,dx,dz,src){
  a.alive=false;a.deadT=S.rt;a.st='dead';a.fallDir=Math.atan2(dx,dz);
  for(const k in a.fx)a.fx[k]=0;clearSprites(a);if(a.cone){a.p.root.remove(a.cone);a.cone=null}
  if(a.kind==='zombie'){sfxAt('kill',a.x,a.z,P.x,P.z,P.yaw,1,40);if(src==='player'||src==='haze')BUS.kill(a,src);
    const r=Math.random();if(r<.22)spawnDrop(a.x,a.z,null,0,ri(4,22));else if(r<.3)spawnDrop(a.x,a.z,{id:'ammo'},ri(2,5));else if(r<.36)spawnDrop(a.x,a.z,{id:pick(['bandage','burrito','energy','cart','ing_lemon','ing_coldbrew','ing_gum'])},1)}
  else{sfxAt('scream',a.x,a.z,P.x,P.z,P.yaw,.8,40);
    if(src==='player'){const g=S.g;if(a.role==='narc'){g.heat=Math.min(100,g.heat+40);BUS.toast('You killed an undercover narc. The militia is coming.','bad');for(let i=0;i<2;i++){const pt=spawnPoint(25,40,{hidden:true});if(pt)spawnSoldier(pt[0],pt[1],true)}}
      else if(a.kind==='soldier'){g.heat=100;BUS.toast('You killed a soldier. Every patrol is hunting you.','bad')}
      else if(a.role!=='thief'){g.heat=Math.min(100,g.heat+25);BUS.toast('Murder draws attention. Heat rising.','bad')}
      BUS.kill(a,src)}
    if(a.stolen){spawnDrop(a.x,a.z,a.stolen.it,a.stolen.n);a.stolen=null;BUS.toast('The thief dropped your stuff!')}
    if(a.kind==='civ'&&chance(.4))spawnDrop(a.x,a.z,null,0,ri(10,40));
    if(a.oid){const o=S.g.orders.find(o=>o.id===a.oid);if(o&&a.role==='buyer'&&o.status==='active'){o.status='failed';S.g.cust[o.cid].next=S.g.t+600;BUS.toast(`${CUST[o.cid].n} is dead. The order is off.`,'bad')}}
  }
}
function clearSprites(a){if(!a.spr)return;for(const k in a.spr){a.p.root.remove(a.spr[k]);a.spr[k].material.dispose()}a.spr={}}

// ---------- pickups ----------
export function spawnDrop(x,z,it,n=1,cash=0){
  const col=cash?'#5fbf4a':it&&it.id==='ammo'?'#d8b04a':it&&it.id==='vape'?'#9df0ff':'#e8e2d4';
  const m=dropMats[col]||(dropMats[col]=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.35,roughness:.6}));
  const mesh=new THREE.Mesh(dropGeo,m);mesh.position.set(x,.3,z);scene.add(mesh);
  const halo=glowSprite(col,.9);halo.position.set(x,.35,z);scene.add(halo);
  const d={x,z,it,n,cash,mesh,halo,t:S.rt};DROPS.push(d);return d;
}
export function killDrop(d){scene.remove(d.mesh);scene.remove(d.halo);d.halo.material.dispose();const i=DROPS.indexOf(d);if(i>=0)DROPS.splice(i,1)}

// ---------- haze grenade clouds (the twist) ----------
export function hazeCloud(x,z,it){
  const grp=new THREE.Group();grp.position.set(x,0,z);scene.add(grp);
  const cols=it.fx.map(f=>FX[f].c);const sp=[];
  for(let i=0;i<20;i++){const m=new THREE.SpriteMaterial({map:smoke,color:cols[i%cols.length],transparent:true,depthWrite:false,opacity:0});const s=new THREE.Sprite(m);
    s.position.set(rr(-1,1),rr(.4,2.2),rr(-1,1));s.userData={a:Math.random()*6.28,r:rr(1.5,5.5),h:rr(.5,3),sp:rr(.2,.6),s:rr(2.5,5)};grp.add(s);sp.push(s)}
  const c={x,z,grp,sp,t:0,it,R:6.5,hit:new Set(),life:9};CLOUDS.push(c);
  S.lights.push(c.light={x,y:1.5,z,int:16,dist:14,kind:'fire',color:cols[0]});
  BUS.noise(x,z,22);
  return c;
}
function zStatusFromProduct(it){const st={};const dur=8*(1+.3*it.q);for(const f of it.fx){const z=FX[f].z;if(z)st[z]=Math.max(st[z]||0,dur*(z==='ignore'?3:z==='float'?.5:z==='shock'?.4:1))}return st}
function applyStatus(a,st){
  for(const [k,v] of Object.entries(st)){
    if(a.kind!=='zombie'&&!['sleep','dance','slow','freeze','flee','float'].includes(k))continue;
    a.fx[k]=Math.max(a.fx[k]||0,v);
    if(k==='float'){a.floatH=0;a.fx.float=Math.max(2.2,v)}
    if(k==='shock'){hurtActor(a,18,0,0,{src:'haze',kb:0})}
    if(a.kind==='soldier'&&a.st==='chase'&&(k==='sleep'||k==='dance'||k==='freeze'||k==='flee')){a.st='patrol';a.lastSeen=-99}
  }
  if(a.alive&&a.kind!=='zombie'&&st.dance)say(a,pick(['Whoa... this beat...','I can SEE the music','*dances*']));
}
function updateClouds(dt){
  for(let i=CLOUDS.length-1;i>=0;i--){const c=CLOUDS[i];c.t+=dt;const k=Math.min(1,c.t/.8),fade=c.t>c.life-2?Math.max(0,(c.life-c.t)/2):1;
    for(const s of c.sp){const u=s.userData;u.a+=dt*u.sp;const r=u.r*k;s.position.set(Math.cos(u.a)*r,u.h*k+.3,Math.sin(u.a)*r);const sc=u.s*(.4+.6*k);s.scale.set(sc,sc,sc);s.material.opacity=.68*fade}
    if(c.t<c.life-2){const st=zStatusFromProduct(c.it);
      for(const a of A){if(!a.alive||c.hit.has(a))continue;if(Math.hypot(a.x-c.x,a.z-c.z)<c.R*k){c.hit.add(a);applyStatus(a,st)}}
      if(Math.hypot(P.x-c.x,P.z-c.z)<c.R*k&&!c.pHit){c.pHit=true;BUS.flash(c.it)}}
    c.light.int=16*fade;
    if(c.t>c.life){scene.remove(c.grp);for(const s of c.sp)s.material.dispose();S.lights.splice(S.lights.indexOf(c.light),1);CLOUDS.splice(i,1)}
  }
}

// ---------- perception ----------
function canSee(a,range,fov){
  if(P.dead)return false;
  const dx=P.x-a.x,dz=P.z-a.z,d=Math.hypot(dx,dz);if(d>range)return false;
  if(d>2.2&&fov<3.2){const ang=Math.atan2(dx,dz);if(Math.abs(wrapA(ang-a.ry))>fov/2)return false}
  if(P.inside&&!a.insideOK&&insideSafe(P.x,P.z)!==insideSafe(a.x,a.z)&&W.safe.door&&!W.safe.door.open)return false;
  return los(a.x,a.z,P.x,P.z,1.5);
}
function zSight(){let r=SKY.dark>.5?13:24;if(P.light)r+=SKY.dark>.5?16:2;if(P.crouch)r*=.55;return r}

// ---------- movement helpers ----------
function face(a,tx,tz,dt,k=8){const t=Math.atan2(tx-a.x,tz-a.z);a.ry+=wrapA(t-a.ry)*Math.min(1,dt*k)}
function stepToward(a,tx,tz,spd,dt){
  if(tx==null||tz==null||tx!==tx||tz!==tz)return 0;
  const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);if(d<.05)return d;
  const s=Math.min(d,spd*dt);a.x+=dx/d*s;a.z+=dz/d*s;face(a,tx,tz,dt);return d;
}
function follow(a,spd,dt){
  if(!a.path||a.pi>=a.path.length)return true;
  const [tx,tz]=a.path[a.pi];const d=stepToward(a,tx,tz,spd,dt);
  if(d<.45){a.pi++;if(a.pi>=a.path.length)return true}
  return false;
}
function goTo(a,tx,tz){if(pathBudget<=0)return false;pathBudget--;const p=findPath(a.x,a.z,tx,tz,9000);a.path=p;a.pi=0;return !!p}

// ---------- main update ----------
export function updateActors(dt){
  const g=S.g;pathBudget=3;
  const dark=SKY.dark,curfew=isCurfew(g.t),h=hourOf(g.t);
  // population control
  spawnT-=dt;
  if(spawnT<=0){spawnT=.6;
    let nz=0,nc=0,ns=0;for(const a of A){if(!a.alive)continue;if(a.kind==='zombie')nz++;else if(a.kind==='civ'&&!a.oid)nc++;else if(a.kind==='soldier'&&!a.fixed)ns++}
    const wantZ=Math.round((dark>.5?24:11)+g.rep*1.5+(W.hot.some(q=>Math.hypot(q[0]-P.x,q[1]-P.z)<45)?6:0));
    const wantC=curfew?2:h<8||h>=20?8:16;
    const wantS=curfew?5:g.heat>=60?3:1;
    if(nz<wantZ)spawnZombie();
    if(nc<wantC)spawnCiv();
    if(ns<wantS)spawnPatrol();
    // horde nights
    const day=Math.floor(g.t/1440);if((h===23||h===2)&&!(hordeDay===day&&hordeHour===h)){hordeDay=day;hordeHour=h;if(!insideSafe(P.x,P.z)){BUS.toast('You hear a horde moving through the streets...','bad');const base=spawnPoint(45,60,{hidden:true});if(base)for(let i=0;i<7+g.rep;i++){const a=spawnZombie([base[0]+rr(-4,4),base[1]+rr(-4,4)]);if(a){a.st='hunt';a.lx=P.x;a.lz=P.z}}}}
    // despawn far
    for(const a of [...A]){if(a.fixed||a.oid)continue;const d=Math.hypot(a.x-P.x,a.z-P.z);if(d>95||(!a.alive&&S.rt-a.deadT>30&&d>12)||(!a.alive&&S.rt-a.deadT>90))removeActor(a)}
    // meets
    for(const o of g.orders){if(o.status==='active'){const d=Math.hypot(o.sx-P.x,o.sz-P.z);if(!o.spawned&&d<85)spawnMeet(o);else if(o.spawned&&d>110)despawnMeet(o)}else if(o.spawned)despawnMeet(o)}
  }
  // flow field for chasers
  flowT-=dt;if(flowT<=0){flowT=.25;if(A.some(a=>a.alive&&(a.st==='chase'||a.st==='hunt')))buildFlow(P.x,P.z,80)}
  // noises heard
  const noises=S.noises.filter(n=>S.rt-n.t<.4);S.noises.length=0;S.noises.push(...noises);
  updateClouds(dt);
  bangT-=dt;
  for(let i=0;i<A.length;i++){const a=A[i];
    const d=Math.hypot(a.x-P.x,a.z-P.z);
    if(d>70&&(i+(S.rt*10|0))%4)continue; // far actors update every 4th frame
    if(!a.alive){updateDead(a,dt);continue}
    a.t+=dt;
    for(const k in a.fx){if(a.fx[k]>0){a.fx[k]-=dt;if(a.fx[k]<=0){a.fx[k]=0;if(k==='float')a.dropping=true}}}
    statusVis(a,dt);
    if(a.flinch>0)a.flinch-=dt;
    let mode='walk',spd=0,anim=0;
    const px=a.x,pz=a.z;
    if(a.fx.freeze){mode='idle'}
    else if(a.fx.sleep){mode='sleep'}
    else if(a.fx.dance){mode='dance'}
    else if(a.kind==='zombie'){[spd,mode,anim]=zombieAI(a,dt,d,noises)}
    else if(a.kind==='soldier'){[spd,mode]=soldierAI(a,dt,d,curfew)}
    else if(a.kind==='civ'||a.kind==='camp'){[spd,mode]=civAI(a,dt,d)}
    else if(a.kind==='shop'){mode=a.say?'talk':'idle';if(d<6)face(a,P.x,P.z,dt,3)}
    if(a.fx.float){a.floatH=Math.min(2.6,(a.floatH||0)+dt*1.4);a.y=a.floatH;mode='hands'}
    else if(a.dropping){a.y-=dt*9;if(a.y<=0){a.y=0;a.dropping=false;a.floatH=0;hurtActor(a,35,0,0,{src:'haze',kb:0});if(!a.alive)continue}}
    // knockback + collision
    if(a.vx||a.vz){a.x+=a.vx*dt;a.z+=a.vz*dt;const k=Math.exp(-dt*8);a.vx*=k;a.vz*=k;if(Math.abs(a.vx)+Math.abs(a.vz)<.05)a.vx=a.vz=0}
    if(!a.fixed||a.kind==='soldier'){resolve(a,a.r,a.y,1.7);a.x=clamp(a.x,-114,114);a.z=clamp(a.z,-114,114)}
    // separation
    if(d<40)for(let j=i+1;j<A.length;j++){const b=A[j];if(!b.alive||b.fixed)continue;const dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz;if(dd<.42&&dd>1e-6){const q=Math.sqrt(dd),push=(.65-q)*.5;a.x-=dx/q*push;a.z-=dz/q*push;b.x+=dx/q*push;b.z+=dz/q*push}}
    const moved=Math.hypot(a.x-px,a.z-pz)/Math.max(dt,1e-4);
    // render
    const r=a.p.root;r.position.set(a.x,a.y,a.z);
    if(mode==='sleep'){r.rotation.set(-1.45,a.ry,0);animate(a.p,dt,0,'down');}
    else{r.rotation.set(a.flinch>0?-.18:0,a.ry,0);if(d<60)animate(a.p,dt,mode==='idle'||mode==='talk'?Math.min(moved,spd):moved,mode==='idle'?'walk':mode,anim)}
  }
  updateDrops(dt);
  shadowT-=dt;if(shadowT<=0){shadowT=.5;for(const a of A){const near=Math.hypot(a.x-P.x,a.z-P.z)<26;if(a.p.sh!==near){a.p.sh=near;a.p.root.traverse(o=>{if(o.isMesh&&!o.isSprite)o.castShadow=near})}}}
  // say expiry
  for(const a of A)if(a.say&&S.rt>a.sayT)a.say=null;
}
function statusVis(a,dt){
  if(!a.spr)a.spr={};
  const want={};if(a.fx.glow)want.glow='#9dff5c';if(a.fx.burn)want.burn='#ff7a2a';if(a.fx.freeze)want.freeze='#bff4ff';if(a.fx.shock)want.shock='#5cc8ff';if(a.fx.dance)want.dance='#ff8fd6';if(a.fx.sleep)want.sleep='#6c7bd9';if(a.fx.ignore)want.ignore='#79b85f';if(a.fx.slow)want.slow='#7fd1ff';
  for(const k in a.spr)if(!want[k]){a.p.root.remove(a.spr[k]);a.spr[k].material.dispose();delete a.spr[k]}
  let n=0;for(const [k,c] of Object.entries(want)){let s=a.spr[k];if(!s){s=glowSprite(c,k==='glow'?3.2:k==='burn'?2.2:1.2);a.p.root.add(s);a.spr[k]=s}
    s.position.set(0,k==='glow'||k==='burn'||k==='freeze'?1.1:2.15+n*.0,k==='sleep'?0:0);if(k!=='glow'&&k!=='burn'&&k!=='freeze'){s.position.x=(n-.5)*.35;n++}
    if(k==='burn'){s.material.opacity=.6+Math.random()*.4;s.scale.setScalar(1.8+Math.random()*.8)}
    if(k==='shock'){s.material.opacity=Math.random()<.5?1:.2}}
  if(a.fx.burn){a.burnT=(a.burnT||0)-dt;if(a.burnT<=0){a.burnT=.5;hurtActor(a,6,0,0,{src:'haze',kb:0})}}
}
function updateDead(a,dt){
  const r=a.p.root;const k=Math.min(1,(S.rt-a.deadT)/.45);
  r.rotation.set(-k*1.5,a.fallDir+Math.PI,0,'YXZ');r.position.set(a.x,Math.max(0,a.y-(S.rt-a.deadT)*9)+k*.12,a.z);a.y=Math.max(0,a.y-dt*9);
}

// ---------- zombie AI ----------
function zombieAI(a,dt,d,noises){
  let spd=0,anim=0;const g=S.g;
  a.groanT-=dt;if(a.groanT<=0){a.groanT=rr(4,14);if(d<35)sfxAt('groan',a.x,a.z,P.x,P.z,P.yaw,a.type==='brute'?1.2:.8,35)}
  const slow=a.fx.slow?.45:1,haste=a.fx.haste?1.45:1;
  // perception (staggered)
  a.seeT-=dt;
  if(a.seeT<=0){a.seeT=rr(.2,.35);
    a.seen=!a.fx.ignore&&!a.fx.flee&&canSee(a,zSight(),a.st==='chase'?6.3:2.3);
    if(a.seen){if(a.st!=='chase'&&a.st!=='attack'){a.st='chase';if(d<30)sfxAt('screech',a.x,a.z,P.x,P.z,P.yaw,a.type==='runner'?1.1:.7,40);
        for(const b of A)if(b.kind==='zombie'&&b.alive&&b!==a&&b.st!=='chase'&&Math.hypot(b.x-a.x,b.z-a.z)<9&&!b.fx.ignore){b.st='chase';b.lastSeen=S.rt;b.lx=P.x;b.lz=P.z}}
      a.lastSeen=S.rt;a.lx=P.x;a.lz=P.z}
    else if(!a.fx.ignore&&a.st!=='chase'&&a.st!=='attack'){for(const n of noises){if(Math.hypot(n.x-a.x,n.z-a.z)<n.r){a.st='hunt';a.lx=n.x+rr(-2,2);a.lz=n.z+rr(-2,2);a.path=null;break}}}
  }
  if(a.fx.flee){const dx=a.x-P.x,dz=a.z-P.z,l=Math.hypot(dx,dz)||1;stepToward(a,a.x+dx/l*3,a.z+dz/l*3,a.run*.8*slow,dt);return [a.run*.8,'zombie',0]}
  if(a.fx.ignore&&(a.st==='chase'||a.st==='attack'))a.st='wander';
  if(a.st==='attack'){
    a.atk+=dt;face(a,P.x,P.z,dt,6);anim=clamp(a.atk/.55,0,1);
    if(a.atk>=.55&&!a.hitDone){a.hitDone=true;if(d<1.75&&!P.dead){BUS.hurt(a.dmg*(a.fx.slow?.6:1),a.x,a.z)}}
    if(a.atk>1.25){a.st='chase'}
    return [0,'zombie',anim];
  }
  if(a.st==='chase'){
    if(a.lx==null){a.lx=P.x;a.lz=P.z}
    if(d<1.3&&!P.dead&&Math.abs(P.y)<1.2){a.st='attack';a.atk=0;a.hitDone=false;return [0,'zombie',0]}
    if(S.rt-a.lastSeen>7){a.st='search';a.path=null;a.t=0}
    spd=a.run*slow*haste*(a.flinch>0?.2:1);
    if(a.seen&&d<12){stepToward(a,P.x,P.z,spd,dt)}
    else{const f=flowDir(a.x,a.z);if(f){a.x+=f[0]*spd*dt;a.z+=f[1]*spd*dt;face(a,a.x+f[0],a.z+f[1],dt,6)}else{if(insideSafe(P.x,P.z)&&W.safe.door&&!W.safe.door.open){const [fx,fz]=W.safe.front;stepToward(a,fx,fz,spd*.6,dt);if(Math.hypot(a.x-fx,a.z-fz)<3&&bangT<=0){bangT=rr(2,5);sfxAt('door',fx,fz,P.x,P.z,P.yaw,.9,30);BUS.toast('Something is banging on your door...')}}else stepToward(a,a.lx,a.lz,spd,dt)}}
    return [spd,'zombie',0];
  }
  if(a.st==='hunt'||a.st==='search'){
    spd=(a.st==='hunt'?a.run*.75:a.walk*1.3)*slow;
    if(!a.path){if(!goTo(a,a.lx,a.lz)){stepToward(a,a.lx,a.lz,spd,dt);if(Math.hypot(a.x-a.lx,a.z-a.lz)<1)a.st='wander';return [spd,'zombie',0]}}
    if(follow(a,spd,dt)){a.st='wander';a.path=null}
    if(a.st==='search'&&a.t>14)a.st='wander';
    return [spd,'zombie',0];
  }
  // wander
  a.st2-=dt;if(a.st2<=0){a.st2=rr(3,9);if(chance(.45)){a.tx=null}else{const pt=randomFreeNear(a.x,a.z,8);a.tx=pt?pt[0]:null;a.tz=pt?pt[1]:null}}
  if(a.tx!=null){spd=a.walk*slow;if(stepToward(a,a.tx,a.tz,spd,dt)<.3)a.tx=null}
  return [spd,'zombie',0];
}

// ---------- soldier AI ----------
function soldierAI(a,dt,d,curfew){
  const g=S.g;const hostile=curfew||g.heat>=60||a.hostile;
  if(a.cone)a.cone.visible=SKY.dark>.3;
  a.fireT-=dt;
  // shoot zombies
  if(a.fireT<=0){let best=null,bd=22;for(const b of A)if(b.kind==='zombie'&&b.alive){const q=Math.hypot(b.x-a.x,b.z-a.z);if(q<bd&&(b.st==='chase'||q<10)){bd=q;best=b}}
    if(best&&los(a.x,a.z,best.x,best.z)){a.fireT=rr(.9,1.4);face(a,best.x,best.z,1,99);a.aimT=.6;sfxAt('gun',a.x,a.z,P.x,P.z,P.yaw,.8,90);BUS.noise(a.x,a.z,45);BUS.flash3(a);
      if(chance(.75))hurtActor(best,55,(best.x-a.x)/bq(best,a),(best.z-a.z)/bq(best,a),{src:'soldier'});return [0,'aim']}else a.fireT=.4}
  if(a.aimT>0){a.aimT-=dt;return [0,'aim']}
  // spot player
  a.seeT-=dt;if(a.seeT<=0){a.seeT=.3;a.seen=hostile&&canSee(a,SKY.dark>.5?(P.light?32:20)*(P.crouch?.6:1):30,a.st==='chase'?6.3:2.2);
    if(a.seen){if(a.st!=='chase'){a.st='chase';say(a,pick(['HALT! Curfew violation!','Freeze! Hands where I can see them!','Stop right there!','Got a runner!']));sfxAt('whistle',a.x,a.z,P.x,P.z,P.yaw,1,60);BUS.toast('Militia spotted you. Run or hide!','bad');if(a.buddy&&a.buddy.alive)a.buddy.st='chase'}
      a.lastSeen=S.rt;a.lx=P.x;a.lz=P.z;g.heat=Math.min(100,g.heat+dt*12)}}
  if(a.st==='guard'){face(a,a.gx+Math.sin(S.rt*.2+a.id*9)*5,a.gz+8,dt,1);if(Math.hypot(a.x-a.gx,a.z-a.gz)>.5){stepToward(a,a.gx,a.gz,a.walk,dt);return [a.walk,'walk']}return [0,'idle']}
  if(a.st==='chase'){
    if(!hostile&&S.rt-a.lastSeen>2){a.st='patrol';return [0,'idle']}
    if(d<1.5&&!P.dead){BUS.bust(a);a.st='patrol';a.lastSeen=-99;for(const b of A)if(b.kind==='soldier'&&b.st==='chase'){b.st='patrol'}return [0,'idle']}
    if(S.rt-a.lastSeen>6){a.st='patrol';a.path=null;say(a,pick(['Lost him.','Where did they go?','Clear.']));return [0,'idle']}
    if(a.seen){stepToward(a,P.x,P.z,a.run,dt)}else{const f=flowDir(a.x,a.z);if(f){a.x+=f[0]*a.run*dt;a.z+=f[1]*a.run*dt;face(a,a.x+f[0],a.z+f[1],dt,6)}else stepToward(a,a.lx,a.lz,a.run,dt)}
    return [a.run,'walk'];
  }
  // patrol between intersections
  if(!a.path||a.pi>=a.path.length){a.wait=(a.wait||0)-dt;if(a.wait>0)return [0,'idle'];
    if(a.buddy&&a.buddy.alive){a.path=a.buddy.path?[...a.buddy.path.slice(a.buddy.pi)].map(([x,z])=>[x+1.2,z+1.2]):null;a.pi=0;if(!a.path)return [0,'idle']}
    else{const k=ri(0,4),m=ri(0,4);if(!goTo(a,roadC(k)+rr(-2,2),roadC(m)+rr(-2,2)))return [0,'idle'];a.wait=rr(2,6)}}
  follow(a,a.walk,dt);return [a.walk,'walk'];
}
const bq=(b,a)=>Math.hypot(b.x-a.x,b.z-a.z)||1;

// ---------- civilian AI ----------
function civAI(a,dt,d){
  const g=S.g;
  // nearby zombie? flee
  if(a.st!=='flee'&&a.st!=='run'&&(a.t%0.5)<dt){for(const z of A)if(z.kind==='zombie'&&z.alive&&!z.fx.sleep&&!z.fx.dance&&Math.hypot(z.x-a.x,z.z-a.z)<7){a.st='flee';a.fleeT=6;a.threat=z;a.sit=false;if(chance(.5))say(a,pick(['Zombie!','Oh no no no','Get away!']));break}}
  if(a.st==='flee'){a.fleeT-=dt;const t=a.threat&&a.threat.alive?a.threat:{x:P.x,z:P.z};const dx=a.x-t.x,dz=a.z-t.z,l=Math.hypot(dx,dz)||1;stepToward(a,a.x+dx/l*3,a.z+dz/l*3,3.8,dt);
    if(a.fleeT<=0){a.st=a.oid?'wait':'pick';if(a.oid&&a.ox!=null){a.path=null}}return [3.8,'walk']}
  if(a.st==='run'){// thief escaping with loot
    const dx=a.x-P.x,dz=a.z-P.z,l=Math.hypot(dx,dz)||1;stepToward(a,a.x+dx/l*3,a.z+dz/l*3,4.6,dt);
    if(d>60){a.stolen=null;removeActor(a);BUS.toast('The thief got away.','bad')}
    return [4.6,'walk'];
  }
  if(a.sit){if(d<5)face(a,P.x,P.z,dt,2);return [0,'sit']}
  if(a.st==='wait'){if(d<7){face(a,P.x,P.z,dt,3);return [0,a.say?'talk':'idle']}a.st2-=dt;if(a.st2<=0){a.st2=rr(4,9);a.ry+=rr(-1.2,1.2)}return [0,a.say?'talk':'idle']}
  if(a.st==='leave'){if(follow(a,a.walk,dt)){removeActor(a)}return [a.walk,'walk']}
  if(a.st==='talking'){face(a,P.x,P.z,dt,6);if(d>5)a.st='pick';return [0,'talk']}
  if(a.st==='pick'){const pool=W.hangs.concat(W.homes);let tgt=null;for(let k=0;k<6;k++){const c=pick(pool);const dd=Math.hypot(c[0]-a.x,c[1]-a.z);if(dd>10&&dd<90){tgt=c;break}}
    if(tgt&&goTo(a,tgt[0]+rr(-2,2),tgt[1]+rr(-2,2))){a.st='go';a.stuck=0}else{a.st='idle';a.st2=rr(1,3)}return [0,'idle']}
  if(a.st==='go'){const bx=a.x,bz=a.z;if(follow(a,a.walk,dt)){a.st='idle';a.st2=rr(6,20)}
    if(Math.hypot(a.x-bx,a.z-bz)<a.walk*dt*.3){a.stuck+=dt;if(a.stuck>2){a.st='pick'}}else a.stuck=0;return [a.walk,'walk']}
  if(a.st==='idle'){a.st2-=dt;if(a.st2<=0)a.st='pick';
    if(d<4){face(a,P.x,P.z,dt,2)}
    for(const b of A)if(b!==a&&b.kind==='civ'&&b.st==='idle'&&Math.hypot(b.x-a.x,b.z-a.z)<2.2){face(a,b.x,b.z,dt,2);return [0,'talk']}
    return [0,'idle']}
  a.st='pick';return [0,'idle'];
}

// ---------- interaction helpers used by UI ----------
export function civRumor(a){return pick(RUMORS)}
export function civGreet(a){if(a.kind==='shop')return null;if(a.role==='decoy')return pick(CUST_LINES.wrong);return pick(['Hey.','You good?','Stay safe out here.','Got anything to take the edge off?','Don’t stand too close, okay?'])}
export function thiefSnatch(a,it,n){a.stolen={it:Object.assign({},it),n};a.st='run';say(a,pick(['Sucker!','Thanks, chump!','Later!']));BUS.snatch(a)}
export function narcBust(a){say(a,'Undercover militia! You are under arrest!');a.role='narc-done';BUS.bust(a,true)}
export function leaveActor(a){a.oid=null;a.role=null;const pt=spawnPoint(50,70,{hidden:false});if(pt&&goTo(a,pt[0],pt[1]))a.st='leave';else a.st='pick'}
export function shoo(a,line){say(a,line||pick(CUST_LINES.wrong));a.annoyed=true;if(a.role==='decoy'){a.role=null;a.oid=null;leaveActor(a)}}
export {say};

// ---------- pickups update ----------
function updateDrops(dt){
  for(const d of [...DROPS]){d.mesh.rotation.y+=dt*2;d.mesh.position.y=.3+Math.sin(S.rt*3+d.t)*.06;
    if(Math.hypot(d.x-P.x,d.z-P.z)<1.3&&!P.dead){BUS.pickup(d);killDrop(d)}
    else if(S.rt-d.t>240)killDrop(d)}
}

// ---------- ray picking ----------
export function pickActor(ox,oy,oz,dx,dy,dz,max,opt={}){
  let best=null,bd=max,head=false;const hz=dx*dx+dz*dz;
  for(const a of A){if(!a.alive&&!opt.dead)continue;const sc=a.p.root.scale.y;
    const ax=a.x-ox,az=a.z-oz;if(Math.abs(ax)>max+1||Math.abs(az)>max+1)continue;
    let t=hz>1e-6?(ax*dx+az*dz)/hz:0;if(t<0)continue;
    const cx=ox+dx*t-a.x,cz=oz+dz*t-a.z;const r=(a.fx.sleep||!a.alive?.6:.36)*sc;if(cx*cx+cz*cz>r*r)continue;
    const back=Math.sqrt(Math.max(0,r*r-cx*cx-cz*cz)/Math.max(hz,1e-6));const tt=Math.max(0,t-back);
    const py=oy+dy*tt-a.y;const top=(a.fx.sleep||!a.alive?.5:1.95)*sc;if(py<0||py>top)continue;
    if(tt<bd){bd=tt;best=a;head=py>1.58*sc&&!a.fx.sleep&&a.alive}}
  return best?{a:best,d:bd,head}:null;
}
