// HUD, phone, panels (deal, mix, press, stash, shop, bag), menus.
import * as THREE from 'three';
import {S,BUS} from './state.js';
import {FX,ING,IT,STRAINS,QN,QC,REP,CUST,FXDESC,RUMORS,CUST_LINES} from './data.js';
import * as E from './econ.js';
import {traits,describe} from './people.js';
import {PL,buffList,held,hasBuff,highLevel,highPrice} from './player.js';
import {thiefSnatch,narcBust,leaveActor,shoo,meetActors,say,spawnDrop} from './actors.js';
import {W,roadC,BX} from './world.js';
import {FL} from './flair.js';
import {sfx} from './audio.js';
import {clamp,money,esc,fmtClock,pick,rr,ri,chance,wrapA,$} from './util.js';

export const UI={api:null};
const hud=()=>$('#hud');
let H=[],HP=[];
const h=fn=>{H.push(fn);return `data-h="${H.length-1}"`};
const hp=fn=>{HP.push(fn);return `data-h="${HP.length-1}"`};

// ---------- icons ----------
export function icon(it){
  if(!it)return '';const id=it.id;
  const S_=(b)=>`<svg viewBox="0 0 40 40">${b}</svg>`;
  if(id==='vape'){const c=FX[it.fx[it.fx.length-1]].c;return S_(`<rect x="15" y="4" width="10" height="5" rx="2" fill="#222"/><rect x="14" y="9" width="12" height="17" rx="2" fill="rgba(220,240,255,.35)" stroke="#cde" stroke-width="1"/><rect x="16" y="12" width="8" height="13" rx="1" fill="${c}"/><rect x="13" y="26" width="14" height="10" rx="2" fill="#2a2d31"/><circle cx="20" cy="31" r="1.6" fill="#6ef2c9"/>`)}
  if(id==='bud'){const c=STRAINS[it.strain].col,c2=FX[it.fx[it.fx.length-1]].c;return S_(`<circle cx="15" cy="22" r="8" fill="${c}"/><circle cx="24" cy="18" r="9" fill="${c}"/><circle cx="21" cy="27" r="7" fill="${c}"/><circle cx="18" cy="17" r="2" fill="${c2}"/><circle cx="26" cy="23" r="2" fill="${c2}"/><circle cx="14" cy="25" r="1.6" fill="${c2}"/><path d="M24 9 q2 -5 6 -5" stroke="#5a7a3a" stroke-width="2" fill="none"/>`)}
  if(id==='grenade'){const c=FX[it.fx[0]].c;return S_(`<rect x="12" y="10" width="16" height="25" rx="4" fill="#40463a"/><rect x="12" y="19" width="16" height="6" fill="${c}"/><rect x="17" y="5" width="6" height="6" fill="#aaa"/><path d="M23 7 h7 v4" stroke="#aaa" stroke-width="2" fill="none"/>`)}
  if(id==='bat')return S_(`<path d="M8 34 L30 8" stroke="#a8743a" stroke-width="6" stroke-linecap="round"/><path d="M8 34 L13 28" stroke="#1b1b1d" stroke-width="6" stroke-linecap="round"/>`);
  if(id==='machete')return S_(`<path d="M10 32 L15 27" stroke="#1b1b1d" stroke-width="5" stroke-linecap="round"/><path d="M15 27 L33 7 L35 12 L17 29 Z" fill="#c9cdd1"/>`);
  if(id==='pistol')return S_(`<rect x="6" y="12" width="26" height="8" rx="1" fill="#2a2c30"/><path d="M12 20 h9 l-3 13 h-7 z" fill="#2a2c30"/><rect x="29" y="13" width="4" height="3" fill="#888"/>`);
  if(id==='ammo')return S_(`<rect x="8" y="16" width="24" height="18" rx="2" fill="#4a5a32"/><rect x="11" y="8" width="4" height="10" rx="2" fill="#d8b04a"/><rect x="18" y="8" width="4" height="10" rx="2" fill="#d8b04a"/><rect x="25" y="8" width="4" height="10" rx="2" fill="#d8b04a"/>`);
  if(id==='cart')return S_(`<rect x="15" y="4" width="10" height="5" rx="2" fill="#222"/><rect x="14" y="9" width="12" height="17" rx="2" fill="rgba(220,240,255,.25)" stroke="#cde" stroke-width="1"/><rect x="13" y="26" width="14" height="10" rx="2" fill="#2a2d31"/>`);
  if(id==='shell')return S_(`<rect x="12" y="10" width="16" height="25" rx="4" fill="#40463a" stroke="#777"/><rect x="17" y="5" width="6" height="6" fill="#aaa"/>`);
  if(id==='fert')return S_(`<path d="M10 10 h20 l2 26 h-24z" fill="#5a7a3a"/><rect x="13" y="18" width="14" height="9" fill="#e8e2d4"/><text x="20" y="25.5" font-size="7" text-anchor="middle" font-weight="800" fill="#333">NPK</text>`);
  if(id==='bandage')return S_(`<rect x="6" y="15" width="28" height="11" rx="5" fill="#e8dcc0" transform="rotate(-30 20 20)"/><rect x="16" y="15" width="8" height="11" fill="#c9b89a" transform="rotate(-30 20 20)"/>`);
  if(id==='medkit')return S_(`<rect x="6" y="11" width="28" height="22" rx="3" fill="#e9e7e1"/><rect x="17" y="15" width="6" height="14" fill="#d9341f"/><rect x="13" y="19" width="14" height="6" fill="#d9341f"/><rect x="15" y="7" width="10" height="5" rx="1" fill="none" stroke="#999" stroke-width="2"/>`);
  if(id==='burrito')return S_(`<ellipse cx="20" cy="22" rx="15" ry="8" fill="#e0c27a" transform="rotate(-20 20 22)"/><ellipse cx="31" cy="17" rx="4" ry="6" fill="#8a5a2a" transform="rotate(-20 31 17)"/>`);
  if(id==='energy')return S_(`<rect x="13" y="6" width="14" height="29" rx="3" fill="#1d6fd1"/><path d="M22 11 l-6 10 h5 l-3 9 l7 -12 h-5z" fill="#f2e05a"/>`);
  if(id==='ticket')return S_(`<rect x="5" y="11" width="30" height="18" rx="3" fill="#e3b52a"/><text x="20" y="23.5" font-size="8" text-anchor="middle" font-weight="800" fill="#222">EVAC</text>`);
  if(id.startsWith('seed_')){const c=STRAINS[it.id.slice(5)].col;return S_(`<path d="M8 8 h24 v26 h-24z" fill="#6b4a2e"/><rect x="11" y="12" width="18" height="12" fill="${c}"/><ellipse cx="20" cy="29" rx="3" ry="2" fill="#3a2818"/>`)}
  if(id.startsWith('ing_')){const g=ING[id.slice(4)],c=g.col;const sh={fruit:`<ellipse cx="20" cy="21" rx="12" ry="9" fill="${c}"/><ellipse cx="16" cy="18" rx="3" ry="2" fill="rgba(255,255,255,.5)"/>`,can:`<rect x="13" y="7" width="14" height="27" rx="3" fill="${c}"/><rect x="13" y="15" width="14" height="8" fill="#e8e2d4"/>`,stick:`<rect x="18" y="4" width="5" height="32" rx="2" fill="${c}"/>`,jar:`<rect x="11" y="12" width="18" height="22" rx="3" fill="${c}" opacity=".85"/><rect x="11" y="8" width="18" height="5" fill="#666"/>`,bottle:`<path d="M17 5 h6 v7 l4 5 v18 h-14 v-18 l4 -5z" fill="${c}"/><rect x="13" y="20" width="14" height="7" fill="#e8e2d4"/>`,pack:`<rect x="9" y="9" width="22" height="24" rx="3" fill="${c}"/><circle cx="20" cy="21" r="5" fill="rgba(255,255,255,.5)"/>`,vial:`<rect x="16" y="6" width="8" height="28" rx="4" fill="${c}" opacity=".9"/><rect x="15" y="4" width="10" height="4" fill="#444"/>`,battery:`<rect x="12" y="9" width="16" height="25" rx="2" fill="#222"/><rect x="12" y="9" width="16" height="9" fill="${c}"/><rect x="17" y="5" width="6" height="4" fill="#aaa"/>`};return S_(sh[g.shape]||sh.pack)}
  return S_(`<rect x="10" y="10" width="20" height="20" rx="3" fill="#888"/>`);
}
const fxChips=(fx,o={})=>`<span class="fx">${fx.map(f=>`<span class="fxc ${o.isNew&&o.isNew.includes(f)?'new':''} ${o.want&&o.want.includes(f)?'want':''}" style="background:${FX[f].c}">${FX[f].n}</span>`).join('')}</span>`;
const qTag=q=>`<b style="color:${QC[q]}">${QN[q]}</b>`;
function slotHTML(it,i,{sel=false,key=null,attr=''}={}){return `<div class="slot ${sel?'sel':''}" ${attr}>${key!=null?`<span class="k">${key}</span>`:''}${it?`<div class="ico">${icon(it)}</div>${it.n>1?`<span class="n">${it.n}</span>`:''}${it.q!=null?`<span class="q" style="background:${QC[it.q]}"></span>`:''}`:''}</div>`}
const custCol=id=>{let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))%360;return `hsl(${h},55%,62%)`};

