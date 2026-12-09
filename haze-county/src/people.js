import * as THREE from 'three';
import {mergeC,M} from './geo.js';
import {COLORS,TOPS,HATS,ACCS,SKINS,HAIRC} from './data.js';
import * as TX from './tex.js';
import {pick,rr,chance,shuffle} from './util.js';

export const PMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82});
const faceCache=new Map();
function faceMat(skin,zombie,beard,variant){const k=[skin,zombie,beard,variant].join();let m=faceCache.get(k);if(!m){m=new THREE.MeshStandardMaterial({map:TX.face(skin,{zombie,beard,variant}),roughness:.8});faceCache.set(k,m)}return m}
const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const Cy=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s);
const dim=(hex,f)=>'#'+new THREE.Color(hex).multiplyScalar(f).getHexString();
const zcol=(hex)=>{const c=new THREE.Color(hex);const g=(c.r+c.g+c.b)/3;c.lerp(new THREE.Color(g,g,g),.45).multiplyScalar(.6);return '#'+c.getHexString()};

const CN=Object.keys(COLORS);
export function randomLook(o={}){
  const L={skin:pick(SKINS),hair:pick(HAIRC),hairStyle:pick(['short','short','long','bald','buzz']),beard:chance(.25)?pick(HAIRC):null,variant:Math.floor(Math.random()*6),
    top:pick(TOPS),topN:pick(CN),pantsN:pick(['Blue','Black','Grey','Brown','Navy','Olive']),pants:pick(['jeans','jeans','cargo','shorts','sweats']),
    hat:chance(.55)?pick(HATS):null,hatN:pick(CN),acc:chance(.6)?pick(ACCS):null,accN:pick(['Black','Red','Blue','Grey','Green']),ear:false};
  if(L.topN===L.hatN)L.hatN=pick(CN);
  return Object.assign(L,o);
}
export function traits(L){return [`${L.topN} ${L.top.toLowerCase()}`,L.hat?`${L.hatN} ${L.hat.toLowerCase()}`:'no hat',L.acc?L.acc.toLowerCase():'no accessory']}
export function describe(L){const t=traits(L);return `${cap1(t[0])}, ${t[1]}, ${t[2]}`}
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
export function sameLook(a,b){return a.top===b.top&&a.topN===b.topN&&(a.hat||null)===(b.hat||null)&&(!a.hat||a.hatN===b.hatN)&&(a.acc||null)===(b.acc||null)}
// decoy: same base but 1-2 traits differ
export function decoyLook(L){
  for(let tries=0;tries<20;tries++){
    const D=randomLook();D.top=L.top;D.topN=L.topN;D.hat=L.hat;D.hatN=L.hatN;D.acc=L.acc;
    const ks=shuffle(['top','hat','acc']).slice(0,chance(.6)?1:2);
    for(const k of ks){if(k==='top'){if(chance(.5))D.topN=pick(CN.filter(c=>c!==L.topN));else D.top=pick(TOPS.filter(t=>t!==L.top))}
      if(k==='hat'){if(L.hat&&chance(.5))D.hatN=pick(CN.filter(c=>c!==L.hatN));else D.hat=L.hat?(chance(.5)?null:pick(HATS.filter(h=>h!==L.hat))):pick(HATS)}
      if(k==='acc')D.acc=L.acc?(chance(.4)?null:pick(ACCS.filter(a=>a!==L.acc))):pick(ACCS)}
    if(!sameLook(D,L))return D;
  }
  const D=randomLook();return D;
}
export function zombieLook(){const L=randomLook();L.zombie=true;L.skin=pick(['#8a9a78','#7d8f6a','#9aa58a','#76826a','#a0a58c']);L.hat=chance(.2)?L.hat:null;L.acc=chance(.25)?pick(['Backpack','Scarf','Gold chain']):null;L.hairStyle=pick(['short','long','bald','buzz']);L.variant=Math.floor(Math.random()*4);return L}
export function soldierLook(){return {skin:pick(SKINS),hair:'#1c1612',hairStyle:'buzz',variant:Math.floor(Math.random()*6),top:'Jacket',topN:'Olive',pants:'cargo',pantsN:'Olive',hat:'Helmet',hatN:'Olive',acc:null,soldier:true}}

