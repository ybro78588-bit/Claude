// Collision (axis-aligned boxes), line of sight, raycasts, grid navigation.
const CELL=8,cols=[],hash=new Map();
const hk=(i,j)=>i*10007+j;
export function addCol(x0,z0,x1,z1,y1=4,y0=0,tag=null){
  if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];
  const c={x0,z0,x1,z1,y0,y1,on:true,tag};cols.push(c);
  for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=hk(i,j);let a=hash.get(k);if(!a){a=[];hash.set(k,a)}a.push(c)}
  return c;
}
export function colBox(x,z,w,d,y1=4,y0=0,tag){return addCol(x-w/2,z-d/2,x+w/2,z+d/2,y1,y0,tag)}
// rotated box collider approximated by its AABB of corners (good enough for props at angles)
export function colRot(x,z,w,d,a,y1=2,y0=0){const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));const hw=(w*c+d*s)/2,hd=(w*s+d*c)/2;return addCol(x-hw,z-hd,x+hw,z+hd,y1,y0)}
const _q=[];let _stamp=0;
export function near(x,z,r){
  _q.length=0;_stamp++;
  for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){const a=hash.get(hk(i,j));if(!a)continue;for(const c of a){if(c._s===_stamp)continue;c._s=_stamp;if(c.on)_q.push(c)}}
  return _q;
}
// push a circle out of boxes. o={x,z}, body spans [y,y+h]
export function resolve(o,r,y=0,h=1.7){
  let hit=false;
  for(let it=0;it<3;it++){
    let any=false;
    for(const c of near(o.x,o.z,r+1)){
      if(c.y1<=y+.3||c.y0>=y+h)continue;
      const px=Math.max(c.x0,Math.min(o.x,c.x1)),pz=Math.max(c.z0,Math.min(o.z,c.z1));
      let dx=o.x-px,dz=o.z-pz,d2=dx*dx+dz*dz;
      if(d2<r*r){
        any=hit=true;
        if(d2<1e-8){// center inside: push out along shortest axis
          const l=o.x-c.x0,rr=c.x1-o.x,t=o.z-c.z0,b=c.z1-o.z;const m=Math.min(l,rr,t,b);
          if(m===l)o.x=c.x0-r;else if(m===rr)o.x=c.x1+r;else if(m===t)o.z=c.z0-r;else o.z=c.z1+r;
        }else{const d=Math.sqrt(d2);o.x=px+dx/d*r;o.z=pz+dz/d*r}
      }
    }
    if(!any)break;
  }
  return hit;
}
export function pointIn(x,z,y=1){for(const c of near(x,z,.1)){if(y>=c.y0&&y<=c.y1&&x>=c.x0&&x<=c.x1&&z>=c.z0&&z<=c.z1)return c}return null}
// highest surface under a point (for standing on low props like steps/porches)
export function groundAt(x,z,y){let g=0;for(const c of near(x,z,.1)){if(c.y1<=y+.45&&c.y1>g&&x>=c.x0&&x<=c.x1&&z>=c.z0&&z<=c.z1)g=c.y1}return g}
export function los(x0,z0,x1,z1,y=1.5){
  const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/.5);
  for(let i=1;i<n;i++){const t=i/n;if(pointIn(x0+(x1-x0)*t,z0+(z1-z0)*t,y))return false}
  return true;
}
// ray vs boxes, returns distance or Infinity
export function rayWorld(ox,oy,oz,dx,dy,dz,max){
  let best=max;const steps=Math.ceil(max/4);const seen=new Set();
  for(let s=0;s<=steps;s++){
    const px=ox+dx*s*4,pz=oz+dz*s*4;
    for(const c of near(px,pz,4)){if(seen.has(c))continue;seen.add(c);
      let t0=0,t1=best;
      for(const [o,d,a,b] of [[ox,dx,c.x0,c.x1],[oy,dy,c.y0,c.y1],[oz,dz,c.z0,c.z1]]){
        if(Math.abs(d)<1e-9){if(o<a||o>b){t0=Infinity;break}continue}
        let ta=(a-o)/d,tb=(b-o)/d;if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)break;
      }
      if(t0<=t1&&t0<best)best=t0;
    }
    if(s*4>best)break;
  }
  if(oy+dy*best<0&&dy<0)best=Math.min(best,-oy/dy);
  return best;
}

