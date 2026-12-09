import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3();
export function M(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){_e.set(rx,ry,rz);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(sx,sy,sz);return new THREE.Matrix4().compose(_p,_q,_s)}

// Box whose UVs tile in world space: one texture repeat = su meters wide, sv meters tall.
export function uvBox(w,h,d,su=1,sv=1,ou=0,ov=0){
  const g=new THREE.BoxGeometry(w,h,d);const uv=g.attributes.uv;
  const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++){const [fw,fh]=dims[f];for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*fw/su+ou,uv.getY(k)*fh/sv+ov)}}
  return g;
}
export function uvPlane(w,h,su=1,sv=1){const g=new THREE.PlaneGeometry(w,h);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/su,uv.getY(i)*h/sv);return g}
export function colorize(g,hex){const n=g.attributes.position.count,c=new THREE.Color(hex),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function norm(g){g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g}
// Merge [geometry, color, matrix] parts into one vertex-colored geometry.
export function mergeC(parts){
  const gs=parts.map(([g,hex,m])=>{let gg=norm(g.clone());if(m)gg.applyMatrix4(m);return colorize(gg,hex)});
  const out=mergeGeometries(gs);out.computeBoundingSphere();return out;
}
// Gable roof: ridge along X. returns {roof, gables}
export function gableRoof(w,d,rise,oh=.4){
  const hw=w/2+oh,hd=d/2+oh;const pos=[],uv=[];
  const L=Math.hypot(hd,rise);
  const quad=(a,b,c,dd,u0,v0,u1,v1)=>{pos.push(...a,...b,...c,...a,...c,...dd);uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1)};
  quad([-hw,0,hd],[hw,0,hd],[hw,rise,0],[-hw,rise,0],0,0,(2*hw)/3,L/3);
  quad([hw,0,-hd],[-hw,0,-hd],[-hw,rise,0],[hw,rise,0],0,0,(2*hw)/3,L/3);
  const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));roof.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));roof.computeVertexNormals();
  const gw=w/2,gd=d/2;const gp=[],gu=[];
  const tri=(sx)=>{const x=sx*gw;if(sx>0){gp.push(x,0,gd,x,0,-gd,x,rise*(gd/hd),0)}else{gp.push(x,0,-gd,x,0,gd,x,rise*(gd/hd),0)}gu.push(0,0,d/3,0,d/6,rise/3)};
  tri(1);tri(-1);
  const gables=new THREE.BufferGeometry();gables.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gables.setAttribute('uv',new THREE.Float32BufferAttribute(gu,2));gables.computeVertexNormals();
  return {roof,gables};
}
// Static batcher: merges geometry per material per spatial chunk to cut draw calls.
const _v=new THREE.Vector3();
export class Batch{
  constructor(chunk=52){this.m=new Map();this.chunk=chunk}
  add(geo,mat,matrix,cast=true){
    let g=norm(geo.clone());if(matrix)g.applyMatrix4(matrix);
    if(!mat.vertexColors&&g.attributes.color)g.deleteAttribute('color');
    if(mat.vertexColors&&!g.attributes.color)colorize(g,0xffffff);
    g.computeBoundingBox();g.boundingBox.getCenter(_v);
    const key=mat.uuid+'|'+Math.floor(_v.x/this.chunk)+','+Math.floor(_v.z/this.chunk)+'|'+(cast?1:0);
    let e=this.m.get(key);if(!e){e={mat,gs:[],cast};this.m.set(key,e)}e.gs.push(g);
  }
  build(parent){
    let n=0;for(const e of this.m.values()){const merged=mergeGeometries(e.gs);if(!merged){console.warn('merge failed',e.mat.name);continue}merged.computeBoundingSphere();
      const mesh=new THREE.Mesh(merged,e.mat);mesh.castShadow=e.cast;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.updateMatrix();parent.add(mesh);n++}
    this.m.clear();return n;
  }
}
export function std(o){return new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o))}