// ---------- weed leaf svg / hype / map image ----------
export function leafSVG(c='#9dff5c'){const L=[[-80,.42],[-55,.68],[-28,.9],[0,1],[28,.9],[55,.68],[80,.42]];return `<svg viewBox="-100 -105 200 150"><g fill="${c}">${L.map(([a,l])=>`<ellipse cx="0" cy="${-46*l}" rx="${10*l+3}" ry="${46*l}" transform="rotate(${a})"/>`).join('')}<rect x="-2.5" y="-4" width="5" height="40" rx="2"/></g></svg>`}
let hypeT=0;export function hype(t,c='#9dff5c'){const el=$('#hype');el.innerHTML=`<div style="color:${c};text-shadow:0 0 18px ${c},0 3px 8px #000">${esc(t)}</div>`;clearTimeout(hypeT);hypeT=setTimeout(()=>el.innerHTML='',2100)}
let MAPIMG=null;export function setMapImage(c){MAPIMG=c}
export function openBigMap(){if(S.ui||S.phone)return;openP('map',()=>`<div class="phead"><h2>Haze County</h2><div class="sp"></div><span class="note" style="margin-right:10px">M to close</span><button class="x" ${h(closePanel)}>✕</button></div><canvas id="bmc" width="1024" height="1024"></canvas><div class="note" style="padding:0 16px 12px"><b style="color:#f2c230">●</b> meets · <b style="color:#6ef2c9">●</b> safehouse · <b style="color:#ff9a3c">●</b> shops · <b style="color:#7fdc4a">●</b> wild weed · <b style="color:#ff6b6b">Hospital</b> is crawling with the dead · stay inside the wall</div>`);panel().querySelector('.pbox').classList.add('mapbox');drawMap($('#bmc'));sfx('open')}
const blipCol={order:'#f2c230',home:'#6ef2c9',shop:'#ff9a3c',zombie:'#ff4a4a',soldier:'#5cc8ff',evac:'#9dff5c',weed:'#7fdc4a'};
let miniT=0;
function drawMini(dt){
  miniT-=dt;if(miniT>0)return;miniT=1/30;const c=$('#mini');if(!c||!MAPIMG)return;const x=c.getContext('2d'),N=c.width,R=N/2,rng=58,k=R/rng,mk=MAPIMG.width/244;
  x.save();x.clearRect(0,0,N,N);x.beginPath();x.arc(R,R,R,0,7);x.clip();x.fillStyle='#0b0f0c';x.fillRect(0,0,N,N);
  x.translate(R,R);x.rotate(PL.yaw);x.globalAlpha=.92;x.drawImage(MAPIMG,(PL.x-rng*1.5+122)*mk,(PL.z-rng*1.5+122)*mk,rng*3*mk,rng*3*mk,-rng*1.5*k,-rng*1.5*k,rng*3*k,rng*3*k);x.globalAlpha=1;
  const blip=(wx,wz,col,r=7,edge=false)=>{let dx=(wx-PL.x)*k,dz=(wz-PL.z)*k;const l=Math.hypot(dx,dz);if(l>R-10){if(!edge)return;dx*=(R-10)/l;dz*=(R-10)/l}x.fillStyle=col;x.shadowColor=col;x.shadowBlur=8;x.beginPath();x.arc(dx,dz,r,0,7);x.fill();x.shadowBlur=0};
  for(const a of S.actors){if(!a.alive)continue;if(a.kind==='zombie'&&Math.hypot(a.x-PL.x,a.z-PL.z)<40)blip(a.x,a.z,blipCol.zombie,a.st==='chase'?7:5);else if(a.kind==='soldier')blip(a.x,a.z,blipCol.soldier,6)}
  if(W.safe)blip(W.safe.front[0],W.safe.front[1],blipCol.home,9,true);
  for(const o of S.g.orders)if(o.status==='active')blip(o.sx,o.sz,blipCol.order,10,true);
  if(S.g.ticket&&W.helipad)blip(W.helipad[0],W.helipad[1],blipCol.evac,10,true);
  x.restore();
  x.fillStyle='#fff';x.beginPath();x.moveTo(R,R-13);x.lineTo(R+9,R+10);x.lineTo(R,R+5);x.lineTo(R-9,R+10);x.closePath();x.fill();
  x.save();x.translate(R,R);x.rotate(PL.yaw);x.fillStyle='#9dff5c';x.font='800 26px Barlow Semi Condensed, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('N',0,-R+20);x.restore();
}
let lastHigh='';
function drawHigh(){const [lo,nm,col]=highLevel();const el=$('#highm');if(PL.high<1){if(lastHigh!=='x'){el.classList.add('hide');lastHigh='x'}return}
  if(lastHigh!==nm){lastHigh=nm;el.classList.remove('hide');$('#hlt').textContent=nm+(nm==='LIFTED'||nm==='BAKED'?' · +20% dmg · +10% prices':nm==='COOKED'?' · slow · bad haggling':'');$('#hlt').style.color=col;$('#hlicon').innerHTML=leafSVG(col)}
  $('#hlb').style.width=Math.min(100,PL.high/1.3)+'%'}
// ---------- toasts / big ----------
export function toast(t,k=''){const el=document.createElement('div');el.className='toast '+k;el.innerHTML=t;const c=$('#toasts');c.prepend(el);while(c.children.length>5)c.lastChild.remove();setTimeout(()=>{el.style.transition='opacity .5s';el.style.opacity='0';setTimeout(()=>el.remove(),500)},4200)}
let bigT=0;export function big(a,b=''){$('#big').innerHTML=`<div class="a">${a}</div>${b?`<div class="b">${b}</div>`:''}`;clearTimeout(bigT);bigT=setTimeout(()=>$('#big').innerHTML='',3200)}
export function hitmark(kill,head){const x=$('#xhair');x.classList.toggle('kill',!!kill);const m=x.querySelector('.hm');m.style.transition='none';m.style.opacity=1;requestAnimationFrame(()=>{m.style.transition='opacity .35s';m.style.opacity=0})}
let tintT=0;export function tint(color,amt=.35){const t=$('#tint');t.style.transition='none';t.style.background=`radial-gradient(ellipse at center,transparent 30%,${color})`;t.style.opacity=amt;clearTimeout(tintT);tintT=setTimeout(()=>{t.style.transition='opacity 3s';t.style.opacity=0},400)}

