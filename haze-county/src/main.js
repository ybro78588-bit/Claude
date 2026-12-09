// Boot, renderer, game loop, interactables, save/load, input.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {S,KEYS,MOUSE,BUS} from './state.js';
import {buildWorld,updateWorld,W,MAT} from './world.js';
import {makeSky,updateSky,setShadows,SKY,mapShadow} from './sky.js';
import {musicInit,setMusic} from './music.js';
import {buildFlair,updateFlair,pickPatch,regrow,FL,plantLeafTex,weedLeafGeo} from './flair.js';
import {initPlayer,updatePlayer,PL,spawnAt,setFlashlight,hurtPlayer,vmResize,held,hasBuff,primary} from './player.js';
import {initActors,updateActors,pickActor,clearDynamic,spawnHorde,insideSafe} from './actors.js';
import * as AC from './actors.js';
import * as E from './econ.js';
import * as U from './ui.js';
import {FX,IT,STRAINS,CUST,REP,ING} from './data.js';
import {randomLook} from './people.js';
import {setColOn,rayWorld,NAV} from './phys.js';
import {audioInit,sfx,ambient,AU,setVol} from './audio.js';
import * as P from './props.js';
import * as TX from './tex.js';
import {clamp,lerp,rr,ri,pick,chance,money,esc,$} from './util.js';

const SAVE='hazecounty3d_save_v1',SET='hazecounty3d_settings_v1';
const settings=Object.assign({quality:matchMedia('(pointer:coarse)').matches?'low':'high',sens:1,vol:.8,inv:false},JSON.parse(localStorage.getItem(SET)||'{}'));
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window&&innerWidth<1000;
let renderer,scene,cam,composer,bloom,grade,vmScene,vmCam,rp1,rp2,lastT=performance.now(),killT=[],highS=0,cssT=0;
let saveT=0,orderT=0,potT=0,lastDay=0,lastHour=-1,search=null,fadeBusy=false,chopper=null,evacState=0;