// ---------- mesh ----------
export function makePerson(L,scale=1){
  const z=!!L.zombie;
  const cc=h=>z?zcol(h):h;
  const skin=L.skin,top=cc(L.soldier?'#4d5536':COLORS[L.topN]),pants=cc(L.soldier?'#4a5232':({Blue:'#34507a',Black:'#222326',Grey:'#5d6066',Brown:'#5a4028',Navy:'#22305c',Olive:'#5d6b2c'})[L.pantsN]||'#34507a'),shoe='#1b1b1d',hatc=cc(L.soldier?'#4d5536':COLORS[L.hatN]||'#333');
  const longSleeve=['Hoodie','Jacket','Flannel'].includes(L.top),sleeveless=['Tank top','Vest'].includes(L.top);
  const blood='#5a0d0d';
  const root=new THREE.Group();root.rotation.order='YXZ';const body=new THREE.Group();root.add(body);
  // torso + hips
  const tp=[[B(.42,.2,.24),pants,M(0,.95,0)],[B(.44,.6,.25),L.top==='Vest'?'#d9d6cc':top,M(0,1.33,0)],[B(.13,.08,.13),skin,M(0,1.66,0)]];
  if(L.top==='Hoodie'){tp.push([B(.34,.22,.12),dim(top,.85),M(0,1.62,-.16)]);tp.push([B(.3,.14,.02),dim(top,.8),M(0,1.14,.13)]);tp.push([B(.02,.2,.02),'#ddd',M(-.06,1.48,.13)]);tp.push([B(.02,.2,.02),'#ddd',M(.06,1.48,.13)])}
  if(L.top==='Jacket'){tp.push([B(.12,.56,.02),L.soldier?'#3d4429':'#d9d6cc',M(0,1.33,.127)]);tp.push([B(.46,.08,.27),dim(top,.8),M(0,1.6,0)])}
  if(L.top==='Flannel'){for(let i=0;i<3;i++)tp.push([B(.45,.04,.26),dim(top,.55),M(0,1.12+i*.16,0)]);tp.push([B(.03,.6,.26),dim(top,.55),M(.1,1.33,0)]);tp.push([B(.03,.6,.26),dim(top,.55),M(-.1,1.33,0)])}
  if(L.top==='Vest'){tp.push([B(.46,.5,.27),top,M(0,1.36,0)]);tp.push([B(.1,.5,.02),'#d9d6cc',M(0,1.36,.137)])}
  if(L.top==='T-shirt')tp.push([B(.2,.03,.02),dim(top,.7),M(0,1.62,.127)]);
  if(L.soldier){tp.push([B(.48,.46,.3),'#3d4429',M(0,1.36,0)]);for(const x of [-.12,0,.12])tp.push([B(.09,.12,.05),'#33391f',M(x,1.25,.16)])}
  if(L.acc==='Backpack')tp.push([B(.34,.42,.17),cc(COLORS[L.accN]||'#333'),M(0,1.33,-.21)],[B(.04,.4,.04),'#222',M(-.14,1.4,.12)],[B(.04,.4,.04),'#222',M(.14,1.4,.12)]);
  if(L.acc==='Scarf')tp.push([B(.32,.12,.3),cc(COLORS[L.accN]||'#a33'),M(0,1.62,0)],[B(.1,.3,.04),cc(COLORS[L.accN]||'#a33'),M(.08,1.45,.14)]);
  if(L.acc==='Gold chain')tp.push([B(.22,.025,.02),'#e8c040',M(0,1.53,.13,0,0,0)],[B(.06,.06,.02),'#e8c040',M(0,1.47,.13)]);
  if(z){tp.push([B(.2,.18,.02),blood,M(rr(-.1,.1),rr(1.15,1.45),.128)]);tp.push([B(.12,.1,.02),blood,M(rr(-.1,.1),rr(1.1,1.5),-.128)])}
  const torso=new THREE.Mesh(mergeC(tp),PMAT);body.add(torso);
  // legs
  const mkLeg=s=>{const g=new THREE.Group();g.position.set(s*.105,.93,0);
    const p=L.pants==='shorts'?[[B(.18,.42,.2),pants,M(0,-.21,0)],[B(.14,.46,.16),skin,M(0,-.65,0)]]:[[B(.18,.86,.2),pants,M(0,-.43,0)]];
    if(L.pants==='cargo')p.push([B(.04,.18,.14),dim(pants,.8),M(s*.1,-.4,0)]);
    p.push([B(.19,.1,.3),shoe,M(0,-.88,.04)]);if(z&&chance(.5))p.push([B(.19,.2,.02),blood,M(0,-.5,.1)]);
    const m=new THREE.Mesh(mergeC(p),PMAT);g.add(m);body.add(g);return g};
  const legL=mkLeg(-1),legR=mkLeg(1);
  // arms
  const sl=sleeveless?skin:top,fa=longSleeve?top:skin;
  const mkArm=s=>{const g=new THREE.Group();g.position.set(s*.29,1.57,0);
    const p=[[B(.13,.3,.14),sl,M(0,-.15,0)],[B(.12,.3,.13),fa,M(0,-.44,0)],[B(.11,.11,.12),skin,M(0,-.65,0)]];
    if(L.top==='T-shirt'||L.top==='Vest')p[0][1]=L.top==='Vest'?'#d9d6cc':top;
    if(L.soldier&&s>0)p.push([B(.07,.12,.82),'#1d1f1c',M(-.1,-.62,.25)],[B(.06,.18,.08),'#1d1f1c',M(-.1,-.72,.05)]);
    const m=new THREE.Mesh(mergeC(p),PMAT);g.add(m);body.add(g);return g};
  const armL=mkArm(-1),armR=mkArm(1);
  // head
  const head=new THREE.Group();head.position.set(0,1.68,0);body.add(head);
  const hp=[[B(.27,.3,.28),skin,M(0,.16,0)]];
  const hairC=z?dim(L.hair,.7):L.hair;
  if(!L.hat){if(L.hairStyle==='short')hp.push([B(.29,.08,.3),hairC,M(0,.33,-.005)],[B(.29,.18,.05),hairC,M(0,.24,-.13)]);
    if(L.hairStyle==='long')hp.push([B(.29,.08,.3),hairC,M(0,.33,-.005)],[B(.3,.36,.07),hairC,M(0,.14,-.13)],[B(.04,.26,.22),hairC,M(.145,.2,-.03)],[B(.04,.26,.22),hairC,M(-.145,.2,-.03)]);
    if(L.hairStyle==='buzz')hp.push([B(.28,.03,.29),hairC,M(0,.315,0)]);}
  else{
    if(L.hat==='Cap')hp.push([B(.3,.12,.31),hatc,M(0,.34,0)],[B(.27,.03,.17),dim(hatc,.8),M(0,.29,.21)]);
    if(L.hat==='Beanie')hp.push([B(.3,.15,.31),hatc,M(0,.36,0)],[B(.31,.06,.32),dim(hatc,.75),M(0,.28,0)],[B(.06,.05,.06),dim(hatc,1.2),M(0,.46,0)]);
    if(L.hat==='Cowboy hat')hp.push([Cy(.34,.34,.03,14),hatc,M(0,.31,0)],[B(.24,.16,.25),hatc,M(0,.4,0)],[B(.25,.04,.26),dim(hatc,.6),M(0,.34,0)]);
    if(L.hat==='Bucket hat')hp.push([Cy(.19,.22,.14,12),hatc,M(0,.38,0)],[Cy(.29,.29,.025,14),hatc,M(0,.31,0)]);
    if(L.hat==='Helmet')hp.push([new THREE.SphereGeometry(.2,12,8,0,Math.PI*2,0,Math.PI/2),hatc,M(0,.27,0,0,0,0,1.05,.9,1.08)],[Cy(.21,.21,.03,12),dim(hatc,.8),M(0,.27,0)]);
    hp.push([B(.29,.14,.05),hairC,M(0,.2,-.13)]);
  }
  if(L.acc==='Sunglasses')hp.push([B(.26,.06,.03),'#0d0d0f',M(0,.2,.145)],[B(.02,.02,.2),'#0d0d0f',M(.13,.2,.05)],[B(.02,.02,.2),'#0d0d0f',M(-.13,.2,.05)]);
  if(L.acc==='Face mask')hp.push([B(.24,.13,.03),cc(L.accN==='Black'?'#202022':'#9cc4d8'),M(0,.07,.145)]);
  if(L.acc==='Headphones')hp.push([B(.3,.04,.06),'#151515',M(0,.34,0)],[B(.05,.12,.1),cc(COLORS[L.accN]||'#c33'),M(.16,.18,0)],[B(.05,.12,.1),cc(COLORS[L.accN]||'#c33'),M(-.16,.18,0)]);
  if(L.ear)hp.push([B(.03,.06,.04),'#0b0b0b',M(.145,.17,.02)],[B(.01,.12,.01),'#d9d6cc',M(.15,.07,.01)]);
  head.add(new THREE.Mesh(mergeC(hp),PMAT));
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.27,.3),faceMat(skin,z,L.beard,L.variant));face.position.set(0,.16,.1405);head.add(face);
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false}});
  root.scale.setScalar(scale);
  return {root,body,legL,legR,armL,armR,head,L,ph:Math.random()*6,t:0,fall:0};
}
export function disposePerson(p){p.root.traverse(o=>{if(o.isMesh&&o.geometry&&o.material===PMAT)o.geometry.dispose()})}
// ---------- animation ----------
export function animate(p,dt,speed,mode='walk',k=0){
  p.t+=dt;const run=speed>3.2;
  p.ph+=dt*(mode==='zombie'?speed*3.2+1.2:speed*(run?2.7:3.3));
  const s=Math.sin(p.ph),amp=mode==='zombie'?Math.min(.45,speed*.35):Math.min(run?1:.62,speed*.42);
  const {legL,legR,armL,armR,body,head}=p;
  body.rotation.set(0,0,0);head.rotation.set(0,0,0);body.position.set(0,0,0);
  if(mode==='walk'||mode==='idle'||mode==='talk'){
    legL.rotation.x=s*amp;legR.rotation.x=-s*amp;armL.rotation.x=-s*amp*.85;armR.rotation.x=s*amp*.85;armL.rotation.z=-.06;armR.rotation.z=.06;
    body.position.y=Math.abs(Math.cos(p.ph))*.05*amp;body.rotation.x=run?.15:0;
    if(speed<.1){const b=Math.sin(p.t*1.6)*.02;armL.rotation.x=b;armR.rotation.x=-b;legL.rotation.x=legR.rotation.x=0;head.rotation.y=Math.sin(p.t*.37+p.ph)*.35;body.position.y=Math.sin(p.t*1.6)*.006}
    if(mode==='talk'){armR.rotation.x=-.7+Math.sin(p.t*4)*.25;armR.rotation.z=.2;armL.rotation.x=-.3+Math.sin(p.t*3+1)*.15;head.rotation.x=Math.sin(p.t*5)*.06;head.rotation.y=0}
  }else if(mode==='zombie'){
    legL.rotation.x=s*amp;legR.rotation.x=-s*amp*.7;
    armL.rotation.x=-1.35+Math.sin(p.ph*.5)*.18;armR.rotation.x=-1.25+Math.cos(p.ph*.5)*.18;armL.rotation.z=-.12;armR.rotation.z=.12;
    body.rotation.z=Math.sin(p.ph*.5)*.07;body.rotation.x=.12;head.rotation.z=.25+Math.sin(p.t*.7)*.1;head.rotation.x=.1;body.position.y=Math.abs(s)*.03;
    if(k>0){armL.rotation.x=-1.9+k*1.6;armR.rotation.x=-2+k*1.7;body.rotation.x=.12+k*.25}
  }else if(mode==='dance'){
    const b=Math.sin(p.t*9);body.position.y=Math.abs(b)*.08;armL.rotation.x=-2.6+Math.sin(p.t*6)*.4;armR.rotation.x=-2.6+Math.cos(p.t*6)*.4;armL.rotation.z=-.4;armR.rotation.z=.4;
    legL.rotation.x=b*.3;legR.rotation.x=-b*.3;head.rotation.z=Math.sin(p.t*4.5)*.3;body.rotation.y=Math.sin(p.t*2.2)*.6;
  }else if(mode==='aim'){
    legL.rotation.x=s*amp;legR.rotation.x=-s*amp;armR.rotation.x=-1.45;armL.rotation.x=-1.3;armL.rotation.y=.5;body.position.y=Math.abs(Math.cos(p.ph))*.04*amp;
  }else if(mode==='hands'){armL.rotation.x=-2.9;armR.rotation.x=-2.9;armL.rotation.z=-.2;armR.rotation.z=.2;legL.rotation.x=legR.rotation.x=0}
  else if(mode==='sit'){legL.rotation.x=legR.rotation.x=-1.4;body.position.y=-.45;armL.rotation.x=armR.rotation.x=-.5}
  else if(mode==='down'){legL.rotation.x=.1;legR.rotation.x=-.2;armL.rotation.x=-2.8;armR.rotation.x=-.4;armL.rotation.z=-.3}
}