// ---------- HUD ----------
let hudT=0,lastHot=-1,lastHotKey='',hnameT=0;
const lab={dump:'Search dumpster',car:'Search car',can:'Search trash can',med:'Search medical waste'};
export function updateHUD(dt,cam){
  const g=S.g;if(!g)return;
  hudT-=dt;
  // bars
  $('#hpb i').style.width=g.hp+'%';$('#hpt').textContent=Math.ceil(g.hp);$('#stb i').style.width=PL.stam+'%';
  $('#vig').style.opacity=clamp((S.rt-PL.hurtT<.5?.9:0)+(g.hp<30?(.35+Math.sin(S.rt*5)*.15):0),0,1);
  // hotbar
  const hk=g.hot+'|'+g.inv.slice(0,8).map(s=>s?E.key(s)+s.n:'-').join(',');
  if(hk!==lastHotKey){lastHotKey=hk;$('#hotbar').innerHTML=g.inv.slice(0,8).map((it,i)=>slotHTML(it,i,{sel:i===g.hot,key:i+1})).join('');
    if(g.hot!==lastHot){lastHot=g.hot;const it=g.inv[g.hot];$('#hname').innerHTML=it?`${esc(E.itemName(it))}${it.fx?`<div class="fx" style="justify-content:center;margin-top:3px">${fxChips(it.fx)}</div>`:''}`:'Fists';$('#hname').style.opacity=1;hnameT=2.2}}
  if(hnameT>0){hnameT-=dt;if(hnameT<=0)$('#hname').style.opacity=0}
  const hi=held();$('#ammo').innerHTML=hi&&hi.id==='pistol'?`${g.mag}<small> / ${E.count(g.inv,E.hasId('ammo'))}</small>${PL.reloadT>0?'<br><small>RELOADING</small>':''}`:'';
  // buffs
  if(hudT<=0){hudT=.2;
    $('#buffs').innerHTML=buffList().map(([k,n,v])=>`<span style="border-color:${k==='paranoid'?'#ff5a5a':'#6ef2c9'};color:${k==='paranoid'?'#ff9a9a':'#bff'}">${n} ${Math.ceil(v)}s</span>`).join('')+(PL.buffs.energy>0?`<span style="border-color:#5cc8ff;color:#bdf">Volt ${Math.ceil(PL.buffs.energy)}s</span>`:'');
    $('#cash').textContent=money(g.cash);
    const cf=E.isCurfew(g.t);$('#clock').innerHTML=`<small>Day ${E.dayOf(g.t)}</small> ${fmtClock(g.t)} ${cf?'<span class="cf">CURFEW</span>':''}`;
    $('#rep').innerHTML=`${REP[g.rep].n}`;const nx=REP[g.rep+1];$('#repbar i').style.width=(nx?clamp((g.xp-REP[g.rep].xp)/(nx.xp-REP[g.rep].xp),0,1)*100:100)+'%';
    $('#heat i').style.width=g.heat+'%';$('#heatc').style.display=g.heat>1?'':'none';
    renderObj();
  }
  updateCompass(cam);updateWaypoints(cam);updateBubbles(cam);updateLook();drawMini(dt);drawHigh();
}
function activeOrders(){return S.g.orders.filter(o=>o.status==='active')}
function renderObj(){
  const g=S.g;let h='';
  if(g.tut<7)h+=`<div class="card"><h4>Tutorial ${g.tut+1}/8</h4>${esc(E.TUT[g.tut])}</div>`;
  else if(!g.ticket)h+=`<div class="card"><h4>Goal</h4>Save ${money(20000)} and buy an evac seat from Rocco (rep: ${REP[4].n}). ${money(g.cash)} / ${money(20000)}</div>`;
  else h+=`<div class="card"><h4>Evac</h4>Chopper lands at the militia helipad, 10 PM on day ${g.evacDay}. Be there.</div>`;
  for(const o of activeOrders().slice(0,3)){const left=o.due-g.t;const c=CUST[o.cid];
    h+=`<div class="card ord ${left<0?'late':''}"><h4>Deliver · ${esc(c.n)}</h4>${o.qty}× cart · wants <b>${esc(E.wantText(o.cid))}</b><div class="look">${esc(describe(o.look))}</div><div class="meta">${esc(o.spot)} · ${left>=0?`due in ${Math.ceil(left/60)>1?Math.ceil(left/60)+' hrs':Math.ceil(left)+' min'}`:'LATE, hurry!'}${o.runner?' · runner en route':''}</div></div>`}
  const pend=g.orders.filter(o=>o.status==='pending').length;if(pend)h+=`<div class="card ord"><h4>New order${pend>1?'s':''}</h4>${pend} waiting. Open your phone (P) to accept.</div>`;
  $('#obj').innerHTML=h;
}
const _p=new THREE.Vector3();
function bearing(x,z){return Math.atan2(x-PL.x,-(z-PL.z))}
function updateCompass(cam){
  const head=-PL.yaw;const el=$('#cmp');const w=$('#compass').clientWidth;if(!w)return;const span=1.9;
  let h='';const put=(ang,html,cls='t')=>{const r=wrapA(ang-head);if(Math.abs(r)>span/2)return;h+=`<div class="${cls}" style="left:${50+r/span*100}%">${html}</div>`};
  [['N',0],['NE',Math.PI/4],['E',Math.PI/2],['SE',3*Math.PI/4],['S',Math.PI],['SW',-3*Math.PI/4],['W',-Math.PI/2],['NW',-Math.PI/4]].forEach(([n,a])=>put(a,n,'t'+(n.length===1?' c':'')));
  for(const o of activeOrders())put(bearing(o.sx,o.sz),`<span class="m" style="background:#f2c230;position:static;display:inline-block">${esc(CUST[o.cid].n.split(' ')[0])} ${Math.round(Math.hypot(o.sx-PL.x,o.sz-PL.z))}m</span>`,'t');
  if(W.safe&&!PL.inside){const [fx,fz]=W.safe.front;put(bearing(fx,fz),`<span class="m" style="background:#6ef2c9;position:static;display:inline-block">HOME</span>`,'t')}
  if(S.g.ticket&&W.helipad)put(bearing(W.helipad[0],W.helipad[1]),`<span class="m" style="background:#9dff5c;position:static;display:inline-block">EVAC</span>`,'t');
  el.innerHTML=h;
}
function project(x,y,z,cam){_p.set(x,y,z).project(cam);const behind=_p.z>1;return {x:(_p.x*.5+.5)*innerWidth,y:(-_p.y*.5+.5)*innerHeight,behind}}
function updateWaypoints(cam){
  let h='';const g=S.g;
  const wp=(x,z,label,col,y=2.2)=>{const d=Math.hypot(x-PL.x,z-PL.z);if(d<6)return;const p=project(x,y,z,cam);let {x:sx,y:sy}=p;if(p.behind){sx=innerWidth-sx;sy=innerHeight-40}sx=clamp(sx,30,innerWidth-30);sy=clamp(sy,60,innerHeight-90);h+=`<div class="wp" style="left:${sx}px;top:${sy}px;color:${col}"><i style="background:${col}"></i>${label} ${Math.round(d)}m</div>`};
  for(const o of activeOrders())wp(o.sx,o.sz,esc(o.spot),'#f2c230');
  if(g.ticket&&W.helipad&&E.hourOf(g.t)>=20&&E.dayOf(g.t)>=g.evacDay)wp(W.helipad[0],W.helipad[1],'EVAC','#9dff5c');
  $('#wps').innerHTML=h;
}
function updateBubbles(cam){
  let h='';
  for(const a of S.actors){const d=Math.hypot(a.x-PL.x,a.z-PL.z);if(d>22)continue;const top=a.y+2.2*a.p.root.scale.y;
    const show=a.say||(a.kind==='shop'&&d<12)||(a.cid&&!a.oid&&S.g.cust[a.cid]?.on&&a.alive&&d<14);if(!show)continue;
    const p=project(a.x,top+(a.say?.25:0),a.z,cam);if(p.behind||p.x<0||p.x>innerWidth||p.y<0||p.y>innerHeight)continue;
    if(a.say)h+=`<div class="bub" style="left:${p.x}px;top:${p.y}px">${esc(a.say)}</div>`;
    else h+=`<div class="tag" style="left:${p.x}px;top:${p.y}px">${esc(a.kind==='shop'?a.name:CUST[a.cid].n)}</div>`;
  }
  $('#bubbles').innerHTML=h;
}
const TCOL={Red:'#b8322c',Blue:'#2e62c4',Green:'#2f8f44',Yellow:'#e3b52a',Orange:'#dd6a26',Purple:'#7144b8',Pink:'#e06aa6',Black:'#232326',White:'#e9e7e1',Grey:'#83878d',Brown:'#6f4a2a',Teal:'#1d9a95',Navy:'#22305c',Olive:'#5d6b2c',Maroon:'#6a1f2b'};
let lastLook='';
function updateLook(){
  const L=S.look;const pr=$('#prompt'),ins=$('#inspect');
  let ptxt='',itxt='';
  if(L&&!S.ui&&!S.phone){
    if(L.type==='actor'){const a=L.a;
      if(L.d<3.2&&a.alive&&a.kind!=='zombie'&&a.kind!=='soldier'){const v=a.kind==='shop'?'Shop':a.role==='buyer'||a.role==='thief'||a.role==='narc'||a.role==='decoy'?'Make the deal':a.cid&&S.g.cust[a.cid].on?'Talk / Sell':'Talk';ptxt=`<kbd>E</kbd>${v}`}
      if(a.kind==='zombie'){itxt=`<div class="tg">${a.alive?a.type==='brute'?'Brute':a.type==='runner'?'Runner':'Walker':'Dead'}</div><div class="nm" style="color:#ff9a9a">Infected</div>${a.alive?`<div class="hp"><i style="width:${clamp(a.hp/a.maxHp,0,1)*100}%"></i></div>`:''}${Object.entries(a.fx).filter(([k,v])=>v>0).map(([k])=>`<div class="tr" style="color:#bff">${k}</div>`).join('')}`}
      else if(a.kind==='soldier')itxt=`<div class="tg">County Militia</div><div class="nm" style="color:#f2c230">Soldier</div><div class="note">${E.isCurfew(S.g.t)?'Curfew is on. Stay out of sight.':S.g.heat>=60?'You are wanted. Keep away.':'Not interested in you. For now.'}</div>`;
      else if(a.alive){const t=traits(a.L);const known=a.kind==='shop'?a.name:a.cid&&S.g.cust[a.cid].on&&!a.oid?CUST[a.cid].n:'Stranger';
        itxt=`<div class="tg">${a.kind==='shop'?'Shopkeeper':a.oid?'Waiting around':'Civilian'}</div><div class="nm">${esc(known)}</div>`;
        if(a.kind!=='shop'){itxt+=`<div class="tr"><b style="background:${TCOL[a.L.topN]}"></b>${esc(t[0])}</div><div class="tr"><b style="background:${a.L.hat?TCOL[a.L.hatN]:'transparent'}"></b>${esc(t[1])}</div><div class="tr"><b style="background:transparent"></b>${esc(t[2])}</div>`;
          if(a.L.ear&&L.d<5)itxt+=`<div class="ear">Wearing an earpiece...</div>`;
          if(a.cid&&!S.g.cust[a.cid].on&&!a.oid)itxt+=`<div class="note" style="color:#9dff5c;margin-top:4px">Eyeing your bag. Might want a sample.</div>`}}
    }else if(L.type==='inter'){const l=L.i.label();if(l)ptxt=`<kbd>E</kbd>${l}${L.i.sub?`<span class="sub">${L.i.sub()||''}</span>`:''}`}
  }
  if(ptxt!==pr._t){pr._t=ptxt;pr.innerHTML=ptxt}
  if(itxt!==lastLook){lastLook=itxt;ins.innerHTML=itxt;ins.classList.toggle('hide',!itxt)}
}
export function progress(k){const p=$('#prog');if(k==null){p.classList.add('hide');return}p.classList.remove('hide');$('#progc').setAttribute('stroke-dashoffset',138.2*(1-k))}

