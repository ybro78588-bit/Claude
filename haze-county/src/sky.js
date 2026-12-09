import * as THREE from 'three';
import {clamp,lerp} from './util.js';

export const SKY={dark:0,sunEl:0};
let mesh,mat,sun,moonL,hemi,scene;
const C=h=>new THREE.Color(h);
const PAL={
  day:{top:C('#3d74c9'),hor:C('#b9cfdf'),bot:C('#59604e'),fog:C('#a9bccb')},
  gold:{top:C('#45558a'),hor:C('#f0a060'),bot:C('#4a3a30'),fog:C('#c99a72')},
  dusk:{top:C('#1c2140'),hor:C('#7a4a5a'),bot:C('#1a1416'),fog:C('#4a3a44')},
  night:{top:C('#03060c'),hor:C('#0f1c16'),bot:C('#040504'),fog:C('#0c160f')},
};
export function makeSky(sc,quality){
  scene=sc;
  mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{top:{value:C('#000')},hor:{value:C('#000')},bot:{value:C('#000')},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:C('#fff')},moonDir:{value:new THREE.Vector3(0,1,0)},night:{value:0},time:{value:0},cloud:{value:C('#fff')}},
    vertexShader:`varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;gl_Position.z*=.99999;}`,
    fragmentShader:`uniform vec3 top,hor,bot,sunCol,cloud;uniform vec3 sunDir,moonDir;uniform float night,time;varying vec3 vDir;
    float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}
    void main(){vec3 d=normalize(vDir);float h=d.y;
      vec3 c=h>0.?mix(hor,top,pow(clamp(h,0.,1.),.5)):mix(hor,bot,clamp(-h*5.,0.,1.));
      float sd=max(dot(d,sunDir),0.);c+=sunCol*(smoothstep(.9992,.9996,sd)*4.+pow(sd,10.)*.28+pow(sd,90.)*.5);
      float md=max(dot(d,moonDir),0.);c+=vec3(.8,.85,.95)*smoothstep(.9993,.9996,md)*night*1.4+vec3(.2,.26,.34)*pow(md,30.)*.3*night;
      if(h>0.){vec3 q=floor(d*480.);float s=h3(q);c+=vec3(.9,.95,1.)*step(.9978,s)*night*(.55+.45*sin(time*3.+s*90.))*smoothstep(.02,.25,h);
        vec2 uv=d.xz/(h+.12)*1.4+vec2(time*.004,time*.002);float cl=smoothstep(.48,.78,fbm(uv));cl*=smoothstep(0.,.25,h);
        vec3 cc=mix(cloud,hor,.35)+sunCol*pow(sd,6.)*.4;c=mix(c,cc,cl*.85);}
      gl_FragColor=vec4(c,1.);}`});
  mesh=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),mat);mesh.frustumCulled=false;mesh.renderOrder=-1;sc.add(mesh);
  sun=new THREE.DirectionalLight('#fff',2);sun.castShadow=quality!=='low';
  const sz=quality==='high'?2048:1024;sun.shadow.mapSize.set(sz,sz);const s=sun.shadow.camera;s.left=-55;s.right=55;s.top=55;s.bottom=-55;s.near=1;s.far=260;
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;sc.add(sun);sc.add(sun.target);
  hemi=new THREE.HemisphereLight('#bcd7ff','#4a3a2a',1);sc.add(hemi);
  sc.fog=new THREE.FogExp2('#a9bccb',.006);
  return {sun,hemi};
}
export function mapShadow(on){const s=sun.shadow.camera;const r=on?130:55;s.left=-r;s.right=r;s.top=r;s.bottom=-r;s.far=on?420:260;s.updateProjectionMatrix()}
export function setShadows(q){sun.castShadow=q!=='low';const sz=q==='high'?2048:1024;if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}sun.shadow.mapSize.set(sz,sz)}
const _c=new THREE.Color(),_d=new THREE.Vector3();
function pal(el){
  // el: sun elevation -1..1
  const out={};
  for(const k of ['top','hor','bot','fog']){
    if(el>.25)out[k]=PAL.day[k].clone();
    else if(el>.04)out[k]=PAL.gold[k].clone().lerp(PAL.day[k],(el-.04)/.21);
    else if(el>-.08)out[k]=PAL.dusk[k].clone().lerp(PAL.gold[k],(el+.08)/.12);
    else out[k]=PAL.night[k].clone().lerp(PAL.dusk[k],clamp((el+.25)/.17,0,1));
  }
  return out;
}
export function updateSky(tMin,cam,renderer,rt,flash=0,hazeBoost=0){
  const h=((tMin%1440)+1440)%1440/60;
  const f=(h-6)/14;const th=Math.PI*f;
  const el=Math.sin(th);SKY.sunEl=el;
  _d.set(Math.cos(th),Math.max(-1,Math.sin(th))*.9,.42).normalize();
  const moon=new THREE.Vector3(-Math.cos(th+.4),.55+.3*Math.abs(Math.sin(th)),-.5).normalize();
  const dark=clamp((.1-el)/.2,0,1);SKY.dark=dark;
  const P=pal(el);
  mat.uniforms.top.value.copy(P.top);mat.uniforms.hor.value.copy(P.hor);mat.uniforms.bot.value.copy(P.bot);
  mat.uniforms.sunDir.value.copy(_d);mat.uniforms.moonDir.value.copy(moon);mat.uniforms.night.value=dark;mat.uniforms.time.value=rt;
  const sc=el>.25?C('#fff3e0'):C('#ff9a50').lerp(C('#fff3e0'),clamp(el/.25,0,1));
  mat.uniforms.sunCol.value.copy(sc).multiplyScalar(clamp(el*4+.2,0,1));
  mat.uniforms.cloud.value.copy(dark>.5?C('#1a2230'):el<.2?C('#e8b090'):C('#f4f6f8'));
  mesh.position.copy(cam.position);
  // lights
  const day=clamp(el*3.2+.15,0,1);
  if(el>-.05){sun.position.copy(_d).multiplyScalar(120);sun.color.copy(sc);sun.intensity=lerp(.05,3.1,day)}
  else{sun.position.copy(moon).multiplyScalar(120);sun.color.set('#8fa6d8');sun.intensity=.32}
  const tx=Math.round(cam.position.x/4)*4,tz=Math.round(cam.position.z/4)*4;
  sun.target.position.set(tx,0,tz);sun.position.add(sun.target.position);
  hemi.color.copy(P.top).lerp(C('#ffffff'),.45);hemi.groundColor.copy(P.bot);hemi.intensity=lerp(.42,1.15,day);
  scene.fog.color.copy(P.fog);
  scene.fog.density=lerp(.0048,.024,dark)+hazeBoost;
  if(flash>0){scene.fog.color.lerp(C('#dfe8ff'),flash);hemi.intensity+=flash*3}
  renderer.toneMappingExposure=lerp(1.0,1.45,dark);
  return dark;
}