// ---------- boot ----------
async function boot(){
  const msg=t=>$('#loadmsg').textContent=t;const pct=v=>{$('#lbar').style.width=v+'%';$('#lpct').textContent=Math.round(v)+'%'};
  $('#lleaf').innerHTML=U.leafSVG();$('#temb').innerHTML=U.leafSVG();
  let ti=0;const tipT=setInterval(()=>{$('#ltip').textContent=TIPS[ti++%TIPS.length]},2600);$('#ltip').textContent=TIPS[ti++];
  pct(8);
  renderer=new THREE.WebGLRenderer({antialias:settings.quality!=='low',powerPreference:'high-performance'});
  renderer.domElement.id='gl';document.body.prepend(renderer.domElement);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.06,620);cam.rotation.order='YXZ';
  S.scene=scene;S.camera=cam;S.renderer=renderer;
  await tick();msg('Pouring concrete...');pct(14);
  TX.setAniso(Math.min(8,renderer.capabilities.getMaxAnisotropy()));
  try{await document.fonts?.load('48px "Saira Stencil One"')}catch(e){}
  buildWorld(scene);pct(46);msg('Planting the kush...');await tick();
  makeSky(scene,settings.quality);buildFlair(scene);pct(56);msg('Waking the dead...');await tick();
  {const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose()}
  ({vmScene,vmCam}=initPlayer(scene,cam));
  initActors(scene);pct(66);msg('Pressing the carts...');await tick();
  buildPots();registerInteractables();buildChopper();
  setupComposer();applyQuality();pct(76);msg('Drawing the map...');await tick();
  renderMapImage();pct(90);msg('Lighting up...');await tick();
  wireBus();setupInput();if(isTouch)setupTouch();
  U.UI.api=API;U.screenClicks();
  addEventListener('resize',onResize);onResize();
  S.mode='title';U.titleMenu(!!localStorage.getItem(SAVE));
  renderer.setAnimationLoop(frame);pct(100);msg('Fully loaded.');
  const go=$('#lgo');go.classList.remove('hide');
  go.onclick=()=>{audioInit();setVol();musicInit();setMusic('title');sfx('level');$('#load').classList.add('out');clearInterval(tipT);setTimeout(()=>$('#load').classList.add('hide'),950)};
}
const TIPS=['Match the outfit. The decoy looks close, the buyer looks exact.','Haze grenades put your mix on the dead. Frosty freezes them, Spicy sets them on fire.','The narc wears an earpiece. Look before you sell.','Vape your own stock to get LIFTED: +20% damage and better prices. Too much and you get COOKED.','Wild weed grows in the vacant lots. Pick it once a day.','Chain deals without a walkout for a DEAL STREAK bonus.','After 10 PM the militia shoots on sight. Customers pay 30% more though.','Rocco moves seeds out of his garage. Tell him June sent you.','Save up for the evac ticket and get out of Haze County.','Three zombie kills in three seconds is a TRIPLE SMOKE.'];
function renderMapImage(){
  const N=1024,oc=new THREE.OrthographicCamera(-122,122,122,-122,1,700);oc.position.set(0,300,0);oc.up.set(0,0,-1);oc.lookAt(0,0,0);
  const fog=scene.fog,fd=fog.density,pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2()),cp=cam.position.clone();
  cam.position.set(0,40,0);updateSky(13*60,cam,renderer,0);fog.density=0;mapShadow(true);updateWorld(0,0,cam);
  renderer.setPixelRatio(1);renderer.setSize(N,N,false);renderer.toneMappingExposure=1.05;renderer.render(scene,oc);
  const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.drawImage(renderer.domElement,0,0);
  renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);fog.density=fd;mapShadow(false);cam.position.copy(cp);
  // stylize: slight contrast, green-tinted vignette
  const gr=x.createRadialGradient(N/2,N/2,N*.3,N/2,N/2,N*.75);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(4,20,8,.55)');x.fillStyle=gr;x.fillRect(0,0,N,N);
  U.setMapImage(c);
}
const tick=()=>new Promise(r=>setTimeout(r,16));
function setupComposer(){
  composer=new EffectComposer(renderer);
  rp1=new RenderPass(scene,cam);rp2=new RenderPass(vmScene,vmCam);rp2.clear=false;rp2.clearDepth=true;
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.6,.45,.82);
  composer.addPass(rp1);composer.addPass(rp2);composer.addPass(bloom);composer.addPass(new OutputPass());
  grade=new ShaderPass(GRADE);composer.addPass(grade);
}
const GRADE={uniforms:{tDiffuse:{value:null},time:{value:0},high:{value:0},grain:{value:.035},vig:{value:.42}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float time,high,grain,vig;varying vec2 vUv;
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 hue(vec3 c,float a){const vec3 k=vec3(.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca);}
  void main(){
    vec2 uv=vUv;float H=high;float w=smoothstep(.45,1.15,H);float ck=smoothstep(1.0,1.3,H);
    uv+=vec2(sin(uv.y*9.+time*1.3),cos(uv.x*7.+time*1.1))*.0035*w;
    vec2 d=uv-.5;float ca=.0009+.0065*w;
    vec3 c=vec3(texture2D(tDiffuse,uv+d*ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d*ca).b);
    if(ck>0.){vec2 o=vec2(.014*sin(time*.8),.007*cos(time*.6))*ck;c=mix(c,texture2D(tDiffuse,uv+o).rgb,.4*ck);}
    float l=dot(c,vec3(.299,.587,.114));
    c=mix(vec3(l),c,1.12+.6*w);
    c*=mix(vec3(.94,1.0,1.05),vec3(1.06,1.0,.92),smoothstep(.15,.75,l));
    c=hue(c,sin(time*.3)*.45*w);
    c=mix(c,c*vec3(.86,1.14,.82),.3*smoothstep(.15,.6,H));
    float v=smoothstep(.9,.3,length(d)*(1.+.3*w));c*=mix(1.-vig,1.,v);
    c+=(hs(vUv*vec2(1733.,977.)+fract(time*7.)*61.)-.5)*grain;
    gl_FragColor=vec4(c,1.);}`};
function applyQuality(){
  const q=settings.quality;const dpr=Math.min(devicePixelRatio||1,2);
  renderer.setPixelRatio(q==='low'?Math.min(1,dpr)*.8:q==='medium'?Math.min(dpr,1.25):Math.min(dpr,1.75));
  setShadows(q);renderer.shadowMap.enabled=q!=='low';scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
  bloom.enabled=q!=='low';cam.far=q==='low'?240:q==='medium'?380:620;cam.updateProjectionMatrix();onResize();
}
function onResize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();vmResize();composer?.setSize(innerWidth,innerHeight);bloom?.resolution.set(innerWidth/2,innerHeight/2)}

// ---------- grow pots ----------
const pots=[];let potMat;
function makePlant(strain){
  const g=new THREE.Group();const col=STRAINS[strain].col;
  const leafM=new THREE.MeshStandardMaterial({color:'#ffffff',map:plantLeafTex(),alphaTest:.45,roughness:.75,side:THREE.DoubleSide});const budM=new THREE.MeshStandardMaterial({color:col,roughness:.6,emissive:col,emissiveIntensity:.05});
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.02,.03,1,6),new THREE.MeshStandardMaterial({color:'#557a2e',roughness:.8}));stem.position.y=.5;g.add(stem);
  const lv=new THREE.Mesh(weedLeafGeo(),leafM);lv.scale.set(.85,.8,.85);g.add(lv);
  const buds=new THREE.Group();const bg=new THREE.IcosahedronGeometry(.07,1);for(let i=0;i<9;i++){const b=new THREE.Mesh(bg,budM);const a=i*1.9,r=i===0?0:.12+Math.random()*.08;b.position.set(Math.cos(a)*r,.55+i*.05+(i===0?.4:0),Math.sin(a)*r);b.scale.set(1,1.5,1);buds.add(b)}g.add(buds);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  return {g,leafM,budM,buds};
}
function buildPots(){
  for(const p of pots){scene.remove(p.mesh);if(p.plant)scene.remove(p.plant.g)}pots.length=0;
  if(!W.safe)return;const g=S.g;const n=g?g.potsOwned:2;
  W.safe.potSlots.forEach(([x,z],i)=>{if(i>=n)return;const m=new THREE.Mesh(P.pot(),MAT.vc);m.position.set(x,.16,z);m.castShadow=true;scene.add(m);pots.push({i,x,z,mesh:m,plant:null,strain:null})});
  updatePots(true);
}
function updatePots(force){
  const g=S.g;if(!g)return;
  for(const p of pots){const ps=g.pots[p.i];
    if(ps.s!==p.strain){if(p.plant){scene.remove(p.plant.g)}p.plant=null;p.strain=ps.s;if(ps.s){p.plant=makePlant(ps.s);p.plant.g.position.set(p.x,.62,p.z);p.plant.g.rotation.y=p.i;scene.add(p.plant.g)}}
    if(p.plant){const k=E.potProgress(ps),st=E.potState(ps);const s=.12+.88*k;p.plant.g.scale.set(s*.9,s*1.05,s*.9);p.plant.buds.visible=k>.55;p.plant.buds.scale.setScalar(clamp((k-.55)/.45,.2,1));
      p.plant.leafM.color.set(st==='dry'?'#c9b060':'#ffffff');p.plant.budM.emissiveIntensity=st==='ready'?.35+Math.sin(S.rt*3)*.15:.05}}
}

// ---------- interactables ----------
function inter(x,y,z,r,label,act,sub){const i={x,y,z,r,label,act,sub};S.inter.push(i);return i}
function registerInteractables(){
  S.inter.length=0;
  for(const d of W.doors)inter(d.x,1.1,d.z,.9,()=>d.open?'Close door':'Open door',()=>toggleDoor(d));
  const s=W.safe;if(s){
    s.potSlots.forEach(([x,z],i)=>inter(x,.9,z,.55,()=>potLabel(i),()=>potAct(i),()=>potSub(i)));
    inter(s.mix[0],1.05,s.mix[1],.9,()=>'Use mixing station',()=>U.openMix());
    inter(s.press[0],1.05,s.press[1],.8,()=>'Use cart press',()=>U.openPress());
    inter(s.stash[0],1.1,s.stash[1],.7,()=>'Open stash fridge',()=>U.openStash());
    inter(s.bed[0],.6,s.bed[1],1,()=>'Sleep / save',()=>U.openSleep());
    inter(s.radio[0],1,s.radio[1],.45,()=>'Listen to KHZE radio',()=>{sfx('ui');U.toast(`<b>KHZE:</b> ${esc(pick(['…this is June on KHZE. Militia says curfew is 10 PM sharp. Stay off the streets.','…reports of a big herd near County General. Avoid the hospital after dark.','…rumor has it frosty mixes stop the dead cold. Science!','…Rocco’s still trading out of the garage. Tell him June sent you.','…the evac flights are real, folks. Expensive, but real.','…heard Gus is looking for something spicy. You know who you are.']))}`,'msg')});
    inter(s.tv[0],1,s.tv[1],.6,()=>'Watch TV',()=>{sfx('ui');U.toast(`<b>Channel 4:</b> ${esc(pick(['QUARANTINE DAY '+(39+E.dayOf(S.g.t))+'. The wall holds. Remain calm.','Emergency broadcast: report any bites to the militia immediately.','Weather: fog thickening overnight. Visibility near zero after sunset.','Static. Just static.']))}`,'msg')});
  }
  for(const l of W.loot)inter(l.x,l.y,l.z,l.r*.7,()=>l.day===E.dayOf(S.g.t)?'Searched (empty)':({dump:'Search dumpster',car:'Search car',can:'Search trash can',med:'Search medical bin'})[l.kind],()=>startSearch(l));
  for(const p of FL.patches)inter(p.x,.75,p.z,1.7,()=>p.day===E.dayOf(S.g.t)?'Picked clean (grows back tomorrow)':'Pick wild weed',()=>pickWild(p),()=>p.day===E.dayOf(S.g.t)?'':'Free buds. Regrows every morning.');
  if(W.helipad)inter(W.helipad[0],1.2,W.helipad[1],5,()=>evacState===2?'Board the chopper':null,()=>{if(evacState===2)win()});
}
function pickWild(p){const g=S.g,day=E.dayOf(g.t);if(p.day===day){U.toast('Already picked. It grows back overnight.');return}
  const k=chance(.75)?'fog':'static',n=ri(1,3);E.give({id:'bud',strain:k,fx:[STRAINS[k].fx],q:0},n);pickPatch(p,day);sfx('harvest');BUS.noise(p.x,p.z,6);
  U.toast(`Picked ${n} wild ${esc(STRAINS[k].n)} bud${n>1?'s':''} · quality <b>Dirt</b>`,'good');E.gainXP(1);U.hype('FREE WEED','#7fdc4a')}
function toggleDoor(d){d.open=!d.open;setColOn(d.col,!d.open);NAV.fx=-1;sfx('door')}
function potLabel(i){const g=S.g;if(i>=g.potsOwned)return null;const p=g.pots[i],st=E.potState(p);
  if(st==='empty')return Object.keys(STRAINS).some(k=>E.count(g.inv,E.hasId('seed_'+k)))?'Plant a seed':'Empty pot (no seeds in bag)';
  if(st==='ready')return `Harvest ${STRAINS[p.s].n}`;if(st==='dry')return 'Water the plant';
  if(!p.fert&&E.count(g.inv,E.hasId('fert')))return 'Add fertilizer';return `Water ${STRAINS[p.s].n}`}
function potSub(i){const g=S.g;if(i>=g.potsOwned)return '';const p=g.pots[i];if(!p.s)return '';const st=E.potState(p);const k=E.potProgress(p);const left=Math.max(0,STRAINS[p.s].grow-p.grown);
  return st==='ready'?'Ready!':`${Math.round(k*100)}% · ~${Math.ceil(left/60)}h left · ${st==='dry'?'DRY, not growing':`water lasts ${Math.max(0,Math.round((p.dryAt-g.t)/60*10)/10)}h`}${p.fert?' · fertilized':''}`}
function potAct(i){const g=S.g;if(i>=g.potsOwned)return;const p=g.pots[i],st=E.potState(p);
  if(st==='empty'){if(!Object.keys(STRAINS).some(k=>E.count(g.inv,E.hasId('seed_'+k)))){U.toast('No seeds. Grab some from the stash or buy them at Rocco’s.','bad');return}U.openSeeds(i);return}
  if(st==='ready'){const nm=STRAINS[p.s].n;const r=E.harvest(i);sfx('harvest');U.toast(`Harvested ${r.n} ${esc(nm)} buds · quality <b>${['Dirt','Mid','Fire','Exotic'][r.q]}</b>`,'good');E.gainXP(4);updatePots();save();return}
  if(st!=='dry'&&!p.fert&&E.count(g.inv,E.hasId('fert'))){E.fertilize(i);sfx('plant');U.toast('Fertilized. +1 quality at harvest.','good');return}
  E.water(i);sfx('water');U.toast('Watered.','good');updatePots();
}
function plantSeed(i,k){if(E.plant(i,k)){sfx('plant');U.toast(`Planted ${STRAINS[k].n}. Keep it watered.`,'good');updatePots();save()}}
// loot
const LOOT={
  dump:()=>[[.5,'cash',ri(4,26)],[.35,'cart',ri(1,3)],[.3,pick(['ing_lemon','ing_coldbrew','ing_honey','ing_gum']),ri(1,2)],[.2,'burrito',1],[.15,'bandage',1],[.1,'shell',1],[.06,'seed_static',1]],
  car:()=>[[.6,'cash',ri(10,55)],[.25,'ammo',ri(3,8)],[.25,'energy',1],[.2,'bandage',1],[.12,'ing_menthol',2],[.05,'pistol',1]],
  can:()=>[[.4,'cash',ri(2,9)],[.3,'cart',1],[.2,'ing_gum',1],[.15,'ing_lemon',1]],
  med:()=>[[.7,'bandage',ri(1,2)],[.3,'medkit',1],[.25,'ing_syrup',ri(1,3)],[.2,'ammo',ri(4,10)],[.12,'ing_acid',1]],
};
function startSearch(l){const g=S.g;if(l.day===E.dayOf(g.t)){U.toast('Already picked clean. Try again tomorrow.');return}search={l,t:0,x:PL.x,z:PL.z};sfx('search');BUS.noise(l.x,l.z,10)}
function updateSearch(dt){if(!search){U.progress(null);return}search.t+=dt;U.progress(search.t/1.4);
  if(Math.hypot(PL.x-search.x,PL.z-search.z)>1||S.ui||PL.dead){search=null;U.progress(null);return}
  if(search.t>=1.4){const l=search.l,g=S.g;l.day=E.dayOf(g.t);search=null;U.progress(null);const got=[];
    for(const [p,id,n] of LOOT[l.kind]())if(Math.random()<p){if(id==='cash'){g.cash+=n;got.push(money(n))}else if(id==='pistol'&&E.count(g.inv,E.hasId('pistol'))+E.count(g.stash,E.hasId('pistol'))){}else{E.give({id},n);got.push(`${n>1?n+'× ':''}${IT[id].n}`)}}
    if(got.length){sfx('buy');U.toast('Found: '+got.join(', '),'good')}else{sfx('bad');U.toast('Nothing useful.')}}}

// ---------- chopper (evac finale) ----------
function buildChopper(){
  const g=new THREE.Group();const body=new THREE.MeshStandardMaterial({color:'#3d4429',roughness:.6,metalness:.3});const glass=new THREE.MeshStandardMaterial({color:'#1a2a30',roughness:.1,metalness:.6});
  const b=(w,h,d,m,x,y,z)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=true;g.add(q);return q};
  b(2.4,2,5,body,0,1.6,0);b(2.2,1.4,1.4,glass,0,1.8,2.9);b(.5,.6,6,body,0,2.1,-5);b(.1,1.6,1,body,0,2.8,-7.8);
  b(.15,.15,5,body,-1.1,.15,0);b(.15,.15,5,body,1.1,.15,0);b(.1,.6,.1,body,-1.1,.45,1.5);b(.1,.6,.1,body,1.1,.45,1.5);b(.1,.6,.1,body,-1.1,.45,-1.5);b(.1,.6,.1,body,1.1,.45,-1.5);
  const rotor=new THREE.Group();rotor.position.set(0,2.85,0);const rm=new THREE.MeshStandardMaterial({color:'#111'});for(let i=0;i<2;i++){const r=new THREE.Mesh(new THREE.BoxGeometry(12,.05,.35),rm);r.rotation.y=i*Math.PI/2;rotor.add(r)}g.add(rotor);
  const beam=new THREE.Mesh(new THREE.ConeGeometry(5,30,20,1,true),new THREE.MeshBasicMaterial({color:'#fff6d0',transparent:true,opacity:.08,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.set(0,-14,1);g.add(beam);
  g.visible=false;scene.add(g);chopper={g,rotor,beam,y:80};
}
function updateEvac(dt){
  const g=S.g;if(!g.ticket||!W.helipad||evacState===3)return;const day=E.dayOf(g.t),h=E.hourOf(g.t),m=g.t%60;
  if(day>g.evacDay&&evacState<2){g.evacDay=day}
  const [hx,hz]=W.helipad;
  if(day===g.evacDay&&(h>21||(h===21&&m>=30))&&evacState===0){evacState=1;U.big('THE CHOPPER IS COMING','Get to the militia helipad by 10 PM');sfx('siren');chopper.g.visible=true;chopper.y=90;
    BUS.horde(hx,hz,12+g.rep*2)}
  if(evacState>=1){chopper.rotor.rotation.y+=dt*30;chopper.beam.visible=SKY.dark>.3;
chopper.y=lerp(chopper.y,evacState===1?(h>=22?0:30):0,dt*.35);chopper.g.position.set(hx,chopper.y,hz);chopper.g.rotation.y+=dt*(chopper.y>2?.2:0);
    if(Math.hypot(PL.x-hx,PL.z-hz)<90&&Math.random()<dt*2)sfx('heli',clamp(1-Math.hypot(PL.x-hx,PL.z-hz)/90,0,1)*.8);
    if(evacState===1&&h>=22&&chopper.y<1){evacState=2;U.toast('The chopper is down! Get on board!','good')}
    if(evacState===2&&(h>=23&&m>=30||h<20)){evacState=0;chopper.g.visible=false;g.evacDay=day+1;E.pushMsg('rocco',`You missed the chopper. I called in a favor: one more pickup, 10 PM day ${g.evacDay}. Don’t blow it.`);U.toast('The chopper left without you.','bad')}}
}
function win(){evacState=3;S.mode='win';document.exitPointerLock?.();sfx('level');save();U.winScreen()}

// ---------- effects ----------
const FXL=[];let bloodTex,sparkTex;
function fxSprite(tex,color,size,x,y,z,vx=0,vy=0,vz=0,life=.5,grav=0){const m=new THREE.SpriteMaterial({map:tex,color,transparent:true,depthWrite:false,blending:color==='#ffd28a'?THREE.AdditiveBlending:THREE.NormalBlending});const s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);FXL.push({o:s,vx,vy,vz,life,t:0,grav,size});}
function updateFx(dt){for(let i=FXL.length-1;i>=0;i--){const f=FXL[i];f.t+=dt;const k=f.t/f.life;if(f.line){f.o.material.opacity=.7*(1-k)}else{f.vy-=f.grav*dt;f.o.position.x+=f.vx*dt;f.o.position.y=Math.max(.02,f.o.position.y+f.vy*dt);f.o.position.z+=f.vz*dt;f.o.material.opacity=1-k}
  if(k>=1){scene.remove(f.o);f.o.material.dispose();if(f.line)f.o.geometry.dispose();FXL.splice(i,1)}}}
function wireBus(){
  bloodTex=TX.radial('rgba(120,0,0,1)','rgba(60,0,0,0)');sparkTex=TX.radial('rgba(255,240,200,1)','rgba(255,160,60,0)');
  E.HOOK.note=(t,k)=>U.toast(esc(t),k==='bad'?'bad':'');E.HOOK.big=(a,b)=>U.big(a,b);E.HOOK.sfx=n=>sfx(n);
  E.HOOK.msg=m=>{if(S.mode!=='play')return;sfx('phone');U.toast(`<b>${esc(m.from==='rocco'?'Rocco':CUST[m.from]?.n||m.from)}:</b> ${esc(m.text.length>90?m.text.slice(0,88)+'…':m.text)}`,'msg');U.renderPhone()};
  E.HOOK.rep=r=>{U.big('RANK UP',REP[r].n);sfx('level')};
  BUS.toast=(t,k)=>U.toast(t,k);BUS.big=(a,b)=>U.big(a,b);BUS.hurt=(d,x,z)=>hurtPlayer(d,x,z);BUS.hitmark=(k,h)=>U.hitmark(k,h);
  BUS.kill=(a,src)=>{if(a.kind==='zombie'){S.g.stats.kills++;E.gainXP(1.5);killT=killT.filter(t=>S.rt-t<3.2);killT.push(S.rt);const n=killT.length;if(n>=2){U.hype(n===2?'DOUBLE TAP':n===3?'TRIPLE SMOKE':n===4?'HAZE RAMPAGE':`UNSTOPPABLE x${n}`,n>=4?'#ff5ab4':n===3?'#c86bff':'#9dff5c');if(n>=3)sfx('level')}}};
  BUS.hype=(t,c)=>U.hype(t,c);
  BUS.pickup=d=>{const g=S.g;if(d.cash){g.cash+=d.cash;sfx('cash');U.toast(`Picked up ${money(d.cash)}`,'good')}else{E.give(d.it,d.n);sfx('zip');U.toast(`Picked up ${d.n>1?d.n+'× ':''}${esc(E.itemName(d.it))}`,'good')}};
  BUS.blood=(x,y,z,head)=>{for(let i=0;i<(head?9:5);i++)fxSprite(bloodTex,'#ffffff',rr(.15,.32),x+rr(-.15,.15),y+rr(-.2,.2),z+rr(-.15,.15),rr(-1.5,1.5),rr(.5,3),rr(-1.5,1.5),.7,9)};
  BUS.spark=(x,y,z)=>{for(let i=0;i<4;i++)fxSprite(sparkTex,'#ffd28a',rr(.1,.25),x,y,z,rr(-2,2),rr(0,3),rr(-2,2),.25,10)};
  BUS.tracer=(x0,y0,z0,x1,y1,z1)=>{const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1)]);const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:'#ffe0a0',transparent:true,opacity:.7}));scene.add(l);FXL.push({o:l,line:true,life:.08,t:0})};
  BUS.flash3=a=>{fxSprite(sparkTex,'#ffd28a',.8,a.x+Math.sin(a.ry)*.7,1.35,a.z+Math.cos(a.ry)*.7,0,0,0,.06,0)};
  BUS.flash=it=>{const c=new THREE.Color(FX[it.fx[0]].c);U.tint(`rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},.55)`,.5)};
  BUS.snatch=()=>{};
  BUS.die=()=>die();BUS.bust=(a,narc)=>bust(narc);
  BUS.horde=(x,z,n)=>horde(x,z,n);
}
function horde(x,z,n){spawnHorde(x,z,n)}

// ---------- death / bust / sleep ----------
function loseProduct(){const g=S.g;let n=0;for(let i=0;i<g.inv.length;i++){const s=g.inv[i];if(s&&E.isProduct(s)){n+=s.n;g.inv[i]=null}}return n}
function die(){
  S.mode='dead';document.exitPointerLock?.();sfx('kill');S.g.streak=0;
  setTimeout(()=>{const g=S.g;const n=loseProduct();const lostCash=Math.round(g.cash*.2);g.cash-=lostCash;U.deadScreen(`${n?n+' product, ':''}${money(lostCash)} cash`)},1400);
}
function respawn(){const g=S.g;g.hp=60;PL.dead=false;g.t+=180;clearDynamic();const [x,z]=W.safe.bed;spawnAt(x-1.2,z,Math.PI/2);S.mode='play';U.hideScreens();relock();save()}
function fade(on){$('#fade').style.opacity=on?1:0}
function bust(narc){
  if(fadeBusy)return;fadeBusy=true;const g=S.g;sfx('bust');g.streak=0;U.big('BUSTED',narc?'That was an undercover narc.':'Caught by the militia.');
  fade(true);
  setTimeout(()=>{const n=loseProduct();const fine=Math.min(g.cash,Math.round(150+g.cash*.15));g.cash-=fine;g.heat=0;g.stats.busts++;g.t+=120;
    clearDynamic();const [mx,mz]=W.militia||[0,0];spawnAt(mx,mz+12,Math.PI);
    U.toast(`Released after questioning. Confiscated ${n} product and fined ${money(fine)}.`,'bad');fade(false);fadeBusy=false;save()},1600);
}
function sleep(what){
  const g=S.g;fade(true);S.sleeping=true;
  setTimeout(()=>{let dm=what==='morning'?((7*60-(g.t%1440)+1440)%1440||1440):what;const t0=g.t;
    while(dm>0){const s=Math.min(10,dm);g.t+=s;E.tickPots(s);dm-=s;if(g.t%30<10)E.tickOrders()}
    g.hp=what==='morning'?100:Math.min(100,g.hp+15);PL.stam=100;checkTimeEvents(true);clearDynamic();updatePots();
    fade(false);S.sleeping=false;U.toast(what==='morning'?'You slept through the night.':'You took a nap.','good');save()},900);
}

// ---------- runner ----------
function sendRunner(o){
  const g=S.g;const pool=[...g.inv.map((s,i)=>[s,g.inv,i]),...g.stash.map((s,i)=>[s,g.stash,i])].filter(([s])=>s&&s.id==='vape'&&s.n>=o.qty);
  if(!pool.length){U.toast(`The runner needs ${o.qty} matching carts in your bag or stash.`,'bad');return}
  pool.sort((a,b)=>E.matchScore(o.cid,b[0].fx)-E.matchScore(o.cid,a[0].fx)||E.productValue(b[0])-E.productValue(a[0]));
  const [s,arr]=pool[0];const it=Object.assign({},s,{fx:[...s.fx]});E.take(arr,x=>x===s,o.qty);
  o.runner=true;o.runIt=it;o.runAt=g.t+ri(35,70);o.due=Math.max(o.due,o.runAt+5);sfx('ui');U.toast('Runner is on the way.','good');U.renderPhone()}
function tickRunner(){const g=S.g;for(const o of g.orders)if(o.status==='active'&&o.runner&&g.t>=o.runAt){const m=E.matchScore(o.cid,o.runIt.fx);const price=Math.round(E.willing(o.cid,o.runIt,o.qty)*.8);E.dealDone(o,o.runIt,o.qty,price,m*.8);U.toast(`Runner delivered to ${esc(CUST[o.cid].n)}: +${money(price)} (after his cut)`,'good');sfx('cash');for(const a of [...S.actors])if(a.oid===o.id){a.oid=null;a.role=null;a.st='pick'}}}

// ---------- time events ----------
function checkTimeEvents(silent){
  const g=S.g;const day=E.dayOf(g.t),h=E.hourOf(g.t);
  if(day!==lastDay){regrow(day);if(lastDay&&!silent)U.big(`DAY ${day}`,`Quarantine day ${39+day}`);if(lastDay){g.stats.days=day;for(const [id,cs] of Object.entries(g.cust)){if(!g.orders.some(o=>o.cid===id&&(o.status==='active'||o.status==='pending')))cs.look=randomLook()}
      if(day>1&&!silent)E.pushMsg('rocco',pick(['New day. Your regulars changed clothes, so check the texts for what they’re wearing.','Morning. Water your plants. Sell your stuff. Don’t die.','Heard the militia doubled patrols. Keep your heat down.']))}lastDay=day}
  if(h!==lastHour){if(lastHour>=0&&!silent){if(h===22){U.big('CURFEW','Militia patrols are out. Customers pay 30% more.');sfx('siren')}if(h===5)U.toast('Curfew lifted.','good');if(h===20)U.toast('Getting dark. The dead are more active at night.','bad')}lastHour=h}
}

// ---------- save / load ----------
function save(){if(!S.g||S.mode==='title')return;try{localStorage.setItem(SAVE,JSON.stringify({v:1,g:S.g,p:{x:PL.x,z:PL.z,yaw:PL.yaw},door:W.safe?.door?.open||false}))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(SAVE));if(!d||!d.g)return false;const fresh=E.newGameData();S.g=Object.assign(fresh,d.g);S.g.stats=Object.assign(fresh.stats,d.g.stats);
  for(const o of S.g.orders)o.spawned=false;spawnAt(d.p.x,d.p.z,d.p.yaw);if(W.safe?.door&&d.door!==W.safe.door.open)toggleDoor(W.safe.door);return true}catch(e){console.warn(e);return false}}
function startPlay(){S.mode='play';S.paused=false;U.hideScreens();$('#hud').classList.remove('hide');lastDay=E.dayOf(S.g.t);lastHour=E.hourOf(S.g.t);clearDynamic();buildPots();regrow(-1);audioInit();setVol();musicInit();relock();if(isTouch)$('#touch').classList.remove('hide')}
const API={
  relock:()=>relock(),save:()=>save(),potsChanged:()=>buildPots(),plant:(i,k)=>plantSeed(i,k),sleep:w=>sleep(w),sendRunner:o=>sendRunner(o),
  cont:()=>{if(load())startPlay()},
  newGame:()=>{E.newGameData();const [x,z]=W.safe.spawn;spawnAt(x,z,-Math.PI/2);evacState=0;if(W.safe.door.open)toggleDoor(W.safe.door);startPlay();U.big('HAZE COUNTY','Quarantine day 40. Press P to check your phone.');save()},
  settings:()=>settings,setQuality:q=>{settings.quality=q;saveSet();applyQuality()},setSens:v=>{settings.sens=v;PL.sens=v;saveSet()},setVol:v=>{settings.vol=v;AU.vol=v;setVol();saveSet()},setInv:v=>{settings.inv=v;saveSet()},
  hasSave:()=>!!localStorage.getItem(SAVE),resume:()=>{S.paused=false;U.hideScreens();relock()},toTitle:()=>{S.mode='title';S.paused=false;$('#hud').classList.add('hide');$('#touch').classList.add('hide');if(S.phone)U.closePhone();U.closePanel();U.titleMenu(!!localStorage.getItem(SAVE))},
  respawn:()=>respawn(),keepPlaying:()=>{S.mode='play';evacState=0;S.g.ticket=false;chopper.g.visible=false;U.hideScreens();relock()},
};
function saveSet(){localStorage.setItem(SET,JSON.stringify(settings))}

// ---------- input ----------
const locked=()=>document.pointerLockElement===renderer.domElement||isTouch;
function relock(){if(isTouch||S.mode!=='play'||S.ui||S.phone||S.paused)return;try{const p=renderer.domElement.requestPointerLock({unadjustedMovement:false});p?.catch?.(()=>$('#clickto').classList.remove('hide'))}catch(e){$('#clickto').classList.remove('hide')}}
function setupInput(){
  PL.sens=settings.sens;AU.vol=settings.vol;
  addEventListener('keydown',e=>{
    if(e.code==='Tab')e.preventDefault();
    if(S.mode!=='play')return;KEYS[e.code]=true;
    if(e.repeat)return;
    if(e.code==='Escape'){if(S.ui){U.closePanel();return}if(S.phone){U.closePhone();return}}
    if(S.ui){if(e.code==='KeyE'||e.code==='KeyI'&&S.ui==='bag'||e.code==='KeyM'&&S.ui==='map')U.closePanel();return}
    if(e.code==='KeyP'||e.code==='Tab'){U.togglePhone();return}
    if(S.phone)return;
    if(S.paused)return;
    if(e.code==='KeyE')interact();
    if(e.code==='KeyF')setFlashlight(!PL.light);
    if(e.code==='KeyI')U.openBag();
    if(e.code==='KeyM')U.openBigMap();
    if(e.code.startsWith('Digit')){const n=+e.code.slice(5);if(n>=1&&n<=8){S.g.hot=n-1;sfx('ui')}}
    if(e.code==='KeyQ')quick('vape');if(e.code==='KeyG')quick('grenade');
  });
  addEventListener('keyup',e=>{KEYS[e.code]=false});
  addEventListener('blur',()=>{for(const k in KEYS)KEYS[k]=false;MOUSE.l=false});
  addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){MOUSE.dx+=e.movementX;MOUSE.dy+=e.movementY*(settings.inv?-1:1)}});
  renderer.domElement.addEventListener('mousedown',e=>{if(S.mode!=='play'||isTouch)return;if(!locked()){$('#clickto').classList.add('hide');relock();return}if(e.button===0)MOUSE.l=true;if(e.button===2)PL.zoom=true});
  addEventListener('mouseup',e=>{if(e.button===0)MOUSE.l=false;if(e.button===2)PL.zoom=false});
  addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('wheel',e=>{if(S.mode!=='play'||S.ui||S.phone||!locked())return;const g=S.g;g.hot=(g.hot+(e.deltaY>0?1:-1)+8)%8;sfx('ui')},{passive:true});
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement){$('#clickto').classList.add('hide');return}MOUSE.l=false;PL.zoom=false;
    if(S.mode==='play'&&!S.ui&&!S.phone&&!S.paused&&!S.sleeping&&!isTouch)U.pauseMenu()});
  $('#clickto').addEventListener('click',()=>relock());
  $('#hotbar').addEventListener('click',e=>{const sl=e.target.closest('.slot');if(!sl)return;const i=[...sl.parentNode.children].indexOf(sl);if(i>=0){S.g.hot=i;sfx('ui')}});
}
function quick(kind){const g=S.g;const i=g.inv.findIndex((s,i)=>s&&s.id===kind);if(i<0){U.toast(kind==='vape'?'No carts in your bag.':'No haze grenades. Make them at the cart press.','bad');return}
  if(i<8){g.hot=i}else{const t=g.inv[g.hot];g.inv[g.hot]=g.inv[i];g.inv[i]=t}PL.cd=0;primary()}
function interact(){
  const L=S.look;if(!L)return;
  if(L.type==='actor'){const a=L.a;if(L.d>3.2||!a.alive)return;
    if(a.kind==='shop'){U.openShop(a.shop,a);return}
    if(a.oid&&a.role){const o=S.g.orders.find(o=>o.id===a.oid);if(o&&o.status==='active'){U.openDeal(a,o);return}}
    if(a.kind==='civ'||a.kind==='camp'){U.openTalk(a);return}
    return}
  if(L.type==='inter'){const l=L.i.label();if(!l)return;L.i.act()}
}

// ---------- touch ----------
function setupTouch(){
  document.body.classList.add('touch');const t=$('#touch');S.touch={mx:0,mz:0,sprint:false,crouch:false,jump:false};
  t.innerHTML=`<div class="look" id="tlook"></div><div class="stick" id="tstick"><i></i></div>`+[['atk','HIT',null,'right:26px;bottom:110px;width:84px;height:84px'],['use','E',null,'right:122px;bottom:60px'],['jump','JUMP',null,'right:30px;bottom:210px'],['run','RUN',null,'left:34px;bottom:40px'],['crouch','CROUCH',null,'left:110px;bottom:30px'],['phone','PHONE',null,'right:16px;top:180px'],['map','MAP',null,'right:84px;top:180px'],['bag','BAG',null,'right:16px;top:252px'],['light','LIGHT',null,'right:16px;top:324px'],['vape','VAPE',null,'right:122px;bottom:150px']].map(([k,l,_,st])=>`<button class="tb" data-k="${k}" style="${st}">${l}</button>`).join('');
  const stick=$('#tstick'),knob=stick.querySelector('i');let sid=null,sx=0,sy=0;
  stick.addEventListener('touchstart',e=>{const q=e.changedTouches[0];sid=q.identifier;const r=stick.getBoundingClientRect();sx=r.left+r.width/2;sy=r.top+r.height/2;e.preventDefault()},{passive:false});
  addEventListener('touchmove',e=>{for(const q of e.changedTouches){if(q.identifier===sid){let dx=q.clientX-sx,dy=q.clientY-sy;const l=Math.hypot(dx,dy),m=55;if(l>m){dx*=m/l;dy*=m/l}knob.style.transform=`translate(${dx}px,${dy}px)`;S.touch.mx=dx/m;S.touch.mz=dy/m}
    if(q.identifier===lid){MOUSE.dx+=(q.clientX-lx)*2.2;MOUSE.dy+=(q.clientY-ly)*2.2;lx=q.clientX;ly=q.clientY}}},{passive:false});
  const end=e=>{for(const q of e.changedTouches){if(q.identifier===sid){sid=null;knob.style.transform='';S.touch.mx=S.touch.mz=0}if(q.identifier===lid)lid=null}};addEventListener('touchend',end);addEventListener('touchcancel',end);
  let lid=null,lx=0,ly=0;$('#tlook').addEventListener('touchstart',e=>{const q=e.changedTouches[0];lid=q.identifier;lx=q.clientX;ly=q.clientY;e.preventDefault()},{passive:false});
  t.querySelectorAll('.tb').forEach(b=>{const k=b.dataset.k;
    b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();if(S.mode!=='play')return;
      if(k==='atk')MOUSE.l=true;if(k==='use')interact();if(k==='jump')S.touch.jump=true;if(k==='run'){S.touch.sprint=!S.touch.sprint;b.classList.toggle('on',S.touch.sprint)}if(k==='crouch'){S.touch.crouch=!S.touch.crouch;b.classList.toggle('on',S.touch.crouch)}
      if(k==='phone')U.togglePhone();if(k==='map'){if(S.ui==='map')U.closePanel();else U.openBigMap()}if(k==='bag')U.openBag();if(k==='light')setFlashlight(!PL.light);if(k==='vape')quick('vape')},{passive:false});
    b.addEventListener('touchend',e=>{e.preventDefault();if(k==='atk')MOUSE.l=false},{passive:false})});
  $('#hotbar').style.pointerEvents='auto';
}

// ---------- look ray ----------
const _o=new THREE.Vector3(),_dir=new THREE.Vector3(),_v=new THREE.Vector3();
function updateLook(){
  if(S.mode!=='play'||PL.dead){S.look=null;return}
  cam.getWorldPosition(_o);cam.getWorldDirection(_dir);
  const wall=rayWorld(_o.x,_o.y,_o.z,_dir.x,_dir.y,_dir.z,16);
  const ha=pickActor(_o.x,_o.y,_o.z,_dir.x,_dir.y,_dir.z,Math.min(16,wall));
  let best=null,bt=3;
  for(const i of S.inter){_v.set(i.x-_o.x,i.y-_o.y,i.z-_o.z);const t=_v.dot(_dir);if(t<.2||t>bt)continue;_v.addScaledVector(_dir,-t);if(_v.length()>i.r)continue;if(wall<t-.8)continue;if(!i.label())continue;best=i;bt=t}
  if(best&&(!ha||ha.d>bt||ha.d>3.2&&bt<3))S.look={type:'inter',i:best,d:bt};else if(ha)S.look={type:'actor',a:ha.a,d:ha.d};else S.look=null;
}

// ---------- frame ----------
let titleA=0;
function frame(){
  const now=performance.now();const dt=Math.min((now-lastT)/1000,.05);lastT=now;S.rt+=dt;
  if(S.mode==='title'){titleA+=dt*.04;cam.position.set(Math.cos(titleA)*92,46,Math.sin(titleA)*92);cam.lookAt(0,0,0);const dark=updateSky(S.debug.titleT??1188,cam,renderer,S.rt);scene.fog.density*=.45;updateWorld(dt,dark,cam);updateFlair(dt,dark,S.rt);setMusic('title');vibe(dt,.32);render();return}
  const g=S.g;if(!g){render();return}
  const running=S.mode==='play'&&!S.paused&&!S.sleeping;
  if(running)for(let st=0;st<(S.debug.steps||1);st++){
    g.t+=dt;E.tickPots(dt);
    orderT-=dt;if(orderT<=0){orderT=1;E.tickOrders();tickRunner();checkTimeEvents();g.heat=Math.max(0,g.heat-(E.isCurfew(g.t)?.15:.45));if(S.phone)U.renderPhone()}
    potT-=dt;if(potT<=0){potT=.5;updatePots()}
    saveT+=dt;if(saveT>45){saveT=0;save()}
    updatePlayer(dt,locked());updateActors(dt);updateSearch(dt);updateEvac(dt);
    if(MOUSE.l&&held()&&(held().id==='vape'||held().id==='grenade'||IT[held().id]?.cat==='food'||IT[held().id]?.cat==='med'))MOUSE.l=false;
    // buff side effects
    if(hasBuff('paranoid')&&Math.random()<dt*.25)sfx(chance(.5)?'groan':'heart',.6,rr(-1,1));
    if(hasBuff('giggle')&&Math.random()<dt*.06)sfx('laugh');
  }else if(S.mode==='dead'){updatePlayer(dt,false)}
  updateLook();
  const boost=hasBuff('nightvision')?-.016*SKY.dark:0;
  const dark=updateSky(g.t,cam,renderer,S.rt,0,boost+(hasBuff('paranoid')?.006:0));
  if(hasBuff('nightvision'))renderer.toneMappingExposure*=1.8;
  scene.environmentIntensity=lerp(.55,.06,dark)*(PL.inside?.6:1);
  updateWorld(dt,dark,cam);updateFx(dt);updateFlair(dt,dark,S.rt);
  setMusic(S.mode!=='play'?'off':PL.high>=45?'high':PL.inside&&W.safe&&insideSafe(PL.x,PL.z)?'safe':'off');vibe(dt,PL.high/100);
  ambient(dark,PL.inside);
  if(S.mode==='play')U.updateHUD(dt,cam);
  render();
}
function vibe(dt,h){highS=lerp(highS,h,Math.min(1,dt*1.5));if(grade){const u=grade.uniforms;u.time.value=S.rt;u.high.value=highS;u.vig.value=.42+highS*.12}
  if(settings.quality==='low'){cssT-=dt;if(cssT<=0){cssT=.12;const w=clamp((highS-.45)/.7,0,1);renderer.domElement.style.filter=w>.01?`saturate(${1+w}) hue-rotate(${Math.sin(S.rt*.3)*w*40}deg) contrast(${1+w*.1})`:''}}else if(renderer.domElement.style.filter)renderer.domElement.style.filter=''}
function render(){if(settings.quality==='low'){renderer.autoClear=false;renderer.clear();renderer.render(scene,cam);if(S.mode!=='title'){renderer.clearDepth();renderer.render(vmScene,vmCam)}renderer.autoClear=true}else{rp2.enabled=S.mode!=='title';composer.render()}}

window.__hc={S,PL,E,W,API,save,MOUSE,KEYS,U,AC,renderer:()=>renderer};
boot().catch(e=>{console.error(e);$('#loadmsg').textContent='Error: '+e.message});