// ---------- panels ----------
const panel=()=>$('#panel');
export function closePanel(){if(!S.ui)return;S.ui=null;panel().classList.add('hide');panel().innerHTML='';sfx('close');UI.api.relock()}
function openP(name,html){S.ui=name;H=[];const p=panel();p.innerHTML=`<div class="pbox">${html()}</div>`;p.classList.remove('hide');document.exitPointerLock?.()}
function rerender(name,fn){H=[];panel().innerHTML=`<div class="pbox">${fn()}</div>`}
function head(t,extra=''){return `<div class="phead"><h2>${t}</h2>${extra}<div class="sp"></div><button class="x" ${h(closePanel)}>✕</button></div>`}
panelInit();
function panelInit(){
  document.addEventListener('DOMContentLoaded',()=>{});
  setTimeout(()=>{const p=panel();if(!p)return;
    p.addEventListener('click',e=>{const t=e.target.closest('[data-h]');if(t&&H[+t.dataset.h]){e.stopPropagation();H[+t.dataset.h](e,t)}else if(e.target===p)closePanel()});
    p.addEventListener('input',e=>{const t=e.target.closest('[data-in]');if(t&&H[+t.dataset.in])H[+t.dataset.in](e,t)});
    const ph=$('#phone');ph.addEventListener('click',e=>{const t=e.target.closest('[data-h]');if(t&&HP[+t.dataset.h]){e.stopPropagation();HP[+t.dataset.h](e,t)}});
  },0);
}
const products=(pred=s=>s.id==='vape')=>S.g.inv.map((s,i)=>[s,i]).filter(([s])=>s&&pred(s));