// ---------- navigation grid ----------
export const NAV={W:0,H:0,ox:0,oz:0,blk:null,flow:null,fx:-1,fz:-1};
export function buildNav(x0,z0,x1,z1){
  NAV.ox=x0;NAV.oz=z0;NAV.W=Math.ceil(x1-x0);NAV.H=Math.ceil(z1-z0);
  NAV.blk=new Uint8Array(NAV.W*NAV.H);NAV.flow=new Int16Array(NAV.W*NAV.H);
  for(const c of cols)markCol(c,1);
}
export function markCol(c,v){
  if(c.y0>1.2||c.y1<.5)return;const p=.3;
  const i0=Math.max(0,Math.floor(c.x0-p-NAV.ox)),i1=Math.min(NAV.W-1,Math.floor(c.x1+p-NAV.ox));
  const j0=Math.max(0,Math.floor(c.z0-p-NAV.oz)),j1=Math.min(NAV.H-1,Math.floor(c.z1+p-NAV.oz));
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const cx=i+.5+NAV.ox,cz=j+.5+NAV.oz;if(cx>c.x0-p&&cx<c.x1+p&&cz>c.z0-p&&cz<c.z1+p)NAV.blk[j*NAV.W+i]=v}
}
export function setColOn(c,on){c.on=on;if(on)markCol(c,1);else{markCol(c,0);for(const o of cols)if(o!==c&&o.on)markOverlap(o,c)}}
function markOverlap(o,c){if(o.x1<c.x0-1||o.x0>c.x1+1||o.z1<c.z0-1||o.z0>c.z1+1)return;markCol(o,1)}
export const cellOf=(x,z)=>[Math.floor(x-NAV.ox),Math.floor(z-NAV.oz)];
export const free=(i,j)=>i>=0&&j>=0&&i<NAV.W&&j<NAV.H&&!NAV.blk[j*NAV.W+i];
function nearestFree(i,j){if(free(i,j))return [i,j];for(let r=1;r<6;r++)for(let a=-r;a<=r;a++)for(const [di,dj] of [[a,-r],[a,r],[-r,a],[r,a]])if(free(i+di,j+dj))return [i+di,j+dj];return null}
// A* with octile moves; returns array of [x,z] waypoints (smoothed) or null
export function findPath(sx,sz,tx,tz,maxNodes=24000){
  let s=nearestFree(...cellOf(sx,sz)),t=nearestFree(...cellOf(tx,tz));if(!s||!t)return null;
  const W=NAV.W,si=s[1]*W+s[0],ti=t[1]*W+t[0];if(si===ti)return [[tx,tz]];
  const g=new Map(),came=new Map(),open=[];g.set(si,0);
  const h=i=>{const x=i%W,z=(i/W)|0,dx=Math.abs(x-t[0]),dz=Math.abs(z-t[1]);return Math.max(dx,dz)+.41*Math.min(dx,dz)};
  const push=(i,f)=>{open.push([f,i]);let k=open.length-1;while(k>0){const p=(k-1)>>1;if(open[p][0]<=open[k][0])break;[open[p],open[k]]=[open[k],open[p]];k=p}};
  const pop=()=>{const top=open[0],last=open.pop();if(open.length){open[0]=last;let k=0;for(;;){const l=k*2+1,r=l+1;let m=k;if(l<open.length&&open[l][0]<open[m][0])m=l;if(r<open.length&&open[r][0]<open[m][0])m=r;if(m===k)break;[open[m],open[k]]=[open[k],open[m]];k=m}}return top};
  push(si,h(si));let n=0;const closed=new Set();
  while(open.length&&n++<maxNodes){
    const [,cur]=pop();if(cur===ti)break;if(closed.has(cur))continue;closed.add(cur);
    const cx=cur%W,cz=(cur/W)|0,gc=g.get(cur);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const nx=cx+dx,nz=cz+dz;if(!free(nx,nz))continue;if(dx&&dz&&(!free(cx+dx,cz)||!free(cx,cz+dz)))continue;
      const ni=nz*W+nx,ng=gc+(dx&&dz?1.414:1);if(ng<(g.get(ni)??1e9)){g.set(ni,ng);came.set(ni,cur);push(ni,ng+h(ni))}}
  }
  if(!came.has(ti))return null;
  const cells=[];let c=ti;while(c!==si){cells.push(c);c=came.get(c)}cells.reverse();
  // string pulling
  const pts=[];let ax=s[0],az=s[1];let k=0;
  while(k<cells.length){let best=k;for(let m=Math.min(cells.length-1,k+40);m>k;m--){const bx=cells[m]%W,bz=(cells[m]/W)|0;if(gridLos(ax,az,bx,bz)){best=m;break}}
    const bx=cells[best]%W,bz=(cells[best]/W)|0;pts.push([bx+.5+NAV.ox,bz+.5+NAV.oz]);ax=bx;az=bz;k=best+1}
  pts[pts.length-1]=[tx,tz];
  return pts;
}
export function gridLos(x0,z0,x1,z1){
  const dx=x1-x0,dz=z1-z0,n=Math.max(Math.abs(dx),Math.abs(dz))*2;
  for(let i=0;i<=n;i++){const t=n?i/n:0;const x=Math.floor(x0+.5+dx*t),z=Math.floor(z0+.5+dz*t);if(!free(x,z))return false;
    if(!free(Math.floor(x0+.5+dx*t+.3),z)||!free(Math.floor(x0+.5+dx*t-.3),z)||!free(x,Math.floor(z0+.5+dz*t+.3))||!free(x,Math.floor(z0+.5+dz*t-.3)))return false}
  return true;
}
// BFS flow field toward (x,z), radius in cells
export function buildFlow(x,z,R=70){
  const [ci,cj]=cellOf(x,z);if(ci===NAV.fx&&cj===NAV.fz)return;NAV.fx=ci;NAV.fz=cj;
  const W=NAV.W,f=NAV.flow;f.fill(-1);const s=nearestFree(ci,cj);if(!s)return;
  const q=new Int32Array(W*NAV.H);let h=0,t=0;const si=s[1]*W+s[0];f[si]=0;q[t++]=si;
  while(h<t){const c=q[h++],cx=c%W,cz=(c/W)|0,d=f[c];if(d>=R)continue;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=cx+dx,nz=cz+dz;if(!free(nx,nz))continue;if(dx&&dz&&(!free(cx+dx,cz)||!free(cx,cz+dz)))continue;const ni=nz*W+nx;if(f[ni]>=0)continue;f[ni]=d+1;q[t++]=ni}}
}
// direction to step along flow field from world pos, or null
export function flowDir(x,z){
  const [i,j]=cellOf(x,z);const W=NAV.W;if(i<0||j<0||i>=W||j>=NAV.H)return null;
  let cd=NAV.flow[j*W+i];if(cd<0)cd=9999;let best=null,bd=cd;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=i+dx,nz=j+dz;if(!free(nx,nz))continue;if(dx&&dz&&(!free(i+dx,j)||!free(i,j+dz)))continue;const d=NAV.flow[nz*W+nx];if(d>=0&&d<bd){bd=d;best=[nx+.5+NAV.ox-x,nz+.5+NAV.oz-z]}}
  if(!best)return null;const l=Math.hypot(best[0],best[1])||1;return [best[0]/l,best[1]/l];
}
export function randomFreeNear(x,z,r,tries=40){for(let k=0;k<tries;k++){const a=Math.random()*6.283,d=Math.random()*r;const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;const [i,j]=cellOf(px,pz);if(free(i,j))return [px,pz]}return null}
export {cols};