// ----- deal -----
export function openDeal(a,o){
  const g=S.g;const cid=o.cid;const c=CUST[cid];
  if(a.role==='decoy'){shoo(a);g.heat=Math.min(100,g.heat+3);sfx('bad');toast(`Wrong person. Check the outfit: <b>${esc(describe(o.look))}</b>`,'bad');return}
  const st={sel:null,ask:0,counter:null,said:pick(CUST_LINES.hello)};
  const vs=products();const ok=vs.filter(([s])=>s.n>=o.qty);st.sel=ok.length?ok.sort((x,y)=>E.matchScore(cid,y[0].fx)-E.matchScore(cid,x[0].fx)||E.productValue(y[0])-E.productValue(x[0]))[0][1]:null;
  const fair=()=>st.sel!=null?E.willing(cid,g.inv[st.sel],o.qty)*highPrice():0;
  st.ask=Math.round(fair()*.88);
  say(a,st.said,6);
  const render=()=>{
    const it=st.sel!=null?g.inv[st.sel]:null;const W_=fair();const p=it?E.acceptChance(W_,st.ask):0;const [mood,mc]=E.moodOf(p);const m=it?E.matchScore(cid,it.fx):0;
    const t=traits(a.L);
    return head(`Deal · ${esc(a.role==='thief'||a.role==='narc'?(a.name||'Stranger'):c.n)}`,`<span class="note">${o.qty}× cart${o.qty>1?'s':''}</span>`)+`<div class="pbody">
      <div class="row"><div class="col"><div class="lbl">The text said</div><div class="card ord" style="margin:0"><div class="look">${esc(describe(o.look))}</div><div class="meta">Wants ${esc(E.wantText(cid))}${c.q?` · min quality ${QN[c.q]}`:''}</div></div></div>
      <div class="col"><div class="lbl">This person</div><div class="card" style="margin:0;border-left-color:#6ef2c9"><div class="look">${esc(describe(a.L))}</div>${a.L.ear?'<div class="meta" style="color:#ff5a5a;font-weight:800">Wearing an earpiece</div>':'<div class="meta">Nothing unusual.</div>'}</div></div></div>
      <div class="quote">“${esc(st.counter?`How about ${money(st.counter)}? Take it or leave it.`:st.said)}”</div>
      <div class="lbl">Pick product (${o.qty} needed)</div><div class="list">${vs.length?vs.map(([s,i])=>`<div class="li ${i===st.sel?'on':''} ${s.n<o.qty?'lock':''}" ${s.n>=o.qty?h(()=>{st.sel=i;st.ask=Math.round(fair()*.88);st.counter=null;rerender('deal',render)}):''}><div class="ico">${icon(s)}</div><div class="t">${esc(E.itemName(s))} ×${s.n} <small>${qTag(s.q)} · ${fxChips(s.fx,{want:c.pref.filter(f=>g.cust[cid].known.includes(f)||true)})}</small></div><div class="pr">~${money(E.willing(cid,s,o.qty))}</div></div>`).join(''):'<div class="note">You have no carts on you. Press buds into carts at your safehouse.</div>'}</div>
      ${it?`<div class="lbl">Your price · ${money(st.ask)} <span style="float:right">match ${Math.round(m*100)}%</span></div><input type="range" min="0" max="${Math.round(W_*2.2)}" value="${st.ask}" data-in="${H.push((e)=>{st.ask=+e.target.value;st.counter=null;const pp=E.acceptChance(fair(),st.ask);const [mm,cc]=E.moodOf(pp);const mo=$('#mood');mo.textContent=mm+' · '+Math.round(pp*100)+'%';mo.style.color=cc;$('#askv').textContent=money(st.ask)})-1}">
      <div class="row" style="align-items:center;margin-top:10px"><div class="col"><span class="big" id="askv">${money(st.ask)}</span></div><div class="col" style="text-align:right"><span class="mood" id="mood" style="color:${mc}">${mood} · ${Math.round(p*100)}%</span></div></div>`:''}
      <div class="row" style="margin-top:14px;justify-content:flex-end">${st.counter?`<button class="btn warn" ${h(()=>finish(st.counter))}>Accept ${money(st.counter)}</button>`:''}<button class="btn" ${h(closePanel)}>Walk away</button><button class="btn pri" ${it?'':'disabled'} ${h(()=>offer())}>Offer</button></div>
    </div>`};
  const finish=(price)=>{
    const it=g.inv[st.sel];if(!it||it.n<o.qty)return;const copy=Object.assign({},it,{fx:[...it.fx]});
    if(a.role==='thief'){E.take(g.inv,s=>s===it,o.qty);closePanel();thiefSnatch(a,copy,o.qty);sfx('bad');toast(`That wasn’t ${esc(c.n.split(' ')[0])}! The thief ran off with ${o.qty} cart${o.qty>1?'s':''}. Chase them down!`,'bad');return}
    if(a.role==='narc'){E.take(g.inv,s=>s===it,o.qty);closePanel();narcBust(a);return}
    E.take(g.inv,s=>s===it,o.qty);const m=E.matchScore(cid,copy.fx);
    if(o.temp){const cs=g.cust[cid];cs.walkT=g.t+360}
    g.streak=(g.streak||0)+1;const bonus=Math.round(price*Math.min(.25,(g.streak-1)*.05));E.dealDone(o,copy,o.qty,price+bonus,m);sfx('cash');if(g.streak>=2)hype(`DEAL STREAK x${g.streak}${bonus?'  +'+money(bonus):''}`,'#f2c230');
    say(a,m>.6?pick(CUST_LINES.good):pick(CUST_LINES.meh),4);
    toast(`+${money(price)} from ${esc(c.n)}`,'good');closePanel();
    if(!o.temp){for(const b of meetActors(o))leaveActor(b)}else leaveActor(a);
    UI.api.save();
  };
  const offer=()=>{const W_=fair();const p=E.acceptChance(W_,st.ask);
    if(Math.random()<p){finish(st.ask);return}
    o.tries=(o.tries||0)+1;sfx('bad');
    if(o.tries>=3||p<=0.02&&o.tries>=2){closePanel();say(a,pick(['Forget it.','You’re dreaming.','I’m out.']),4);if(!o.temp){E.closeOrder(o,false);for(const b of meetActors(o))leaveActor(b)}else{g.cust[cid].walkT=g.t+240;leaveActor(a)}toast(`${esc(c.n)} walked off. Too greedy.`,'bad');g.streak=0;return}
    st.counter=Math.round(W_*rr(.9,1.04));rerender('deal',render)};
  openP('deal',render);
}
// ----- talk (civilians) -----
export function openTalk(a){
  const g=S.g;const cid=a.cid;const cs=cid?g.cust[cid]:null;
  const st={line:a.kind==='camp'?pick(['Sit by the fire a while.','You look like you’ve seen things.','Want to hear something?']):pick(['Hey.','What do you want?','Make it quick.','You’re the vape guy, right?'])};
  say(a,st.line,4);a.st='talking';
  const render=()=>{const known=cs&&cs.on;let body='';
    body+=`<div class="quote">“${esc(st.line)}”</div><div class="list">`;
    if(cs&&cs.on){const can=!g.orders.some(o=>o.cid===cid&&(o.status==='active'||o.status==='pending'))&&g.t>=(cs.walkT||0);
      body+=`<div class="li ${can?'':'lock'}" ${can?h(()=>{closePanel();const o={id:-1,cid,qty:clamp(1+Math.floor(cs.add*2.2),1,3),look:JSON.parse(JSON.stringify(a.L)),temp:true,status:'active'};openDeal(a,o)}):''}><div class="t">Sell carts <small>${can?`${esc(CUST[cid].n)} wants ${esc(E.wantText(cid))}`:'Not buying right now.'}</small></div></div>`}
    if(cs&&!cs.on){const vs=products();const cool=(cs.cool||0)>g.t;
      body+=`<div class="li ${vs.length&&!cool?'':'lock'}" ${vs.length&&!cool?h(()=>{st.pick=true;rerender('talk',render)}):''}><div class="t">Offer a free sample <small>${cool?'They already said no today.':vs.length?'Hook them and they become a customer.':'You need a cart to give.'}</small></div></div>`}
    body+=`<div class="li" ${h(()=>{st.line=pick(RUMORS);say(a,st.line,6);rerender('talk',render)})}><div class="t">Ask what’s going on <small>Rumors and tips</small></div></div>`;
    body+=`<div class="li" ${h(closePanel)}><div class="t">Leave</div></div></div>`;
    if(st.pick){body+=`<div class="lbl">Which cart?</div><div class="list">`+products().map(([s,i])=>`<div class="li" ${h(()=>giveSample(i))}><div class="ico">${icon(s)}</div><div class="t">${esc(E.itemName(s))} <small>${qTag(s.q)} ${fxChips(s.fx)}</small></div></div>`).join('')+`</div>`}
    return head(esc(known?CUST[cid].n:a.kind==='camp'?'Survivor':'Stranger'),known?`<span class="note">${esc(CUST[cid].bio)}</span>`:'')+`<div class="pbody">${body}</div>`};
  const giveSample=i=>{const it=g.inv[i];if(!it)return;const m=E.matchScore(cid,it.fx);const ch=clamp(.22+m*.55+it.q*.07,0,.95);E.take(g.inv,s=>s===it,1);g.stats.samples++;sfx('puff');
    if(Math.random()<ch){E.unlockCust(cid,'sample');E.gainXP(12);st.line=pick(['Oh. Oh wow. Okay, you got a customer.','That’s the good stuff. Gimme your number.','Yeah... yeah I’ll be calling you.']);toast(`<b>${esc(CUST[cid].n)}</b> is now your customer!`,'good');sfx('level')}
    else{cs.cool=g.t+300;st.line=`Nah, not my thing. If you had something ${E.wantText(cid).toLowerCase()} though...`;cs.known.push(...CUST[cid].pref.slice(0,1).filter(f=>!cs.known.includes(f)))}
    st.pick=false;say(a,st.line,5);rerender('talk',render)};
  openP('talk',render);
}
// ----- shop -----
const SHOPS={
  gas:{n:'Gas-N-Go',greet:'Cash only. Don’t touch the hot dogs.',items:['burrito','energy','bandage','cart','ing_lemon','ing_coldbrew','ing_honey','ing_syrup','ing_hotsauce','ing_menthol','ing_gum','ing_gummies']},
  rocco:{n:'Rocco’s Auto & Supply',greet:'Whatever you need, kid. For a price.',items:['seed_fog','seed_static','seed_ghost','seed_moon','fert','cart','shell','ing_glow','ing_lavender','ing_brine','ing_acid','bat','machete','pistol','ammo','medkit','up_pot','up_light','up_runner','ticket']},
};
const UPS={up_pot:{n:'Extra Grow Pot',desc:'Another pot in your grow room.',rep:0},up_light:{n:'LED Grow Light Kit',desc:'+1 quality and +2 buds per harvest.',price:450,rep:1},up_runner:{n:'Hire a Runner',desc:'A kid on a bike who delivers accepted orders for a 20% cut.',price:900,rep:2}};
function shopPrice(id){const g=S.g;if(id==='up_pot')return 120+(g.potsOwned-2)*60;if(UPS[id])return UPS[id].price;const d=IT[id];return id==='ammo'?d.price:d.price*(d.pack||1)}
function shopOwned(id){const g=S.g;return id==='up_pot'?g.potsOwned>=8:id==='up_light'?g.growLight:id==='up_runner'?g.runner:id==='ticket'?g.ticket:false}
export function openShop(sh,a){
  const g=S.g,def=SHOPS[sh];if(a)say(a,def.greet,4);
  const render=()=>head(def.n,`<span class="big" style="font-size:20px;color:#9dff5c">${money(g.cash)}</span>`)+`<div class="pbody"><div class="list">`+def.items.map(id=>{
    const up=UPS[id],d=up||IT[id];const rep=d.rep||0;const price=shopPrice(id);const owned=shopOwned(id);const locked=g.rep<rep;const can=!locked&&!owned&&g.cash>=price;
    const pack=IT[id]?.pack;const sub=locked?`Unlocks at ${REP[rep].n}`:owned?'Owned':`${d.desc||''}${pack?` · pack of ${pack}`:''}`;
    return `<div class="li ${locked||owned?'lock':''}" ${!locked&&!owned?h(()=>buy(id)):''}><div class="ico">${up?`<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="6" fill="#6ef2c9"/><text x="20" y="26" font-size="16" text-anchor="middle" font-weight="800" fill="#062018">+</text></svg>`:icon({id})}</div><div class="t">${esc(d.n)}<small>${esc(sub)}</small></div><div class="pr" style="color:${can?'#9dff5c':'#888'}">${money(price)}</div></div>`}).join('')+`</div><div class="note" style="margin-top:10px">Click to buy. Items go to your bag (overflow goes to the stash).</div></div>`;
  const buy=id=>{const price=shopPrice(id);if(g.cash<price){sfx('bad');toast('Not enough cash.','bad');return}
    g.cash-=price;sfx('buy');
    if(id==='up_pot'){g.potsOwned++;UI.api.potsChanged();toast('New pot set up in your grow room.','good')}
    else if(id==='up_light'){g.growLight=true;UI.api.potsChanged();toast('Grow lights installed. Better buds.','good')}
    else if(id==='up_runner'){g.runner=true;toast('Runner hired. Use “Send runner” on accepted orders in your phone.','good');E.pushMsg('rocco','Got you a runner. Kid’s fast, keeps 20%. Send him from your phone when you accept an order.')}
    else if(id==='ticket'){g.ticket=true;const h0=E.hourOf(g.t);g.evacDay=E.dayOf(g.t)+(h0>=20?1:0);E.pushMsg('rocco',`It’s done. Chopper lands on the militia helipad at 10 PM, day ${g.evacDay}. Be on it. The whole county will hear it coming.`);big('EVAC BOOKED',`Helipad · 10 PM · Day ${g.evacDay}`);sfx('level')}
    else{const d=IT[id];E.give({id},id==='ammo'?d.pack:(d.pack||1))}
    rerender('shop',render);UI.api.save()};
  openP('shop',render);
}
// ----- mix -----
export function openMix(){
  const g=S.g;const st={b:null,i:null,n:1};
  const buds=()=>products(s=>s.id==='bud');const ings=()=>{const m={};for(const s of g.inv)if(s&&s.id.startsWith('ing_'))m[s.id]=(m[s.id]||0)+s.n;return Object.entries(m)};
  const render=()=>{const bs=buds(),is=ings();if(st.b==null&&bs.length)st.b=bs[0][1];if(st.i==null&&is.length)st.i=is[0][0];
    const b=st.b!=null?g.inv[st.b]:null;let prev='';
    if(b&&st.i){const ing=st.i.slice(4);const out=E.mixPreview(b,ing);const nw=out.filter(f=>!b.fx.includes(f));const gone=b.fx.filter(f=>!out.includes(f));
      const max=Math.min(b.n,ings().find(e=>e[0]===st.i)?.[1]||0);st.n=clamp(st.n,1,max);
      const it2={id:'vape',strain:b.strain,fx:out,q:b.q};
      prev=`<div class="lbl">Result</div><div class="card" style="margin:0"><div class="look">${esc(E.productName(it2))}</div><div style="margin:6px 0">${fxChips(out,{isNew:nw})}</div>${gone.length?`<div class="meta">Transformed away: ${fxChips(gone).replace(/fxc/g,'fxc gone')}</div>`:''}<div class="meta">Cart value ≈ ${money(E.productValue(it2))} (was ${money(E.productValue(Object.assign({},b,{id:'vape'})))})</div>${out.length===b.fx.length&&!nw.length?'<div class="meta" style="color:#f2c230">Nothing changes. Try another ingredient.</div>':''}</div>
      <div class="lbl">Amount · ${st.n} bud${st.n>1?'s':''}</div><input type="range" min="1" max="${max}" value="${st.n}" data-in="${H.push(e=>{st.n=+e.target.value;$('#mixn').textContent=st.n})-1}"><div class="row" style="justify-content:space-between;align-items:center;margin-top:10px"><span class="note">Uses <b id="mixn">${st.n}</b> buds + same number of ${esc(ING[ing].n)}</span><button class="btn pri" ${h(()=>doIt())}>Mix</button></div>`}
    return head('Mixing Station')+`<div class="pbody"><div class="row">
      <div class="col"><div class="lbl">Buds</div><div class="list">${bs.length?bs.map(([s,i])=>`<div class="li ${i===st.b?'on':''}" ${h(()=>{st.b=i;rerender('mix',render)})}><div class="ico">${icon(s)}</div><div class="t">${esc(E.itemName(s))} ×${s.n}<small>${qTag(s.q)} ${fxChips(s.fx)}</small></div></div>`).join(''):'<div class="note">No buds in your bag. Harvest a pot or grab some from the stash.</div>'}</div></div>
      <div class="col"><div class="lbl">Ingredient</div><div class="list">${is.length?is.map(([id,n])=>{const g2=ING[id.slice(4)];return `<div class="li ${id===st.i?'on':''}" ${h(()=>{st.i=id;rerender('mix',render)})}><div class="ico">${icon({id})}</div><div class="t">${esc(g2.n)} ×${n}<small>adds ${FX[g2.add].n}</small></div></div>`}).join(''):'<div class="note">No ingredients. Buy them at the Gas-N-Go or Rocco’s.</div>'}</div></div>
      <div class="col">${prev||'<div class="note" style="margin-top:30px">Pick buds and an ingredient to preview the mix. Each ingredient adds one effect and can transform the ones already there. Order matters.</div>'}</div></div></div>`};
  const doIt=()=>{const r=E.doMix(st.b,st.i.slice(4),st.n);if(!r)return;sfx('mix');toast(`Mixed ${r.n}× <b>${esc(E.productName(r.out))}</b>${r.isNew?' · NEW RECIPE':''}`,'good');if(r.isNew)E.gainXP(8);
    st.b=g.inv.findIndex(s=>s&&E.key(s)===E.key(r.out));if(st.b<0)st.b=null;st.i=null;rerender('mix',render)};
  openP('mix',render);
}
// ----- press -----
export function openPress(){
  const g=S.g;const st={b:null,n:1};
  const render=()=>{const bs=products(s=>s.id==='bud');if(st.b==null&&bs.length)st.b=bs[0][1];const b=st.b!=null?g.inv[st.b]:null;
    const carts=E.count(g.inv,E.hasId('cart')),shells=E.count(g.inv,E.hasId('shell'));const max=b?Math.min(b.n,carts):0;st.n=clamp(st.n,1,Math.max(1,max));
    return head('Cart Press')+`<div class="pbody"><div class="row"><div class="col"><div class="lbl">Buds</div><div class="list">${bs.length?bs.map(([s,i])=>`<div class="li ${i===st.b?'on':''}" ${h(()=>{st.b=i;rerender('press',render)})}><div class="ico">${icon(s)}</div><div class="t">${esc(E.itemName(s))} ×${s.n}<small>${qTag(s.q)} ${fxChips(s.fx)}</small></div></div>`).join(''):'<div class="note">No buds in your bag.</div>'}</div></div>
      <div class="col"><div class="lbl">Vape carts · ${carts} empty</div>${b&&max>0?`<input type="range" min="1" max="${max}" value="${st.n}" data-in="${H.push(e=>{st.n=+e.target.value;$('#prn').textContent=st.n})-1}"><div class="row" style="justify-content:space-between;align-items:center;margin-top:8px"><span class="note">Press <b id="prn">${st.n}</b> cart(s). 1 bud = 1 cart.</span><button class="btn pri" ${h(()=>{const r=E.doPress(st.b,st.n);if(r){sfx('press');toast(`Pressed ${r.n}× <b>${esc(E.itemName(r.out))}</b>`,'good');st.b=null;rerender('press',render)}})}>Press</button></div>`:`<div class="note">${b?'You need empty carts (Gas-N-Go or Rocco’s).':'Select buds.'}</div>`}
      <div class="lbl" style="margin-top:22px">Haze grenade · ${shells} shell${shells===1?'':'s'}</div><div class="note">Pack 3 buds into a shell. When it pops, the dead inside the cloud get your mix’s effects: Frosty freezes them, Giggly makes them dance, Spicy sets them on fire, Floaty lifts them up and drops them. It even works on the militia.</div>
      <div class="row" style="margin-top:8px;justify-content:flex-end"><button class="btn warn" ${b&&b.n>=3&&shells?'':'disabled'} ${h(()=>{const r=E.doGrenade(st.b);if(r){sfx('press');toast(`Made a <b>${esc(E.itemName(r))}</b>`,'good');st.b=null;rerender('press',render)}})}>Make grenade</button></div>
      ${b?`<div class="lbl">This mix on the dead</div><div class="note">${b.fx.map(f=>FX[f].z?`<b style="color:${FX[f].c}">${FX[f].n}</b> ${FXDESC[FX[f].z]}`:null).filter(Boolean).join('<br>')||'No effect on the dead. Mix in something stronger.'}</div>`:''}
      </div></div></div>`};
  openP('press',render);
}
// ----- stash + bag -----
export function openStash(){
  const g=S.g;
  const render=()=>head('Stash Fridge')+`<div class="pbody"><div class="note">Click an item to move the whole stack.</div><div class="lbl">Bag (${g.inv.filter(Boolean).length}/${E.INV})</div><div class="grid">${g.inv.map((s,i)=>slotHTML(s,i,{key:i<8?i+1:null,attr:s?h(()=>{const left=E.addItem(g.stash,s);if(left===0)g.inv[i]=null;else s.n=left;sfx('zip');rerender('stash',render)}):''})).join('')}</div>
    <div class="lbl">Stash (${g.stash.filter(Boolean).length}/${E.STASH})</div><div class="grid">${g.stash.map((s,i)=>slotHTML(s,i,{attr:s?h(()=>{const left=E.addItem(g.inv,s);if(left===0)g.stash[i]=null;else s.n=left;sfx('zip');rerender('stash',render)}):''})).join('')}</div></div>`;
  openP('stash',render);
}
export function openBag(){
  const g=S.g;const st={sel:null};
  const render=()=>{const it=st.sel!=null?g.inv[st.sel]:null;const d=it?IT[it.id]||{}:null;
    return head('Bag',`<span class="note">${g.inv.filter(Boolean).length}/${E.INV} · first row is your hotbar</span>`)+`<div class="pbody"><div class="grid">${g.inv.map((s,i)=>{const cls=i===st.sel?'pick':'';return `<div class="slot ${cls}" ${h(()=>{if(st.sel==null){if(s)st.sel=i}else{if(st.sel!==i){const t=g.inv[i];g.inv[i]=g.inv[st.sel];g.inv[st.sel]=t;sfx('zip')}st.sel=null}rerender('bag',render)})}>${i<8?`<span class="k">${i+1}</span>`:''}${s?`<div class="ico">${icon(s)}</div>${s.n>1?`<span class="n">${s.n}</span>`:''}${s.q!=null?`<span class="q" style="background:${QC[s.q]}"></span>`:''}`:''}</div>`}).join('')}</div>
    ${it?`<div class="card" style="margin-top:12px"><div class="look">${esc(E.itemName(it))} ×${it.n}</div>${it.fx?`<div style="margin:5px 0">${qTag(it.q)} ${fxChips(it.fx)}</div><div class="meta">Street value ≈ ${money(E.productValue(it))} each</div>`:''}<div class="meta">${esc(d.desc||'')}</div>
      <div class="row" style="margin-top:8px"><button class="btn" ${h(()=>{const n=it.n;g.inv[st.sel]=null;spawnDrop(PL.x+Math.sin(-PL.yaw)*1.4,PL.z-Math.cos(PL.yaw)*1.4,Object.assign({},it),n);st.sel=null;rerender('bag',render)})}>Drop</button><span class="note" style="align-self:center">Click another slot to swap or move.</span></div></div>`:'<div class="note" style="margin-top:12px">Click an item, then click another slot to move it. Put items in slots 1-8 to use them from the hotbar.</div>'}</div>`};
  openP('bag',render);
}
// ----- pots -----
export function openSeeds(i){
  const g=S.g;const seeds=Object.keys(STRAINS).filter(k=>E.count(g.inv,E.hasId('seed_'+k)));
  if(seeds.length===1){UI.api.plant(i,seeds[0]);return}
  const render=()=>head('Plant a seed')+`<div class="pbody"><div class="list">${seeds.map(k=>`<div class="li" ${h(()=>{closePanel();UI.api.plant(i,k)})}><div class="ico">${icon({id:'seed_'+k})}</div><div class="t">${esc(STRAINS[k].n)} ×${E.count(g.inv,E.hasId('seed_'+k))}<small>${FX[STRAINS[k].fx].n} · base ${money(STRAINS[k].base)} · ~${Math.round(STRAINS[k].grow/60)} hours</small></div></div>`).join('')}</div></div>`;
  openP('seeds',render);
}
export function openSleep(){
  const g=S.g;const h0=E.hourOf(g.t);const night=h0>=20||h0<6;
  const render=()=>head('Bed')+`<div class="pbody"><div class="note">Sleeping passes time. Your pots keep growing, but they still dry out, so water them first.</div><div class="list" style="margin-top:10px">
    <div class="li ${night?'':'lock'}" ${night?h(()=>{closePanel();UI.api.sleep('morning')}):''}><div class="t">Sleep until 7 AM<small>${night?'Full heal and the night passes.':'You can only sleep the night through after 8 PM.'}</small></div></div>
    <div class="li" ${h(()=>{closePanel();UI.api.sleep(60)})}><div class="t">Nap for an hour<small>+15 health</small></div></div>
    <div class="li" ${h(()=>{closePanel();UI.api.save();toast('Game saved.','good')})}><div class="t">Save game</div></div></div></div>`;
  openP('sleep',render);
}

// ---------- phone ----------
let phTab='msgs';
export function togglePhone(tab){if(S.phone&&(!tab||tab===phTab)){closePhone();return}openPhone(tab)}
export function closePhone(){S.phone=false;$('#phone').classList.add('hide');sfx('close');UI.api.relock()}
export function openPhone(tab){if(S.ui)closePanel();S.phone=true;if(tab)phTab=tab;const g=S.g;if(g.tut===0)E.setTut(1);sfx('open');document.exitPointerLock?.();renderPhone();$('#phone').classList.remove('hide')}
export function renderPhone(){
  if(!S.phone)return;HP=[];const g=S.g;const ph=$('#phone');
  const unread=g.msgs.filter(m=>!m.read).length;const pend=g.orders.filter(o=>o.status==='pending').length;
  let body='';
  if(phTab==='msgs'){body=`<h3>Messages</h3>`+(g.msgs.length?g.msgs.slice(0,30).map(m=>{const o=m.order?g.orders.find(o=>o.id===m.order):null;const from=m.from==='rocco'?'Rocco':CUST[m.from]?.n||m.from;
      let acts='';if(o){if(o.status==='pending')acts=`<div class="acts"><button class="btn pri" ${hp(()=>{E.acceptOrder(o);sfx('ui');toast(`Order accepted. Meet ${esc(CUST[o.cid].n)} at the ${esc(o.spot)}.`,'msg');renderPhone()})}>Accept</button><button class="btn" ${hp(()=>{E.declineOrder(o);renderPhone()})}>Decline</button></div><div class="st" style="color:#f2c230">Reply before ${fmtClock(o.acceptBy)}</div>`;
        else if(o.status==='active'){acts=`<div class="msg" style="margin:8px 0 0;background:#1a1f16"><div style="font-size:12px;color:#9aa0a6;font-weight:700">LOOK FOR</div><div style="font-weight:800">${esc(describe(o.look))}</div><div style="font-size:12px;color:#9aa0a6">${esc(o.spot)} · due ${fmtClock(o.due)}</div></div>`+(g.runner&&!o.runner?`<div class="acts"><button class="btn warn" ${hp(()=>UI.api.sendRunner(o))}>Send runner (20% cut)</button></div>`:o.runner?'<div class="st" style="color:#6ef2c9">Runner is on it.</div>':'')}
        else acts=`<div class="st" style="color:${o.status==='done'?'#9dff5c':'#888'}">${o.status==='done'?'Completed':o.status==='declined'?'Declined':o.status==='expired'?'Expired':'Failed'}</div>`}
      const ur=!m.read;m.read=true;return `<div class="msg ${ur?'unread':''}"><div class="h"><b>${esc(from)}</b><span>Day ${E.dayOf(m.t)} ${fmtClock(m.t)}</span></div>${esc(m.text)}${acts}</div>`}).join(''):'<div class="note">No messages.</div>')}
  else if(phTab==='cust'){body=`<h3>Contacts</h3>`+Object.entries(CUST).map(([id,c])=>{const cs=g.cust[id];if(!cs.on)return `<div class="msg" style="opacity:.55"><div style="display:flex;gap:10px;align-items:center"><div class="av" style="background:#333;color:#888">?</div><div><b>Unknown</b><div class="note">Find them around town and give a free sample.</div></div></div></div>`;
      return `<div class="msg"><div style="display:flex;gap:10px;align-items:center"><div class="av" style="background:${custCol(id)}">${c.n[0]}</div><div style="flex:1"><b>${esc(c.n)}</b><div class="note">${esc(c.bio)}</div></div></div><div style="margin-top:6px;font-size:12.5px">Likes: ${c.pref.map(f=>cs.known.includes(f)||cs.deals>2?`<span class="fxc" style="background:${FX[f].c}">${FX[f].n}</span>`:'<span class="fxc" style="background:#444;color:#aaa">?</span>').join(' ')} · min ${QN[c.q]}</div><div style="display:flex;gap:10px;margin-top:6px;font-size:12px;color:#9aa0a6"><span>Deals ${cs.deals}</span><span>Hooked ${Math.round(cs.add*100)}%</span><span>Today’s fit: <b style="color:#e9e7e1">${esc(describe(cs.look))}</b></span></div></div>`}).join('')}
  else if(phTab==='rec'){const rs=Object.values(g.recipes);body=`<h3>Recipes</h3><div class="note" style="margin-bottom:8px">Every mix you discover is saved here.</div>`+(rs.length?rs.sort((a,b)=>b.val-a.val).map(r=>`<div class="msg"><div class="h"><b>${esc(r.name)}</b><span>${money(r.val)}/cart</span></div>${fxChips(r.fx)}<div class="note" style="margin-top:4px">${esc(STRAINS[r.strain].n)} · ${esc(r.from.split('+').map((x,i,arr)=>i===arr.length-1?ING[x]?.n||x:x.split(',').map(f=>FX[f]?.n||f).join(' ')).join(' + '))}</div></div>`).join(''):'<div class="note">No recipes yet. Use the mixing station.</div>')}
  else if(phTab==='map'){body=`<h3>Haze County</h3><canvas id="mapc" width="720" height="720"></canvas><div class="note" style="margin-top:6px">Press <b>M</b> for the full map. <b style="color:#f2c230">●</b> meets · <b style="color:#6ef2c9">●</b> home · <b style="color:#ff9a3c">●</b> shops · <b style="color:#ff8a8a">Hospital</b> is crawling with the dead</div>`}
  else if(phTab==='help'){body=`<h3>Field Guide</h3><div class="msg"><b>Stats</b><div class="note">Deals ${g.stats.deals} · Earned ${money(g.stats.earned)} · Kills ${g.stats.kills} · Mixed ${g.stats.mixed} · Busts ${g.stats.busts}</div></div>
    <div class="msg"><b>How deals work</b><div class="note">Accept an order, then go to the meet. Several people hang around: only one matches the outfit in the text exactly. Look at people to read their outfit. Thieves look close but not exact. From ${REP[2].n} on, undercover narcs copy the outfit perfectly but wear an <b>earpiece</b>. Set your price: greedy prices make them walk.</div></div>
    <div class="msg"><b>Effects on the dead (haze grenades)</b><div class="note">${Object.entries(FX).filter(([k,f])=>f.z).map(([k,f])=>`<span style="color:${f.c};font-weight:800">${f.n}</span> ${FXDESC[f.z]}`).join(' · ')}</div></div>
    <div class="msg"><b>Curfew</b><div class="note">10 PM to 5 AM the militia shoots first and asks later. Getting caught costs you product and cash. Customers pay 30% more during curfew.</div></div>`}
  const tabs=[['msgs','Msgs',unread+pend],['cust','Contacts',0],['rec','Recipes',0],['map','Map',0],['help','Guide',0]];
  ph.innerHTML=`<div class="sb"><span>${fmtClock(g.t)}</span><span>HazeNet 5G</span><span>${money(g.cash)}</span></div><div class="scr">${body}</div><div class="nav">${tabs.map(([k,n,b])=>`<button class="${k===phTab?'on':''}" ${hp(()=>{phTab=k;renderPhone()})}>${b?`<span class="bd">${b}</span>`:''}<span style="font-size:17px">${{msgs:'✉',cust:'☺',rec:'⚗',map:'⌖',help:'?'}[k]}</span>${n}</button>`).join('')}</div>`;
  if(phTab==='map')drawMap($('#mapc'));
}
const BLK=[['Houses','Church','Motel','Militia'],['Safehouse','Downtown','Park','Rocco’s'],['Trailers','Pharmacy/Bar','School','Warehouse'],['Houses','Gas-N-Go','Hospital','Burned']];
function drawMap(c){
  if(!c)return;const x=c.getContext('2d'),s=c.width;const k=s/244,tx=v=>(v+122)*k;
  x.fillStyle='#0b0f0c';x.fillRect(0,0,s,s);if(MAPIMG){x.drawImage(MAPIMG,0,0,s,s);x.fillStyle='rgba(8,20,12,.25)';x.fillRect(0,0,s,s)}
  x.strokeStyle='rgba(157,255,92,.08)';x.lineWidth=1;for(let i=0;i<=s;i+=s/12){x.beginPath();x.moveTo(i,0);x.lineTo(i,s);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(s,i);x.stroke()}
  x.textAlign='center';
  const fs=Math.max(11,s/52);x.font=`800 ${fs}px Barlow Semi Condensed, sans-serif`;x.textBaseline='middle';
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const n=BLK[j][i].toUpperCase();const col=n==='HOSPITAL'?'#ff6b6b':n==='MILITIA'?'#f2c230':n==='SAFEHOUSE'?'#6ef2c9':'#e9f7df';
    const cx=tx(BX(i)+20),cy=tx(BX(j)+3.2),w=x.measureText(n).width+fs*.9,hh=fs*1.45;
    x.fillStyle='rgba(6,12,8,.78)';x.beginPath();x.roundRect(cx-w/2,cy-hh/2,w,hh,hh/2);x.fill();x.strokeStyle=col;x.globalAlpha=.6;x.lineWidth=1.5;x.stroke();x.globalAlpha=1;x.fillStyle=col;x.fillText(n,cx,cy+1)}
  x.textBaseline='alphabetic';
  x.strokeStyle='#c9a227';x.lineWidth=3;x.setLineDash([8,5]);x.strokeRect(tx(-116),tx(-116),232*k,232*k);x.setLineDash([]);
  const pin=(px,pz,col,label,r=7)=>{x.save();x.shadowColor=col;x.shadowBlur=12;x.fillStyle=col;x.beginPath();x.arc(tx(px),tx(pz),r,0,7);x.fill();x.restore();x.strokeStyle='#111';x.lineWidth=2;x.beginPath();x.arc(tx(px),tx(pz),r,0,7);x.stroke();if(label){x.font='800 13px Barlow Semi Condensed, sans-serif';x.lineWidth=3;x.strokeStyle='#000';x.strokeText(label,tx(px),tx(pz)-r-5);x.fillStyle='#fff';x.fillText(label,tx(px),tx(pz)-r-5)}};
  for(const sp of S.spots)pin(sp.x,sp.z,'rgba(242,194,48,.5)',null,4);
  for(const p of FL.patches)if(p.day!==E.dayOf(S.g.t))pin(p.x,p.z,'#7fdc4a',null,4);
  if(W.safe)pin(W.safe.front[0],W.safe.front[1],'#6ef2c9',null,8);
  for(const k2 of ['gas','rocco'])if(W.shops[k2])pin(W.shops[k2].stand[0],W.shops[k2].stand[1],'#ff9a3c',null,7);
  for(const o of S.g.orders.filter(o=>o.status==='active'))pin(o.sx,o.sz,'#f2c230',CUST[o.cid].n.split(' ')[0].toUpperCase(),9);
  if(S.g.ticket&&W.helipad)pin(W.helipad[0],W.helipad[1],'#9dff5c','EVAC',9);
  x.save();x.translate(tx(PL.x),tx(PL.z));x.rotate(-PL.yaw);x.fillStyle='#fff';x.shadowColor='#9dff5c';x.shadowBlur=10;x.beginPath();x.moveTo(0,-12);x.lineTo(8,9);x.lineTo(0,4);x.lineTo(-8,9);x.closePath();x.fill();x.restore();
}
// ---------- screens ----------
export function showScreen(id,html){for(const s of ['title','pause','dead','win'])$('#'+s).classList.toggle('hide',s!==id);if(id&&html!=null){H=[];$('#'+id).innerHTML=html}}
export function hideScreens(){for(const s of ['title','pause','dead','win'])$('#'+s).classList.add('hide')}
export function screenClicks(){for(const s of ['title','pause','dead','win'])$('#'+s).addEventListener('click',e=>{const t=e.target.closest('[data-h]');if(t&&H[+t.dataset.h])H[+t.dataset.h](e,t)});for(const s of ['pause','title'])$('#'+s).addEventListener('input',e=>{const t=e.target.closest('[data-in]');if(t&&H[+t.dataset.in])H[+t.dataset.in](e,t)})}
export function titleMenu(hasSave){H=[];$('#tmenu').innerHTML=(hasSave?`<button class="btn pri" ${h(()=>UI.api.cont())}>Continue</button>`:'')+`<button class="btn ${hasSave?'':'pri'}" ${h(()=>{if(hasSave&&!confirm('Start over? Your saved game will be replaced.'))return;UI.api.newGame()})}>New Game</button><button class="btn" ${h(()=>settings('title'))}>Settings</button>`;showScreen('title')}
export function settings(from){const st=UI.api.settings();
  const html=`<div class="h1" style="font-size:44px">Settings</div><div class="set"><span>Graphics</span><div class="tabs">${['low','medium','high'].map(q=>`<button class="btn ${st.quality===q?'on':''}" ${h(()=>{UI.api.setQuality(q);settings(from)})}>${q[0].toUpperCase()+q.slice(1)}</button>`).join('')}</div>
    <span>Mouse speed</span><input type="range" min="0.3" max="2.5" step="0.05" value="${st.sens}" data-in="${H.push(e=>UI.api.setSens(+e.target.value))-1}">
    <span>Volume</span><input type="range" min="0" max="1" step="0.05" value="${st.vol}" data-in="${H.push(e=>UI.api.setVol(+e.target.value))-1}">
    <span>Invert Y</span><div class="tabs"><button class="btn ${st.inv?'on':''}" ${h(()=>{UI.api.setInv(!st.inv);settings(from)})}>${st.inv?'On':'Off'}</button></div></div><button class="btn pri" style="width:220px" ${h(()=>from==='title'?titleMenu(UI.api.hasSave()):pauseMenu())}>Back</button>`;
  if(from==='title'){$('#title').classList.add('hide');showScreen('pause',html)}else showScreen('pause',html)}
export function pauseMenu(){S.paused=true;const g=S.g;showScreen('pause',`<div class="h1">Paused</div><div class="note" style="margin:6px 0 20px">Day ${E.dayOf(g.t)} · ${fmtClock(g.t)} · ${money(g.cash)} · ${REP[g.rep].n}</div><div class="menu"><button class="btn pri" ${h(()=>UI.api.resume())}>Resume</button><button class="btn" ${h(()=>settings('pause'))}>Settings</button><button class="btn" ${h(()=>{UI.api.save();toast('Game saved.','good');UI.api.resume()})}>Save</button><button class="btn" ${h(()=>{UI.api.save();UI.api.toTitle()})}>Save &amp; quit to title</button></div>`)}
export function deadScreen(lost){const g=S.g;showScreen('dead',`<div class="h1">YOU WENT DOWN</div><div class="note" style="margin:8px 0 18px;font-size:16px">Someone dragged you back to the safehouse. You lost ${lost}.</div><div class="menu"><button class="btn pri" ${h(()=>UI.api.respawn())}>Wake up</button></div>`)}
export function winScreen(){const g=S.g;showScreen('win',`<div class="h1">YOU GOT OUT</div><div class="note" style="font-size:17px;margin-top:6px">The chopper lifts over the wall. Haze County shrinks into the fog below.</div><div class="stats"><div><b>${E.dayOf(g.t)}</b><small>Days survived</small></div><div><b>${money(g.stats.earned)}</b><small>Earned</small></div><div><b>${g.stats.deals}</b><small>Deals</small></div><div><b>${g.stats.kills}</b><small>Dead put down</small></div><div><b>${Object.keys(g.recipes).length}</b><small>Recipes found</small></div><div><b>${REP[g.rep].n}</b><small>Reputation</small></div></div><div class="menu"><button class="btn pri" ${h(()=>UI.api.keepPlaying())}>Keep dealing (free play)</button><button class="btn" ${h(()=>UI.api.toTitle())}>Title screen</button></div>`)}
